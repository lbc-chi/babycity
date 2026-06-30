module.exports = function(sequelize, DataTypes) {
  const CouponUsage = sequelize.define('CouponUsage', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    couponId: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    userName: {
      type: DataTypes.STRING(50),
      allowNull: true
    },
    orderNo: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: '关联订单号，null表示未使用'
    },
    orderAmount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0,
      comment: '订单金额'
    },
    usedTime: {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: null,
      comment: '使用时间，null表示未使用'
    }
  }, {
    tableName: 'tb_coupon_usage',
    timestamps: true
  });

  return CouponUsage;
};