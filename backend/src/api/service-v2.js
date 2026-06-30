import request from '@/utils/request'

const BASE = '/customer-service/v2'

// ==================== 会话管理 ====================
export function getSessionList(params) {
  return request({
    url: `${BASE}/session/list`,
    method: 'get',
    params
  })
}

export function getSessionDetail(sessionId) {
  return request({
    url: `${BASE}/session/${sessionId}/detail`,
    method: 'get'
  })
}

export function createSessionApi(data) {
  return request({
    url: `${BASE}/session`,
    method: 'post',
    data
  })
}

export function closeSessionApi(sessionId, data) {
  return request({
    url: `${BASE}/session/${sessionId}/close`,
    method: 'put',
    data
  })
}

// ==================== 聊天消息 ====================
export function sendMessageAsAgent(data) {
  return request({
    url: `${BASE}/chat/send-as-agent`,
    method: 'post',
    data
  })
}

export function getChatHistory(params) {
  return request({
    url: `${BASE}/chat/history`,
    method: 'get',
    params
  })
}

export function getChatByUser(userId, params) {
  return request({
    url: `${BASE}/chat/history/${userId}`,
    method: 'get',
    params
  })
}

export function markChatRead(sessionId) {
  return request({
    url: `${BASE}/chat/read`,
    method: 'put',
    data: { sessionId }
  })
}

export function getUnreadCount(userId) {
  return request({
    url: `${BASE}/chat/unread/${userId}`,
    method: 'get'
  })
}

// ==================== 工单管理 ====================
export function getTicketList(params) {
  return request({
    url: `${BASE}/ticket/list`,
    method: 'get',
    params
  })
}

export function getTicketDetail(id) {
  return request({
    url: `${BASE}/ticket/${id}`,
    method: 'get'
  })
}

export function updateTicketStatus(data) {
  return request({
    url: `${BASE}/ticket/status`,
    method: 'put',
    data
  })
}

export function assignTicket(data) {
  return request({
    url: `${BASE}/ticket/assign`,
    method: 'put',
    data
  })
}

export function batchUpdateTicketStatus(data) {
  return request({
    url: `${BASE}/ticket/batch-status`,
    method: 'put',
    data
  })
}

export function replyTicket(data) {
  return request({
    url: `${BASE}/ticket/reply`,
    method: 'post',
    data
  })
}

export function submitTicketRatingApi(id, data) {
  return request({
    url: `${BASE}/ticket/${id}/rating`,
    method: 'post',
    data
  })
}

export function deleteTicket(id) {
  return request({
    url: `${BASE}/ticket/${id}`,
    method: 'delete'
  })
}

// ==================== 坐席管理 ====================
export function getAgentList(params) {
  return request({
    url: `${BASE}/agent/list`,
    method: 'get',
    params
  })
}

export function getAgentPerformance(params) {
  return request({
    url: `${BASE}/agent/performance`,
    method: 'get',
    params
  })
}

export function updateAgentStatus(data) {
  return request({
    url: `${BASE}/agent/status`,
    method: 'put',
    data
  })
}

// ==================== 统计 ====================
export function getStatsSummary(params) {
  return request({
    url: `${BASE}/stats/summary`,
    method: 'get',
    params
  })
}

export function getStatsTrend(params) {
  return request({
    url: `${BASE}/stats/trend`,
    method: 'get',
    params
  })
}

// ==================== 评价管理 ====================
export function getRatingList(params) {
  return request({
    url: `${BASE}/rating/list`,
    method: 'get',
    params
  })
}

export function getRatingReport(params) {
  return request({
    url: `${BASE}/rating/report`,
    method: 'get',
    params
  })
}

// ==================== 知识库 ====================
export function getKnowledgeList(params) {
  return request({
    url: `${BASE}/knowledge/list`,
    method: 'get',
    params
  })
}

export function createKnowledge(data) {
  return request({
    url: `${BASE}/knowledge/create`,
    method: 'post',
    data
  })
}

export function updateKnowledge(id, data) {
  return request({
    url: `${BASE}/knowledge/${id}`,
    method: 'put',
    data
  })
}

export function deleteKnowledge(id) {
  return request({
    url: `${BASE}/knowledge/${id}`,
    method: 'delete'
  })
}

export function searchKnowledge(params) {
  return request({
    url: `${BASE}/knowledge/search`,
    method: 'get',
    params
  })
}

export function getKnowledgeCategories() {
  return request({
    url: `${BASE}/knowledge/categories`,
    method: 'get'
  })
}

// ==================== 快捷回复 ====================
export function getQuickReplyList(params) {
  return request({
    url: `${BASE}/quick-reply/list`,
    method: 'get',
    params
  })
}

export function createQuickReply(data) {
  return request({
    url: `${BASE}/quick-reply/create`,
    method: 'post',
    data
  })
}

export function updateQuickReply(id, data) {
  return request({
    url: `${BASE}/quick-reply/${id}`,
    method: 'put',
    data
  })
}

export function deleteQuickReply(id) {
  return request({
    url: `${BASE}/quick-reply/${id}`,
    method: 'delete'
  })
}

// ==================== FAQ ====================
export function getFaqList(params) {
  return request({
    url: `${BASE}/faq/list`,
    method: 'get',
    params
  })
}
