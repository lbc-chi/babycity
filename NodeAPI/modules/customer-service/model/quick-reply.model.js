module.exports = function(sequelize, DataTypes) {
  const CsQuickReply = sequelize.define('CsQuickReply', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      comment: '主键ID'
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      comment: '模板名称'
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
      comment: '回复内容'
    },
    category: {
      type: DataTypes.STRING(50),
      defaultValue: '',
      comment: '分类'
    },
    shortcutKey: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: '快捷键如 /refund'
    },
    variables: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '变量占位符JSON'
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true,
      comment: '是否启用'
    },
    usageCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: '使用次数'
    },
    createdBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '创建者(管理员ID)'
    }
  }, {
    tableName: 'tb_cs_quick_reply',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      { fields: ['category'] },
      { fields: ['shortcutKey'] },
      { fields: ['isActive'] }
    ]
  });

  CsQuickReply.associate = function(models) {
    CsQuickReply.belongsTo(models.Admin, { foreignKey: 'createdBy', as: 'creator' });
    CsQuickReply.hasMany(models.CsMessage, { foreignKey: 'templateId', as: 'usedInMessages' });
  };

  return CsQuickReply;
};
