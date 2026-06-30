module.exports = (sequelize, DataTypes) => {
    const AiSession = sequelize.define('AiSession', {
        id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
        userId: { type: DataTypes.INTEGER, allowNull: false, field: 'user_id' },
        sessionId: { type: DataTypes.STRING(64), allowNull: false, unique: true, field: 'session_id' },
        title: { type: DataTypes.STRING(200), allowNull: true },
        messageCount: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0, field: 'message_count' },
        isActive: { type: DataTypes.TINYINT, allowNull: false, defaultValue: 1, field: 'is_active' }
    }, {
        tableName: 'tb_ai_session',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        indexes: [
            { fields: ['user_id'] },
            { fields: ['session_id'] }
        ]
    });

    return AiSession;
};