import request from '@/utils/request'

const AIAPI = {
  /**
   * AI对话接口
   * @param {string} message - 用户输入的消息
   * @returns {Promise} - 返回AI回复
   */
  chat(message) {
    return request({
      url: '/ai/chat',
      method: 'post',
      data: { message }
    })
  },

  /**
   * 获取AI助手配置
   * @returns {Promise} - 返回AI配置信息
   */
  getConfig() {
    return request({
      url: '/ai/config',
      method: 'get'
    })
  }
}

export default AIAPI
