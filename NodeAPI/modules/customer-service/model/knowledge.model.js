module.exports = function(sequelize, DataTypes) {
  const CsKnowledge = sequelize.define('CsKnowledge', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      comment: '主键ID'
    },
    category: {
      type: DataTypes.STRING(50),
      allowNull: false,
      comment: '分类'
    },
    question: {
      type: DataTypes.STRING(500),
      allowNull: false,
      comment: '问题'
    },
    answer: {
      type: DataTypes.TEXT,
      allowNull: false,
      comment: '答案'
    },
    keywords: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '匹配关键词JSON数组'
    },
    priority: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: '匹配优先级'
    },
    clickCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: '点击次数'
    },
    effectiveRate: {
      type: DataTypes.DECIMAL(3, 2),
      allowNull: true,
      comment: '有效率(点赞/点击)'
    },
    isPublished: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      comment: '是否发布'
    },
    createdBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '创建者(管理员ID)'
    }
  }, {
    tableName: 'tb_cs_knowledge',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      { fields: ['category'] },
      { fields: ['isPublished', 'priority'] }
    ]
  });

  CsKnowledge.associate = function(models) {
    CsKnowledge.belongsTo(models.Admin, { foreignKey: 'createdBy', as: 'creator' });
  };

  return CsKnowledge;
};
