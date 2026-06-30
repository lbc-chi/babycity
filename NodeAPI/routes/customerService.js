const express = require('express');
const router = express.Router();
const { Op } = require('sequelize');
const responseHelper = require('../utils/responseHelper');
const { sequelize, CustomerService, ChatMessage, User } = require('../models');

// ==================== 后台管理接口（保持原有功能）====================

// 获取所有客服消息列表
router.get('/', async function (req, res) {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.pageSize) || 10));
    const { status, type, priority, keyword, startDate, endDate } = req.query;

    const whereClause = {};

    if (status) whereClause.status = status;
    if (type) whereClause.type = type;
    if (priority) whereClause.priority = priority;
    if (keyword) {
      whereClause[Op.or] = [
        { title: { [Op.like]: `%${keyword}%` } },
        { content: { [Op.like]: `%${keyword}%` } },
        { userName: { [Op.like]: `%${keyword}%` } }
      ];
    }
    if (startDate && endDate) {
      whereClause.createdAt = {
        [Op.between]: [new Date(startDate), new Date(endDate + ' 23:59:59')]
      };
    }

    const result = await CustomerService.findAndCountAll({
      where: whereClause,
      order: [['priority', 'DESC'], ['createdAt', 'DESC']],
      offset: (page - 1) * limit,
      limit: limit
    });

    responseHelper.paginate(res, result.rows, result.count, page, limit);
  } catch (error) {
    console.error('[CustomerService] 获取消息列表失败:', error);
    responseHelper.error(res, '获取失败: ' + error.message);
  }
});

// 获取单个客服消息详情
router.get('/:id', async function (req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return responseHelper.error(res, 'ID不合法');

    const item = await CustomerService.findByPk(id);

    if (!item) return responseHelper.error(res, '消息不存在', 404);

    if (item.status === 'pending') await item.update({ status: 'processing' });

    // 同时获取该工单关联的聊天记录
    const chatHistory = await ChatMessage.findAll({
      where: { consultationId: id },
      order: [['createdAt', 'ASC']],
      limit: 50
    });

    responseHelper.success(res, { ...item.toJSON(), chatHistory }, '获取成功');
  } catch (error) {
    console.error('[CustomerService] 获取详情失败:', error);
    responseHelper.error(res, '获取失败: ' + error.message);
  }
});

// 回复客服消息
router.post('/:id/reply', async function (req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return responseHelper.error(res, 'ID不合法');

    const { replyContent, adminId, adminName } = req.body;

    if (!replyContent || !replyContent.trim()) return responseHelper.error(res, '回复内容不能为空');

    const item = await CustomerService.findByPk(id);
    if (!item) return responseHelper.error(res, '消息不存在', 404);

    await item.update({
      replyContent: replyContent,
      replyAt: new Date(),
      adminId: adminId || null,
      adminName: adminName || '',
      status: item.status === 'pending' || item.status === 'closed' ? 'processing' : item.status
    });

    // 同步写入聊天记录表，供前端聊天界面展示
    await ChatMessage.create({
      sessionId: `cs_${item.userId}_${id}`,
      userId: item.userId,
      senderType: 'service',
      messageType: 'text',
      content: replyContent.trim(),
      consultationId: id,
      isRead: false
    });

    responseHelper.success(res, item, '回复成功');
  } catch (error) {
    console.error('[CustomerService] 回复失败:', error);
    responseHelper.error(res, '回复失败: ' + error.message);
  }
});

// 提交满意度评价（增强版：支持表情+标签+原因+文本）
router.post('/:id/rating', async function (req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return responseHelper.error(res, 'ID不合法');

    const { satisfaction, tags, reason, feedbackText, feedback } = req.body;
    if (!satisfaction || satisfaction < 1 || satisfaction > 5) {
      return responseHelper.error(res, '满意度评分需在1-5之间');
    }

    const item = await CustomerService.findByPk(id);
    if (!item) return responseHelper.error(res, '消息不存在', 404);
    if (item.satisfaction) return responseHelper.error(res, '已评价过了');

    // 组合完整反馈数据
    const fullFeedback = JSON.stringify({
      tags: tags || [],
      reason: reason || null,
      text: feedbackText || feedback || '',
      submittedAt: new Date().toISOString()
    });

    await item.update({ satisfaction, feedback: fullFeedback });

    responseHelper.success(res, { satisfaction, tags, reason, feedbackText }, '感谢您的评价！');
  } catch (error) {
    console.error('[CustomerService] 评价失败:', error);
    responseHelper.error(res, '评价失败: ' + error.message);
  }
});

