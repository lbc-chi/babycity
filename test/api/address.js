import request from '@/utils/request.js';

// 获取用户的所有地址
export const getUserAddressesApi = (userId) => {
  return request({
    url: '/addresses',
    method: 'GET',
    params: { userId }
  });
};

// 根据ID获取地址
export const getAddressByIdApi = (id) => {
  return request({
    url: `/addresses/${id}`,
    method: 'GET'
  });
};

// 添加地址
export const addAddressApi = (addressData) => {
  return request({
    url: '/addresses',
    method: 'POST',
    data: addressData
  });
};

// 更新地址
export const updateAddressApi = (id, addressData) => {
  return request({
    url: `/addresses/${id}`,
    method: 'PUT',
    data: addressData
  });
};

// 删除地址
export const deleteAddressApi = (id) => {
  return request({
    url: `/addresses/${id}`,
    method: 'DELETE'
  });
};

// 设置默认地址
export const setDefaultAddressApi = (id, userId) => {
  return request({
    url: `/addresses/${id}/default`,
    method: 'POST',
    data: { userId }
  });
};
