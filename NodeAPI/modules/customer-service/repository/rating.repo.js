const { Op } = require('sequelize');
const { CsRating, CsTicket, sequelize } = require('../../../models');

class RatingRepository {
  toSafeId(val) {
    const num = Number(val);
    return val && !Number.isNaN(num) ? num : null;
  }

  async findById(id) {
    const safeId = this.toSafeId(id);
    if (!safeId) {
      console.warn('[RatingRepo] findById 收到无效ID:', id);
      return null;
    }
    return CsRating.findByPk(safeId, { include: ['ticket', 'user'] });
  }

  async create(data) {
    return CsRating.create(data);
  }

  async findByTicketId(ticketId) {
    const safeId = this.toSafeId(ticketId);
    if (!safeId) {
      console.warn('[RatingRepo] findByTicketId 收到无效ticketId:', ticketId);
      return null;
    }
    return CsRating.findOne({ where: { ticketId: safeId } });
  }

  async findAll(options = {}) {
    const { page = 1, pageSize = 20, status, userId } = options;
    const where = {};
    if (status) where.status = status;
    const safeUserId = this.toSafeId(userId);
    if (safeUserId) where.userId = safeUserId;
    const offset = (page - 1) * pageSize;
    return CsRating.findAndCountAll({
      where,
      order: [['created_at', 'DESC']],
      include: [{ model: CsTicket, as: 'ticket', attributes: ['id', 'title', 'type', 'status'] }],
      offset,
      limit: Math.min(pageSize, 100)
    });
  }

  async findUserRatings(userId, options = {}) {
    const safeId = this.toSafeId(userId);
    if (!safeId) {
      console.warn('[RatingRepo] findUserRatings 收到无效userId:', userId);
      return { rows: [], count: 0 };
    }
    const { page = 1, pageSize = 10 } = options;
    const offset = (page - 1) * pageSize;
    return CsRating.findAndCountAll({
      where: { userId: safeId },
      order: [['created_at', 'DESC']],
      include: [{ model: CsTicket, as: 'ticket', attributes: ['id', 'title', 'type'] }],
      offset,
      limit: pageSize
    });
  }

  async getAverageScores() {
    const result = await CsRating.findAll({
      attributes: [
        [sequelize.fn('AVG', sequelize.col('satisfaction')), 'avgSatisfaction'],
        [sequelize.fn('AVG', sequelize.col('responseSpeed')), 'avgResponseSpeed'],
        [sequelize.fn('AVG', sequelize.col('solutionQuality')), 'avgSolutionQuality'],
        [sequelize.fn('AVG', sequelize.col('attitude')), 'avgAttitude'],
        [sequelize.fn('AVG', sequelize.col('npsScore')), 'avgNps'],
        [sequelize.fn('COUNT', sequelize.col('id')), 'totalCount']
      ],
      raw: true
    });
    return result[0] || {};
  }

  async getSatisfactionDistribution() {
    return CsRating.findAll({
      attributes: ['satisfaction', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
      group: ['satisfaction'],
      order: [['satisfaction', 'ASC']],
      raw: true
    });
  }

  async getTagStats() {
    const ratings = await CsRating.findAll({
      attributes: ['tags'],
      where: { tags: { [Op.ne]: null } },
      raw: true
    });

    const tagCounts = {};
    ratings.forEach(r => {
      try {
        const tags = JSON.parse(r.tags || '[]');
        tags.forEach(tag => {
          tagCounts[tag] = (tagCounts[tag] || 0) + 1;
        });
      } catch (e) {}
    });

    return Object.entries(tagCounts)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count);
  }
}

module.exports = new RatingRepository();
