const CacheUtil = {
    create(duration = 5 * 60 * 1000) {
        let cached = null;
        let cacheTime = 0;

        return {
            async get(loader, fallbackValue) {
                const now = Date.now();
                if (cached && (now - cacheTime) < duration) {
                    return cached;
                }

                try {
                    cached = await loader();
                    cacheTime = now;
                    return cached;
                } catch (error) {
                    console.error('[Cache] 加载失败:', error.message);
                    return fallbackValue !== undefined ? fallbackValue : cached;
                }
            },

            clear() {
                cached = null;
                cacheTime = 0;
            },

            get cached() { return cached; }
        };
    }
};

module.exports = CacheUtil;
