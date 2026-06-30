// utils/request.js
const BASE_URL = 'http://10.192.178.196:3000'; // Node.js 接口地址（局域网IP）

// 请求拦截器
const request = (options) => {
  // 显示加载提示
  uni.showLoading({
    title: '加载中...',
    mask: true
  });

  // 调试日志：显示请求详情
  console.log('[Request] 发起请求:', {
    url: options.url,
    method: options.method || 'GET',
    params: options.params,
    data: options.data,
    最终数据: options.params || options.data
  });

  // 获取本地存储的token
  const token = uni.getStorageSync('token');
  
  // 设置请求头
  let header = {
    'Content-Type': 'application/json',
    ...options.header
  };
  
  if (token) {
    header['Authorization'] = `Bearer ${token}`;
  }
  
  return new Promise((resolve, reject) => {
    uni.request({
      url: BASE_URL + options.url,
      method: options.method || 'GET',

      // 支持 params 和 data 两种参数传递方式
      // GET 请求使用 params（会转换为 query string）
      // POST/PUT 等请求使用 data（放在请求体中）
      data: options.params || options.data || {},

      header: header,
      timeout: 30000,
      success: (res) => {
        uni.hideLoading();
        if (res.statusCode === 200) {
          resolve(res.data);
        } else {
          uni.showToast({
            title: '请求失败',
            icon: 'none'
          });
          reject(res);
        }
      },
      fail: (err) => {
        uni.hideLoading();
        uni.showToast({
          title: '网络错误',
          icon: 'none'
        });
        reject(err);
      }
    });
  });
};

export default request;