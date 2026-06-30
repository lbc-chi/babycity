const { admin, user, order, product, orderItem, sequelize, role } = require('../models');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { Op } = require('sequelize');
const { initializeRBAC, assignRoleToAdmin, getUserPermissions } = require('../utils/rbacInitializer');

// 从环境变量中读取JWT密钥
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key'; // fallback for development

function admindal() {
    const formatAdmin = async (a) => {
        if (!a) return null;
        const adminData = a.toJSON ? a.toJSON() : a;
        delete adminData.password;
        // 为了兼容前端，添加大写别名
        adminData.Username = adminData.username;
        
        // 获取用户的权限列表
        if (adminData.id) {
            adminData.permissions = await getUserPermissions(adminData.id);
            
            // 获取用户角色信息
            const adminWithRoles = await admin.findByPk(adminData.id, {
                include: [{
                    model: role,
                    as: 'roles',
                    attributes: ['id', 'name', 'description', 'dataScope']
                }]
            });
            
            if (adminWithRoles && adminWithRoles.roles) {
                adminData.roles = adminWithRoles.roles.map(r => ({
                    id: r.id,
                    name: r.name,
                    description: r.description,
                    dataScope: r.dataScope
                }));
            }
        }
        
        return adminData;
    };

    // 获取仪表盘统计数据
    this.getDashboardStats = async function () {
        try {
            // 1. 销售额 (只计算已完成订单的总金额)
            const totalSales = await order.sum('totalAmount', {
                where: { status: 'completed' }
            }) || 0;

            // 2. 订单总数
            const totalOrders = await order.count();

            // 3. 总库存 (所有商品的库存之和)
            const totalStock = await product.sum('stock') || 0;

            // 4. 用户总数 (仅 tb_user 表中的记录数，不包含管理员)
            const totalUsers = await user.count();

            // 5. 热门商品 (按销量排序)
            const hotProducts = await this.getHotProducts();

            // 6. 销售额趋势 (最近7天)
            const salesTrend = await this.getSalesTrend();

            return {
                totalSales: parseFloat(totalSales.toFixed(2)),
                totalOrders,
                totalStock,
                totalUsers,
                hotProducts,
                salesTrend
            };
        } catch (error) {
            console.error('[AdminDAL] Dashboard stats error:', error);
            throw error;
        }
    };

    // 获取销售额趋势 (最近7天)
    this.getSalesTrend = async function () {
        try {
            console.log('[AdminDAL] Fetching sales trend...');
            
            // 直接执行SQL查询获取最近7天的销售额趋势
            const salesTrendData = await sequelize.query(
                `SELECT 
                    DATE(created_at) as date, 
                    SUM(total_amount) as sales 
                 FROM tb_order 
                 WHERE status = 'completed' 
                 AND created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY) 
                 GROUP BY DATE(created_at) 
                 ORDER BY date ASC`,
                {
                    type: sequelize.QueryTypes.SELECT
                }
            );
            
            console.log('[AdminDAL] Sales trend data:', salesTrendData);

            // 生成最近7天的日期数组
            const last7Days = [];
            for (let i = 6; i >= 0; i--) {
                const date = new Date();
                date.setDate(date.getDate() - i);
                last7Days.push(date.toISOString().split('T')[0]);
            }

            // 填充每天的销售额数据
            const trend = last7Days.map(date => {
                const dayData = salesTrendData.find(item => item.date === date);
                const salesValue = dayData?.sales || 0;
                return {
                    date,
                    sales: parseFloat(parseFloat(salesValue).toFixed(2))
                };
            });

            return trend;
        } catch (error) {
            console.error('[AdminDAL] Sales trend error:', error);
            return [];
        }
    };

    // 获取热门商品 (按销量排序)
    this.getHotProducts = async function (limit = 5) {
        try {
            console.log('[AdminDAL] Fetching hot products...');
            
            // 直接执行SQL查询来调试
            const hotProductsData = await sequelize.query(
                `SELECT product_id as productId, tb_order_item.product_name as productName, SUM(quantity) as sales 
                 FROM tb_order_item 
                 JOIN tb_order ON tb_order_item.order_id = tb_order.id 
                 WHERE tb_order.status = 'completed' 
                 GROUP BY product_id, tb_order_item.product_name 
                 ORDER BY sales DESC 
                 LIMIT ?`,
                {
                    replacements: [limit],
                    type: sequelize.QueryTypes.SELECT
                }
            );
            
            console.log('[AdminDAL] Hot products data:', hotProductsData);

            // 格式化返回数据
            return hotProductsData.map(item => ({
                id: item.productId,
                name: item.productName,
                sales: parseInt(item.sales) || 0
            }));
        } catch (error) {
            console.error('[AdminDAL] Hot products error:', error);
            return [];
        }
    };

    // 管理员登录
    this.login = async function (username, password) {
        const foundAdmin = await admin.findOne({ where: { username } });
        if (!foundAdmin) return null;

        const isValid = await bcrypt.compare(password, foundAdmin.password);
        if (!isValid) return null;

        // 更新最后登录时间
        await foundAdmin.update({ lastLoginAt: new Date() });

        const adminData = await formatAdmin(foundAdmin);
        // 生成token（包含权限信息）
        const token = jwt.sign(
            { 
                id: adminData.id, 
                username: adminData.username, 
                roles: adminData.roles ? adminData.roles.map(r => r.name) : [],
                permissions: adminData.permissions || [],
                type: 'admin' 
            },
            JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
        );
        adminData.token = token;

        return adminData;
    };

    // 修改管理员密码
    this.updatePassword = async function (id, oldPassword, newPassword) {
        const foundAdmin = await admin.findOne({ where: { id } });
        if (!foundAdmin) return { success: false, message: '管理员不存在' };

        const isValid = await bcrypt.compare(oldPassword, foundAdmin.password);
        if (!isValid) return { success: false, message: '原密码错误' };

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await foundAdmin.update({ password: hashedPassword });
        return { success: true, message: '密码修改成功' };
    };

    // 注册管理员
    this.addAdmin = async function (model) {
        // 检查用户名是否已存在
        const existingAdmin = await admin.findOne({ where: { username: model.username } });
        if (existingAdmin) {
            throw new Error('用户名已存在');
        }
        
        // 提取模型中定义的字段
        const adminData = {
            username: model.username,
            password: model.password,
            email: model.email,
            phone: model.phone,
            avatar: model.avatar
        };
        
        if (adminData.password) {
            adminData.password = await bcrypt.hash(adminData.password, 10);
        }
        
        const newAdmin = await admin.create(adminData);
        
        // 自动分配默认角色（如果没有指定角色，默认为merchant）
        const defaultRole = model.role || 'merchant';
        await assignRoleToAdmin(newAdmin.id, defaultRole);
        
        return newAdmin;
    };

    // 根据ID获取管理员
    this.getAdminById = async function (id) {
        const foundAdmin = await admin.findOne({ where: { id } });
        return formatAdmin(foundAdmin);
    };

    // 更新管理员信息
    this.updateAdmin = async function (id, updates) {
        if (updates.password) {
            updates.password = await bcrypt.hash(updates.password, 10);
        }
        // 允许更新avatar字段
        return await admin.update(updates, { where: { id } });
    };

    // 初始化超级管理员（如果不存在）
    this.initSuperAdmin = async function () {
        const count = await admin.count();
        if (count === 0) {
            const hashedPassword = await bcrypt.hash('admin123', 10);
            const superAdmin = await admin.create({
                username: 'admin',
                password: hashedPassword
            });
            
            // 初始化RBAC系统并分配admin角色
            await initializeRBAC();
            await assignRoleToAdmin(superAdmin.id, 'admin');
            
            console.log('[Admin] Default superadmin created: admin / admin123');
        } else {
            // 确保RBAC系统已初始化
            await initializeRBAC();
        }
    };

    // 获取订单状态分布
    this.getOrderStatusDistribution = async function () {
        try {
            const statusDistribution = await order.findAll({
                attributes: [
                    'status',
                    [sequelize.fn('COUNT', sequelize.col('id')), 'count']
                ],
                group: ['status'],
                raw: true
            });

            // 状态映射，使状态更友好
            const statusMap = {
                'pending_payment': '待支付',
                'paid': '已支付',
                'shipping': '配送中',
                'delivered': '已送达',
                'completed': '已完成',
                'cancelled': '已取消'
            };

            return statusDistribution.map(item => ({
                status: statusMap[item.status] || item.status,
                count: parseInt(item.count)
            }));
        } catch (error) {
            console.error('[AdminDAL] Order status distribution error:', error);
            return [];
        }
    };

    // 获取商品分类销售占比
    this.getCategorySalesDistribution = async function () {
        try {
            // 直接执行SQL查询
            const categorySales = await sequelize.query(
                `SELECT 
                    pt.name as categoryName, 
                    SUM(oi.quantity * oi.price) as sales 
                 FROM tb_order_item oi
                 JOIN tb_order o ON oi.order_id = o.id
                 JOIN tb_product p ON oi.product_id = p.id
                 JOIN tb_protype pt ON p.protype_id = pt.id
                 WHERE o.status = 'completed'
                 GROUP BY pt.id, pt.name
                 ORDER BY sales DESC`,
                {
                    type: sequelize.QueryTypes.SELECT
                }
            );

            return categorySales.map(item => ({
                categoryName: item.categoryName,
                sales: parseFloat(item.sales.toFixed(2))
            }));
        } catch (error) {
            console.error('[AdminDAL] Category sales distribution error:', error);
            return [];
        }
    };



    // 获取管理员用户列表
    this.getAdmins = async function (params = {}) {
        try {
            const { page = 1, pageSize = 10, keyword = '' } = params;
            
            const where = {};
            if (keyword) {
                where.username = {
                    [Op.like]: `%${keyword}%`
                };
            }
            
            const result = await admin.findAndCountAll({
                where,
                include: [{
                    model: role,
                    as: 'roles',
                    attributes: ['id', 'name', 'description']
                }],
                limit: parseInt(pageSize),
                offset: (parseInt(page) - 1) * parseInt(pageSize),
                order: [['id', 'DESC']]
            });
            
            const admins = await Promise.all(result.rows.map(async (a) => {
                return await formatAdmin(a);
            }));
            
            return {
                rows: admins,
                count: result.count
            };
        } catch (error) {
            console.error('[AdminDAL] Get admins error:', error);
            throw error;
        }
    };

}

module.exports = new admindal();
