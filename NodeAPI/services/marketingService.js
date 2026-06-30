class MarketingService {
  calculateCouponDiscount(orderInfo, coupons) {
    if (!coupons || coupons.length === 0) return { discount: 0, appliedCoupons: [] };

    let totalDiscount = 0;
    const appliedCoupons = [];

    coupons.forEach(coupon => {
      const discount = this.calculateSingleCouponDiscount(orderInfo, coupon);
      if (discount > 0) {
        totalDiscount += discount;
        appliedCoupons.push({ ...coupon, discountValue: discount });
      }
    });

    totalDiscount = Math.min(totalDiscount, orderInfo.totalAmount);
    return { discount: totalDiscount, appliedCoupons };
  }

  calculateSingleCouponDiscount(orderInfo, coupon) {
    const validation = this.validateCouponForOrder(orderInfo, coupon);
    if (!validation.valid) return 0;

    let discount = 0;
    switch (coupon.type) {
      case '满减券':
      case '无门槛券':
        discount = parseFloat(coupon.amount) || 0;
        break;
      case '折扣券':
        const rate = parseFloat(coupon.discount) || 10;
        discount = orderInfo.totalAmount * (1 - rate / 10);
        break;
      default:
        break;
    }

    return Math.max(0, discount);
  }

  validateCouponForOrder(orderInfo, coupon) {
    // 基本验证
    const basicValid = this.isCouponValid(coupon);
    if (!basicValid) {
      return { valid: false, message: '优惠券已失效或已过期', code: 'INVALID' };
    }

    // 金额门槛验证
    const minSpend = parseFloat(coupon.minSpend) || 0;
    if (minSpend > 0 && orderInfo.totalAmount < minSpend) {
      return { valid: false, message: `订单金额需满${minSpend}元才能使用该优惠券`, code: 'MIN_SPEND' };
    }

    // 适用范围验证
    if (coupon.scope !== 'all' && orderInfo.items) {
      const scopeValid = this.validateCouponScope(orderInfo, coupon);
      if (!scopeValid) {
        return { valid: false, message: '该优惠券不适用于当前商品', code: 'SCOPE_MISMATCH' };
      }
    }

    return { valid: true, message: '可以使用', code: 'OK' };
  }

  validateCouponScope(orderInfo, coupon) {
    const scope = coupon.scope || 'all';
    const scopeValue = coupon.scopeValue ? JSON.parse(coupon.scopeValue) : [];

    if (!orderInfo.items || orderInfo.items.length === 0) {
      return scope === 'all';
    }

    for (const item of orderInfo.items) {
      switch (scope) {
        case 'product':
          if (scopeValue.includes(item.id)) return true;
          break;
        case 'category':
          if (item.categoryId && scopeValue.includes(item.categoryId)) return true;
          break;
        case 'all':
        default:
          return true;
      }
    }

    return scope === 'all';
  }

  isCouponValid(coupon) {
    const now = new Date();
    if (!coupon) return false;
    if (coupon.status !== 'active') return false;
    if (coupon.endTime && new Date(coupon.endTime) < now) return false;
    if (coupon.startTime && new Date(coupon.startTime) > now) return false;
    return true;
  }

  getCouponValidationMessage(coupon) {
    const now = new Date();
    if (!coupon) return '优惠券不存在';
    if (coupon.status !== 'active') return '优惠券已下架';
    if (coupon.endTime && new Date(coupon.endTime) < now) return '优惠券已过期';
    if (coupon.startTime && new Date(coupon.startTime) > now) return '优惠券尚未开始';
    if (coupon.usedCount >= coupon.totalCount) return '优惠券已被领完';
    return '可用';
  }
}

module.exports = new MarketingService();