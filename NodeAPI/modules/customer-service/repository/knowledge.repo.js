const { Op } = require('sequelize');
const { CsKnowledge, sequelize } = require('../../../models');

class KnowledgeRepository {
  toSafeId(val) {
    const num = Number(val);
    return val && !Number.isNaN(num) ? num : null;
  }

  async findById(id) {
    const safeId = this.toSafeId(id);
    if (!safeId) {
      console.warn('[KnowledgeRepo] findById 收到无效ID:', id);
      return null;
    }
    return CsKnowledge.findByPk(safeId);
  }

  async findAll(options = {}) {
    const { page = 1, pageSize = 20, category, isPublished, keyword } = options;
    const where = {};
    if (category) where.category = category;
    if (isPublished !== undefined) where.isPublished = isPublished;
    if (keyword) {
      where[Op.or] = [
        { question: { [Op.like]: `%${keyword}%` } },
        { answer: { [Op.like]: `%${keyword}%` } }
      ];
    }

    const offset = (page - 1) * pageSize;
    return CsKnowledge.findAndCountAll({
      where,
      order: [['priority', 'DESC'], ['created_at', 'DESC']],
      offset,
      limit: pageSize
    });
  }

  async create(data) {
    return CsKnowledge.create(data);
  }

  async update(id, data) {
    const safeId = this.toSafeId(id);
    if (!safeId) {
      console.warn('[KnowledgeRepo] update 收到无效ID:', id);
      return false;
    }
    const [affected] = await CsKnowledge.update(data, { where: { id: safeId } });
    return affected > 0;
  }

  async softDelete(id) {
    const safeId = this.toSafeId(id);
    if (!safeId) {
      console.warn('[KnowledgeRepo] softDelete 收到无效ID:', id);
      return 0;
    }
    return CsKnowledge.destroy({ where: { id: safeId } });
  }

  async searchByKeyword(keyword, limit = 5) {
    return CsKnowledge.findAll({
      where: {
        isPublished: true,
        [Op.or]: [
          { question: { [Op.like]: `%${keyword}%` } },
          { keywords: { [Op.like]: `%${keyword}%` } }
        ]
      },
      order: [['priority', 'DESC']],
      limit
    });
  }

  async findByCategory(category) {
    return CsKnowledge.findAll({
      where: { category, isPublished: true },
      order: [['priority', 'DESC']]
    });
  }

  async incrementClick(id) {
    const safeId = this.toSafeId(id);
    if (!safeId) {
      console.warn('[KnowledgeRepo] incrementClick 收到无效ID:', id);
      return;
    }
    await CsKnowledge.increment('clickCount', { by: 1, where: { id: safeId } });
  }

  async getCategories() {
    const results = await CsKnowledge.findAll({
      attributes: ['category', [sequelize.fn('COUNT', sequelize.col('id')), 'count']],
      group: ['category'],
      raw: true
    });
    return results.map(r => r.category);
  }
}

module.exports = new KnowledgeRepository();
