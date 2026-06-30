const Sequelize = require('sequelize');
module.exports = (seq) => {
    const Permission = seq.define('permission', {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        name: {
            type: Sequelize.STRING(100),
            allowNull: false,
            unique: true
        },
        description: {
            type: Sequelize.STRING(255),
            allowNull: true
        },
        module: {
            type: Sequelize.STRING(50),
            allowNull: true
        }
    }, {
        tableName: 'tb_permission',
        freezeTableName: true,
        timestamps: true
    });
    return Permission;
}