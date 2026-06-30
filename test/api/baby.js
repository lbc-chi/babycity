import request from '@/utils/request.js'

// 获取宝宝列表
export function getBabyListApi() {
  return request({
    url: '/baby/list',
    method: 'GET'
  })
}

// 获取默认宝宝
export function getDefaultBabyApi() {
  return request({
    url: '/baby/default',
    method: 'GET'
  })
}

// 获取宝宝详情
export function getBabyDetailApi(id) {
  return request({
    url: `/baby/${id}`,
    method: 'GET'
  })
}

// 添加宝宝
export function addBabyApi(data) {
  return request({
    url: '/baby',
    method: 'POST',
    data
  })
}

// 更新宝宝信息
export function updateBabyApi(id, data) {
  return request({
    url: `/baby/${id}`,
    method: 'PUT',
    data
  })
}

// 删除宝宝
export function deleteBabyApi(id) {
  return request({
    url: `/baby/${id}`,
    method: 'DELETE'
  })
}

// 设置默认宝宝
export function setDefaultBabyApi(id) {
  return request({
    url: `/baby/${id}/default`,
    method: 'PUT'
  })
}