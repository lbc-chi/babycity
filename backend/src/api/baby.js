import request from '@/utils/request'

// 获取宝宝列表（分页）
export function getBabyList(params) {
  return request({
    url: '/baby/admin/list',
    method: 'get',
    params
  })
}

// 获取用户列表（筛选用）
export function getUserList() {
  return request({
    url: '/baby/admin/users',
    method: 'get'
  })
}

// 更新宝宝信息
export function updateBaby(id, data) {
  return request({
    url: `/baby/admin/${id}`,
    method: 'put',
    data
  })
}

// 删除宝宝
export function deleteBaby(id) {
  return request({
    url: `/baby/admin/${id}`,
    method: 'delete'
  })
}

// 创建宝宝
export function createBaby(data) {
  return request({
    url: '/baby',
    method: 'post',
    data
  })
}
