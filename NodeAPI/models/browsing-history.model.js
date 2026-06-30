function model_browsing_history(db, SEQ) {
    const BrowsingHistory = db.define('browsing_history', {
        id: {
            type: SEQ.INTEGER,
            primaryKey: true,
            autoIncrement: true,
            allowNull: false
        },
        userId: {
            type: SEQ.INTEGER,
            allowNull: false,
            field: 'user_id',
            comment: '用户ID'
        },
        productId: {
            type: SEQ.INTEGER,
            allowNull: false,
            field: 'product_id',
            comment: '商品ID'
        },
        productName: {
            type: SEQ.STRING(255),
            allowNull: true,
            field: 'product_name',
            comment: '商品名称（冗余，方便快速展示）'
        },
        productImage: {
            type: SEQ.STRING(500),
            allowNull: true,
            field: 'product_image',
            comment: '商品图片'
        },
        productPrice: {
            type: SEQ.FLOAT,
            allowNull: true,
            field: 'product_price',
            comment: '浏览时的价格'
        }
    }, {
        tableName: 'tb_browsing_history',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false,
        indexes: [
            { fields: ['user_id'] },
            { fields: ['user_id', 'created_at'] },
            { fields: ['product_id'] }
        ]
    });

    return BrowsingHistory;
}

module.exports = model_browsing_history;
