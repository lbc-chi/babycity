function model_protype(db, SEQ) {
  const protype = db.define(
    "protype",
    {
      id: {
        type: SEQ.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      name: {
        type: SEQ.STRING,
        allowNull: false,
      },
      typenum: {
        type: SEQ.INTEGER,
        allowNull: false,
      },
      isActive: {
        type: SEQ.BOOLEAN,
        allowNull: false,
      },
    },
    {
      tableName: "tb_protype",
      freezeTableName: true,
    },
  );
  return protype;
}
module.exports = model_protype;
