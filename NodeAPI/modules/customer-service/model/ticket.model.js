module.exports = function(sequelize, DataTypes) {
  const CsTicket = sequelize.define('CsTicket', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      comment: '主键ID'
    },
    ticketNo: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true,
      comment: '工单编号 TK+时间戳+序号'
    },
    sessionId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '关联会话ID'
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '用户ID'
    },
    userName: {
      type: DataTypes.STRING(50),
      defaultValue: '',
      comment: '用户名'
    },
    userAvatar: {
      type: DataTypes.STRING(500),
      allowNull: true,
      comment: '用户头像'
    },
    type: {
      type: DataTypes.ENUM('consultation', 'complaint', 'suggestion', 'after_sale', 'other'),
      defaultValue: 'consultation',
      comment: '工单类型'
    },
    subType: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: '子分类'
    },
    priority: {
      type: DataTypes.ENUM('low', 'normal', 'high', 'urgent'),
      defaultValue: 'normal',
      comment: '优先级'
    },
    tags: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '业务标签JSON'
    },
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
      comment: '标题'
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
      comment: '内容'
    },
    images: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '图片URL数组JSON'
    },
    orderId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '关联订单ID'
    },
    productId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '关联商品ID'
    },
    status: {
      type: DataTypes.ENUM('pending', 'assigned', 'processing', 'resolved', 'closed'),
      defaultValue: 'pending',
      comment: '状态'
    },
    previousStatus: {
      type: DataTypes.STRING(20),
      allowNull: true,
      comment: '上一状态'
    },
    assigneeId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '当前处理坐席ID'
    },
    adminId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '最后操作管理员ID'
    },
    adminName: {
      type: DataTypes.STRING(50),
      defaultValue: '',
      comment: '操作管理员名称'
    },
    replyContent: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '回复内容'
    },
    replyAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '回复时间'
    },
    resolvedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '解决时间'
    },
    resolutionSummary: {
      type: DataTypes.STRING(500),
      allowNull: true,
      comment: '解决方案摘要'
    },
    satisfaction: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: { min: 1, max: 5 },
      comment: '满意度评分1-5'
    },
    npsScore: {
      type: DataTypes.INTEGER,
      allowNull: true,
      validate: { min: 0, max: 10 },
      comment: '净推荐值0-10'
    },
    firstResponseAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '首次响应时间'
    },
    resolveDeadline: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '解决截止时间(SLA)'
    },
    slaStatus: {
      type: DataTypes.ENUM('normal', 'warning', 'breached'),
      defaultValue: 'normal',
      comment: 'SLA状态'
    },
    source: {
      type: DataTypes.ENUM('chat', 'phone', 'email', 'system'),
      defaultValue: 'chat',
      comment: '来源'
    }
  }, {
    tableName: 'tb_cs_ticket',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    deletedAt: 'deleted_at',
    paranoid: true,
    indexes: [
      { fields: ['userId'] },
      { fields: ['sessionId'] },
      { fields: ['status'] },
      { fields: ['type'] },
      { fields: ['priority'] },
      { fields: ['assigneeId'] },
      { fields: ['status', 'priority'] },
      { fields: ['created_at'] },
      { fields: ['userId', 'status'] }
    ]
  });

  CsTicket.associate = function(models) {
    CsTicket.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
    CsTicket.belongsTo(models.CsSession, { foreignKey: 'sessionId', as: 'session' });
    CsTicket.belongsTo(models.CsAgent, { foreignKey: 'assigneeId', as: 'assignee' });
    CsTicket.hasMany(models.CsMessage, { foreignKey: 'ticketId', as: 'messages' });
    CsTicket.hasMany(models.CsRating, { foreignKey: 'ticketId', as: 'ratings' });
    CsTicket.hasMany(models.CsAssignment, { foreignKey: 'ticketId', as: 'assignments' });
  };

  return CsTicket;
};
