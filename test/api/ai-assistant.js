import request from '@/utils/request.js'

const BASE = '/ai-assistant'

export const sendAiMessageApi = (data) => request({
    url: `${BASE}/chat`,
    method: 'POST',
    data
})

export const getAiHistoryApi = (sessionId, params) => request({
    url: `${BASE}/history/${sessionId}`,
    method: 'GET',
    params
})

export const getAiSessionsApi = () => request({
    url: `${BASE}/sessions`,
    method: 'GET'
})

export const createAiSessionApi = (data) => request({
    url: `${BASE}/session`,
    method: 'POST',
    data
})

export const deleteAiSessionApi = (sessionId) => request({
    url: `${BASE}/session/${sessionId}`,
    method: 'DELETE'
})

export const getAiRecommendationsApi = (params) => request({
    url: `${BASE}/recommendations`,
    method: 'GET',
    params
})

export const getAiSuggestionsApi = () => request({
    url: `${BASE}/suggestions`,
    method: 'GET'
})