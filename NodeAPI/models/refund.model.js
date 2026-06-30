const Sequelize = require('sequelize');

module.exports = (seq) => {
    var model = seq.define('refund', {
        refundNo: {
            type: Sequelize.STRING(50),
            allowNull: false,
            unique: true,
            field: 'refund_no'
        },
        orderId: {
            type: Sequelize.INTEGER,
            allowNull: false,
            field: 'order_id'
        },
        userId: {
            type: Sequelize.INTEGER,
            allowNull: false,
            field: 'user_id'
        },
        refundType: {
            type: Sequelize.ENUM('full', 'partial'),
            defaultValue: 'full',
            field: 'refund_type'
        },
        refundAmount: {
            type: Sequelize.DECIMAL(10, 2),
            allowNull: false,
            defaultValue: 0.00,
            field: 'refund_amount'
        },
        reason: {
            type: Sequelize.STRING(500),
            allowNull: true
        },
        reasonCategory: {
            type: Sequelize.STRING(50),
            field: 'reason_category',
            allowNull: true
        },
        images: {
            type: Sequelize.TEXT,
            allowNull: true
        },
        status: {
            type: Sequelize.ENUM('pending', 'approved', 'rejected', 'cancelled'),
            defaultValue: 'pending'
        },
        reviewerId: {
            type: Sequelize.INTEGER,
            field: 'reviewer_id',
            allowNull: true
        },
        reviewRemark: {
            type: Sequelize.TEXT,
            field: 'review_remark',
            allowNull: true
        },
        reviewedAt: {
            type: Sequelize.DATE,
            field: 'reviewed_at',
            allowNull: true
        },
        refundMethod: {
            type: Sequelize.STRING(50),
            defaultValue: 'original',
            field: 'refund_method'
        },
        refundedAt: {
            type: Sequelize.DATE,
            field: 'refunded_at',
            allowNull: true
        }
    },
    {
        tableName: 'tb_refund',
        freezeTableName: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });
    
    model.associate = function(models) {
        model.belongsTo(models.order, { foreignKey: 'orderId', as: 'order' });
        model.hasMany(models.refundItem, { foreignKey: 'refundId', as: 'items' });
    };
    
    return model;
};
