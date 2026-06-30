module.exports = function(sequelize, DataTypes) {
  const ChatMessage = sequelize.define('ChatMessage', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      comment: '主键ID'
    },
    sessionId: {
      type: DataTypes.STRING(64),
      allowNull: false,
      comment: '会话标识（用户+日期组合）'
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '用户ID'
    },
    senderType: {
      type: DataTypes.ENUM('user', 'service', 'system'),
      allowNull: false,
      defaultValue: 'user',
      comment: '发送者类型：用户/客服/系统'
    },
    messageType: {
      type: DataTypes.ENUM('text', 'image', 'consultation', 'quick_reply', 'related', 'typing'),
      allowNull: false,
      defaultValue: 'text',
      comment: '消息类型：文本/图片/咨询提交/快捷回复/相关推荐/正在输入'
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
      defaultValue: null,
      comment: '图片URL（messageType为image时使用）'
    },
    relatedQuestions: {
      type: DataTypes.TEXT,
      allowNull: true,
      defaultValue: null,
      comment: '相关推荐问题(JSON数组)'
    },
    consultationId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
      comment: '关联的咨询工单ID（messageType为consultation时）'
    },
    isRead: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: '是否已读'
    },
    metadata: {
      type: DataTypes.TEXT,
      allowNull: true,
      defaultValue: null,
      comment: '扩展元数据(JSON)'
    }
  }, {
    tableName: 'tb_chat_message',
    timestamps: true,
    indexes: [
      { fields: ['sessionId'] },
      { fields: ['userId'] },
      { fields: ['senderType'] },
      { fields: ['messageType'] },
      { fields: ['created_at'] },
      { fields: ['userId', 'created_at'] },
      { fields: ['sessionId', 'created_at'] }
    ]
  });

  return ChatMessage;
};
