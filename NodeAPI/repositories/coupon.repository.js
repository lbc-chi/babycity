const { coupon: Coupon, couponUsage: CouponUsage } = require('../models');
const { Op, literal } = require('sequelize');
const redisService = require('../services/redisService');

class CouponDAL {
  async createCoupon(couponData) {
    try {
      const coupon = await Coupon.create(couponData);
      await redisService.cacheCoupon(coupon.toJSON());
      await redisService.clearCouponCache();
      return coupon;
    } catch (error) {
      throw new Error('创建优惠券失败: ' + error.message);
    }
  }

  async updateCoupon(id, couponData) {
    try {
      const coupon = await Coupon.findByPk(id);
      if (!coupon) throw new Error('优惠券不存在');
      const updatedCoupon = await coupon.update(couponData);
      await redisService.cacheCoupon(updatedCoupon.toJSON());
      await redisService.clearCouponCache();
      return updatedCoupon;
    } catch (error) {
      throw new Error('更新优惠券失败: ' + error.message);
    }
  }

  async deleteCoupon(id) {
    try {
      const coupon = await Coupon.findByPk(id);
      if (!coupon) throw new Error('优惠券不存在');
      await coupon.destroy();
      await redisService.clearCouponCache(id);
      return true;
    } catch (error) {
      throw new Error('删除优惠券失败: ' + error.message);
    }
  }

  async getCouponById(id) {
    try {
      const cachedCoupon = await redisService.getCachedCoupon(id);
      if (cachedCoupon) return cachedCoupon;
      const coupon = await Coupon.findByPk(id);
      if (coupon) await redisService.cacheCoupon(coupon.toJSON());
      return coupon;
    } catch (error) {
      throw new Error('获取优惠券失败: ' + error.message);
    }
  }

  async getCouponList(params) {
    try {
      const page = parseInt(params.page) || 1;
      const pageSize = parseInt(params.pageSize) || 10;
      const { name, type, status } = params;
      const cacheKey = `page${page}_size${pageSize}_name${name || ''}_type${type || ''}_status${status || ''}`;
      
      const cachedList = await redisService.getCachedCouponList(cacheKey);
      if (cachedList) return cachedList;
      
      const where = {};
      if (name) where.name = { [Op.like]: `%${name}%` };
      if (type) where.type = type;
      if (status) where.status = status;

      const { count, rows } = await Coupon.findAndCountAll({
        where,
        offset: (page - 1) * pageSize,
        limit: pageSize,
        order: [['createdAt', 'DESC']]
      });

      const result = { total: count, list: rows };
      await redisService.cacheCouponList(cacheKey, result);
      return result;
    } catch (error) {
      throw new Error('获取优惠券列表失败: ' + error.message);
    }
  }

  // 客户端：获取可领取的优惠券列表
  async getAvailableCoupons(userId = null) {
    try {
      const now = new Date();
      console.log('[Coupon] 查询可领取优惠券, 当前时间:', now.toISOString(), 'userId:', userId);

      const where = {
        status: 'active',
        startTime: { [Op.lte]: now },
        endTime: { [Op.gte]: now }
      };

      const coupons = await Coupon.findAll({
        where,
        order: [['createdAt', 'DESC']]
      });

      let result = coupons.map(c => c.toJSON());

      // 如果有用户ID，标记已领取的优惠券
      if (userId) {
        const claimedCouponIds = await CouponUsage.findAll({
          attributes: ['couponId'],
          where: { userId },
          group: ['couponId'],
          raw: true
        });
        const claimedIds = new Set(claimedCouponIds.map(r => r.couponId));
        result = result.map(c => ({
          ...c,
          claimed: claimedIds.has(c.id)
        }));
      } else {
        result = result.map(c => ({ ...c, claimed: false }));
      }

      console.log('[Coupon] 查询到', result.length, '张可领取优惠券, 已领:', result.filter(c => c.claimed).length);
      return result;
    } catch (error) {
      console.error('[Coupon] getAvailableCoupons 错误:', error);
      throw new Error('获取可用优惠券失败: ' + error.message);
    }
  }

  // 客户端：用户领取优惠券
  async claimCoupon(userId, couponId) {
    try {
      const coupon = await Coupon.findByPk(couponId);
      if (!coupon) throw new Error('优惠券不存在');

      const now = new Date();
      if (coupon.status !== 'active') throw new Error('优惠券已失效');
      if (new Date(coupon.startTime) > now) throw new Error('优惠券尚未开始');
      if (new Date(coupon.endTime) < now) throw new Error('优惠券已过期');

      // 检查库存
      if (coupon.usedCount >= coupon.totalCount) {
        throw new Error('优惠券已被领完');
      }

      // 检查用户是否已达到限领次数（默认每人限1张）- 只统计未使用的
      const maxPerUser = coupon.maxPerUser || 1;
      const userClaimCount = await CouponUsage.count({
        where: { couponId, userId, orderNo: null }  // 只统计未使用的
      });
      if (userClaimCount >= maxPerUser) {
        throw new Error(`您已领取过该优惠券（限领${maxPerUser}张）`);
      }

      const existingClaim = await CouponUsage.findOne({
        where: { couponId, userId, orderNo: null }
      });
      if (existingClaim) throw new Error('您已领取过该优惠券');

      const claim = await CouponUsage.create({
        couponId,
        userId,
        userName: '',
        orderNo: null,
        orderAmount: 0,
        usedTime: null  // 领取时不设置usedTime，只有使用时才设置
      });

      await Coupon.increment('usedCount', { where: { id: couponId } });
      await redisService.clearCouponCache(couponId);

      return claim;
    } catch (error) {
      throw new Error('领取优惠券失败: ' + error.message);
    }
  }

