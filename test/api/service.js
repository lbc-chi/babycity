import request from '@/utils/request.js'
import { uploadImageApi } from './order.js'

const BASE_URL = '/customer-service/v2'

// ==================== 会话管理 ====================
export const createSessionApi = (data) => {
	return request({ url: `${BASE_URL}/session`, method: 'POST', data })
}

export const getCurrentSessionApi = (userId) => {
	return request({ url: `${BASE_URL}/session/current/${userId}`, method: 'GET' })
}

// ==================== 工单 ====================
export const submitTicketApi = (data) => {
	return request({ url: `${BASE_URL}/ticket`, method: 'POST', data })
}

export const getMyTicketsApi = (params) => {
	return request({ url: `${BASE_URL}/ticket/my/${params.userId}`, method: 'GET', params })
}

// 获取我的咨询（与工单同义，用于个人中心展示）
export const getMyConsultationsApi = (params) => {
	return request({ url: `${BASE_URL}/ticket/my/${params.userId}`, method: 'GET', params })
}

export const getTicketDetailApi = (id) => {
	return request({ url: `${BASE_URL}/ticket/${id}`, method: 'GET' })
}

// ==================== 聊天消息 ====================
export const sendChatMessageApi = (data) => {
	return request({ url: `${BASE_URL}/chat/send`, method: 'POST', data })
}

export const getChatHistoryApi = (params) => {
	return request({ url: `${BASE_URL}/chat/history`, method: 'GET', params })
}

export const markChatReadApi = (sessionId) => {
	return request({ url: `${BASE_URL}/chat/read?sessionId=${sessionId}`, method: 'PUT' })
}

export const getUnreadCountApi = (userId) => {
	return request({ url: `${BASE_URL}/chat/unread/${userId}`, method: 'GET' })
}

// ==================== 猜你想问 / FAQ ====================
export const getQuickQuestionsApi = (count = 4) => {
	return request({ url: `${BASE_URL}/chat/quick-questions?count=${count}`, method: 'GET' })
}

export const getFaqListApi = (category) => {
	return request({ url: `${BASE_URL}/chat/faq`, method: 'GET', params: category ? { category } : {} })
}

// ==================== 评价 ====================
export const submitTicketRatingApi = (id, data) => {
	return request({ url: `${BASE_URL}/ticket/${id}/rating`, method: 'POST', data })
}

export const submitChatRatingApi = (data) => {
	return request({ url: `${BASE_URL}/chat/rating`, method: 'POST', data })
}

export { uploadImageApi }
