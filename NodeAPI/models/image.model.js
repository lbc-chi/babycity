function model_image(db, SEQ) {
  const image = db.define(
    "image",
    {
      id: {
        type: SEQ.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      product_id: {
        type: SEQ.INTEGER,
        allowNull: false,
        references: {
          model: 'tb_product',
          key: 'id'
        },
        onDelete: 'CASCADE',
        comment: '商品ID，外键关联tb_product表'
      },
      url: {
        type: SEQ.STRING(500),
        allowNull: false,
        comment: '图片URL地址'
      },
      sort_order: {
        type: SEQ.INTEGER,
        allowNull: false,
        defaultValue: 0,
        comment: '图片排序，数字越小越靠前'
      },
      created_at: {
        type: SEQ.DATE,
        allowNull: false,
        defaultValue: SEQ.NOW,
        comment: '创建时间'
      }
    },
    {
      tableName: "tb_image",
      freezeTableName: true,
      timestamps: false, // 不使用Sequelize的自动时间戳
      indexes: [
        {
          fields: ['product_id']
        },
        {
          fields: ['sort_order']
        }
      ]
    }
  );
  return image;
}
module.exports = model_image;