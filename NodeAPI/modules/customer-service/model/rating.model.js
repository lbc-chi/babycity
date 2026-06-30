module.exports = function(sequelize, DataTypes) {
  const CsRating = sequelize.define('CsRating', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      comment: '主键ID'
    },
    ticketId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '工单ID'
    },
    sessionId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '会话ID'
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '用户ID'
    },
    satisfaction: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: false,
      validate: { min: 1, max: 5 },
      comment: '总体满意度1-5'
    },
    responseSpeed: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      validate: { min: 1, max: 5 },
      comment: '响应速度1-5'
    },
    solutionQuality: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      validate: { min: 1, max: 5 },
      comment: '解决质量1-5'
    },
    attitude: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      validate: { min: 1, max: 5 },
      comment: '服务态度1-5'
    },
    npsScore: {
      type: DataTypes.INTEGER.UNSIGNED,
      allowNull: true,
      validate: { min: 0, max: 10 },
      comment: '净推荐值NPS 0-10'
    },
    tags: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '标签JSON数组'
    },
    reason: {
      type: DataTypes.STRING(200),
      allowNull: true,
      comment: '原因选项'
    },
    feedbackText: {
      type: DataTypes.STRING(1000),
      allowNull: true,
      comment: '自由文本反馈'
    },
    source: {
      type: DataTypes.ENUM('chat', 'ticket', 'survey'),
      defaultValue: 'chat',
      comment: '评价来源'
    }
  }, {
    tableName: 'tb_cs_rating',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      { fields: ['ticketId'] },
      { fields: ['userId', 'created_at'] },
      { fields: ['satisfaction'] }
    ]
  });

  CsRating.associate = function(models) {
    CsRating.belongsTo(models.CsTicket, { foreignKey: 'ticketId', as: 'ticket' });
    CsRating.belongsTo(models.CsSession, { foreignKey: 'sessionId', as: 'session' });
    CsRating.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
  };

  return CsRating;
};
