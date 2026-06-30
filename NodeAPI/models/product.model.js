function model_product(db, SEQ) {
  const product = db.define(
    "product",
    {
      id: {
        type: SEQ.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      name: {
        type: SEQ.STRING,
        allowNull: false,
      },
      description: {
        type: SEQ.TEXT,
        allowNull: true,
      },
      brand: {
        type: SEQ.STRING(100),
        allowNull: true,
        comment: '商品品牌',
      },
      stock: {
        type: SEQ.INTEGER,
        allowNull: false,
      },
      price: {
        type: SEQ.FLOAT,
        allowNull: false,
      },
      isup: {
        type: SEQ.BOOLEAN,
        allowNull: false,
      },
      protype_id: {
        type: SEQ.INTEGER,
        allowNull: true,
        field: "protype_id",
      },
      shelfLife: {
        type: SEQ.DATE,
        allowNull: true,
        field: "shelf_life",
        comment: '保质期',
      },
      stockAlertThreshold: {
        type: SEQ.INTEGER,
        allowNull: false,
        defaultValue: 10,
        field: "stock_alert_threshold",
        comment: '库存预警阈值',
      },
      sales: {
        type: SEQ.INTEGER,
        allowNull: false,
        defaultValue: 0,
        comment: '销量',
      },
      videoUrl: {
        type: SEQ.STRING(500),
        allowNull: true,
        field: "video_url",
        comment: '商品视频URL',
      },
    },
    {
      tableName: "tb_product",
      freezeTableName: true,
      timestamps: true,
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  );
  return product;
}
module.exports = model_product;
