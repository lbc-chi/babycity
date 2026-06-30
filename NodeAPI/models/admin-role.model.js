const Sequelize = require('sequelize');
module.exports = (seq) => {
    const AdminRole = seq.define('admin_role', {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        adminId: {
            type: Sequelize.INTEGER,
            allowNull: false,
            field: 'admin_id'
        },
        roleId: {
            type: Sequelize.INTEGER,
            allowNull: false,
            field: 'role_id'
        }
    }, {
        tableName: 'tb_admin_role',
        freezeTableName: true,
        timestamps: true,
        indexes: [
            {
                unique: true,
                fields: ['admin_id', 'role_id']
            }
        ]
    });
    return AdminRole;
}