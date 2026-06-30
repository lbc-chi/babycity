import request from '@/utils/request.js';

// 获取购物车列表
export const getCartListApi = () => {
  return request({
    url: '/carts/list',
    method: 'GET'
  });
};

// 添加商品到购物车
export const addToCartApi = (data) => {
  return request({
    url: '/carts/add',
    method: 'POST',
    data: data
  });
};

// 更新购物车项数量
export const updateCartQuantityApi = (id, quantity) => {
  return request({
    url: `/carts/${id}/quantity`,
    method: 'PUT',
    data: { quantity }
  });
};

// 更新购物车项选中状态
export const updateCartSelectedApi = (id, selected) => {
  return request({
    url: `/carts/${id}/selected`,
    method: 'PUT',
    data: { selected }
  });
};

// 批量更新购物车项选中状态
export const batchUpdateCartSelectedApi = (selected) => {
  return request({
    url: '/carts/batch/selected',
    method: 'PUT',
    data: { selected }
  });
};

// 从购物车移除商品
export const removeFromCartApi = (id) => {
  return request({
    url: `/carts/${id}`,
    method: 'DELETE'
  });
};

// 批量从购物车移除商品
export const batchRemoveFromCartApi = (ids) => {
  return request({
    url: '/carts/batch/remove',
    method: 'POST',
    data: { ids }
  });
};

// 清空购物车
export const clearCartApi = () => {
  return request({
    url: '/carts/clear',
    method: 'DELETE'
  });
};

// 获取购物车选中的商品
export const getSelectedCartItemsApi = () => {
  return request({
    url: '/carts/selected',
    method: 'GET'
  });
};
