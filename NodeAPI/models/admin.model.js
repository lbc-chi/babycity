const Sequelize = require('sequelize');
module.exports = (seq) => {
    const Admin = seq.define('admin', {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        username: {
            type: Sequelize.STRING(50),
            allowNull: false,
            unique: true
        },
        password: {
            type: Sequelize.STRING(255),
            allowNull: false
        },
        phone: {
            type: Sequelize.STRING(50),
            allowNull: true
        },
        email: {
            type: Sequelize.STRING(50),
            allowNull: true
        },

        lastLoginAt: {
            type: Sequelize.DATE,
            field: 'last_login_at'
        },
        avatar: {
            type: Sequelize.STRING(255),
            allowNull: true
        }
    }, {
        tableName: 'tb_admin',
        freezeTableName: true,
        timestamps: true
    });
    return Admin;
}
