import request from '@/utils/request.js'

const CACHE_KEY = 'levelSyncCache'
const CACHE_TTL = 30 * 1000 // 30秒缓存有效期

let syncTimer = null

const service = {
  /**
   * 获取缓存的等级同步数据
   */
  getCache() {
    try {
      const raw = uni.getStorageSync(CACHE_KEY)
      if (!raw) return null
      const cache = JSON.parse(raw)
      if (Date.now() - cache.timestamp > CACHE_TTL) {
        uni.removeStorageSync(CACHE_KEY)
        return null
      }
      return cache.data
    } catch {
      return null
    }
  },

  /**
   * 设置缓存
   */
  setCache(data) {
    uni.setStorageSync(CACHE_KEY, JSON.stringify({
      timestamp: Date.now(),
      data
    }))
  },

  /**
   * 清除缓存（强制下次从服务器获取）
   */
  clearCache() {
    uni.removeStorageSync(CACHE_KEY)
  },

  /**
   * 快速获取用户等级同步信息
   * 优先返回缓存，缓存过期则请求服务器
   */
  async fetchLevelSync(userId) {
    if (!userId) return null

    const cached = this.getCache()
    if (cached && cached.userId === userId) {
      console.log('[LevelSync] ✅ 使用缓存数据, 等级:', cached.level, '积分:', cached.points)
      return cached
    }

    try {
      console.log('[LevelSync] 📡 请求服务器同步数据...')
      const res = await request({
        url: `/users/me/level-sync?userId=${userId}`,
        method: 'GET'
      })
      if (res.code === 200 && res.data) {
        this.setCache(res.data)
        console.log('[LevelSync] ✅ 同步成功, 等级:', res.data.level, '积分:', res.data.points)
        return res.data
      }
      return null
    } catch (error) {
      console.error('[LevelSync] ❌ 同步失败:', error)
      return null
    }
  },

  /**
   * 验证一致性并自动修复
   */
  async verifyAndFix(userId) {
    const userInfo = uni.getStorageSync('userInfo')
    if (!userInfo || !userId) return

    try {
      const res = await request({
        url: '/users/verify-level-consistency',
        method: 'POST',
        data: {
          userId,
          cachedLevel: userInfo.level,
          cachedPoints: userInfo.points
        }
      })

      if (res.code === 200 && res.data) {
        if (!res.data.consistent) {
          console.warn('[LevelSync] ⚠️ 数据不一致，自动修复:', res.data.mismatch)
          const updated = {
            ...userInfo,
            level: res.data.server.level,
            points: res.data.server.points,
            levelUpdatedAt: res.data.server.levelUpdatedAt
          }
          uni.setStorageSync('userInfo', updated)
          // 广播事件通知所有页面刷新
          uni.$emit('userLevelUpdated', updated)
          return { fixed: true, data: updated }
        }
        return { fixed: false, consistent: true }
      }
    } catch (error) {
      console.error('[LevelSync] ❌ 一致性校验失败:', error)
    }
    return null
  },

  /**
   * 更新本地缓存并广播
   */
  updateLocalAndBroadcast(syncData) {
    const userInfo = uni.getStorageSync('userInfo')
    if (!userInfo) return

    const updated = {
      ...userInfo,
      level: syncData.level,
      points: syncData.points,
      levelUpdatedAt: syncData.levelUpdatedAt
    }
    uni.setStorageSync('userInfo', updated)
    this.clearCache()

    console.log('[LevelSync] 📢 广播等级更新:', {
      level: updated.level,
      points: updated.points
    })
    uni.$emit('userLevelUpdated', updated)
  },

  /**
   * 启动轮询监听（场景：后台管理员可能随时改等级）
   * 仅在"我的"页面可见时运行
   */
  startPolling(userId, intervalMs = 10000) {
    this.stopPolling()
    console.log('[LevelSync] 🔄 启动轮询监听, 间隔:', intervalMs, 'ms')
    syncTimer = setInterval(async () => {
      if (!userId) return
      try {
        const synced = await this.verifyAndFix(userId)
        if (synced && synced.fixed) {
          console.log('[LevelSync] 🔧 轮询修复完成')
        }
      } catch (e) {
        // 静默失败，不影响用户体验
      }
    }, intervalMs)
  },

  /**
   * 停止轮询
   */
  stopPolling() {
    if (syncTimer) {
      clearInterval(syncTimer)
      syncTimer = null
      console.log('[LevelSync] ⏹️ 停止轮询监听')
    }
  }
}

export default service