// 后端基础地址
const API_URL = 'http://10.192.178.196:3000'

/**
 * 处理图片 URL，将相对路径转换为完整 URL
 * @param {string} url - 图片 URL 或路径
 * @returns {string} 完整的图片 URL
 */
export function getImageUrl(url) {
  if (!url) return ''

  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url
  }

  if (url.startsWith('/')) {
    return `${API_URL}${url}`
  }

  return `${API_URL}/${url}`
}

/**
 * 处理图片列表 URL
 * @param {Array} urls - 图片 URL 数组
 * @returns {Array} 处理后的完整 URL 数组
 */
export function getImageUrlList(urls) {
  if (!Array.isArray(urls)) return []
  return urls.map(url => getImageUrl(url))
}