// 更新状态
router.put('/:id/status', async function (req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return responseHelper.error(res, 'ID不合法');

    const { status, adminId, adminName } = req.body;

    const validStatuses = ['pending', 'processing', 'resolved', 'closed'];
    if (!validStatuses.includes(status)) return responseHelper.error(res, '无效的状态值');

    const updateData = { status };
    if (status === 'resolved') updateData.resolvedAt = new Date();
    if (adminId) {
      updateData.adminId = adminId;
      updateData.adminName = adminName || '';
    }

    const [affectedRows] = await CustomerService.update(updateData, { where: { id: id } });
    if (affectedRows === 0) return responseHelper.error(res, '消息不存在');

    responseHelper.success(res, {}, '更新成功');
  } catch (error) {
    console.error('[CustomerService] 更新状态失败:', error);
    responseHelper.error(res, '更新失败: ' + error.message);
  }
});

// 批量更新状态
router.put('/batch/status', async function (req, res) {
  try {
    const { ids, status } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0) return responseHelper.error(res, '请选择要操作的消息');

    const validStatuses = ['pending', 'processing', 'resolved', 'closed'];
    if (!validStatuses.includes(status)) return responseHelper.error(res, '无效的状态值');

    const updateData = { status };
    if (status === 'resolved') updateData.resolvedAt = new Date();

    const [affectedRows] = await CustomerService.update(updateData, { where: { id: { [Op.in]: ids } } });

    responseHelper.success(res, { affectedRows }, `已更新 ${affectedRows} 条记录`);
  } catch (error) {
    console.error('[CustomerService] 批量更新失败:', error);
    responseHelper.error(res, '批量更新失败: ' + error.message);
  }
});

// 删除消息
router.delete('/:id', async function (req, res) {
  try {
    const id = Number(req.params.id);
    if (!id) return responseHelper.error(res, 'ID不合法');

    const affectedRows = await CustomerService.destroy({ where: { id: id } });
    if (affectedRows === 0) return responseHelper.error(res, '消息不存在');

    responseHelper.success(res, {}, '删除成功');
  } catch (error) {
    console.error('[CustomerService] 删除失败:', error);
    responseHelper.error(res, '删除失败: ' + error.message);
  }
});

// 批量删除
router.delete('/batch', async function (req, res) {
  try {
    const { ids } = req.body;
    if (!ids || !Array.isArray(ids) || ids.length === 0) return responseHelper.error(res, '请选择要删除的消息');

    const affectedRows = await CustomerService.destroy({ where: { id: { [Op.in]: ids } } });
    responseHelper.success(res, { affectedRows }, `已删除 ${affectedRows} 条记录`);
  } catch (error) {
    console.error('[CustomerService] 批量删除失败:', error);
    responseHelper.error(res, '批量删除失败: ' + error.message);
  }
});

