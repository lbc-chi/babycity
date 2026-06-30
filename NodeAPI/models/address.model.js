const Sequelize = require('sequelize');
module.exports = (seq) => {
    var model = seq.define('address', {
        userId: {
            type: Sequelize.INTEGER,
            allowNull: false
        },
        name: {
            type: Sequelize.STRING(50),
            allowNull: false
        },
        phone: {
            type: Sequelize.STRING(20),
            allowNull: false
        },
        province: {
            type: Sequelize.STRING(50),
            allowNull: false
        },
        city: {
            type: Sequelize.STRING(50),
            allowNull: false
        },
        district: {
            type: Sequelize.STRING(50),
            allowNull: false
        },
        detail: {
            type: Sequelize.STRING(255),
            allowNull: false
        },
        tag: {
            type: Sequelize.STRING(20),
            allowNull: true
        },
        isDefault: {
            type: Sequelize.BOOLEAN,
            allowNull: false,
            defaultValue: false
        }
    },
    {
        tableName: 'tb_address',
        freezeTableName: true,
        timestamps: true
    });
    return model;
}
