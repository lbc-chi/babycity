const { admin, role, permission, rolePermission, adminRole } = require('../models');

// 默认权限配置
const DEFAULT_PERMISSIONS = [
    // 系统设置权限
    { name: 'system:settings:view', description: '查看系统设置', module: 'system' },
    { name: 'system:settings:edit', description: '编辑系统设置', module: 'system' },
    { name: 'system:backup:create', description: '创建数据库备份', module: 'system' },
    { name: 'system:backup:restore', description: '恢复数据库备份', module: 'system' },
    
    // 角色管理权限
    { name: 'role:view', description: '查看角色列表', module: 'system' },
    { name: 'role:create', description: '创建角色', module: 'system' },
    { name: 'role:edit', description: '编辑角色', module: 'system' },
    { name: 'role:delete', description: '删除角色', module: 'system' },
    { name: 'role:assign', description: '分配角色', module: 'system' },
    
    // 用户管理权限
    { name: 'admin:view', description: '查看用户列表', module: 'system' },
    { name: 'admin:create', description: '创建用户', module: 'system' },
    { name: 'admin:edit', description: '编辑用户', module: 'system' },
    { name: 'admin:delete', description: '删除用户', module: 'system' },
    { name: 'admin:assign', description: '分配角色', module: 'system' },
    
    // 会员管理权限
    { name: 'member:view', description: '查看会员列表', module: 'member' },
    { name: 'member:create', description: '创建会员', module: 'member' },
    { name: 'member:edit', description: '编辑会员', module: 'member' },
    { name: 'member:delete', description: '删除会员', module: 'member' },
    { name: 'member:status:toggle', description: '启用/禁用会员', module: 'member' },
    
    // 商品管理权限
    { name: 'product:view', description: '查看商品列表', module: 'product' },
    { name: 'product:create', description: '创建商品', module: 'product' },
    { name: 'product:edit', description: '编辑商品', module: 'product' },
    { name: 'product:delete', description: '删除商品', module: 'product' },
    { name: 'product:status:toggle', description: '上架/下架商品', module: 'product' },
    
    // 订单管理权限
    { name: 'order:view', description: '查看订单列表', module: 'order' },
    { name: 'order:detail', description: '查看订单详情', module: 'order' },
    { name: 'order:status:update', description: '更新订单状态', module: 'order' },
    { name: 'order:refund:process', description: '处理退款申请', module: 'order' },
    
    // 分类管理权限
    { name: 'category:view', description: '查看分类列表', module: 'category' },
    { name: 'category:create', description: '创建分类', module: 'category' },
    { name: 'category:edit', description: '编辑分类', module: 'category' },
    { name: 'category:delete', description: '删除分类', module: 'category' },
    
    // 数据统计权限
    { name: 'dashboard:view', description: '查看仪表盘', module: 'dashboard' },
    { name: 'report:view', description: '查看报表', module: 'dashboard' },
    
    // AI助手权限
    { name: 'ai:assistant:use', description: '使用AI助手', module: 'ai' },
    
    // 内容管理权限
    { name: 'content:view', description: '查看内容', module: 'content' },
    { name: 'content:create', description: '创建内容', module: 'content' },
    { name: 'content:edit', description: '编辑内容', module: 'content' },
    { name: 'content:delete', description: '删除内容', module: 'content' },
    { name: 'content:category:view', description: '查看内容分类', module: 'content' },
    { name: 'content:category:create', description: '创建内容分类', module: 'content' },
    { name: 'content:category:edit', description: '编辑内容分类', module: 'content' },
    { name: 'content:category:delete', description: '删除内容分类', module: 'content' },
    
    // 评论管理权限
    { name: 'comment:view', description: '查看评论', module: 'comment' },
    { name: 'comment:update', description: '更新评论状态', module: 'comment' },
    { name: 'comment:delete', description: '删除评论', module: 'comment' }
];

// 默认角色配置
const DEFAULT_ROLES = [
    {
        name: 'admin',
        description: '系统管理员',
        dataScope: 'all',
        permissions: [
            'system:settings:view', 'system:settings:edit', 'system:backup:create', 'system:backup:restore',
            'role:view', 'role:create', 'role:edit', 'role:delete', 'role:assign',
            'admin:view', 'admin:create', 'admin:edit', 'admin:delete', 'admin:assign',
            'member:view', 'member:create', 'member:edit', 'member:delete', 'member:status:toggle',
            'product:view', 'product:create', 'product:edit', 'product:delete', 'product:status:toggle',
            'order:view', 'order:detail', 'order:status:update', 'order:refund:process',
            'category:view', 'category:create', 'category:edit', 'category:delete',
            'dashboard:view', 'report:view',
            'ai:assistant:use',
            'content:view', 'content:create', 'content:edit', 'content:delete',
            'content:category:view', 'content:category:create', 'content:category:edit', 'content:category:delete',
            'comment:view', 'comment:update', 'comment:delete'
        ]
    },
    {
        name: 'merchant',
        description: '商家用户',
        dataScope: 'self',
        permissions: [
            'product:view', 'product:create', 'product:edit', 'product:delete', 'product:status:toggle',
            'order:view', 'order:detail', 'order:status:update', 'order:refund:process',
            'dashboard:view'
        ]
    }
];

