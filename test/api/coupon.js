import request from '@/utils/request.js'

// 获取可领取的优惠券列表
export function getAvailableCouponsApi() {
  return request({
    url: '/marketing/client/coupons',
    method: 'GET'
  })
}

// 领取优惠券
export function claimCouponApi(couponId) {
  return request({
    url: `/marketing/client/coupon/${couponId}/claim`,
    method: 'POST'
  })
}

// 获取我的优惠券列表
export function getMyCouponsApi(status) {
  return request({
    url: '/marketing/client/my-coupons',
    method: 'GET',
    params: status ? { status } : {}
  })
}

// 获取订单可用优惠券
export function getOrderAvailableCouponsApi(orderAmount) {
  return request({
    url: '/marketing/client/coupons/available',
    method: 'GET',
    params: { amount: orderAmount }
  })
}

// 计算优惠券折扣
export function calculateCouponDiscountApi(totalAmount, coupons) {
  return request({
    url: '/marketing/client/coupon/calculate',
    method: 'POST',
    data: { totalAmount, coupons }
  })
}
