import request from '@/utils/request'

export function getCouponList(params) {
  return request({
    url: '/marketing/coupon',
    method: 'get',
    params
  })
}

export function getCouponDetail(id) {
  return request({
    url: `/marketing/coupon/${id}`,
    method: 'get'
  })
}

export function createCoupon(data) {
  return request({
    url: '/marketing/coupon',
    method: 'post',
    data
  })
}

export function updateCoupon(id, data) {
  return request({
    url: `/marketing/coupon/${id}`,
    method: 'put',
    data
  })
}

export function deleteCoupon(id) {
  return request({
    url: `/marketing/coupon/${id}`,
    method: 'delete'
  })
}

export function getCouponUsage(id, params) {
  return request({
    url: `/marketing/coupon/${id}/usage`,
    method: 'get',
    params
  })
}

export function calculateCouponDiscount(data) {
  return request({
    url: '/marketing/coupon/calculate',
    method: 'post',
    data
  })
}

export function validateCoupon(data) {
  return request({
    url: '/marketing/coupon/validate',
    method: 'post',
    data
  })
}
