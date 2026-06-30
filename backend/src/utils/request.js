import axios from "axios";//基于 Promise 的 HTTP 客户端，向后端 API 发送请求并处理响应。
import router from '@/router'
// 需要认证的接口路径列表（白名单之外的都需要token）
const AUTH_REQUIRED_PATHS = [
	'/api/orders',
	'/api/user',
	'/api/cart',
	'/api/address',
	'/api/favorites'
]

/**
 * 检查当前请求是否需要认证
 * @param {string} url 请求URL
 * @returns {boolean} 是否需要认证
 */
const isAuthRequired = (url) => {
	return AUTH_REQUIRED_PATHS.some(path => url.includes(path))
}

/**
 * 本地登录状态预检（在请求发出前检查）
 * @param {string} url 请求URL
 * @returns {boolean} 是否有有效token
 */
const preCheckAuth = (url) => {
	// 如果是需要认证的接口，检查本地是否有token
	if (isAuthRequired(url)) {
		const token = localStorage.getItem('token') || sessionStorage.getItem('token')
		if (!token) {
			console.warn('[Request] 未授权访问受保护接口:', url)
			return false
		}
	}
	return true
}

// 自定义提示函数（可根据需要替换为其他UI库或原生alert）
const showMessage = (message, type = "error") => {
  // 使用浏览器原生提示（可替换为其他轻提示组件）
  if (type === "error") {
    console.error(`[错误]: ${message}`);
    // 生产环境可改用更友好的提示方式
    if (import.meta.env.DEV) {
      alert(`错误: ${message}`);
    }
  } else if (type === "success") {
    console.log(`[成功]: ${message}`);
    if (import.meta.env.DEV) {
      alert(`成功: ${message}`);
    }
  } else if (type === "warning") {
    console.warn(`[警告]: ${message}`);
    if (import.meta.env.DEV) {
      alert(`警告: ${message}`);
    }
  }
};

// 处理未授权访问（401）- 清除认证信息并跳转登录页
const handleUnauthorized = () => {
  console.warn('[Auth] 检测到未授权，正在清除认证信息并跳转到登录页...');

  // 清除所有认证相关的存储
  localStorage.removeItem('token');
  sessionStorage.removeItem('token');
  localStorage.removeItem('user');
  sessionStorage.removeItem('user');

  // 显示提示信息（仅在开发环境使用alert，生产环境可用更友好的方式）
  if (import.meta.env.DEV) {
    alert('登录已过期，请重新登录');
  } else {
    console.warn('[Auth] 登录已过期，请重新登录');
  }

  // 跳转到登录页面（避免在当前已是登录页时重复跳转）
  if (router.currentRoute.value.path !== '/login') {
    router.push('/login').catch(err => {
      if (err.name !== 'NavigationDuplicated') {
        console.error('[Auth] 跳转登录页失败:', err);
      }
    });
  }
};
// 创建axios实例
const service = axios.create({
  baseURL: import.meta.env.VITE_APP_BASE_API || "/api",
  timeout: 10000,
  withCredentials: true,
});
// 请求队列（用于管理loading等）
const pendingRequests = new Map();

function buildRequestKey(config) {
  const method = config.method || "get";
  const url = config.url || "";

  // 复制一份，避免把 _t 时间戳算进“重复请求”
  let params = config.params;
  if (params && typeof params === "object") {
    params = { ...params };
    delete params._t;
  }

  const data = config.data;
  let payload = "";
  try {
    payload = JSON.stringify({ params: params ?? null, data: data ?? null });
  } catch {
    payload = "";
  }

  return `${method}:${url}:${payload}`;
}