// 获取统计数据（并行查询）
router.get('/stats/summary', async function (req, res) {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);

    const [statusStats, typeStats, todayCount, weekCount, pendingCount, avgResponseTimeResult, chatTodayCount] = await Promise.all([
      CustomerService.findAll({ attributes: ['status', [sequelize.fn('COUNT', sequelize.col('id')), 'count']], group: ['status'], raw: true }),
      CustomerService.findAll({ attributes: ['type', [sequelize.fn('COUNT', sequelize.col('id')), 'count']], group: ['type'], raw: true }),
      CustomerService.count({ where: { createdAt: { [Op.gte]: today } } }),
      CustomerService.count({ where: { createdAt: { [Op.gte]: weekAgo } } }),
      CustomerService.count({ where: { status: 'pending' } }),
      CustomerService.findAll({ attributes: [[sequelize.fn('TIMESTAMPDIFF', sequelize.literal('MINUTE'), sequelize.col('createdAt'), sequelize.col('replyAt')), 'responseMinutes']], where: { replyAt: { [Op.ne]: null }, createdAt: { [Op.ne]: null } }, raw: true }),
      ChatMessage.count({ where: { senderType: 'user', createdAt: { [Op.gte]: today } } })
    ]);

    let avgResponseTime = '暂无数据';
    if (avgResponseTimeResult.length > 0) {
      const totalMinutes = avgResponseTimeResult.reduce((sum, r) => sum + (Number(r.responseMinutes) || 0), 0);
      const avgMinutes = Math.round(totalMinutes / avgResponseTimeResult.length);
      if (avgMinutes < 1) avgResponseTime = '1分钟内';
      else if (avgMinutes < 60) avgResponseTime = `${avgMinutes}分钟`;
      else { const h = Math.floor(avgMinutes / 60), m = avgMinutes % 60; avgResponseTime = m > 0 ? `${h}小时${m}分钟` : `${h}小时`; }
    }

    responseHelper.success(res, {
      totalByStatus: statusStats,
      totalByType: typeStats,
      todayCount,
      weekCount,
      pendingCount,
      avgResponseTime,
      chatTodayCount
    }, '获取统计成功');
  } catch (error) {
    console.error('[CustomerService] 获取统计失败:', error);
    responseHelper.error(res, '获取统计失败: ' + error.message);
  }
});


// ==================== 用户端 - 原有接口 ====================

// 用户端：提交咨询（同时写入聊天记录）
router.post('/', async function (req, res) {
  try {
    const { userId, userName, userAvatar, type, title, content, images, orderId, productId } = req.body;

    if (!userId) return responseHelper.error(res, '用户ID不能为空');
    if (!title || !title.trim()) return responseHelper.error(res, '标题不能为空');
    if (!content || !content.trim()) return responseHelper.error(res, '内容不能为空');

    const serviceItem = await CustomerService.create({
      userId, userName: userName || '', userAvatar: userAvatar || null,
      type: type || 'consultation', title: title.trim(), content: content.trim(),
      images: images ? JSON.stringify(images) : null,
      orderId: orderId || null, productId: productId || null,
      status: 'pending', priority: 'normal'
    });

    // 同步创建聊天消息
    const sessionId = generateSessionId(userId);
    await ChatMessage.create({
      sessionId, userId, senderType: 'user', messageType: 'consultation',
      content: `[${getTypeLabel(type)}] ${title.trim()}\n${content.trim()}`,
      imageUrl: images?.[0] || null,
      consultationId: serviceItem.id,
      isRead: false,
      metadata: JSON.stringify({ type, title: title.trim(), images: images || [] })
    });

    responseHelper.success(res, serviceItem, '提交成功，我们会尽快回复您！');
  } catch (error) {
    console.error('[CustomerService] 提交失败:', error);
    responseHelper.error(res, '提交失败: ' + error.message);
  }
});

// 用户端：获取我的咨询记录
router.get('/user/:userId/list', async function (req, res) {
  try {
    const userId = Number(req.params.userId);
    if (!userId) return responseHelper.error(res, '用户ID不合法');

    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.pageSize) || 10));
    const { status } = req.query;

    const where = { userId };
    if (status && ['pending', 'processing', 'resolved', 'closed'].includes(status)) where.status = status;

    const result = await CustomerService.findAndCountAll({
      where, order: [['createdAt', 'DESC']],
      offset: (page - 1) * limit, limit: limit
    });

    responseHelper.paginate(res, result.rows, result.count, page, limit);
  } catch (error) {
    console.error('[CustomerService] 获取用户记录失败:', error);
    responseHelper.error(res, '获取失败: ' + error.message);
  }
});


// ==================== 聊天式客服接口（新增）====================

