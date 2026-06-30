module.exports = (sequelize, DataTypes) => {
    const comment = sequelize.define('comment', {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true
        },
        productId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            comment: '商品ID'
        },
        userId: {
            type: DataTypes.INTEGER,
            allowNull: false,
            comment: '用户ID'
        },
        username: {
            type: DataTypes.STRING(100),
            allowNull: true,
            comment: '用户昵称'
        },
        rating: {
            type: DataTypes.INTEGER,
            allowNull: true,
            defaultValue: 5,
            comment: '评分（1-5星）'
        },
        content: {
            type: DataTypes.TEXT,
            allowNull: false,
            comment: '评论内容'
        },
        images: {
            type: DataTypes.JSON,
            allowNull: true,
            comment: '评论图片'
        },
        status: {
            type: DataTypes.STRING(20),
            allowNull: false,
            defaultValue: 'approved',
            comment: '评论状态'
        }
    }, {
        tableName: 'comment',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at'
    });

    return comment;
};