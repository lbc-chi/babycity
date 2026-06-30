import request from '@/utils/request.js';

// 商品相关API
export const getProductsApi = (data) => {
  return request({
    url: '/products/list',
    method: 'GET',
    data: data
  });
};

export const getProductDetailApi = (id) => {
  return request({
    url: `/products/${id}`,
    method: 'GET'
  });
};

export const getProductCommentsApi = (productId, data) => {
  return request({
    url: `/comments/product/${productId}`,
    method: 'GET',
    data: data
  });
};

export const addToCartApi = (data) => {
  return request({
    url: '/carts/add',
    method: 'POST',
    data: data
  });
};

// 搜索商品
export const searchProductsApi = (data) => {
  return request({
    url: '/products/search',
    method: 'GET',
    data: data
  });
};