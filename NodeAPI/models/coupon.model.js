module.exports = function(sequelize, DataTypes) {
  const Coupon = sequelize.define('Coupon', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    name: {
      type: DataTypes.STRING(50),
      allowNull: false
    },
    type: {
      type: DataTypes.STRING(20),
      allowNull: false
    },
    amount: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true
    },
    discount: {
      type: DataTypes.DECIMAL(3, 1),
      allowNull: true
    },
    minSpend: {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: false,
      defaultValue: 0
    },
    totalCount: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    usedCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0
    },
    maxPerUser: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 1,
      comment: '每人限领数量'
    },
    startTime: {
      type: DataTypes.DATE,
      allowNull: false
    },
    endTime: {
      type: DataTypes.DATE,
      allowNull: false
    },
    status: {
      type: DataTypes.STRING(20),
      allowNull: false
    },
    scope: {
      type: DataTypes.STRING(50),
      allowNull: false,
      defaultValue: 'all',
      comment: '使用范围：all=全场, category=指定分类, product=指定商品'
    },
    scopeValue: {
      type: DataTypes.STRING(500),
      allowNull: true,
      comment: '指定范围的ID列表，JSON格式'
    }
  }, {
    tableName: 'tb_coupon',
    timestamps: true
  });

  return Coupon;
};