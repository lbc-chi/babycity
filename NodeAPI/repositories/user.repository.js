const { user, order, address, MemberLevel, PointsLog, MemberLog } = require('../models');
const bcrypt = require('bcrypt');
const { Op } = require('sequelize');
const { statusMap } = require('../utils/constants');

function userdal() {
    const formatUser = (u) => {
        if (!u) return null;
        const userData = u.toJSON ? u.toJSON() : u;
        delete userData.password;
        
        // 格式化地址信息
        if (userData.addresses && userData.addresses.length > 0) {
            const defaultAddr = userData.addresses.find(a => a.isDefault) || userData.addresses[0];
            userData.fullAddress = `${defaultAddr.province}${defaultAddr.city}${defaultAddr.district}${defaultAddr.detail}`;
        } else {
            userData.fullAddress = '暂无地址';
        }
        
        userData.status = userData.isactive ? 'active' : 'inactive';
        userData.statusText = userData.isactive ? '启用' : '禁用';
        userData.statusColor = userData.isactive ? 'success' : 'danger';
        
        if (!userData.role) userData.role = 'user';

        userData.Username = userData.username;
        userData.Phone = userData.phone;
        userData.Email = userData.email;
        userData.Isactive = userData.isactive;
        userData.LastLoginTime = userData.lastLoginAt;
        
        return userData;
    };

    // 根据积分自动计算等级（带详细日志）
    this.autoUpgradeLevel = async function (userId) {
        console.log(`\n[MemberLevel] ========================================`);
        console.log(`[MemberLevel] 🔍 开始检查用户${userId}的会员等级升级...`);
        console.log(`[MemberLevel] ========================================\n`);
        
        const foundUser = await user.findByPk(userId);
        if (!foundUser) {
            console.log(`[MemberLevel] ❌ 用户${userId}不存在`);
            return null;
        }
        
        const points = foundUser.points || 0;
        const currentLevel = foundUser.level || 0;
        
        console.log(`[MemberLevel] 📊 用户当前状态:`, {
            userId: userId,
            username: foundUser.username,
            currentPoints: points,
            currentLevel: currentLevel
        });
        
        const levels = await MemberLevel.findAll({
            where: { isActive: true },
            order: [['levelId', 'DESC']]
        });
        
        console.log(`[MemberLevel] 📋 可用的会员等级配置 (${levels.length}个):`, levels.map(lv => ({
            levelId: lv.levelId,
            levelName: lv.levelName,
            minPoints: lv.minPoints,
            maxPoints: lv.maxPoints
        })));
        
        if (levels.length === 0) {
            console.log(`[MemberLevel] ⚠️ 未找到任何活跃的会员等级配置！`);
        }
        
        let newLevel = 0;
        let matchedLevel = null;
        
        for (const lv of levels) {
            if (points >= (lv.minPoints || 0)) {
                newLevel = lv.levelId;
                matchedLevel = lv;
                console.log(`[MemberLevel] ✅ 匹配到等级:`, {
                    levelId: lv.levelId,
                    levelName: lv.levelName,
                    requiredPoints: lv.minPoints,
                    userPoints: points,
                    isQualified: points >= lv.minPoints
                });
                break;
            }
        }
        
        console.log(`[MemberLevel] 🎯 等级计算结果:`, {
            currentLevel: currentLevel,
            newLevel: newLevel,
            needUpgrade: newLevel !== currentLevel,
            points: points
        });
        
        if (newLevel !== currentLevel) {
            console.log(`[MemberLevel] 🚀 需要升级! ${currentLevel} → ${newLevel}`);
            
            try {
                const oldLevel = currentLevel;
                await foundUser.update({ level: newLevel, levelUpdatedAt: new Date() });
                
                console.log(`[MemberLevel] ✅ 数据库更新成功! 用户等级已变更为: ${newLevel}`);
                
                await this.logMemberAction(userId, 'level_change', String(oldLevel), String(newLevel), 0, 
                    `积分达标自动升级: ${points}积分, 从等级${oldLevel}升级到等级${newLevel}(${matchedLevel?.levelName || '未知'})`);
                
                console.log(`[MemberLevel] 📝 升级日志已记录`);
                console.log(`[MemberLevel] ========================================`);
                console.log(`[MemberLevel] ✨ 等级升级完成! 用户${foundUser.username} (${userId})`);
                console.log(`[MemberLevel]    积分: ${points}`);
                console.log(`[MemberLevel]    等级: ${oldLevel} → ${newLevel} (${matchedLevel?.levelName || ''})`);
                console.log(`[MemberLevel] ========================================\n`);
            } catch (updateError) {
                console.error(`[MemberLevel] ❌ 更新用户等级失败:`, updateError.message);
                console.error(updateError.stack);
            }
        } else {
            console.log(`[MemberLevel] ✅ 无需升级，当前等级已是最高匹配等级 (${currentLevel})`);
            console.log(`[MemberLevel] ========================================\n`);
        }
        
        return newLevel;
    };

    // 记录会员操作日志
    this.logMemberAction = async function (userId, action, oldValue, newValue, operatorId, remark) {
        try {
            await MemberLog.create({ userId, action, oldValue, newValue, operatorId, remark: remark || '' });
        } catch (e) {
            console.error('[MemberLog] 记录操作日志失败:', e.message);
        }
    };

    // 记录积分变动日志
    this.logPointsChange = async function (userId, amount, reason, operatorId, orderId) {
        try {
            const foundUser = await user.findByPk(userId);
            if (!foundUser) throw new Error('用户不存在');
            
            const oldPoints = foundUser.points || 0;
            const newPoints = Math.max(0, oldPoints + amount);
            const type = amount >= 0 ? 'income' : 'expense';
            
            await foundUser.update({ points: newPoints });
            
            await PointsLog.create({
                userId, amount, balanceAfter: newPoints,
                type, reason: reason || '', operatorId: operatorId || null, orderId: orderId || null
            });
            
            await this.logMemberAction(userId, 'points_change', String(oldPoints), String(newPoints), operatorId, reason);
            
            // 积分变动后自动检查等级升级
            await this.autoUpgradeLevel(userId);
            
            return { oldPoints, newPoints };
        } catch (e) {
            console.error('[PointsLog] 积分变动失败:', e.message);
            throw e;
        }
    };

    this.addUser = async function (model) {
        if (model.password) {
            model.password = await bcrypt.hash(model.password, 10);
        }
        const userData = {
            username: model.username,
            password: model.password,
            phone: model.phone,
            points: model.points || 0,
            level: model.level || 0,
            isactive: model.isactive !== undefined ? model.isactive : true,
            role: model.role || 'user'
        };
        return await user.create(userData);
    }

    this.getAllUser = async function () {
        return await user.findAll();
    }

    this.getUsersWithFilters = async function (filters = {}) {
        const { keyword, status, level, registerStartDate, registerEndDate, sortBy = 'id', sortOrder = 'DESC', page = 1, pageSize = 10 } = filters;
        const where = {};

        if (keyword) {
            where[Op.or] = [
                { username: { [Op.like]: `%${keyword}%` } },
                { phone: { [Op.like]: `%${keyword}%` } },
                { email: { [Op.like]: `%${keyword}%` } }
            ];
        }

        if (status !== undefined && status !== '') where.isactive = status === 'active' || status === true;
        
        if (level !== undefined && level !== '') where.level = parseInt(level);

        if (registerStartDate || registerEndDate) {
            where.createdAt = {};
            if (registerStartDate) where.createdAt[Op.gte] = new Date(registerStartDate);
            if (registerEndDate) where.createdAt[Op.lte] = new Date(registerEndDate);
        }

        const offset = (page - 1) * pageSize;
        const orderDirection = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

        // 用户表字段名是 createdAt，统一映射排序字段
        const sortFieldMap = { created_at: 'createdAt' };
        const safeSortBy = sortFieldMap[sortBy] || sortBy;

        const { count, rows } = await user.findAndCountAll({
            where, offset, limit: parseInt(pageSize),
            order: [[safeSortBy, orderDirection]],
            include: [{ model: address, as: 'addresses' }]
        });

        return {
            count,
            rows: rows.map(formatUser)
        };
    }

    this.login = async function (model) {
        const foundUser = await user.findOne({ where: { username: model.username } });
        if (!foundUser || !foundUser.isactive || !model.password) return null;

        const isValid = await bcrypt.compare(model.password, foundUser.password);
        if (isValid) {
            await foundUser.update({ lastLoginAt: new Date() });
            return formatUser(foundUser);
        }
        return null;
    }

    this.getUserById = async function (id) {
        try {
            const foundUser = await user.findOne({ 
                where: { id },
                include: [{ model: address, as: 'addresses' }]
            });
            if (!foundUser) return null;
            
            const userData = formatUser(foundUser);
            const orders = await this.getUserOrders(id);
            
            userData.orderStats = {
                totalOrders: orders.length,
                totalAmount: orders.reduce((sum, o) => sum + o.totalAmount, 0),
                statusCount: Object.keys(statusMap).reduce((acc, status) => {
                    acc[status] = orders.filter(o => o.status === status).length;
                    return acc;
                }, {})
            };
            
            return userData;
        } catch (error) {
            console.error(`Error fetching user details for ID ${id}:`, error);
            const foundUser = await user.findOne({ 
                where: { id },
                include: [{ model: address, as: 'addresses' }]
            });
            return foundUser ? formatUser(foundUser) : null;
        }
    }

    this.deleteUser = async function (id) {
        return await user.destroy({ where: { id } });
    }

    this.updateUser = async function (model) {
        if (model.password) {
            model.password = await bcrypt.hash(model.password, 10);
        }
        const oldUser = await user.findByPk(model.id);
        const result = await user.update(model, { where: { id: model.id } });
        
        if (oldUser && model.level !== undefined && model.level !== oldUser.level) {
            await user.update({ level: model.level, levelUpdatedAt: new Date() }, { where: { id: model.id } });
            await this.logMemberAction(model.id, 'level_change', String(oldUser.level), String(model.level), model.operatorId || 0, '管理员手动修改等级');
        }
        if (oldUser && model.isactive !== undefined && model.isactive !== oldUser.isactive) {
            await this.logMemberAction(model.id, 'status_change', oldUser.isactive ? '启用' : '禁用', model.isactive ? '启用' : '禁用', model.operatorId || 0, '管理员修改状态');
        }
        
        return result;
    }

    this.getUserOrders = async function (userId) {
        try {
            const { orderItem } = require('../models');
            const orders = await order.findAll({
                where: { userId: parseInt(userId) },
                order: [['id', 'DESC']],
                include: [{ model: orderItem, as: 'orderItems' }]
            });
            
            return orders.map(o => {
                const data = o.toJSON ? o.toJSON() : o;
                const statusInfo = statusMap[data.status] || { text: data.status, color: 'default' };
                
                const items = (data.orderItems || []).map(item => ({
                    id: item.productId,
                    name: item.productName,
                    price: parseFloat(item.price),
                    quantity: item.quantity,
                    image: item.productImage
                }));

                return {
                    ...data,
                    totalAmount: parseFloat(data.totalAmount),
                    statusText: statusInfo.text,
                    statusColor: statusInfo.color,
                    items: items
                };
            });
        } catch (error) {
            console.error(`Error fetching orders for user ${userId}:`, error);
            return [];
        }
    }

    // 批量操作
    this.batchUpdateStatus = async function (userIds, isactive, operatorId) {
        const count = await user.update({ isactive: !!isactive }, { where: { id: { [Op.in]: userIds } } });
        for (const uid of userIds) {
            await this.logMemberAction(uid, 'status_change', '', isactive ? '启用' : '禁用', operatorId, '批量修改状态');
        }
        return count;
    }

    this.batchUpdateLevel = async function (userIds, level, operatorId) {
        const count = await user.update({ level, levelUpdatedAt: new Date() }, { where: { id: { [Op.in]: userIds } } });
        for (const uid of userIds) {
            await this.logMemberAction(uid, 'level_change', '', String(level), operatorId, '批量修改等级');
        }
        return count;
    }

    // 获取积分流水
    this.getPointsLog = async function (userId, page = 1, pageSize = 20) {
        const offset = (page - 1) * pageSize;
        const { count, rows } = await PointsLog.findAndCountAll({
            where: { userId },
            order: [['created_at', 'DESC']],
            offset, limit: pageSize
        });
        return { count, rows: rows.map(r => r.toJSON()) };
    }

    // 获取操作日志
    this.getMemberLog = async function (userId, page = 1, pageSize = 20) {
        const offset = (page - 1) * pageSize;
        const { count, rows } = await MemberLog.findAndCountAll({
            where: { userId },
            order: [['created_at', 'DESC']],
            offset, limit: pageSize
        });
        return { count, rows: rows.map(r => r.toJSON()) };
    }
}

module.exports = new userdal();