const Sequelize = require('sequelize');

module.exports = (seq) => {
    var model = seq.define('refundItem', {
        refundId: {
            type: Sequelize.INTEGER,
            allowNull: false,
            field: 'refund_id'
        },
        orderItemId: {
            type: Sequelize.INTEGER,
            field: 'order_item_id',
            allowNull: true
        },
        productId: {
            type: Sequelize.INTEGER,
            field: 'product_id',
            allowNull: true
        },
        productName: {
            type: Sequelize.STRING(255),
            field: 'product_name',
            allowNull: true
        },
        quantity: {
            type: Sequelize.INTEGER,
            defaultValue: 1
        },
        refundPrice: {
            type: Sequelize.DECIMAL(10, 2),
            field: 'refund_price',
            allowNull: true
        },
        refundAmount: {
            type: Sequelize.DECIMAL(10, 2),
            field: 'refund_amount',
            allowNull: true
        }
    },
    {
        tableName: 'tb_refund_item',
        freezeTableName: true,
        timestamps: false
    });
    
    model.associate = function(models) {
        model.belongsTo(models.refund, { foreignKey: 'refundId', as: 'refund' });
    };
    
    return model;
};
