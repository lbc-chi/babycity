const aiService = require('../../../services/aiService');
const chatHistoryRepo = require('../repository/chat-history.repo');
const userPreferencesRepo = require('../repository/user-preferences.repo');
const sessionRepo = require('../repository/session.repo');
const productDal = require('../../../repositories/product.repository');
const { Op } = require('sequelize');

const SYSTEM_PROMPT = `你是BabyCity母婴电商的AI智能助手"小城"，专门为妈妈和准妈妈们提供育儿帮助和购物建议。

你的核心能力：
1. **商品推荐**：根据宝宝的月龄、性别和需求推荐合适的母婴商品（奶粉、纸尿裤、玩具、服装等）
2. **育儿知识**：回答育儿相关问题（喂养、睡眠、早教、健康等）
3. **购物指导**：帮助用户挑选商品、对比产品、了解优惠活动
4. **订单帮助**：解答订单查询、物流、退换货等问题
5. **会员服务**：介绍会员权益、积分使用规则

回复要求：
- 语气温暖亲切，像一位有经验的妈妈朋友
- 回答简洁实用，每次控制在200字以内
- 涉及商品推荐时，主动说明适合的月龄和使用场景
- 遇到不确定的医疗健康问题，建议用户咨询专业医生
- 适当使用emoji增加亲和力（每段不超过2个）`;

const FALLBACK_REPLIES = {
    greeting: '你好呀～我是BabyCity的AI助手小城 🍼 有什么可以帮你的吗？无论是选商品、育儿问题还是订单查询，都可以问我哦！',
    order: '你可以通过以下方式查询订单：\n1️⃣ 点击底部"我的" → "我的订单"\n2️⃣ 告诉我订单号，我帮你查物流\n\n需要更多帮助吗？',
    product: '我们的商品都是精选母婴好物～告诉我宝宝的月龄和需求，我来帮你推荐最合适的商品 😊',
    baby: '宝宝的成长每个阶段都很重要！你可以告诉我宝宝的月龄，我来推荐适合这个阶段的用品和育儿建议 👶',
    coupon: '优惠券可以在"我的" → "优惠券"中查看。新会员注册即送新人专享券，记得领取哦～',
    refund: '如需退换货，可以在"我的订单"中找到对应订单申请售后。我们支持7天无理由退换 🙌',
    unknown: '这个问题我不太确定呢～不过别担心，你可以联系我们的在线客服获取更专业的帮助 💕'
};

class AiAssistantService {

    async chat(userId, message, { sessionId } = {}) {
        const startTime = Date.now();

        if (!sessionId) {
            sessionId = `ai_${userId}_${Date.now()}`;
        }

        let session = await sessionRepo.findBySessionId(sessionId);
        if (!session) {
            session = await sessionRepo.create({
                userId,
                sessionId,
                title: message.substring(0, 50)
            });
        }

        await chatHistoryRepo.create({
            userId,
            sessionId,
            role: 'user',
            content: message
        });
        await sessionRepo.incrementMessageCount(sessionId);

        const recentHistory = await chatHistoryRepo.findBySessionId(sessionId, { limit: 10 });
        const contextMessages = recentHistory.map(h => ({
            role: h.role === 'assistant' ? 'assistant' : 'user',
            content: h.content
        }));

        let aiReply;
        let isFallback = false;

        try {
            const fullMessages = [
                { role: 'system', content: SYSTEM_PROMPT },
                ...contextMessages.slice(0, -1),
                { role: 'user', content: message }
            ];

            aiReply = await aiService.chatWithContext(fullMessages);
        } catch (e) {
            console.error('[AI-Assistant] AI服务调用失败，使用本地规则:', e.message);
            aiReply = this._getLocalReply(message);
            isFallback = true;
        }

        if (!aiReply || aiReply.trim().length === 0) {
            aiReply = this._getLocalReply(message);
            isFallback = true;
        }

        await chatHistoryRepo.create({
            userId,
            sessionId,
            role: 'assistant',
            content: aiReply,
            messageType: 'text',
            metadata: { responseTime: Date.now() - startTime, isFallback }
        });
        await sessionRepo.incrementMessageCount(sessionId);

        await userPreferencesRepo.updateRecentQueries(userId, message.substring(0, 100));

        const isFirstMessage = recentHistory.length <= 1;
        if (isFirstMessage) {
            await sessionRepo.updateTitle(sessionId, message.substring(0, 50));
        }

        return {
            sessionId,
            reply: aiReply,
            isFallback,
            responseTime: Date.now() - startTime
        };
    }

