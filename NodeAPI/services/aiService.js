const axios = require('axios');

const MIMO_API_KEY = process.env.MIMO_API_KEY || '';
const MIMO_MODEL = process.env.MIMO_MODEL || 'mimo-v2-pro';
const MIMO_BASE_URL = process.env.MIMO_BASE_URL || 'https://api.mimo-v2.com/v1';
const MIMO_TIMEOUT = parseInt(process.env.MIMO_TIMEOUT) || 15000;

const aiService = {
    _callMimo: async function (messages, options = {}) {
        const response = await axios.post(
            `${MIMO_BASE_URL}/chat/completions`,
            {
                model: MIMO_MODEL,
                messages,
                temperature: options.temperature ?? 0.7,
                max_completion_tokens: options.max_tokens ?? 500,
                top_p: options.top_p ?? 0.95,
                stream: false
            },
            {
                headers: {
                    'Content-Type': 'application/json',
                    'api-key': MIMO_API_KEY
                },
                timeout: MIMO_TIMEOUT
            }
        );

        return response.data.choices[0].message.content;
    },

    chatWithContext: async function (messages) {
        try {
            console.log('[MiMo] 聊天请求(上下文):', JSON.stringify(messages).substring(0, 200));

            const reply = await this._callMimo(messages);

            console.log('[MiMo] 响应:', reply.substring(0, 200));
            return reply;
        } catch (error) {
            console.error('[MiMo] API调用失败:', error.message);
            throw error;
        }
    },

    chat: async function (message) {
        try {
            console.log('[MiMo] 聊天请求:', message);

            const reply = await this._callMimo([
                {
                    role: 'system',
                    content: '你是BabyCity母婴电商后台管理系统的AI助手，专注于母婴行业。负责回答用户关于母婴商品管理、婴儿奶粉库存、童装尺码设置、母婴用品退货处理、会员积分管理等方面的问题。请使用中文回答，保持专业、友好的语气，提供详细且实用的建议。'
                },
                {
                    role: 'user',
                    content: message
                }
            ]);

            console.log('[MiMo] 响应:', reply.substring(0, 200));
            return reply;
        } catch (error) {
            console.error('[MiMo] API调用失败:', error.message);
            const errorReply = `抱歉，我暂时无法回答您的问题。请稍后再试或联系技术支持。\n\n错误信息: ${error.message}`;
            console.log('[MiMo] 降级回复:', errorReply);
            return errorReply;
        }
    },

    getConfig: async function () {
        return {
            model: MIMO_MODEL,
            provider: 'MiMo (小米)',
            baseURL: MIMO_BASE_URL,
            version: 'v2',
            features: ['聊天', '问答', '商品推荐', '育儿建议']
        };
    }
};

module.exports = aiService;