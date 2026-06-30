const Sequelize = require('sequelize');
module.exports = (seq) => {
    var model = seq.define('orderLog', {
        orderId: {
            type: Sequelize.INTEGER,
            allowNull: false,
            field: 'order_id'
        },
        orderNo: {
            type: Sequelize.STRING(50),
            allowNull: false,
            field: 'order_no'
        },
        action: {
            type: Sequelize.STRING(50),
            allowNull: false,
            comment: 'status_change/ship/cancel/refund/delete'
        },
        oldStatus: {
            type: Sequelize.STRING(50),
            field: 'old_status',
            comment: '变更前状态'
        },
        newStatus: {
            type: Sequelize.STRING(50),
            field: 'new_status',
            comment: '变更后状态'
        },
        operatorId: {
            type: Sequelize.INTEGER,
            field: 'operator_id',
            comment: '操作人ID（用户或管理员）'
        },
        operatorType: {
            type: Sequelize.STRING(20),
            field: 'operator_type',
            comment: 'user/admin/system'
        },
        remark: {
            type: Sequelize.STRING(500),
            defaultValue: ''
        }
    },
    {
        tableName: 'tb_order_log',
        freezeTableName: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false
    });
    return model;
};