module.exports = function(sequelize, DataTypes) {
  const CustomerService = sequelize.define('CustomerService', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true,
      comment: '主键ID'
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: '用户ID'
    },
    userName: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: '',
      comment: '用户名称'
    },
    userAvatar: {
      type: DataTypes.STRING(500),
      allowNull: true,
      defaultValue: null,
      comment: '用户头像'
    },
    type: {
      type: DataTypes.ENUM('consultation', 'complaint', 'suggestion', 'after_sale', 'other'),
      allowNull: false,
      defaultValue: 'consultation',
      comment: '消息类型：咨询、投诉、建议、售后、其他'
    },
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
      defaultValue: '',
      comment: '咨询标题'
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false,
      comment: '咨询内容'
    },
    status: {
      type: DataTypes.ENUM('pending', 'processing', 'resolved', 'closed'),
      allowNull: false,
      defaultValue: 'pending',
      comment: '状态：待处理、处理中、已解决、已关闭'
    },
    priority: {
      type: DataTypes.ENUM('low', 'normal', 'high', 'urgent'),
      allowNull: false,
      defaultValue: 'normal',
      comment: '优先级：低、普通、高、紧急'
    },
    adminId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
      comment: '处理客服的管理员ID'
    },
    adminName: {
      type: DataTypes.STRING(50),
      allowNull: true,
      defaultValue: null,
      comment: '处理客服的名称'
    },
    replyContent: {
      type: DataTypes.TEXT,
      allowNull: true,
      defaultValue: null,
      comment: '客服回复内容'
    },
    replyAt: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: null,
      comment: '回复时间'
    },
    images: {
      type: DataTypes.TEXT,
      allowNull: true,
      defaultValue: null,
      comment: '附件图片(JSON数组)'
    },
    orderId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
      comment: '关联订单ID'
    },
    productId: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
      comment: '关联商品ID'
    },
    satisfaction: {
      type: DataTypes.INTEGER,
      allowNull: true,
      defaultValue: null,
      comment: '满意度评分 1-5'
    },
    feedback: {
      type: DataTypes.STRING(500),
      allowNull: true,
      defaultValue: null,
      comment: '用户反馈评价'
    },
    resolvedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        defaultValue: null,
        comment: '解决时间'
      }
    }, {
      tableName: 'tb_customer_service',
      timestamps: true,
    indexes: [
      { fields: ['userId'] },
      { fields: ['status'] },
      { fields: ['type'] },
      { fields: ['priority'] },
      { fields: ['adminId'] },
      { fields: ['created_at'] }
    ]
  });

  return CustomerService;
};
