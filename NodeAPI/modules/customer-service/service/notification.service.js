const chatRepo = require('../repository/chat-message.repo');
const sessionRepo = require('../repository/session.repo');

class NotificationService {
  async sendSystemMessage(sessionId, content, metadata) {
    return await chatRepo.create({
      sessionId,
      userId: 0,
      senderType: 'system',
      messageType: 'system_notice',
      content,
      metadata: metadata ? JSON.stringify(metadata) : null
    });
  }

  async sendWelcomeMessage(sessionId, userId) {
    const welcomeContent = '您好！BabyCity智能客服为您服务，请问有什么可以帮助您的？';
    await this.sendSystemMessage(sessionId, welcomeContent, { type: 'welcome' });
    return welcomeContent;
  }

  async sendTicketCreatedNotice(sessionId, ticketNo) {
    return await this.sendSystemMessage(
      sessionId,
      `您的工单 ${ticketNo} 已创建成功，我们会尽快为您处理。`,
      { type: 'ticket_created', ticketNo }
    );
  }

  async sendStatusChangeNotice(sessionId, oldStatus, newStatus) {
    const statusTexts = {
      pending: '待处理',
      assigned: '已分配',
      processing: '处理中',
      resolved: '已解决',
      closed: '已关闭'
    };
    return await this.sendSystemMessage(
      sessionId,
      `工单状态更新：${statusTexts[oldStatus]} → ${statusTexts[newStatus]}`,
      { type: 'status_change', oldStatus, newStatus }
    );
  }

  async sendAgentJoinedNotice(sessionId, agentName) {
    return await this.sendSystemMessage(
      sessionId,
      `客服 ${agentName || '小蜜'} 已接入会话，正在为您服务`,
      { type: 'agent_joined', agentName }
    );
  }

  async sendOfflineNotice(sessionId) {
    return await this.sendSystemMessage(
      sessionId,
      '当前非服务时间（9:00-21:00），您可以留言，我们会在工作时间尽快回复您。',
      { type: 'off_hours' }
    );
  }
}

module.exports = new NotificationService();
