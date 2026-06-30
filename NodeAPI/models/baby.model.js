module.exports = function(sequelize, DataTypes) {
  const Baby = sequelize.define('baby', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      field: 'user_id'
    },
    name: {
      type: DataTypes.STRING(50),
      allowNull: false,
      comment: '宝宝昵称/姓名'
    },
    gender: {
      type: DataTypes.STRING(10),
      allowNull: true,
      comment: '性别：男/女',
      defaultValue: '未知'
    },
    birthday: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      comment: '出生日期'
    },
    avatar: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: '头像URL'
    },
    birthWeight: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      field: 'birth_weight',
      comment: '出生体重(kg)'
    },
    birthHeight: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      field: 'birth_height',
      comment: '出生身高(cm)'
    },
    isDefault: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      field: 'is_default',
      comment: '是否默认宝宝'
    },
    remark: {
      type: DataTypes.STRING(200),
      allowNull: true,
      comment: '备注信息'
    }
  }, {
    tableName: 'tb_baby',
    freezeTableName: true,
    timestamps: true,
    constraints: false
  });

  return Baby;
};