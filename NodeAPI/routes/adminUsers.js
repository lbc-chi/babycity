const express = require('express');
const router = express.Router();
const userDal = require('../repositories/user.repository');
const { user, MemberLevel } = require('../models');
const authenticateToken = require('../middlewares/auth').authenticateToken;
const requirePermission = require('../middlewares/auth').requirePermission;
const responseHelper = require('../utils/responseHelper');
const { Op } = require('sequelize');

// 获取会员列表（支持筛选、排序、分页）
router.get('/', authenticateToken, requirePermission('member:view'), async function (req, res) {
    try {
        const { keyword, status, level, registerStartDate, registerEndDate, sortBy, sortOrder, page, pageSize } = req.query;
        const parsedPage = parseInt(page) || 1;
        const parsedPageSize = parseInt(pageSize) || 10;
        const result = await userDal.getUsersWithFilters({
            keyword, status, level, registerStartDate, registerEndDate,
            sortBy: sortBy || 'id', sortOrder: sortOrder || 'DESC',
            page: parsedPage, pageSize: parsedPageSize
        });
        responseHelper.success(res, {
            list: result.rows,
            total: result.count,
            page: parsedPage,
            pageSize: parsedPageSize
        }, "获取会员列表成功");
    } catch (error) {
        console.error('[AdminUsers] Error fetching users:', error);
        responseHelper.error(res, "获取会员列表失败: " + error.message);
    }
});

// 获取会员统计
router.get('/stats', authenticateToken, requirePermission('member:view'), async function (req, res) {
    try {
        const total = await user.count();
        const active = await user.count({ where: { isactive: true } });
        const disabled = await user.count({ where: { isactive: false } });
        const now = new Date();
        const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const monthAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        const newThisWeek = await user.count({ where: { createdAt: { [Op.gte]: weekAgo } } });
        const newThisMonth = await user.count({ where: { createdAt: { [Op.gte]: monthAgo } } });
        const allLevels = await MemberLevel.findAll({ order: [['levelId', 'ASC']] });
        const levelDistribution = {};
        for (const lv of allLevels) {
            const count = await user.count({ where: { level: lv.levelId } });
            levelDistribution[lv.levelId] = { name: lv.levelName, count };
        }
        // 总积分统计
        let totalPoints = 0, avgPoints = 0;
        const pointsResult = await user.findAll({ attributes: ['points'], where: { isactive: true } });
        if (pointsResult.length > 0) {
            totalPoints = pointsResult.reduce((sum, u) => sum + (u.points || 0), 0);
            avgPoints = Math.round(totalPoints / pointsResult.length);
        }
        responseHelper.success(res, {
            total, active, disabled, newThisWeek, newThisMonth,
            levelDistribution, totalPoints, avgPoints
        }, "获取会员统计成功");
    } catch (error) {
        console.error('[AdminUsers] Error fetching stats:', error);
        responseHelper.error(res, "获取会员统计失败: " + error.message);
    }
});

// 导出会员数据（CSV格式）
router.get('/export', authenticateToken, requirePermission('member:view'), async function (req, res) {
    try {
        const { keyword, status, level } = req.query;
        const filters = { keyword, status, level, page: 1, pageSize: 10000 };
        const result = await userDal.getUsersWithFilters(filters);
        
        const levelMap = {};
        const allLevels = await MemberLevel.findAll();
        allLevels.forEach(lv => { levelMap[lv.levelId] = lv.levelName; });

        const headers = ['ID', '用户名', '手机号', '邮箱', '会员等级', '积分', '状态', '注册时间'];
        const rows = result.rows.map(u => [
            u.id, u.username, u.phone || '', u.email || '',
            levelMap[u.level] || '普通会员', u.points || 0,
            u.isactive ? '启用' : '禁用',
            u.createdAt ? new Date(u.createdAt).toLocaleString('zh-CN') : ''
        ]);

        let csv = '\uFEFF' + headers.join(',') + '\n';
        for (const row of rows) {
            csv += row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',') + '\n';
        }

        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', `attachment; filename=members_${new Date().toISOString().slice(0,10)}.csv`);
        res.send(csv);
    } catch (error) {
        console.error('[AdminUsers] Error exporting users:', error);
        responseHelper.error(res, "导出会员数据失败: " + error.message);
    }
});

