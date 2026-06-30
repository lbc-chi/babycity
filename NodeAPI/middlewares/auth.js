const jwt = require('jsonwebtoken');
const { admin, user } = require('../models');
const { hasPermission, getUserDataScope } = require('../utils/rbacInitializer');
const tokenBlacklist = require('../services/tokenBlacklistService');

if (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'your-secret-key') {
    console.error('[Auth] 警告: JWT_SECRET 未配置或使用默认值，存在安全风险！');
}

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

// JWT认证中间件
const authenticateToken = async (req, res, next) => {
    try {
        const authHeader = req.headers['authorization'];
        const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN
        
        if (!token) {
            return res.status(401).json({ 
                code: 401, 
                message: '访问令牌不存在',
                data: {} 
            });
        }

        // 检查Token是否已被注销（黑名单）
        if (tokenBlacklist.isBlacklisted(token)) {
            console.log('[Auth] Token已被注销，拒绝访问');
            return res.status(401).json({
                code: 401,
                message: '登录已失效，请重新登录',
                data: {}
            });
        }

        const decoded = jwt.verify(token, JWT_SECRET);
        
        // 检查用户是否存在且有效
        let userExists;
        if (decoded.type === 'admin') {
            userExists = await admin.findByPk(decoded.id);
        } else {
            userExists = await user.findByPk(decoded.id);
        }
        
        if (!userExists) {
            return res.status(401).json({ 
                code: 401, 
                message: '用户不存在或已被删除',
                data: {} 
            });
        }

        req.user = decoded; // 将用户信息添加到请求对象中
        next();
        
    } catch (error) {
        if (error.name === 'TokenExpiredError') {
            return res.status(401).json({ 
                code: 401, 
                message: '访问令牌已过期',
                data: {} 
            });
        }
        if (error.name === 'JsonWebTokenError') {
            return res.status(401).json({ 
                code: 401, 
                message: '无效的访问令牌',
                data: {} 
            });
        }
        
        console.error('[Auth] 认证错误:', error);
        return res.status(500).json({ 
            code: 500, 
            message: '服务器内部错误',
            data: {} 
        });
    }
};

// 权限验证中间件
const requirePermission = (permissionName) => {
    return async (req, res, next) => {
        try {
            if (!req.user) {
                return res.status(401).json({ 
                    code: 401, 
                    message: '请先登录',
                    data: {} 
                });
            }

            // 超级管理员拥有所有权限
            if (req.user.roles && req.user.roles.includes('superadmin')) {
                return next();
            }

            try {
                const hasPerm = await hasPermission(req.user.id, permissionName);
                if (!hasPerm) {
                    return res.status(403).json({ 
                        code: 403, 
                        message: '没有权限执行此操作',
                        data: {} 
                    });
                }
            } catch (permError) {
                console.error('[Auth] 权限检查错误:', permError);
                return res.status(403).json({ 
                    code: 403, 
                    message: '权限检查失败，请联系管理员',
                    data: {} 
                });
            }

            next();
            
        } catch (error) {
            console.error('[Auth] 权限检查错误:', error);
            return res.status(500).json({ 
                code: 500, 
                message: '服务器内部错误',
                data: {} 
            });
        }
    };
};

// 角色验证中间件
const requireRole = (roleName) => {
    return async (req, res, next) => {
        try {
            if (!req.user) {
                return res.status(401).json({ 
                    code: 401, 
                    message: '请先登录',
                    data: {} 
                });
            }

            const userRoles = req.user.roles || [];
            if (!userRoles.includes(roleName)) {
                return res.status(403).json({ 
                    code: 403, 
                    message: '需要特定角色才能执行此操作',
                    data: {} 
                });
            }

            next();
            
        } catch (error) {
            console.error('[Auth] 角色检查错误:', error);
            return res.status(500).json({ 
                code: 500, 
                message: '服务器内部错误',
                data: {} 
            });
        }
    };
};

// 数据范围中间件（为商家用户添加数据过滤条件）
const dataScopeFilter = async (req, res, next) => {
    try {
        if (!req.user) {
            return next();
        }

        const dataScope = await getUserDataScope(req.user.id);
        
        // 根据数据范围类型设置不同的过滤条件
        switch (dataScope) {
            case 'self':
                req.dataScope = {
                    type: 'self',
                    adminId: req.user.id,
                    filter: {
                        createdBy: req.user.id
                    }
                };
                break;
            case 'custom':
                // 自定义数据范围，这里可以根据实际需求扩展
                req.dataScope = {
                    type: 'custom',
                    adminId: req.user.id,
                    filter: {}
                };
                break;
            case 'all':
            default:
                req.dataScope = {
                    type: 'all',
                    filter: {}
                };
                break;
        }

        next();
        
    } catch (error) {
        console.error('[Auth] 数据范围检查错误:', error);
        return res.status(500).json({ 
            code: 500, 
            message: '数据范围检查失败，请联系管理员',
            data: {} 
        });
    }
};

module.exports = {
    authenticateToken,
    requirePermission,
    requireRole,
    dataScopeFilter
};