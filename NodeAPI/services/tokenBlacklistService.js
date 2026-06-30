// Token 黑名单服务 - 用于使已签发的Token失效
// 生产环境建议替换为 Redis（支持持久化和多实例共享）

class TokenBlacklistService {
    constructor() {
        // 使用 Map 存储被列入黑名单的 Token
        // key: token 签名（jti 或 token hash），value: 过期时间戳
        this.blacklist = new Map();
        this.cleanupInterval = null;
        this.startPeriodicCleanup();
        console.log('[TokenBlacklist] 服务已启动（内存模式）');
    }

    /**
     * 将Token加入黑名单
     * @param {String} token - 原始Token或Token的唯一标识
     * @param {Number} expiresInSeconds - Token原始过期时间（秒），默认 7 天
     */
    add(token, expiresInSeconds = 7 * 24 * 60 * 60) {
        if (!token) return false;

        // 使用Token的后64字符作为标识（足够唯一）
        const tokenId = token.length > 64 ? token.slice(-64) : token;
        const expiresAt = Date.now() + expiresInSeconds * 1000;

        this.blacklist.set(tokenId, expiresAt);
        console.log(`[TokenBlacklist] Token已加入黑名单: ${tokenId.substring(0, 16)}... 过期时间: ${new Date(expiresAt).toISOString()}`);
        return true;
    }

    /**
     * 检查Token是否在黑名单中
     * @param {String} token
     * @returns {Boolean}
     */
    isBlacklisted(token) {
        if (!token) return false;

        const tokenId = token.length > 64 ? token.slice(-64) : token;
        const expiresAt = this.blacklist.get(tokenId);

        if (!expiresAt) return false;

        // 检查是否已过期
        if (Date.now() > expiresAt) {
            this.blacklist.delete(tokenId);
            return false;
        }

        return true;
    }

    /**
     * 从黑名单中移除Token
     * @param {String} token
     */
    remove(token) {
        if (!token) return false;
        const tokenId = token.length > 64 ? token.slice(-64) : token;
        return this.blacklist.delete(tokenId);
    }

    /**
     * 获取黑名单中的Token数量
     */
    getCount() {
        return this.blacklist.size;
    }

    /**
     * 定期清理过期的黑名单条目
     */
    startPeriodicCleanup() {
        // 每小时清理一次过期条目
        this.cleanupInterval = setInterval(() => {
            const now = Date.now();
            let cleanedCount = 0;

            for (const [tokenId, expiresAt] of this.blacklist.entries()) {
                if (now > expiresAt) {
                    this.blacklist.delete(tokenId);
                    cleanedCount++;
                }
            }

            if (cleanedCount > 0) {
                console.log(`[TokenBlacklist] 清理 ${cleanedCount} 个过期Token`);
            }
        }, 60 * 60 * 1000);

        // 防止定时器阻止进程退出
        if (this.cleanupInterval.unref) {
            this.cleanupInterval.unref();
        }
    }

    /**
     * 停止定期清理
     */
    stopPeriodicCleanup() {
        if (this.cleanupInterval) {
            clearInterval(this.cleanupInterval);
            this.cleanupInterval = null;
        }
    }
}

module.exports = new TokenBlacklistService();