// 获取会员详情
router.get('/:id', authenticateToken, requirePermission('member:view'), async function (req, res) {
    try {
        const userData = await userDal.getUserById(req.params.id);
        if (userData) {
            responseHelper.success(res, userData, "获取会员详情成功");
        } else {
            responseHelper.error(res, "会员不存在");
        }
    } catch (error) {
        console.error(`[AdminUsers] Error fetching user ${req.params.id}:`, error);
        responseHelper.error(res, "获取会员详情失败: " + error.message);
    }
});

// 新增会员
router.post('/', authenticateToken, requirePermission('member:create'), async function (req, res) {
    try {
        const { username, password, phone, level, points, isactive } = req.body;
        if (!username || !password) {
            return responseHelper.error(res, "用户名和密码不能为空");
        }
        const existing = await user.findOne({ where: { username } });
        if (existing) {
            return responseHelper.error(res, "用户名已存在");
        }
        const newUser = await userDal.addUser({ username, password, phone, level: level || 0, points: points || 0, isactive: isactive !== false });
        await userDal.logMemberAction(newUser.id, 'profile_update', '', '新增会员', req.admin?.id || 0, '管理员后台创建');
        responseHelper.success(res, newUser, "新增会员成功");
    } catch (error) {
        console.error('[AdminUsers] Error creating user:', error);
        responseHelper.error(res, "新增会员失败: " + error.message);
    }
});

// 更新会员信息
router.put('/:id', authenticateToken, requirePermission('member:edit'), async function (req, res) {
    try {
        const userId = req.params.id;
        const existing = await user.findByPk(userId);
        if (!existing) return responseHelper.error(res, "会员不存在");
        const updateData = { ...req.body, id: userId, operatorId: req.admin?.id || 0 };
        delete updateData.password;
        if (req.body.password) {
            updateData.password = req.body.password;
        }
        await userDal.updateUser(updateData);
        const updated = await userDal.getUserById(userId);
        responseHelper.success(res, updated, "更新会员信息成功");
    } catch (error) {
        console.error(`[AdminUsers] Error updating user ${req.params.id}:`, error);
        responseHelper.error(res, "更新会员信息失败: " + error.message);
    }
});

// 启用/禁用会员
router.put('/:id/status', authenticateToken, requirePermission('member:edit'), async function (req, res) {
    try {
        const userId = req.params.id;
        const { isactive } = req.body;
        const foundUser = await user.findByPk(userId);
        if (!foundUser) return responseHelper.error(res, "会员不存在");
        await foundUser.update({ isactive: !!isactive });
        await userDal.logMemberAction(userId, 'status_change', foundUser.isactive ? '启用' : '禁用', isactive ? '启用' : '禁用', req.admin?.id || 0, '管理员修改状态');
        const updated = await userDal.getUserById(userId);
        responseHelper.success(res, updated, "更新会员状态成功");
    } catch (error) {
        console.error(`[AdminUsers] Error updating status for user ${req.params.id}:`, error);
        responseHelper.error(res, "更新会员状态失败: " + error.message);
    }
});

// 更新会员等级
router.put('/:id/level', authenticateToken, requirePermission('member:edit'), async function (req, res) {
    try {
        const userId = req.params.id;
        const { level } = req.body;
        if (level === undefined || level === null) {
            return responseHelper.error(res, "等级值不能为空");
        }
        const foundUser = await user.findByPk(userId);
        if (!foundUser) return responseHelper.error(res, "会员不存在");
        const oldLevel = foundUser.level;
        await foundUser.update({ level });
        await userDal.logMemberAction(userId, 'level_change', String(oldLevel), String(level), req.admin?.id || 0, '管理员手动修改等级');
        const updated = await userDal.getUserById(userId);
        responseHelper.success(res, updated, "更新会员等级成功");
    } catch (error) {
        console.error(`[AdminUsers] Error updating level for user ${req.params.id}:`, error);
        responseHelper.error(res, "更新会员等级失败: " + error.message);
    }
});