  // 客户端：获取用户的优惠券列表
  async getUserCoupons(userId, status) {
    try {
      const where = { userId };
      if (status === 'unused') {
        where.orderNo = null;
      } else if (status === 'used') {
        where.orderNo = { [Op.ne]: null };
      }

      const usages = await CouponUsage.findAll({ where, order: [['createdAt', 'DESC']] });
      if (usages.length === 0) return [];

      const couponIds = [...new Set(usages.map(u => u.couponId))];
      const coupons = await Coupon.findAll({ where: { id: { [Op.in]: couponIds } } });
      const couponMap = {};
      coupons.forEach(c => { couponMap[c.id] = c.toJSON(); });

      const now = new Date();
      return usages.map(usage => {
        const coupon = couponMap[usage.couponId];
        if (!coupon) return null;

        let userStatus = 'unused';
        let disableReason = '';
        let canUse = true;

        if (usage.orderNo) {
          userStatus = 'used';
          canUse = false;
        } else if (coupon.status !== 'active') {
          userStatus = 'expired';
          disableReason = '优惠券已下架';
          canUse = false;
        } else if (new Date(coupon.endTime) < now) {
          userStatus = 'expired';
          disableReason = '优惠券已过期';
          canUse = false;
        } else if (new Date(coupon.startTime) > now) {
          userStatus = 'expired';
          disableReason = '优惠券尚未开始';
          canUse = false;
        } else if (coupon.usedCount >= coupon.totalCount) {
          userStatus = 'expired';
          disableReason = '优惠券已被领完';
          canUse = false;
        }

        if (status && status !== userStatus) return null;

        return {
          ...coupon,
          claimId: usage.id,
          userStatus,
          disableReason,
          canUse,
          claimedAt: usage.createdAt,
          usedAt: usage.usedTime,
          orderNo: usage.orderNo
        };
      }).filter(Boolean);
    } catch (error) {
      console.error('[Coupon] getUserCoupons 错误:', error);
      throw new Error('获取我的优惠券失败: ' + error.message);
    }
  }

  // 客户端：获取订单可用的优惠券
  async getUserAvailableCouponsForOrder(userId, orderAmount) {
    try {
      const allUserCoupons = await this.getUserCoupons(userId, 'unused');
      const now = new Date();

      return allUserCoupons.filter(coupon => {
        if (coupon.status !== 'active') return false;
        if (new Date(coupon.startTime) > now) return false;
        if (new Date(coupon.endTime) < now) return false;
        if (parseFloat(coupon.minSpend) > parseFloat(orderAmount)) return false;
        return true;
      });
    } catch (error) {
      throw new Error('获取可用优惠券失败: ' + error.message);
    }
  }

  // 使用优惠券（绑定到订单）
  async useCoupon(couponId, userId, orderNo, orderAmount) {
    try {
      const claim = await CouponUsage.findOne({
        where: { couponId, userId, orderNo: null }
      });
      if (!claim) throw new Error('未找到可用的优惠券领取记录');

      await claim.update({
        orderNo,
        orderAmount,
        usedTime: new Date()
      });

      return claim;
    } catch (error) {
      throw new Error('使用优惠券失败: ' + error.message);
    }
  }

  // 记录优惠券使用（旧接口兼容）
  async recordCouponUsage(usageData) {
    try {
      const [usage] = await CouponUsage.findOrCreate({
        where: { couponId: usageData.couponId, orderNo: usageData.orderNo },
        defaults: usageData
      });
      await Coupon.increment('usedCount', { where: { id: usageData.couponId } });
      return usage;
    } catch (error) {
      throw new Error('记录优惠券使用失败: ' + error.message);
    }
  }

  async getCouponUsageList(couponId, params) {
    try {
      const page = parseInt(params.page) || 1;
      const pageSize = parseInt(params.pageSize) || 10;
      const { count, rows } = await CouponUsage.findAndCountAll({
        where: { couponId, orderNo: { [Op.ne]: null } },
        offset: (page - 1) * pageSize,
        limit: pageSize,
        order: [['usedTime', 'DESC']]
      });
      return { total: count, list: rows };
    } catch (error) {
      throw new Error('获取优惠券使用记录失败: ' + error.message);
    }
  }
}

module.exports = new CouponDAL();