// 发送聊天消息
router.post('/chat/send', async function (req, res) {
  try {
    const { userId, content, messageType, imageUrl } = req.body;

    if (!userId) return responseHelper.error(res, '用户ID不能为空');
    if (!content && !imageUrl) return responseHelper.error(res, '消息内容不能为空');

    const sessionId = generateSessionId(userId);
    const msgType = messageType || (imageUrl ? 'image' : 'text');

    // 保存用户消息
    const userMsg = await ChatMessage.create({
      sessionId, userId, senderType: 'user', messageType: msgType,
      content: content || '', imageUrl: imageUrl || null, isRead: true
    });

    // 智能匹配快捷问题回复
    const autoReply = await matchQuickReply(content);

    // 保存客服自动回复
    const serviceMsg = await ChatMessage.create({
      sessionId, userId, senderType: 'service', messageType: autoReply.type,
      content: autoReply.content,
      relatedQuestions: autoReply.related ? JSON.stringify(autoReply.related) : null,
      isRead: false
    });

    responseHelper.success(res, {
      userMessage: userMsg,
      serviceMessage: serviceMsg,
      matchedQuickQuestion: autoReply.matched
    }, '发送成功');
  } catch (error) {
    console.error('[Chat] 发送消息失败:', error);
    responseHelper.error(res, '发送失败: ' + error.message);
  }
});

// 获取聊天历史记录
router.get('/chat/history/:userId', async function (req, res) {
  try {
    const userId = Number(req.params.userId);
    if (!userId) return responseHelper.error(res, '用户ID不合法');

    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.pageSize) || 50));
    const { senderType, sinceId } = req.query;

    const where = { userId };
    if (senderType) where.senderType = senderType;
    if (sinceId) where.id = { [Op.gt]: Number(sinceId) };

    const result = await ChatMessage.findAndCountAll({
      where,
      order: [['createdAt', 'ASC']],
      offset: (page - 1) * limit,
      limit: limit
    });

    // 格式化返回数据，解析JSON字段
    const messages = result.rows.map(msg => {
      const json = msg.toJSON();
      if (json.relatedQuestions) {
        try { json.relatedQuestions = JSON.parse(json.relatedQuestions); } catch (e) { json.relatedQuestions = []; }
      }
      if (json.metadata) {
        try { json.metadata = JSON.parse(json.metadata); } catch (e) { json.metadata = null; }
      }
      return json;
    });

    responseHelper.paginate(res, messages, result.count, page, limit);
  } catch (error) {
    console.error('[Chat] 获取历史失败:', error);
    responseHelper.error(res, '获取失败: ' + error.message);
  }
});

// 获取"猜你想问"快捷问题列表
router.get('/chat/quick-questions', async function (req, res) {
  try {
    const count = Math.min(10, Math.max(4, parseInt(req.query.count) || 4));

    const allQuestions = QUICK_QUESTIONS_POOL.sort(() => Math.random() - 0.5).slice(0, count);

    responseHelper.success(res, allQuestions, '获取成功');
  } catch (error) {
    responseHelper.error(res, '获取失败: ' + error.message);
  }
});

// 获取FAQ常见问题列表
router.get('/chat/faq', async function (req, res) {
  try {
    const { category } = req.query;
    let faqs = FAQ_LIST;

    if (category) {
      faqs = faqs.filter(f => f.category === category);
    }

    responseHelper.success(res, faqs, '获取成功');
  } catch (error) {
    responseHelper.error(res, '获取失败: ' + error.message);
  }
});

// 聊天式提交评价（独立于工单的通用评价）
router.post('/chat/rating', async function (req, res) {
  try {
    const { userId, satisfaction, tags, reason, feedbackText } = req.body;

    if (!satisfaction || satisfaction < 1 || satisfaction > 5) {
      return responseHelper.error(res, '满意度评分需在1-5之间');
    }

    // 记录到聊天历史作为系统消息
    const sessionId = generateSessionId(userId || 0);
    await ChatMessage.create({
      sessionId, userId: userId || 0, senderType: 'system', messageType: 'text',
      content: `用户提交了${satisfaction}星评价`,
      metadata: JSON.stringify({ type: 'rating', satisfaction, tags, reason, feedbackText, createdAt: new Date().toISOString() }),
      isRead: true
    });

    // 如果有关联的未评价工单，也同步更新
    if (userId) {
      const unresolvedTicket = await CustomerService.findOne({
        where: { userId, status: 'resolved', satisfaction: null },
        order: [['updated_at', 'DESC']]
      });
      if (unresolvedTicket) {
        await unresolvedTicket.update({
          satisfaction,
          feedback: JSON.stringify({ tags: tags || [], reason: reason || null, text: feedbackText || '' })
        });
      }
    }

    responseHelper.success(res, { satisfaction, tags, reason, feedbackText }, '感谢您的评价！');
  } catch (error) {
    console.error('[Chat] 评价失败:', error);
    responseHelper.error(res, '评价失败: ' + error.message);
  }
});

