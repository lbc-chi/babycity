import request from '@/utils/request.js';

// 用户相关API
export const loginApi = (data) => {
  return request({
    url: '/users/login',
    method: 'POST',
    data: data
  });
};

export const registerApi = (data) => {
  return request({
    url: '/users/register',
    method: 'POST',
    data: data
  });
};

export const logoutApi = () => {
  return request({
    url: '/users/logout',
    method: 'POST'
  });
};

export const getUserInfoApi = () => {
  return request({
    url: '/users/info',
    method: 'GET'
  });
};

export const updateUserInfoApi = (data) => {
  return request({
    url: '/users/info',
    method: 'PUT',
    data: data
  });
};

export const changePasswordApi = (data) => {
  return request({
    url: '/users/password',
    method: 'PUT',
    data: data
  });
};

export const resetPasswordApi = (data) => {
  return request({
    url: '/users/reset-password',
    method: 'POST',
    data: data
  });
};

export const sendSmsCodeApi = (phone) => {
  return request({
    url: '/users/sms/send',
    method: 'POST',
    data: { phone }
  });
};

export const verifySmsCodeApi = (phone, code) => {
  return request({
    url: '/users/sms/verify',
    method: 'POST',
    data: { phone, code }
  });
};

export const getUserAddressesApi = (userId) => {
  return request({
    url: '/addresses',
    method: 'GET',
    params: { userId }
  });
};

export const getAddressByIdApi = (id) => {
  return request({
    url: `/addresses/${id}`,
    method: 'GET'
  });
};

export const addAddressApi = (addressData) => {
  return request({
    url: '/addresses',
    method: 'POST',
    data: addressData
  });
};

export const updateAddressApi = (id, addressData) => {
  return request({
    url: `/addresses/${id}`,
    method: 'PUT',
    data: addressData
  });
};

export const deleteAddressApi = (id) => {
  return request({
    url: `/addresses/${id}`,
    method: 'DELETE'
  });
};

export const setDefaultAddressApi = (id, userId) => {
  return request({
    url: `/addresses/${id}/default`,
    method: 'POST',
    data: { userId }
  });
};