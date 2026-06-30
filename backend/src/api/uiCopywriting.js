import request from '@/utils/request'

const BASE_URL = '/cms/admin/ui-copywritings'

export function getUiCopywritingList(params) {
  return request({
    url: BASE_URL,
    method: 'GET',
    params
  })
}

export function createUiCopywriting(data) {
  return request({
    url: BASE_URL,
    method: 'POST',
    data
  })
}

export function updateUiCopywriting(id, data) {
  return request({
    url: `${BASE_URL}/${id}`,
    method: 'PUT',
    data
  })
}

export function deleteUiCopywriting(id) {
  return request({
    url: `${BASE_URL}/${id}`,
    method: 'DELETE'
  })
}

export function batchSaveUiCopywriting(data) {
  return request({
    url: `${BASE_URL}/batch`,
    method: 'POST',
    data
  })
}