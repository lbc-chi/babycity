const Sequelize = require('sequelize');
module.exports = (seq, DataTypes) => {
    var model = seq.define('app_config', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        configKey: {
            type: DataTypes.STRING(50),
            allowNull: false,
            unique: true,
            field: 'config_key',
            comment: '配置键名'
        },
        configValue: {
            type: DataTypes.TEXT,
            allowNull: false,
            field: 'config_value',
            comment: '配置值(JSON格式)'
        },
        description: {
            type: DataTypes.STRING(100),
            allowNull: true,
            comment: '配置描述'
        }
    },
    {
        tableName: 'tb_app_config',
        freezeTableName: true,
        timestamps: true
    });
    return model;
}