// ===== 积分管理 =====

// 会员积分变动（增减）
router.post('/:id/points', authenticateToken, requirePermission('member:edit'), async function (req, res) {
    try {
        const userId = req.params.id;
        const { amount, reason } = req.body;
        if (amount === undefined || amount === 0) {
            return responseHelper.error(res, "积分变动数量不能为空或0");
        }
        const foundUser = await user.findByPk(userId);
        if (!foundUser) return responseHelper.error(res, "会员不存在");
        const result = await userDal.logPointsChange(userId, parseInt(amount), reason || '管理员手动调整', req.admin?.id || 0);
        responseHelper.success(res, result, "积分变动成功");
    } catch (error) {
        console.error(`[AdminUsers] Error changing points for user ${req.params.id}:`, error);
        responseHelper.error(res, "积分变动失败: " + error.message);
    }
});

// 获取会员积分流水
router.get('/:id/points/log', authenticateToken, requirePermission('member:view'), async function (req, res) {
    try {
        const userId = req.params.id;
        const page = parseInt(req.query.page) || 1;
        const pageSize = parseInt(req.query.pageSize) || 20;
        const result = await userDal.getPointsLog(userId, page, pageSize);
        responseHelper.success(res, result, "获取积分流水成功");
    } catch (error) {
        console.error(`[AdminUsers] Error fetching points log for user ${req.params.id}:`, error);
        responseHelper.error(res, "获取积分流水失败: " + error.message);
    }
});

// ===== 操作日志 =====

// 获取会员操作日志
router.get('/:id/logs', authenticateToken, requirePermission('member:view'), async function (req, res) {
    try {
        const userId = req.params.id;
        const page = parseInt(req.query.page) || 1;
        const pageSize = parseInt(req.query.pageSize) || 20;
        const result = await userDal.getMemberLog(userId, page, pageSize);
        responseHelper.success(res, result, "获取操作日志成功");
    } catch (error) {
        console.error(`[AdminUsers] Error fetching member log for user ${req.params.id}:`, error);
        responseHelper.error(res, "获取操作日志失败: " + error.message);
    }
});

// ===== 批量操作 =====

// 批量启用/禁用
router.post('/batch/status', authenticateToken, requirePermission('member:edit'), async function (req, res) {
    try {
        const { userIds, isactive } = req.body;
        if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
            return responseHelper.error(res, "请选择要操作的会员");
        }
        const count = await userDal.batchUpdateStatus(userIds, !!isactive, req.admin?.id || 0);
        responseHelper.success(res, { affected: count }, `批量${isactive ? '启用' : '禁用'}成功，共 ${count} 条`);
    } catch (error) {
        responseHelper.error(res, "批量操作失败: " + error.message);
    }
});

// 批量设置等级
router.post('/batch/level', authenticateToken, requirePermission('member:edit'), async function (req, res) {
    try {
        const { userIds, level } = req.body;
        if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
            return responseHelper.error(res, "请选择要操作的会员");
        }
        if (level === undefined) {
            return responseHelper.error(res, "请选择要设置的等级");
        }
        const count = await userDal.batchUpdateLevel(userIds, parseInt(level), req.admin?.id || 0);
        responseHelper.success(res, { affected: count }, `批量设置等级成功，共 ${count} 条`);
    } catch (error) {
        responseHelper.error(res, "批量操作失败: " + error.message);
    }
});

// 获取会员订单
router.get('/:id/orders', authenticateToken, requirePermission('member:view'), async function (req, res) {
    try {
        const orders = await userDal.getUserOrders(req.params.id);
        responseHelper.success(res, orders, "获取会员订单成功");
    } catch (error) {
        console.error(`[AdminUsers] Error fetching orders for user ${req.params.id}:`, error);
        responseHelper.error(res, "获取会员订单失败: " + error.message);
    }
});

module.exports = router;