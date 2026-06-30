module.exports = (sequelize, DataTypes) => {
    const AiChatHistory = sequelize.define('AiChatHistory', {
        id: { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
        userId: { type: DataTypes.INTEGER, allowNull: false, field: 'user_id' },
        sessionId: { type: DataTypes.STRING(64), allowNull: false, field: 'session_id' },
        role: {
            type: DataTypes.ENUM('user', 'assistant', 'system'),
            allowNull: false,
            defaultValue: 'user'
        },
        content: { type: DataTypes.TEXT, allowNull: false },
        messageType: {
            type: DataTypes.ENUM('text', 'voice', 'image', 'rich_card', 'recommendation'),
            allowNull: false,
            defaultValue: 'text',
            field: 'message_type'
        },
        metadata: { type: DataTypes.JSON, allowNull: true }
    }, {
        tableName: 'tb_ai_chat_history',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false,
        indexes: [
            { fields: ['user_id'] },
            { fields: ['session_id'] },
            { fields: ['user_id', 'session_id'] },
            { fields: ['created_at'] }
        ]
    });

    return AiChatHistory;
};