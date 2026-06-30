module.exports = function(sequelize, DataTypes) {
  const CsAgent = sequelize.define('CsAgent', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      comment: '主键ID'
    },
    adminId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      unique: true,
      comment: '关联管理员ID'
    },
    nickname: {
      type: DataTypes.STRING(50),
      defaultValue: '',
      comment: '昵称'
    },
    avatar: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: '头像'
    },
    signature: {
      type: DataTypes.STRING(200),
      allowNull: true,
      comment: '个性签名'
    },
    status: {
      type: DataTypes.ENUM('online', 'busy', 'offline', 'away'),
      defaultValue: 'offline',
      comment: '在线状态'
    },
    maxConcurrent: {
      type: DataTypes.INTEGER,
      defaultValue: 10,
      comment: '最大同时接待数'
    },
    currentLoad: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: '当前接待数'
    },
    skills: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: '技能标签JSON数组'
    },
    avgResponseTime: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '平均响应时间(秒)'
    },
    satisfactionRate: {
      type: DataTypes.DECIMAL(3, 2),
      allowNull: true,
      comment: '满意度率'
    },
    totalServed: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
      comment: '累计服务数'
    },
    lastActiveAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '最后活跃时间'
    }
  }, {
    tableName: 'tb_cs_agent',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      { fields: ['adminId'] },
      { fields: ['status'] },
      { fields: ['currentLoad', 'status'] }
    ]
  });

  CsAgent.associate = function(models) {
    CsAgent.belongsTo(models.Admin, { foreignKey: 'adminId', as: 'admin' });
    CsAgent.hasMany(models.CsTicket, { foreignKey: 'assigneeId', as: 'assignedTickets' });
    CsAgent.hasMany(models.CsAssignment, { foreignKey: 'agentId', as: 'assignments' });
    CsAgent.hasMany(models.CsMessage, { foreignKey: 'senderType', scope: { where: { senderType: 'agent' } } });
  };

  return CsAgent;
};