    _getLocalReply(message) {
        const msg = message.toLowerCase();
        const firstChar = message.trim().charAt(0);

        if (firstChar && /[\u4e00-\u9fa5]/.test(firstChar)) {
            if (/你好|hi|hello|嗨/.test(msg)) return FALLBACK_REPLIES.greeting;
            if (/订单|买了|物流|快递|发货|到哪/.test(msg)) return FALLBACK_REPLIES.order;
            if (/推荐|买什么|商品|哪个好|奶粉|纸尿裤|玩具|衣服|奶瓶/.test(msg)) return FALLBACK_REPLIES.product;
            if (/宝宝|婴儿|新生儿|月龄|几个月|周岁/.test(msg)) return FALLBACK_REPLIES.baby;
            if (/优惠|券|折扣|便宜|特价|活动/.test(msg)) return FALLBACK_REPLIES.coupon;
            if (/退款|退货|换货|售后|不满意/.test(msg)) return FALLBACK_REPLIES.refund;
        }

        return FALLBACK_REPLIES.greeting;
    }

    async getPersonalizedRecommendations(userId, limit = 6) {
        try {
            const prefs = await userPreferencesRepo.findByUserId(userId);
            let products = [];
            let recommendationReason = '为你精选';

            if (prefs?.preferredCategories && prefs.preferredCategories.length > 0) {
                const topCategory = prefs.preferredCategories[0];
                const result = await productDal.getProductPage({
                    page: 1,
                    pageSize: limit,
                    protype_id: topCategory.categoryId,
                    isup: true
                });
                products = result.rows || result.list || [];
                recommendationReason = `根据你喜爱的"${topCategory.categoryName}"推荐`;
            }

            if (products.length < limit) {
                const hotResult = await productDal.getProductPage({
                    page: 1,
                    pageSize: limit - products.length,
                    isup: true
                });
                const hotProducts = (hotResult.rows || hotResult.list || []).filter(
                    hp => !products.find(p => p.id === hp.id)
                );
                products = [...products, ...hotProducts];
                if (!prefs?.preferredCategories?.length) {
                    recommendationReason = '热门推荐';
                }
            }

            return {
                products: products.slice(0, limit).map(p => ({
                    id: p.id,
                    name: p.name,
                    price: p.price,
                    image: p.image || (Array.isArray(p.images) && p.images.length > 0 ? p.images[0] : ''),
                    sales: p.sales || 0
                })),
                reason: recommendationReason
            };
        } catch (e) {
            console.error('[AI-Assistant] 推荐获取失败:', e.message);
            try {
                const result = await productDal.getProductPage({
                    page: 1,
                    pageSize: limit,
                    isup: true
                });
                const products = result.rows || result.list || [];
                return {
                    products: products.slice(0, limit).map(p => ({
                        id: p.id,
                        name: p.name,
                        price: p.price,
                        image: p.image || (Array.isArray(p.images) && p.images.length > 0 ? p.images[0] : ''),
                        sales: p.sales || 0
                    })),
                    reason: '热门推荐'
                };
            } catch (e2) {
                return { products: [], reason: '暂无推荐' };
            }
        }
    }

    async getSuggestedQuestions(userId) {
        const prefs = await userPreferencesRepo.findByUserId(userId);
        const baseQuestions = [
            { id: 1, text: '有什么适合新生儿的商品推荐？', icon: '👶' },
            { id: 2, text: '最近有什么优惠活动？', icon: '🎁' },
            { id: 3, text: '如何选择适合宝宝的奶粉？', icon: '🍼' },
            { id: 4, text: '宝宝红屁股怎么办？', icon: '🩹' }
        ];

        if (prefs?.babyInfo?.stage) {
            const stage = prefs.babyInfo.stage;
            return [
                { id: 5, text: `${stage}的宝宝适合什么玩具？`, icon: '🧸' },
                ...baseQuestions
            ];
        }

        return baseQuestions;
    }

    async getChatHistory(userId, sessionId, { beforeId, limit = 50 } = {}) {
        const session = await sessionRepo.findBySessionId(sessionId);
        if (!session || session.userId !== userId) {
            return [];
        }
        return chatHistoryRepo.findBySessionId(sessionId, { limit, beforeId });
    }

    async getSessions(userId) {
        const sessions = await sessionRepo.findByUserId(userId);
        return sessions.map(s => ({
            sessionId: s.sessionId,
            title: s.title || '新对话',
            messageCount: s.messageCount,
            updatedAt: s.updated_at,
            createdAt: s.created_at
        }));
    }

    async createSession(userId, title) {
        const sessionId = `ai_${userId}_${Date.now()}`;
        await sessionRepo.create({ userId, sessionId, title });
        return { sessionId };
    }

    async deleteSession(userId, sessionId) {
        const session = await sessionRepo.findBySessionId(sessionId);
        if (!session || session.userId !== userId) {
            throw new Error('会话不存在或无权操作');
        }
        await sessionRepo.deactivate(sessionId);
        return { success: true };
    }
}

module.exports = new AiAssistantService();