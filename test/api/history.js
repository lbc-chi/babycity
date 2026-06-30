import request from '@/utils/request.js'

const BASE_URL = '/browsing-history'

export const getBrowsingHistoryApi = (params = {}) => {
    return request({
        url: BASE_URL,
        method: 'GET',
        data: params
    })
}

export const addBrowsingHistoryApi = (data) => {
    return request({
        url: BASE_URL,
        method: 'POST',
        data
    })
}

export const deleteBrowsingHistoryApi = (id) => {
    return request({
        url: `${BASE_URL}/${id}`,
        method: 'DELETE'
    })
}

export const clearBrowsingHistoryApi = () => {
    return request({
        url: BASE_URL,
        method: 'DELETE'
    })
}
