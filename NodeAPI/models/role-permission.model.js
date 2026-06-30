const Sequelize = require('sequelize');
module.exports = (seq) => {
    const RolePermission = seq.define('role_permission', {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        roleId: {
            type: Sequelize.INTEGER,
            allowNull: false,
            field: 'role_id'
        },
        permissionId: {
            type: Sequelize.INTEGER,
            allowNull: false,
            field: 'permission_id'
        }
    }, {
        tableName: 'tb_role_permission',
        freezeTableName: true,
        timestamps: true,
        indexes: [
            {
                unique: true,
                fields: ['role_id', 'permission_id']
            }
        ]
    });
    return RolePermission;
}