// 标记消息已读
router.put('/chat/read/:userId', async function (req, res) {
  try {
    const userId = Number(req.params.userId);
    if (!userId) return responseHelper.error(res, '用户ID不合法');

    await ChatMessage.update(
      { isRead: true },
      { where: { userId, senderType: 'service', isRead: false } }
    );

    responseHelper.success(res, {}, '标记成功');
  } catch (error) {
    responseHelper.error(res, '操作失败: ' + error.message);
  }
});

// 获取未读消息数
router.get('/chat/unread/:userId', async function (req, res) {
  try {
    const userId = Number(req.params.userId);
    if (!userId) return responseHelper.error(res, '用户ID不合法');

    const count = await ChatMessage.count({
      where: { userId, senderType: 'service', isRead: false }
    });

    responseHelper.success(res, { unreadCount: count }, '获取成功');
  } catch (error) {
    responseHelper.error(res, '获取失败: ' + error.message);
  }
});


// ==================== 工具函数 ====================

function generateSessionId(userId) {
  const now = new Date();
  return `chat_${userId}_${now.getFullYear()}${String(now.getMonth()+1).padStart(2,'0')}${String(now.getDate()).padStart(2,'0')}`;
}

function getTypeLabel(type) {
  const map = { consultation: '咨询', complaint: '投诉', suggestion: '建议', after_sale: '售后', other: '其他' };
  return map[type] || type;
}

async function matchQuickReply(content) {
  if (!content) return { type: 'text', content: '感谢您的反馈！请问有什么可以帮助您的？', related: null, matched: false };

  const text = content.toLowerCase().trim();

  for (const item of QUICK_REPLY_RULES) {
    if (item.keywords.some(k => text.includes(k))) {
      return {
        type: 'quick_reply',
        content: item.reply,
        related: item.related || null,
        matched: true
      };
    }
  }

  return {
    type: 'text',
    content: '感谢您的反馈！我们已收到您的消息。如需更详细的帮助，您可以点击"咨询问题"提交正式工单，会有专人跟进处理。',
    related: [
      { prefix: '', text: '提交正式咨询工单' },
      { prefix: '', text: '查看常见问题解答' }
    ],
    matched: false
  };
}


// ==================== 数据配置 ====================

const QUICK_QUESTIONS_POOL = [
  { id: 1, text: '如何修改收货地址？', hot: false, category: 'account' },
  { id: 2, text: '订单如何取消？', hot: false, category: 'order' },
  { id: 3, text: '优惠券如何使用？', hot: false, category: 'coupon' },
  { id: 4, text: '如何申请退款？', hot: false, category: 'after-sale' },
  { id: 5, text: '账户无法正常使用', hot: false, category: 'account' },
  { id: 6, text: '商品发货时间说明', hot: true, category: 'logistics' },
  { id: 7, text: '积分如何获取和使用？', hot: false, category: 'points' },
  { id: 8, text: '查看客服热线联系方式', hot: false, category: 'contact' },
  { id: 9, text: '为什么领取优惠券失败了？', hot: true, category: 'coupon' },
  { id: 10, text: '如何查看交易明细？', hot: false, category: 'order' }
];

