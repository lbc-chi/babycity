import request from '@/utils/request.js';

// 评论相关API
export const getCommentsApi = (params) => {
  return request({
    url: '/comments',
    method: 'GET',
    params: params
  });
};