const express = require('express');
const router = express.Router();
const adminDal = require('../repositories/admin.repository');
const responseHelper = require('../utils/responseHelper');
const { admin } = require('../models');
const { authenticateToken } = require('../middlewares/auth');
const { rateLimit } = require('../middlewares/rate-limit');

// 管理员登录限流：每IP每分钟最多10次
const adminLoginRateLimit = rateLimit({ windowMs: 60 * 1000, max: 10, keyPrefix: 'admin_login' });

// 获取仪表盘统计数据
router.get('/dashboard-stats', authenticateToken, async function (req, res, next) {
    try {
        const stats = await adminDal.getDashboardStats();
        responseHelper.success(res, stats, "获取仪表盘统计成功");
    } catch (error) {
        console.error('[Admin] Get dashboard stats error:', error);
        responseHelper.error(res, "获取统计失败: " + error.message);
    }
});

// 管理员登录
router.post('/login', adminLoginRateLimit, async function (req, res, next) {
    try {
        const { username, password } = req.body;
        if (!username || !password) {
            return responseHelper.error(res, "用户名或密码不能为空");
        }

        const result = await adminDal.login(username, password);
        if (result) {
            responseHelper.success(res, result, "登录成功");
        } else {
            responseHelper.error(res, "用户名或密码错误", 401);
        }
    } catch (error) {
        console.error('[Admin] Login error:', error);
        responseHelper.error(res, "登录失败: " + error.message);
    }
});

// 修改密码（需认证）
router.put('/password', authenticateToken, async function (req, res, next) {
    try {
        const { id, oldPassword, newPassword } = req.body;
        if (!id || !oldPassword || !newPassword) {
            return responseHelper.error(res, "参数不完整");
        }

        const result = await adminDal.updatePassword(id, oldPassword, newPassword);
        if (result.success) {
            responseHelper.success(res, {}, result.message);
        } else {
            responseHelper.error(res, result.message);
        }
    } catch (error) {
        console.error('[Admin] Update password error:', error);
        responseHelper.error(res, "操作失败: " + error.message);
    }
});

// 获取用户列表（需认证）
router.get('/users', authenticateToken, async function (req, res, next) {
    try {
        const { keyword, page = 1, pageSize = 10 } = req.query;
        
        const result = await adminDal.getAdmins({
            keyword,
            page,
            pageSize
        });
        
        responseHelper.paginate(res, result.rows, result.count, page, pageSize, "获取管理员用户列表成功");
    } catch (error) {
        console.error('[Admin] Error fetching admin users:', error);
        responseHelper.error(res, "获取管理员用户列表失败: " + error.message);
    }
});

// 创建管理员（需认证）
router.post('/users', authenticateToken, async function (req, res, next) {
    try {
        const { username, password, email, role = 'merchant' } = req.body;
        if (!username || !password) {
            return responseHelper.error(res, "用户名或密码不能为空");
        }
        
        const newAdmin = await adminDal.addAdmin({
            username,
            password,
            email,
            role
        });
        
        responseHelper.success(res, newAdmin, "创建管理员用户成功");
    } catch (error) {
        console.error('[Admin] Create admin error:', error);
        responseHelper.error(res, "创建管理员用户失败: " + error.message);
    }
});

// 更新管理员用户
router.put('/:id', authenticateToken, async function (req, res, next) {
    try {
        const id = Number(req.params.id);
        if (isNaN(id) || id <= 0) {
            return responseHelper.error(res, "id 不合法");
        }
        
        const { password, email } = req.body;
        const updates = {};
        
        if (email) updates.email = email;
        if (password) updates.password = password;
        
        const result = await adminDal.updateAdmin(id, updates);
        
        responseHelper.success(res, result, "更新管理员用户成功");
    } catch (error) {
        console.error('[Admin] Update admin error:', error);
        responseHelper.error(res, "更新管理员用户失败: " + error.message);
    }
});

// 删除管理员用户
router.delete('/:id', authenticateToken, async function (req, res, next) {
    try {
        const id = Number(req.params.id);
        if (isNaN(id) || id <= 0) {
            return responseHelper.error(res, "id 不合法");
        }
        
        // 不允许删除超级管理员
        const adminInfo = await adminDal.getAdminById(id);
        if (adminInfo && adminInfo.username === 'admin') {
            return responseHelper.error(res, "超级管理员账号不能删除");
        }
        
        // 使用Sequelize直接删除，避免admin模型未定义的问题
        const { sequelize } = require('../models');
        const result = await sequelize.query(
            'DELETE FROM tb_admin WHERE id = ?',
            { replacements: [id], type: sequelize.QueryTypes.DELETE }
        );
        
        responseHelper.success(res, result, "删除管理员用户成功");
    } catch (error) {
        console.error('[Admin] Delete admin error:', error);
        responseHelper.error(res, "删除管理员用户失败: " + error.message);
    }
});

module.exports = router;
