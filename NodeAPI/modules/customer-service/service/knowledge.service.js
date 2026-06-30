const knowledgeRepo = require('../repository/knowledge.repo');
const { CsFaq, CsQuickReply } = require('../../../models');

class KnowledgeService {
  async getKnowledgeList(options) {
    return await knowledgeRepo.findAll(options);
  }

  async getKnowledgeById(id) {
    return await knowledgeRepo.findById(id);
  }

  async createKnowledge(data) {
    const { category, question, answer, keywords, priority, isPublished } = data;
    return await knowledgeRepo.create({
      category,
      question,
      answer,
      keywords: keywords ? JSON.stringify(keywords) : null,
      priority: priority || 0,
      isPublished: isPublished !== false
    });
  }

  async updateKnowledge(id, data) {
    if (data.keywords) data.keywords = JSON.stringify(data.keywords);
    return await knowledgeRepo.update(id, data);
  }

  async deleteKnowledge(id) {
    return await knowledgeRepo.softDelete(id);
  }

  async search(keyword) {
    return await knowledgeRepo.searchByKeyword(keyword);
  }

  async getCategories() {
    return await knowledgeRepo.getCategories();
  }

  async recordClick(id) {
    return await knowledgeRepo.incrementClick(id);
  }

  // FAQ
  async getFaqList(category) {
    let where = {};
    if (category) where.category = category;
    return await CsFaq.findAll({
      where,
      order: [['sortOrder', 'DESC'], ['isHot', 'DESC']],
      limit: 20
    });
  }

  async incrementFaqView(id) {
    await CsFaq.increment('viewCount', { by: 1, where: { id } });
  }

  // Quick Reply Templates
  async getQuickReplies(options = {}) {
    const { category, isActive } = options;
    const where = {};
    if (category) where.category = category;
    if (isActive !== undefined) where.isActive = isActive;

    return await CsQuickReply.findAll({
      where,
      order: [['usageCount', 'DESC'], ['created_at', 'DESC']]
    });
  }

  async getQuickReplyById(id) {
    return await CsQuickReply.findByPk(id);
  }

  async createQuickReply(data) {
    return await CsQuickReply.create(data);
  }

  async updateQuickReply(id, data) {
    const [affected] = await CsQuickReply.update(data, { where: { id } });
    return affected > 0;
  }

  async deleteQuickReply(id) {
    return await CsQuickReply.destroy({ where: { id } });
  }

  async incrementUsage(id) {
    await CsQuickReply.increment('usageCount', { by: 1, where: { id } });
  }
}

module.exports = new KnowledgeService();