async function initializeRBAC() {
    try {
        console.log('[RBAC] 开始初始化权限系统...');
        
        // 创建默认权限
        const permissionMap = new Map();
        for (const permData of DEFAULT_PERMISSIONS) {
            const [permissionInstance, created] = await permission.findOrCreate({
                where: { name: permData.name },
                defaults: permData
            });
            permissionMap.set(permData.name, permissionInstance);
            if (created) {
                console.log(`[RBAC] 创建权限: ${permData.name}`);
            }
        }
        
        // 创建默认角色并分配权限
        for (const roleData of DEFAULT_ROLES) {
            const [roleInstance, created] = await role.findOrCreate({
                where: { name: roleData.name },
                defaults: {
                    name: roleData.name,
                    description: roleData.description,
                    dataScope: roleData.dataScope
                }
            });
            
            if (created) {
                console.log(`[RBAC] 创建角色: ${roleData.name}`);
            }
            
            // 分配权限给角色
            for (const permName of roleData.permissions) {
                const permInstance = permissionMap.get(permName);
                if (permInstance) {
                    await rolePermission.findOrCreate({
                        where: {
                            roleId: roleInstance.id,
                            permissionId: permInstance.id
                        }
                    });
                }
            }
            console.log(`[RBAC] 为角色 ${roleData.name} 分配了 ${roleData.permissions.length} 个权限`);
        }
        
        console.log('[RBAC] 权限系统初始化完成');
        
        // 为默认管理员账户分配管理员角色
        try {
            const defaultAdmin = await admin.findOne({ where: { username: 'admin' } });
            if (defaultAdmin) {
                await assignRoleToAdmin(defaultAdmin.id, 'admin');
                console.log('[RBAC] 已为默认管理员分配admin角色');
            }
        } catch (error) {
            console.warn('[RBAC] 为默认管理员分配角色失败:', error.message);
        }
        
        return true;
        
    } catch (error) {
        console.error('[RBAC] 初始化失败:', error);
        throw error;
    }
}

// 为管理员分配角色
async function assignRoleToAdmin(adminId, roleName) {
    try {
        const roleInstance = await role.findOne({ where: { name: roleName } });
        if (!roleInstance) {
            throw new Error(`角色 ${roleName} 不存在`);
        }
        
        await adminRole.findOrCreate({
            where: { adminId, roleId: roleInstance.id }
        });
        
        console.log(`[RBAC] 为管理员 ${adminId} 分配角色: ${roleName}`);
        return true;
        
    } catch (error) {
        console.error('[RBAC] 分配角色失败:', error);
        throw error;
    }
}

// 获取用户的权限列表
async function getUserPermissions(adminId) {
    try {
        const adminWithRoles = await admin.findByPk(adminId, {
            include: [{
                model: role,
                as: 'roles',
                include: [{
                    model: permission,
                    as: 'permissions'
                }]
            }]
        });
        
        if (!adminWithRoles) {
            return [];
        }
        
        const permissions = new Set();
        
        // 从关联的角色中获取权限
        if (adminWithRoles.roles && Array.isArray(adminWithRoles.roles)) {
            adminWithRoles.roles.forEach(role => {
                if (role.permissions && Array.isArray(role.permissions)) {
                    role.permissions.forEach(perm => {
                        permissions.add(perm.name);
                    });
                }
            });
        }
        
        return Array.from(permissions);
        
    } catch (error) {
        console.error('[RBAC] 获取用户权限失败:', error);
        throw error;
    }
}

// 检查用户是否有特定权限
async function hasPermission(adminId, permissionName) {
    try {
        const userPermissions = await getUserPermissions(adminId);
        return userPermissions.includes(permissionName);
    } catch (error) {
        console.error('[RBAC] 检查权限失败:', error);
        return false;
    }
}

// 获取用户的数据范围
async function getUserDataScope(adminId) {
    try {
        const adminWithRoles = await admin.findByPk(adminId, {
            include: [{
                model: role,
                as: 'roles'
            }]
        });
        
        if (!adminWithRoles || !adminWithRoles.roles || adminWithRoles.roles.length === 0) {
            return 'all'; // 默认所有数据
        }
        
        // 如果有多个角色，取最严格的数据范围
        const dataScopes = adminWithRoles.roles.map(r => r.dataScope);
        if (dataScopes.includes('self')) {
            return 'self';
        }
        if (dataScopes.includes('custom')) {
            return 'custom';
        }
        return 'all';
        
    } catch (error) {
        console.error('[RBAC] 获取数据范围失败:', error);
        return 'all';
    }
}

module.exports = {
    initializeRBAC,
    assignRoleToAdmin,
    getUserPermissions,
    hasPermission,
    getUserDataScope
};