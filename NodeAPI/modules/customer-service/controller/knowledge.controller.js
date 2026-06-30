const responseHelper = require('../../../utils/responseHelper');
const knowledgeService = require('../service/knowledge.service');

class KnowledgeController {
  async list(req, res) {
    try {
      const result = await knowledgeService.getKnowledgeList(req.query);
      responseHelper.paginate(res, result.rows, result.count, req.query.page || 1, req.query.pageSize || 20);
    } catch (error) {
      console.error('[KnowledgeCtrl] list 失败:', error.message);
      responseHelper.error(res, error.message);
    }
  }

  async getById(req, res) {
    try {
      const id = Number(req.params.id);
      if (!id || Number.isNaN(id)) {
        console.warn('[KnowledgeCtrl] getById 收到无效ID:', req.params.id);
        return responseHelper.error(res, '无效的ID');
      }
      const result = await knowledgeService.getKnowledgeById(id);
      if (!result) return responseHelper.error(res, '不存在', 404);
      responseHelper.success(res, result);
    } catch (error) {
      console.error('[KnowledgeCtrl] getById 失败:', error.message, { id: req.params.id });
      responseHelper.error(res, error.message);
    }
  }

  async create(req, res) {
    try {
      const result = await knowledgeService.createKnowledge({
        ...req.body,
        createdBy: req.user?.id
      });
      responseHelper.success(res, result, '创建成功');
    } catch (error) {
      console.error('[KnowledgeCtrl] create 失败:', error.message);
      responseHelper.error(res, error.message);
    }
  }

  async update(req, res) {
    try {
      const id = Number(req.params.id);
      if (!id || Number.isNaN(id)) {
        console.warn('[KnowledgeCtrl] update 收到无效ID:', req.params.id);
        return responseHelper.error(res, '无效的ID');
      }
      await knowledgeService.updateKnowledge(id, req.body);
      responseHelper.success(res, {}, '更新成功');
    } catch (error) {
      console.error('[KnowledgeCtrl] update 失败:', error.message, { id: req.params.id });
      responseHelper.error(res, error.message);
    }
  }

  async delete(req, res) {
    try {
      const id = Number(req.params.id);
      if (!id || Number.isNaN(id)) {
        console.warn('[KnowledgeCtrl] delete 收到无效ID:', req.params.id);
        return responseHelper.error(res, '无效的ID');
      }
      await knowledgeService.deleteKnowledge(id);
      responseHelper.success(res, {}, '删除成功');
    } catch (error) {
      console.error('[KnowledgeCtrl] delete 失败:', error.message, { id: req.params.id });
      responseHelper.error(res, error.message);
    }
  }

  async search(req, res) {
    try {
      const results = await knowledgeService.search(req.query.keyword || '');
      responseHelper.success(res, results);
    } catch (error) {
      console.error('[KnowledgeCtrl] search 失败:', error.message);
      responseHelper.error(res, error.message);
    }
  }

  async getCategories(req, res) {
    try {
      const categories = await knowledgeService.getCategories();
      responseHelper.success(res, categories);
    } catch (error) {
      console.error('[KnowledgeCtrl] getCategories 失败:', error.message);
      responseHelper.error(res, error.message);
    }
  }

  // Quick Reply
  async quickReplyList(req, res) {
    try {
      const replies = await knowledgeService.getQuickReplies(req.query);
      responseHelper.success(res, replies);
    } catch (error) {
      console.error('[KnowledgeCtrl] quickReplyList 失败:', error.message);
      responseHelper.error(res, error.message);
    }
  }

  async createQuickReply(req, res) {
    try {
      const result = await knowledgeService.createQuickReply({
        ...req.body,
        createdBy: req.user?.id
      });
      responseHelper.success(res, result, '创建成功');
    } catch (error) {
      console.error('[KnowledgeCtrl] createQuickReply 失败:', error.message);
      responseHelper.error(res, error.message);
    }
  }

  async updateQuickReply(req, res) {
    try {
      const id = Number(req.params.id);
      if (!id || Number.isNaN(id)) {
        console.warn('[KnowledgeCtrl] updateQuickReply 收到无效ID:', req.params.id);
        return responseHelper.error(res, '无效的ID');
      }
      await knowledgeService.updateQuickReply(id, req.body);
      responseHelper.success(res, {}, '更新成功');
    } catch (error) {
      console.error('[KnowledgeCtrl] updateQuickReply 失败:', error.message, { id: req.params.id });
      responseHelper.error(res, error.message);
    }
  }

  async deleteQuickReply(req, res) {
    try {
      const id = Number(req.params.id);
      if (!id || Number.isNaN(id)) {
        console.warn('[KnowledgeCtrl] deleteQuickReply 收到无效ID:', req.params.id);
        return responseHelper.error(res, '无效的ID');
      }
      await knowledgeService.deleteQuickReply(id);
      responseHelper.success(res, {}, '删除成功');
    } catch (error) {
      console.error('[KnowledgeCtrl] deleteQuickReply 失败:', error.message, { id: req.params.id });
      responseHelper.error(res, error.message);
    }
  }
}

module.exports = new KnowledgeController();
