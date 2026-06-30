import request from '@/utils/request.js';

// 订单相关API

// 获取用户订单状态数量统计（带自动数据修复功能）
export const getOrderStatusCountsApi = () => {
  return request({
    url: '/orders/status-counts-fixed',
    method: 'GET'
  });
};

export const getOrdersApi = (params) => {
  return request({
    url: '/orders',
    method: 'GET',
    params: params
  });
};

export const getOrderDetailApi = (id) => {
  return request({
    url: `/orders/${id}`,
    method: 'GET'
  });
};

export const createOrderApi = (data) => {
  return request({
    url: '/orders',
    method: 'POST',
    data: data
  });
};

// 别名，兼容不同命名习惯
export const addOrderApi = createOrderApi;

export const cancelOrderApi = (id) => {
  return request({
    url: `/orders/${id}/cancel`,
    method: 'POST'
  });
};

export const confirmReceiveApi = (id) => {
  return request({
    url: `/orders/${id}/confirm`,
    method: 'POST'
  });
};

export const deleteOrderApi = (id) => {
  return request({
    url: `/orders/${id}`,
    method: 'DELETE'
  });
};

export const payOrderApi = (id, paymentMethod = 'wechat') => {
  return request({
    url: `/orders/${id}/pay`,
    method: 'POST',
    data: { paymentMethod }
  });
};

export const getOrderCommentsApi = (orderId, params) => {
  return request({
    url: `/comments/order/${orderId}`,
    method: 'GET',
    params: params
  });
};

export const submitReviewApi = (data) => {
  return request({
    url: '/comments',
    method: 'POST',
    data: data
  });
};

export const uploadImageApi = (filePath) => {
  return new Promise((resolve, reject) => {
    const token = uni.getStorageSync('token');
    uni.uploadFile({
      url: 'http://10.192.178.196:3000/products/upload',
      filePath: filePath,
      name: 'file',
      header: {
        'Authorization': token ? `Bearer ${token}` : ''
      },
      success: (res) => {
        if (res.statusCode === 200) {
          const data = JSON.parse(res.data);
          resolve(data);
        } else {
          uni.showToast({ title: '上传失败', icon: 'none' });
          reject(res);
        }
      },
      fail: (err) => {
        uni.showToast({ title: '上传失败', icon: 'none' });
        reject(err);
      }
    });
  });
};

// ===== 退款/售后 API =====

// 获取退款原因分类列表
export const getRefundReasonsApi = () => {
  return request({
    url: '/orders/refund/reasons',
    method: 'GET'
  });
};

// 查询订单退款详情（状态、进度、日志）
export const getRefundDetailApi = (orderId) => {
  return request({
    url: `/orders/${orderId}/refund`,
    method: 'GET'
  });
};

// 申请退款
export const requestRefundApi = (orderId, data) => {
  return request({
    url: `/orders/${orderId}/refund/request`,
    method: 'POST',
    data: data
  });
};

// 撤销退款申请
export const cancelRefundApi = (orderId) => {
  return request({
    url: `/orders/${orderId}/refund/cancel`,
    method: 'POST',
    data: {}
  });
};