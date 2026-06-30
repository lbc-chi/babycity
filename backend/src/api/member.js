import request from '@/utils/request'

export function getMemberList(params) {
  return request({
    url: '/admin/users',
    method: 'get',
    params
  })
}

export function getMemberStats() {
  return request({
    url: '/admin/users/stats',
    method: 'get'
  })
}

export function getMemberDetail(id) {
  return request({
    url: `/admin/users/${id}`,
    method: 'get'
  })
}

export function updateMember(id, data) {
  return request({
    url: `/admin/users/${id}`,
    method: 'put',
    data
  })
}

export function updateMemberStatus(id, isactive) {
  return request({
    url: `/admin/users/${id}/status`,
    method: 'put',
    data: { isactive }
  })
}

export function updateMemberLevel(id, level) {
  return request({
    url: `/admin/users/${id}/level`,
    method: 'put',
    data: { level }
  })
}

export function getMemberOrders(id) {
  return request({
    url: `/admin/users/${id}/orders`,
    method: 'get'
  })
}

export function getMemberLevelList() {
  return request({
    url: '/member-levels',
    method: 'get'
  })
}

export function createMemberLevel(data) {
  return request({
    url: '/member-levels',
    method: 'post',
    data
  })
}

export function updateLevelDefinition(id, data) {
  return request({
    url: `/member-levels/${id}`,
    method: 'put',
    data
  })
}

export function deleteMemberLevel(id) {
  return request({
    url: `/member-levels/${id}`,
    method: 'delete'
  })
}

// ===== 新增会员管理功能 =====

export function createMember(data) {
  return request({
    url: '/admin/users',
    method: 'post',
    data
  })
}

export function changeMemberPoints(id, amount, reason) {
  return request({
    url: `/admin/users/${id}/points`,
    method: 'post',
    data: { amount, reason }
  })
}

export function getMemberPointsLog(id, params) {
  return request({
    url: `/admin/users/${id}/points/log`,
    method: 'get',
    params
  })
}

export function getMemberLogs(id, params) {
  return request({
    url: `/admin/users/${id}/logs`,
    method: 'get',
    params
  })
}

export function batchUpdateMemberStatus(data) {
  return request({
    url: '/admin/users/batch/status',
    method: 'post',
    data
  })
}

export function batchUpdateMemberLevel(data) {
  return request({
    url: '/admin/users/batch/level',
    method: 'post',
    data
  })
}

export function exportMembers(params) {
  return request({
    url: '/admin/users/export',
    method: 'get',
    params,
    responseType: 'blob'
  })
}