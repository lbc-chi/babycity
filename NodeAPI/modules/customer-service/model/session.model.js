module.exports = function(sequelize, DataTypes) {
  const CsSession = sequelize.define('CsSession', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      comment: '主键ID'
    },
    sessionNo: {
      type: DataTypes.STRING(64),
      allowNull: false,
      unique: true,
      comment: '会话编号 CS+时间戳+随机'
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '用户ID'
    },
    channel: {
      type: DataTypes.ENUM('miniapp', 'web', 'app'),
      defaultValue: 'miniapp',
      comment: '来源渠道'
    },
    status: {
      type: DataTypes.ENUM('active', 'waiting', 'closed'),
      defaultValue: 'active',
      comment: '会话状态'
    },
    startedAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      comment: '开始时间'
    },
    lastActiveAt: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW,
      comment: '最后活跃时间'
    },
    messageCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: '消息数量'
    },
    unreadCount: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: '未读数'
    }
  }, {
    tableName: 'tb_cs_session',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      { fields: ['userId', 'status'] },
      { fields: ['sessionNo'] },
      { fields: ['lastActiveAt'] }
    ]
  });

  CsSession.associate = function(models) {
    CsSession.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
    CsSession.hasMany(models.CsMessage, { foreignKey: 'sessionId', as: 'messages' });
    CsSession.hasMany(models.CsTicket, { foreignKey: 'sessionId', as: 'tickets' });
  };

  return CsSession;
};
