import request from '@/utils/request.js';

// 获取分类列表
export const getCategoriesApi = () => {
  return request({
    url: '/categories',
    method: 'GET'
  });
};

// 获取单个分类
export const getCategoryByIdApi = (id) => {
  return request({
    url: `/categories/${id}`,
    method: 'GET'
  });
};

// 新增分类
export const addCategoryApi = (categoryData) => {
  return request({
    url: '/categories',
    method: 'POST',
    data: categoryData
  });
};

// 更新分类
export const updateCategoryApi = (id, categoryData) => {
  return request({
    url: `/categories/${id}`,
    method: 'PUT',
    data: categoryData
  });
};

// 删除分类
export const deleteCategoryApi = (id) => {
  return request({
    url: `/categories/${id}`,
    method: 'DELETE'
  });
};

// 获取品牌列表
export const getBrandsApi = () => {
  return request({
    url: '/categories/brands',
    method: 'GET'
  });
};
