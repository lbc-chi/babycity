const Sequelize = require('sequelize');
module.exports = (seq) => {
    const Order = seq.define('order', {
        id: {
            type: Sequelize.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false,
        },
        orderNo: {
            type: Sequelize.STRING(50),
            allowNull: false,
            unique: true,
            field: 'order_no'
        },
        userId: {
            type: Sequelize.INTEGER,
            allowNull: false,
            field: 'user_id'
        },
        userName: {
            type: Sequelize.STRING(100),
            allowNull: false,
            field: 'user_name'
        },
        userPhone: {
            type: Sequelize.STRING(20),
            allowNull: false,
            field: 'user_phone'
        },
        totalAmount: {
            type: Sequelize.DECIMAL(10, 2),
            allowNull: false,
            field: 'total_amount'
        },
        memberDiscount: {
            type: Sequelize.DECIMAL(10, 2),
            allowNull: true,
            defaultValue: 0,
            field: 'member_discount',
            comment: '会员等级折扣金额'
        },
        memberDiscountRate: {
            type: Sequelize.TINYINT,
            allowNull: true,
            defaultValue: 100,
            field: 'member_discount_rate',
            comment: '会员折扣率(95=95折,100=无折扣)'
        },
        discountBreakdown: {
            type: Sequelize.JSON,
            allowNull: true,
            field: 'discount_breakdown',
            comment: '优惠明细JSON'
        },
        orderSource: {
            type: Sequelize.ENUM('cart', 'buyNow'),
            allowNull: true,
            defaultValue: 'cart',
            field: 'order_source',
            comment: '订单来源: cart=购物车结算, buyNow=立即购买'
        },
        productName: {
            type: Sequelize.STRING(255),
            allowNull: true,
            field: 'product_name'
        },
        status: {
            type: Sequelize.STRING(50),
            allowNull: false,
            defaultValue: 'pending_payment',
        },
        expire_at: {
            type: Sequelize.DATE,
            allowNull: true,
            field: 'expire_at'
        },
        paymentMethod: {
            type: Sequelize.STRING(50),
            allowNull: true,
            field: 'payment_method'
        },
        shippingAddress: {
            type: Sequelize.TEXT,
            allowNull: true,
            field: 'shipping_address'
        },
        trackingNo: {
            type: Sequelize.STRING(100),
            allowNull: true,
            field: 'tracking_no'
        },
        carrier: {
            type: Sequelize.STRING(100),
            allowNull: true,
            field: 'carrier'
        }
    }, {
        tableName: 'tb_order', 
        freezeTableName: true,
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        indexes: [
            {
                fields: ['user_id']
            }
        ]
    });

    return Order;
};