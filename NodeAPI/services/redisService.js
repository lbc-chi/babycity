// 内存缓存服务（替代Redis）
class CacheService {
  constructor() {
    this.cache = new Map();
    console.log('CacheService initialized (memory-based)');
  }
  
  // 设置缓存
  async set(key, value, expiration = 3600) {
    this.cache.set(key, {
      value,
      expiresAt: Date.now() + (expiration * 1000)
    });
    return true;
  }
  
  // 获取缓存
  async get(key) {
    const item = this.cache.get(key);
    if (!item) return null;
    
    // 检查是否过期
    if (item.expiresAt < Date.now()) {
      this.cache.delete(key);
      return null;
    }
    
    return item.value;
  }
  
  // 删除缓存
  async del(key) {
    this.cache.delete(key);
    return true;
  }
  
  // 批量删除缓存
  async delMany(keys) {
    if (keys && keys.length > 0) {
      keys.forEach(key => this.cache.delete(key));
    }
    return true;
  }
  
  // 缓存商品详情
  async cacheProduct(product) {
    if (!product || !product.id) {
      return false;
    }
    
    const key = `product:${product.id}`;
    return await this.set(key, product, 3600);
  }
  
  // 获取缓存的商品详情
  async getCachedProduct(productId) {
    const key = `product:${productId}`;
    return await this.get(key);
  }
  
  // 缓存商品列表
  async cacheProductList(listKey, products, expiration = 1800) {
    const key = `product:list:${listKey}`;
    return await this.set(key, products, expiration);
  }
  
  // 获取缓存的商品列表
  async getCachedProductList(listKey) {
    const key = `product:list:${listKey}`;
    return await this.get(key);
  }
  
  // 清除商品相关缓存（单个商品变更时调用）
  async clearProductCache(productId) {
    const patterns = [
      `product:${productId}`,
      'product:list:*',
      'product:category:*',
      'product:search:*'
    ];

    let clearedCount = 0;
    for (const pattern of patterns) {
      for (const key of this.cache.keys()) {
        if (key.match(pattern.replace('*', '.*'))) {
          this.cache.delete(key);
          clearedCount++;
        }
      }
    }

    console.log(`[Cache] clearProductCache(${productId}): cleared ${clearedCount} keys`);
    return clearedCount;
  }

  // 清除全部商品缓存（批量操作/上架下架时调用）
  async clearAllProductCaches() {
    let clearedCount = 0;
    for (const key of this.cache.keys()) {
      if (key.startsWith('product:')) {
        this.cache.delete(key);
        clearedCount++;
      }
    }
    console.log(`[Cache] clearAllProductCaches: cleared ${clearedCount} keys`);
    return clearedCount;
  }
  
  // 缓存分类列表
  async cacheCategoryList(categories) {
    const key = 'category:list';
    return await this.set(key, categories, 7200);
  }
  
  // 获取缓存的分类列表
  async getCachedCategoryList() {
    const key = 'category:list';
    return await this.get(key);
  }
  
  // 清除分类缓存
  async clearCategoryCache() {
    const patterns = ['category:list', 'category:*'];
    
    for (const pattern of patterns) {
      for (const key of this.cache.keys()) {
        if (key.match(pattern.replace('*', '.*'))) {
          this.cache.delete(key);
        }
      }
    }
  }
  
  // 缓存订单统计数据
  async cacheOrderStats(stats) {
    const key = 'order:stats';
    return await this.set(key, stats, 3600);
  }
  
  // 获取缓存的订单统计数据
  async getCachedOrderStats() {
    const key = 'order:stats';
    return await this.get(key);
  }
  
  // 清除订单统计缓存
  async clearOrderStatsCache() {
    await this.del('order:stats');
  }
  
  // 缓存优惠券
  async cacheCoupon(coupon) {
    if (!coupon || !coupon.id) {
      return false;
    }
    
    const key = `coupon:${coupon.id}`;
    return await this.set(key, coupon, 3600);
  }
  
  // 获取缓存的优惠券
  async getCachedCoupon(couponId) {
    const key = `coupon:${couponId}`;
    return await this.get(key);
  }
  
  // 缓存优惠券列表
  async cacheCouponList(listKey, coupons, expiration = 1800) {
    const key = `coupon:list:${listKey}`;
    return await this.set(key, coupons, expiration);
  }
  
  // 获取缓存的优惠券列表
  async getCachedCouponList(listKey) {
    const key = `coupon:list:${listKey}`;
    return await this.get(key);
  }
  
  // 清除优惠券缓存
  async clearCouponCache(couponId) {
    const patterns = [
      `coupon:${couponId}`,
      'coupon:list:*'
    ];
    
    for (const pattern of patterns) {
      for (const key of this.cache.keys()) {
        if (key.match(pattern.replace('*', '.*'))) {
          this.cache.delete(key);
        }
      }
    }
  }
  
  // 缓存秒杀商品库存
  async cacheFlashSaleStock(productId, stock) {
    const key = `flashsale:stock:${productId}`;
    return await this.set(key, stock, 86400);
  }

  // 获取秒杀商品库存
  async getCachedFlashSaleStock(productId) {
    const key = `flashsale:stock:${productId}`;
    return await this.get(key);
  }

  // 扣减秒杀库存
  async decrementFlashSaleStock(productId) {
    const key = `flashsale:stock:${productId}`;
    const stock = await this.get(key);
    if (stock === null || stock <= 0) {
      return false;
    }
    return await this.set(key, stock - 1, 86400);
  }

  // 原子递增操作（用于限流）
  async incr(key) {
    const item = this.cache.get(key);
    if (!item) {
      await this.set(key, 1);
      return 1;
    }
    
    if (item.expiresAt < Date.now()) {
      this.cache.delete(key);
      await this.set(key, 1);
      return 1;
    }
    
    const newValue = (parseInt(item.value) || 0) + 1;
    item.value = newValue;
    return newValue;
  }

  // 设置过期时间
  async expire(key, seconds) {
    const item = this.cache.get(key);
    if (!item) return false;
    
    item.expiresAt = Date.now() + (seconds * 1000);
    return true;
  }

  // 健康检查
  async healthCheck() {
    return {
      success: true,
      message: 'CacheService (memory-based) is working'
    };
  }
}

module.exports = new CacheService();