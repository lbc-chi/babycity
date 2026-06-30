const Sequelize = require('sequelize');
module.exports = (seq) => {
    var model = seq.define('pointsLog', {
        userId: {
            type: Sequelize.INTEGER,
            allowNull: false,
            field: 'user_id'
        },
        amount: {
            type: Sequelize.INTEGER,
            allowNull: false,
            comment: '变动数量（正=增加，负=减少）'
        },
        balanceAfter: {
            type: Sequelize.INTEGER,
            allowNull: false,
            field: 'balance_after',
            comment: '变动后余额'
        },
        type: {
            type: Sequelize.ENUM('income', 'expense'),
            allowNull: false,
            comment: '收入/支出'
        },
        reason: {
            type: Sequelize.STRING(200),
            defaultValue: '',
            comment: '变动原因（如：下单赠送/管理员调整/兑换消耗等）'
        },
        orderId: {
            type: Sequelize.INTEGER,
            field: 'order_id',
            comment: '关联订单ID（可选）'
        },
        operatorId: {
            type: Sequelize.INTEGER,
            field: 'operator_id',
            comment: '操作人ID（管理员操作时）'
        }
    },
    {
        tableName: 'tb_points_log',
        freezeTableName: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false
    });
    return model;
}