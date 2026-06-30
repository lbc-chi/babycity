module.exports = function(sequelize, DataTypes) {
  const CsFaq = sequelize.define('CsFaq', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      comment: '主键ID'
    },
    category: {
      type: DataTypes.STRING(50),
      defaultValue: '',
      comment: '分类'
    },
    question: {
      type: DataTypes.STRING(300),
      allowNull: false,
      comment: '问题'
    },
    answer: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '答案'
    },
    sortOrder: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: '排序权重'
    },
    isHot: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: '是否热门'
    },
    viewCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: '浏览次数'
    },
    locale: {
      type: DataTypes.STRING(10),
      defaultValue: 'zh-CN',
      comment: '语言'
    }
  }, {
    tableName: 'tb_cs_faq',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      { fields: ['category'] },
      { fields: ['isHot', 'sortOrder'] }
    ]
  });

  return CsFaq;
};
