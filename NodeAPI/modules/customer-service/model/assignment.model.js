module.exports = function(sequelize, DataTypes) {
  const CsAssignment = sequelize.define('CsAssignment', {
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
    agentId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '坐席ID'
    },
    assignedBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '分配人(管理员ID)'
    },
    assignedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
      comment: '分配时间'
    },
    status: {
      type: DataTypes.ENUM('active', 'transferred', 'completed'),
      defaultValue: 'active',
      comment: '状态'
    },
    transferredTo: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: '转接目标坐席ID'
    },
    transferredAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '转接时间'
    },
    transferReason: {
      type: DataTypes.STRING(200),
      allowNull: true,
      comment: '转接原因'
    },
    completedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: '完成时间'
    }
  }, {
    tableName: 'tb_cs_assignment',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
      { fields: ['ticketId'] },
      { fields: ['agentId', 'status'] }
    ]
  });

  CsAssignment.associate = function(models) {
    CsAssignment.belongsTo(models.CsTicket, { foreignKey: 'ticketId', as: 'ticket' });
    CsAssignment.belongsTo(models.CsAgent, { foreignKey: 'agentId', as: 'agent' });
    CsAssignment.belongsTo(models.Admin, { foreignKey: 'assignedBy', as: 'assigner' });
    CsAssignment.belongsTo(models.CsAgent, { foreignKey: 'transferredTo', as: 'transferredToAgent' });
  };

  return CsAssignment;
};
