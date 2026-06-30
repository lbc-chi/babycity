const knowledgeRepo = require('../repository/knowledge.repo');
const { CsFaq } = require('../../../models');

class AiReplyService {
  constructor() {
    this.replyRules = [
      {
        keywords: ['地址', '收货', '修改地址', '配送地址', '收货地址'],
        reply: '关于收货地址修改：\n1. 进入"我的"页面\n2. 点击"地址管理"\n3. 选择要修改的地址进行编辑\n4. 如果订单已发货，建议联系快递员直接更改配送地址哦~',
        related: [
          { prefix: '', text: '订单已发货如何修改配送地址' },
          { prefix: '', text: '如何添加新的收货地址' }
        ],
        category: 'account'
      },
      {
        keywords: ['取消', '退单', '不要了', '不想要'],
        reply: '关于订单取消：\n• 待付款状态：可直接在订单详情页点击"取消订单"\n• 待发货状态：可申请取消，等待商家确认\n• 已发货状态：需要先拒收再申请退款\n需要我帮您处理吗？',
        related: [
          { prefix: '', text: '如何申请退款' },
          { prefix: '', text: '退款多久能到账' }
        ],
        category: 'order'
      },
      {
        keywords: ['优惠券', '红包', '优惠', '领券', '领取优惠券', '领不了'],
        reply: '关于优惠券使用：\n• 在结算页面自动匹配最优优惠券\n• 可手动选择其他可用券（注意使用门槛和有效期）\n• 如遇领取问题，请告诉我具体提示信息~',
        related: [
          { prefix: '', text: '为什么领取不了优惠券' },
          { prefix: '', text: '优惠券使用规则说明' }
        ],
        category: 'coupon'
      },
      {
        keywords: ['退款', '退货', '售后', '申请退款', '申请售后'],
        reply: '关于售后退款流程：\n1. 进入订单详情页\n2. 点击"申请售后"按钮\n3. 选择退款原因并填写说明\n4. 上传凭证图片（如有）\n5. 等待客服审核，一般1-3个工作日内处理完毕',
        related: [
          { prefix: '', text: '退款流程详细说明' },
          { prefix: '', text: '退款多久到账' }
        ],
        category: 'after-sale'
      },
      {
        keywords: ['物流', '发货', '快递', '配送', '查物流', '物流信息', '什么时候发货'],
        reply: '关于物流查询：\n• 一般支付后24小时内发货\n• 大促期间可能延长至48小时\n• 可在订单详情页查看实时物流信息\n如遇异常可随时联系我们协助查询~',
        related: [
          { prefix: '', text: '物流信息一直不更新怎么办' },
          { prefix: '', text: '如何修改配送时间' }
        ],
        category: 'logistics'
      },
      {
        keywords: ['积分', '签到', '积分怎么获得', '积分兑换'],
        reply: '关于积分获取与使用：\n• 每日签到可获得积分\n• 下单消费返积分\n• 积分可在积分商城兑换好物\n• 也可在下单时抵扣现金\n具体规则详见积分中心~',
        related: [
          { prefix: '', text: '积分商城入口' },
          { prefix: '', text: '积分过期规则说明' }
        ],
        category: 'points'
      },
      {
        keywords: ['密码', '登录', '账号', '忘记密码', '无法登录', '登不上'],
        reply: '关于账号安全：\n• 忘记密码可通过手机号重置\n• 账号异常请联系人工客服\n• 建议定期更换密码保障安全\n如遇登录困难，建议清除缓存后重试~',
        related: [
          { prefix: '', text: '如何重置登录密码' },
          { prefix: '', text: '账号被锁定怎么办' }
        ],
        category: 'account'
      },
      {
        keywords: ['投诉', '建议', '意见', '不满', '差评', '举报'],
        reply: '非常重视您的反馈！您可以：\n1. 在此直接描述您的问题\n2. 或点击"咨询问题"提交正式工单\n我们会认真对待每一条建议，持续改进服务品质。',
        related: [
          { prefix: '', text: '提交正式投诉建议' },
          { prefix: '', text: '查看投诉处理进度' }
        ],
        category: 'complaint'
      }
    ];
  }

  async processMessage(content) {
    if (!content) return this.getDefaultReply();

    const text = content.toLowerCase().trim();

    for (const rule of this.replyRules) {
      if (rule.keywords.some(k => text.includes(k))) {
        const knowledge = await knowledgeRepo.searchByKeyword(rule.keywords[0], 1);
        return {
          content: rule.reply,
          messageType: 'quick_reply',
          senderType: 'bot',
          related: rule.related,
          matchedKnowledge: knowledge[0] || null,
          suggestedAction: null
        };
      }
    }

    const dbMatch = await knowledgeRepo.searchByKeyword(text, 1);
    if (dbMatch.length > 0 && dbMatch[0].answer) {
      const k = dbMatch[0];
      await knowledgeRepo.incrementClick(k.id);
      return {
        content: k.answer,
        messageType: 'quick_reply',
        senderType: 'bot',
        related: [],
        matchedKnowledge: k,
        suggestedAction: null
      };
    }

    return this.getDefaultReply();
  }

  getDefaultReply() {
    return {
      content: '感谢您的反馈！我们已收到您的消息。如需更详细的帮助，您可以：\n1. 点击"猜你想问"中的常见问题\n2. 或提交正式工单，会有专人跟进处理',
      messageType: 'text',
      senderType: 'bot',
      related: [
        { prefix: '', text: '提交正式咨询工单' },
        { prefix: '', text: '查看常见问题解答' }
      ],
      matchedKnowledge: null,
      suggestedAction: null
    };
  }

  getQuickQuestions(count = 4) {
    const allQuestions = [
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

    const shuffled = [...allQuestions].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, count);
  }

  async getFaqList(category) {
    let faqs = await CsFaq.findAll({
      where: category ? { category } : {},
      order: [['sortOrder', 'DESC'], ['isHot', 'DESC']],
      limit: 20
    });
    return faqs.map(f => f.toJSON());
  }
}

module.exports = new AiReplyService();