// 请求拦截器
service.interceptors.request.use(
  (config) => {
    console.log("完整请求URL:", config.baseURL + config.url);

    // ✅ 新增：本地登录状态预检（第二道防线）
    if (isAuthRequired(config.url) && !preCheckAuth(config.url)) {
      console.error('[Request] 拒绝未授权请求:', config.url)
      // 返回一个被拒绝的Promise，阻止请求发出
      return Promise.reject({
        code: 401,
        message: '未授权访问：请先登录',
        config: config,
        isPreCheckFailure: true
      })
    }

    // 从localStorage获取token
    const token =
      localStorage.getItem("token") || sessionStorage.getItem("token");
    // 添加token
    if (token) {
      config.headers["Authorization"] = `Bearer ${token}`;
    } else if (isAuthRequired(config.url)) {
      // 如果需要认证但没有token，直接拒绝
      console.warn('[Request] 需要认证但无token:', config.url)
      return Promise.reject({
        code: 401,
        message: '缺少访问令牌',
        config: config,
        isMissingToken: true
      })
    }
    // 添加时间戳防止缓存（对GET请求）
    if (config.method === "get") {
      config.params = {
        ...config.params,
        _t: Date.now(),
      };
    }
    // 仅对「非 GET」做重复请求取消（避免列表页切换、Vue dev 双挂载时误杀 GET）
    const method = (config.method || "get").toLowerCase();
    if (method !== "get") {
      const requestKey = buildRequestKey(config);
      if (pendingRequests.has(requestKey)) {
        const cancel = pendingRequests.get(requestKey);
        cancel("取消重复请求");
        pendingRequests.delete(requestKey);
      }
      config.cancelToken = new axios.CancelToken((cancel) => {
        pendingRequests.set(requestKey, cancel);
      });
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  },
);
// 响应拦截器
service.interceptors.response.use(
  (response) => {
    if ((response.config.method || "get").toLowerCase() !== "get") {
      const requestKey = buildRequestKey(response.config);
      pendingRequests.delete(requestKey);
    }
    const res = response.data;
    // 根据后端返回的code进行处理
    // 假设后端返回格式：{ code: 200, data: {}, message: '成功' }
    if (res.code && res.code !== 200) {
      handleBusinessError(res.code, res.message);
      return Promise.reject(new Error(res.message || "请求失败"));
    }
    return res;
  },
  (error) => {
    // 请求完成后从队列移除
    if (error.config && (error.config.method || "get").toLowerCase() !== "get") {
      const requestKey = buildRequestKey(error.config);
      pendingRequests.delete(requestKey);
    }

    // ✅ 新增：处理预检失败（本地拦截，不发送到后端）
    if (error.isPreCheckFailure || error.isMissingToken) {
      console.error('[Request] 本地预检失败:', error.message)
      handleUnauthorized()
      return Promise.reject(error)
    }

    // 处理取消请求
    if (axios.isCancel(error)) {
      console.log("请求已取消:", error.message);
      return Promise.reject(error);
    }
    // 处理HTTP错误
    handleHttpError(error);
    return Promise.reject(error);
  },
);
// 业务错误处理
function handleBusinessError(code, message) {
  switch (code) {
    case 400:
      showMessage(message || "请求错误", "error");
      break;
    case 401:
      handleUnauthorized()
      break;
    case 403:
      showMessage("没有权限访问", "warning");
      break;
    case 404:
      showMessage("请求的资源不存在", "warning");
      break;
    case 500:
      showMessage("服务器内部错误", "error");
      break;
    default:
      showMessage(message || "系统错误", "error");
  }
}
// HTTP错误处理
function handleHttpError(error) {
  const status = error.response?.status;
  const message = error.message;
  switch (status) {
    case 400:
      showMessage("请求错误", "error");
      break;
    case 401:
      handleUnauthorized()
      break;
    case 403:
      showMessage("拒绝访问", "warning");
      break;
    case 404:
      showMessage("请求地址不存在", "warning");
      break;
    case 500:
      showMessage("服务器内部错误", "error");
      break;
    case 502:
      showMessage("网关错误", "error");
      break;
    case 504:
      //封装调用 上面的 request.js
      //api / base.js;
      showMessage("网关超时", "warning");
      break;
    default:
      if (error.code === "ECONNABORTED") {
        showMessage("请求超时", "warning");
      } else if (!navigator.onLine) {
        showMessage("网络连接已断开", "warning");
      } else {
        showMessage(`网络错误: ${message}`, "error");
      }
  }
}

export default service;
