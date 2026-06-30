const Sequelize = require('sequelize');
module.exports = (seq) => {
    const Role = seq.define('role', {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        name: {
            type: Sequelize.STRING(50),
            allowNull: false,
            unique: true
        },
        description: {
            type: Sequelize.STRING(255),
            allowNull: true
        },
        dataScope: {
            type: Sequelize.STRING(20),
            defaultValue: 'all',
            field: 'data_scope'
        }
    }, {
        tableName: 'tb_role',
        freezeTableName: true,
        timestamps: true
    });
    return Role;
}