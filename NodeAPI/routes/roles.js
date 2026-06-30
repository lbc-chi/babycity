const express = require('express');
const router = express.Router();
const { role, permission, rolePermission, sequelize } = require('../models');
const responseHelper = require('../utils/responseHelper');
const { authenticateToken, requirePermission } = require('../middlewares/auth');

// 获取角色列表
router.get('/', authenticateToken, requirePermission('role:view'), async function (req, res, next) {
    try {
        const { page = 1, pageSize = 10, keyword = '', dataScope = '' } = req.query;
        
        // 构建查询条件
        const whereClause = {};
        if (keyword) {
            whereClause[sequelize.Op.or] = [
                { name: { [sequelize.Op.like]: `%${keyword}%` } },
                { description: { [sequelize.Op.like]: `%${keyword}%` } }
            ];
        }
        
        if (dataScope) {
            whereClause.dataScope = dataScope;
        }

        // 分页查询
        const offset = (page - 1) * pageSize;
        const { count, rows } = await role.findAndCountAll({
            where: whereClause,
            limit: parseInt(pageSize),
            offset: offset,
            order: [['createdAt', 'DESC']],
            include: [
                {
                    model: permission,
                    as: 'permissions',
                    attributes: ['id', 'name', 'description', 'module'],
                    through: { attributes: [] }
                }
            ]
        });

        responseHelper.success(res, {
            list: rows,
            total: count,
            page: parseInt(page),
            pageSize: parseInt(pageSize),
            totalPages: Math.ceil(count / pageSize)
        }, "获取角色列表成功");
    } catch (error) {
        console.error('[Role] Get list error:', error);
        responseHelper.error(res, "获取角色列表失败: " + error.message);
    }
});

// 获取角色详情
router.get('/:id', authenticateToken, requirePermission('role:view'), async function (req, res, next) {
    try {
        const roleId = req.params.id;
        const roleDetail = await role.findByPk(roleId, {
            include: [
                {
                    model: permission,
                    as: 'permissions',
                    attributes: ['id', 'name', 'description', 'module'],
                    through: { attributes: [] }
                }
            ]
        });

        if (!roleDetail) {
            return responseHelper.error(res, "角色不存在", 404);
        }

        responseHelper.success(res, roleDetail, "获取角色详情成功");
    } catch (error) {
        console.error('[Role] Get detail error:', error);
        responseHelper.error(res, "获取角色详情失败: " + error.message);
    }
});

