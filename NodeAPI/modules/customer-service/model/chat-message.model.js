module.exports = function(sequelize, DataTypes) {
  const CsMessage = sequelize.define('CsMessage', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      comment: '主键ID'
    },
    sessionId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '会话ID'
    },
    ticketId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '关联工单ID(可选)'
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '用户ID'
    },
    senderType: {
      type: DataTypes.ENUM('user', 'agent', 'system', 'bot'),
      allowNull: false,
      defaultValue: 'user',
      comment: '发送者类型'
    },
    messageType: {
      type: DataTypes.ENUM('text', 'image', 'file', 'consultation',
        'quick_reply', 'related', 'typing',
        'system_notice', 'template'),
      allowNull: false,
      defaultValue: 'text',
      comment: '消息类型'
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
      defaultValue: '',
      comment: '消息内容'
    },
    imageUrl: {
      type: DataTypes.STRING(500),
      allowNull: true,
      comment: '图片URL'
    },
    fileUrl: {
      type: DataTypes.STRING(500),
      allowNull: true,
      comment: '附件URL'
    },
    fileSize: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '文件大小(字节)'
    },
    relatedQuestions: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '相关推荐问题JSON数组'
    },
    templateId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '使用的快捷回复模板ID'
    },
    isRead: {
      type: DataTypes.BOOLEAN,
      defaultValue: false,
      comment: '是否已读'
    },
    readAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '已读时间'
    },
    metadata: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '扩展元数据JSON'
    }
  }, {
    tableName: 'tb_cs_message',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      { fields: ['sessionId'] },
      { fields: ['sessionId', 'created_at'] },
      { fields: ['ticketId'] },
      { fields: ['userId', 'senderType'] },
      { fields: ['created_at'] }
    ]
  });

  CsMessage.associate = function(models) {
    CsMessage.belongsTo(models.CsSession, { foreignKey: 'sessionId', as: 'session' });
    CsMessage.belongsTo(models.CsTicket, { foreignKey: 'ticketId', as: 'ticket' });
    CsMessage.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
    CsMessage.belongsTo(models.CsQuickReply, { foreignKey: 'templateId', as: 'template' });
  };

  return CsMessage;
};