const FAQ_LIST = [
  { id: 1, question: '如何修改收货地址？', answer: '进入"我的"页面 → 点击"地址管理" → 选择要修改的地址进行编辑，或点击"新建地址"添加新地址。', category: 'account' },
  { id: 2, question: '订单如何取消？', answer: '在"我的订单"中找到对应订单，状态为"待付款"或"待发货"时可以点击"取消订单"按钮进行操作。', category: 'order' },
  { id: 3, question: '优惠券如何使用？', answer: '在结算页面选择可用优惠券即可抵扣相应金额。每张优惠券有使用条件和有效期限制。', category: 'coupon' },
  { id: 4, question: '如何申请退款？', answer: '进入订单详情页 → 点击"申请售后" → 选择退款原因并提交 → 客服审核后退款将原路返回。', category: 'after-sale' },
  { id: 5, question: '商品多久能发货？', answer: '一般情况下订单支付后24小时内发货，大促期间可能延长至48小时。具体以商品页面显示为准。', category: 'logistics' },
  { id: 6, question: '积分如何获取？', answer: '每日签到、完成订单、参与活动、分享商品等方式均可获得积分。积分可在积分商城兑换商品或抵扣现金。', category: 'points' },
  { id: 7, question: '忘记密码怎么办？', answer: '点击登录页面的"忘记密码"，通过手机验证码或邮箱链接重置密码。', category: 'account' },
  { id: 8, question: '联系客服的方式有哪些？', answer: '1. 在线客服（当前页面）\n2. 客服热线：400-XXX-XXXX（工作日9:00-21:00）\n3. 官方邮箱：service@babycity.com', category: 'contact' }
];

const QUICK_REPLY_RULES = [
  {
    keywords: ['地址', '收货', '修改地址'],
    reply: '关于收货地址修改：您可以在"我的"→"地址管理"中进行修改。如果订单已发货，建议您联系快递员直接更改配送地址哦~',
    related: [
      { prefix: '', text: '订单已发货如何改地址' },
      { prefix: '', text: '如何添加新的收货地址' }
    ]
  },
  {
    keywords: ['取消', '退单', '不要了'],
    reply: '关于订单取消：\n• 待付款状态可直接取消\n• 待发货状态可申请取消\n• 已发货需先拒收再申请退款\n需要我帮您处理吗？',
    related: [
      { prefix: '', text: '如何申请退款' },
      { prefix: '', text: '退款多久到账' }
    ]
  },
  {
    keywords: ['优惠券', '红包', '优惠'],
    reply: '关于优惠券使用：\n• 在结算时自动匹配最优优惠券\n• 可手动选择其他可用券\n• 注意查看使用门槛和有效期\n如有领取问题，请告诉我具体提示~',
    related: [
      { prefix: '', text: '为什么领不了优惠券' },
      { prefix: '', text: '优惠券使用规则说明' }
    ]
  },
  {
    keywords: ['退款', '退货', '售后'],
    reply: '关于售后退款：\n1. 进入订单详情页\n2. 点击"申请售后"\n3. 选择原因并填写说明\n4. 上传凭证图片（如有）\n5. 等待客服审核\n一般1-3个工作日内处理完毕。',
    related: [
      { prefix: '', text: '退款流程详细说明' },
      { prefix: '', text: '退款多久到账' }
    ]
  },
  {
    keywords: ['物流', '发货', '快递', '配送'],
    reply: '关于物流查询：\n• 一般24小时内发货\n• 大促期可能48小时\n• 可在订单详情查看物流信息\n如遇异常可随时联系我们协助查询~',
    related: [
      { prefix: '', text: '物流信息一直不更新怎么办' },
      { prefix: '', text: '如何修改配送时间' }
    ]
  },
  {
    keywords: ['积分', '签到'],
    reply: '关于积分：\n• 每日签到可获得积分\n• 下单消费返积分\n• 积分可在积分商城兑换好物\n• 也可在下单时抵扣现金\n具体规则详见积分中心~',
    related: [
      { prefix: '', text: '积分兑换商城入口' },
      { prefix: '', text: '积分过期规则' }
    ]
  },
  {
    keywords: ['密码', '登录', '账号'],
    reply: '关于账号问题：\n• 忘记密码可通过手机号重置\n• 账号异常请联系人工客服\n• 如遇登录困难，建议清除缓存后重试',
    related: [
      { prefix: '', text: '如何重置登录密码' },
      { prefix: '', text: '账号被锁定怎么办' }
    ]
  },
  {
    keywords: ['投诉', '建议', '意见', '不满'],
    reply: '非常重视您的反馈！您可以：\n1. 在此直接描述问题\n2. 或点击"咨询问题"提交正式工单\n我们会认真对待每一条建议，持续改进服务品质。',
    related: [
      { prefix: '', text: '提交正式投诉建议' },
      { prefix: '', text: '查看投诉处理进度' }
    ]
  }
];

module.exports = router;