// 创建角色
router.post('/', authenticateToken, requirePermission('role:create'), async function (req, res, next) {
    try {
        const { name, description, dataScope, permissionIds = [] } = req.body;
        
        if (!name) {
            return responseHelper.error(res, "角色名称不能为空");
        }

        // 检查角色名是否已存在
        const existingRole = await role.findOne({ where: { name } });
        if (existingRole) {
            return responseHelper.error(res, "角色名称已存在");
        }

        const transaction = await sequelize.transaction();
        
        try {
            // 创建角色
            const newRole = await role.create({
                name,
                description,
                dataScope: dataScope || 'all'
            }, { transaction });

            // 分配权限
            if (permissionIds.length > 0) {
                const rolePermissionData = permissionIds.map(permissionId => ({
                    roleId: newRole.id,
                    permissionId
                }));
                await rolePermission.bulkCreate(rolePermissionData, { transaction });
            }

            await transaction.commit();

            // 返回完整的角色信息（包含权限）
            const roleWithPermissions = await role.findByPk(newRole.id, {
                include: [
                    {
                        model: permission,
                        as: 'permissions',
                        attributes: ['id', 'name', 'description', 'module'],
                        through: { attributes: [] }
                    }
                ]
            });

            responseHelper.success(res, roleWithPermissions, "创建角色成功");
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    } catch (error) {
        console.error('[Role] Create error:', error);
        responseHelper.error(res, "创建角色失败: " + error.message);
    }
});

// 更新角色
router.put('/:id', authenticateToken, requirePermission('role:edit'), async function (req, res, next) {
    try {
        const roleId = req.params.id;
        const { name, description, dataScope, permissionIds = [] } = req.body;
        
        const existingRole = await role.findByPk(roleId);
        if (!existingRole) {
            return responseHelper.error(res, "角色不存在", 404);
        }

        // 检查角色名是否重复（排除自己）
        if (name && name !== existingRole.name) {
            const duplicateRole = await role.findOne({ 
                where: { 
                    name,
                    id: { [sequelize.Op.ne]: roleId }
                } 
            });
            if (duplicateRole) {
                return responseHelper.error(res, "角色名称已存在");
            }
        }

        const transaction = await sequelize.transaction();
        
        try {
            // 更新角色信息
            await existingRole.update({
                name: name || existingRole.name,
                description: description || existingRole.description,
                dataScope: dataScope || existingRole.dataScope
            }, { transaction });

            // 更新权限：先删除所有现有权限，再添加新权限
            await rolePermission.destroy({
                where: { roleId },
                transaction
            });

            if (permissionIds.length > 0) {
                const rolePermissionData = permissionIds.map(permissionId => ({
                    roleId,
                    permissionId
                }));
                await rolePermission.bulkCreate(rolePermissionData, { transaction });
            }

            await transaction.commit();

            // 返回更新后的角色信息
            const updatedRole = await role.findByPk(roleId, {
                include: [
                    {
                        model: permission,
                        as: 'permissions',
                        attributes: ['id', 'name', 'description', 'module'],
                        through: { attributes: [] }
                    }
                ]
            });

            responseHelper.success(res, updatedRole, "更新角色成功");
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    } catch (error) {
        console.error('[Role] Update error:', error);
        responseHelper.error(res, "更新角色失败: " + error.message);
    }
});

// 删除角色
router.delete('/:id', authenticateToken, requirePermission('role:delete'), async function (req, res, next) {
    try {
        const roleId = req.params.id;
        
        const existingRole = await role.findByPk(roleId);
        if (!existingRole) {
            return responseHelper.error(res, "角色不存在", 404);
        }

        // 检查是否有管理员使用此角色（这里需要根据实际情况实现）
        // 如果角色正在被使用，不允许删除

        const transaction = await sequelize.transaction();
        
        try {
            // 先删除角色权限关联
            await rolePermission.destroy({
                where: { roleId },
                transaction
            });

            // 删除角色
            await existingRole.destroy({ transaction });

            await transaction.commit();

            responseHelper.success(res, {}, "删除角色成功");
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    } catch (error) {
        console.error('[Role] Delete error:', error);
        responseHelper.error(res, "删除角色失败: " + error.message);
    }
});

// 获取所有权限列表（用于角色分配权限时选择）
router.get('/permissions/all', authenticateToken, requirePermission('role:view'), async function (req, res, next) {
    try {
        const permissions = await permission.findAll({
            attributes: ['id', 'name', 'description', 'module'],
            order: [['module', 'ASC'], ['name', 'ASC']]
        });

        // 按模块分组
        const groupedPermissions = permissions.reduce((acc, perm) => {
            if (!acc[perm.module]) {
                acc[perm.module] = [];
            }
            acc[perm.module].push(perm);
            return acc;
        }, {});

        responseHelper.success(res, groupedPermissions, "获取权限列表成功");
    } catch (error) {
        console.error('[Role] Get permissions error:', error);
        responseHelper.error(res, "获取权限列表失败: " + error.message);
    }
});

// 获取权限列表（前端getPermissions方法调用）
router.get('/permissions', authenticateToken, async function (req, res, next) {
    try {
        const permissions = await permission.findAll({
            attributes: ['id', 'name', 'description', 'module'],
            order: [['module', 'ASC'], ['name', 'ASC']]
        });

        responseHelper.success(res, permissions, "获取权限列表成功");
    } catch (error) {
        console.error('[Role] Get permissions error:', error);
        responseHelper.error(res, "获取权限列表失败: " + error.message);
    }
});

// 获取角色权限（前端getRolePermissions方法调用）
router.get('/:id/permissions', authenticateToken, requirePermission('role:view'), async function (req, res, next) {
    try {
        const roleId = req.params.id;
        
        const roleWithPermissions = await role.findByPk(roleId, {
            include: [
                {
                    model: permission,
                    as: 'permissions',
                    attributes: ['id', 'name', 'description', 'module'],
                    through: { attributes: [] }
                }
            ]
        });

        if (!roleWithPermissions) {
            return responseHelper.error(res, "角色不存在", 404);
        }

        responseHelper.success(res, roleWithPermissions.permissions, "获取角色权限成功");
    } catch (error) {
        console.error('[Role] Get role permissions error:', error);
        responseHelper.error(res, "获取角色权限失败: " + error.message);
    }
});

// 分配权限（前端assignPermissions方法调用）
router.post('/assign-permissions', authenticateToken, requirePermission('role:assign'), async function (req, res, next) {
    try {
        const { roleId, permissionIds = [] } = req.body;
        
        if (!roleId) {
            return responseHelper.error(res, "角色ID不能为空");
        }

        const existingRole = await role.findByPk(roleId);
        if (!existingRole) {
            return responseHelper.error(res, "角色不存在", 404);
        }

        const transaction = await sequelize.transaction();
        
        try {
            // 先删除所有现有权限，再添加新权限
            await rolePermission.destroy({
                where: { roleId },
                transaction
            });

            if (permissionIds.length > 0) {
                const rolePermissionData = permissionIds.map(permissionId => ({
                    roleId,
                    permissionId
                }));
                await rolePermission.bulkCreate(rolePermissionData, { transaction });
            }

            await transaction.commit();

            responseHelper.success(res, {}, "权限分配成功");
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    } catch (error) {
        console.error('[Role] Assign permissions error:', error);
        responseHelper.error(res, "权限分配失败: " + error.message);
    }
});

// 为用户分配角色（前端assignUserRoles方法调用）
router.post('/assign-user', authenticateToken, requirePermission('admin:assign'), async function (req, res, next) {
    try {
        const { userId, roleIds = [] } = req.body;
        
        if (!userId) {
            return responseHelper.error(res, "用户ID不能为空");
        }

        const { admin, adminRole } = require('../models');
        
        // 检查用户是否存在
        const existingAdmin = await admin.findByPk(userId);
        if (!existingAdmin) {
            return responseHelper.error(res, "用户不存在", 404);
        }

        const transaction = await sequelize.transaction();
        
        try {
            // 先删除用户所有现有角色，再添加新角色
            await adminRole.destroy({
                where: { adminId: userId },
                transaction
            });

            if (roleIds.length > 0) {
                const adminRoleData = roleIds.map(roleId => ({
                    adminId: userId,
                    roleId
                }));
                await adminRole.bulkCreate(adminRoleData, { transaction });
            }

            await transaction.commit();

            responseHelper.success(res, {}, "角色分配成功");
        } catch (error) {
            await transaction.rollback();
            throw error;
        }
    } catch (error) {
        console.error('[Role] Assign user roles error:', error);
        responseHelper.error(res, "角色分配失败: " + error.message);
    }
});

module.exports = router;