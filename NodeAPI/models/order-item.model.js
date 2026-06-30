const Sequelize = require('sequelize');

module.exports = (seq) => {
    const OrderItem = seq.define('orderItem', {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        orderId: {
            type: Sequelize.INTEGER,
            allowNull: false,
            field: 'order_id',
            comment: '关联订单ID'
        },
        productId: {
            type: Sequelize.INTEGER,
            allowNull: false,
            field: 'product_id',
            comment: '商品ID'
        },
        productName: {
            type: Sequelize.STRING(255),
            allowNull: false,
            field: 'product_name',
            comment: '商品名称'
        },
        productImage: {
            type: Sequelize.STRING(500),
            allowNull: true,
            field: 'product_image',
            comment: '商品图片'
        },
        price: {
            type: Sequelize.DECIMAL(10, 2),
            allowNull: false,
            comment: '购买时的单价'
        },
        quantity: {
            type: Sequelize.INTEGER,
            allowNull: false,
            defaultValue: 1,
            field: 'quantity',
            comment: '购买数量'
        }
    }, {
        tableName: 'tb_order_item',
        freezeTableName: true,
        underscored: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    return OrderItem;
};
