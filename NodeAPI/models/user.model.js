const Sequelize = require('sequelize');
module.exports = (seq) => {
    var model = seq.define('user', {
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
            allowNull: false
        },
        level: {
            type: Sequelize.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        levelUpdatedAt: {
            type: Sequelize.DATE,
            field: 'level_updated_at',
            comment: '等级最后更新时间'
        },
        points: {
            type: Sequelize.INTEGER,
            allowNull: false,
            defaultValue: 0
        },
        isactive: {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: true
        },
        role: {
            type: Sequelize.STRING(20),
            defaultValue: 'user'
        },
        lastLoginAt: {
            type: Sequelize.DATE,
            field: 'last_login_at'
        }
    },
    {
        tableName: 'tb_user',
        freezeTableName: true,
        timestamps: true
    });
    return model;
}
