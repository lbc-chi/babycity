const responseHelper = require('../../../utils/responseHelper');
const ticketService = require('../service/ticket.service');
const assignmentService = require('../service/assignment.service');

class TicketController {
  async create(req, res) {
    try {
      const result = await ticketService.createTicket({
        ...req.body,
        userId: req.user?.id || req.body.userId,
        userName: req.user?.username || req.body.userName
      });
      responseHelper.success(res, result, '工单创建成功');
    } catch (error) {
      console.error('[TicketCtrl] 创建失败:', error);
      responseHelper.error(res, error.message || '创建失败');
    }
  }

  async getMyList(req, res) {
    try {
      const userId = Number(req.params.userId);
      if (!userId) {
        console.warn('[TicketCtrl] getMyList 收到无效userId:', req.params.userId);
        return responseHelper.error(res, '用户ID不合法');
      }
      const { page, pageSize, status } = req.query;
      const result = await ticketService.getMyTickets(userId, { page, pageSize, status });
      responseHelper.paginate(res, result.rows, result.count, page || 1, pageSize || 10);
    } catch (error) {
      console.error('[TicketCtrl] getMyList 失败:', error.message, { userId: req.params.userId });
      responseHelper.error(res, error.message);
    }
  }

  async getDetail(req, res) {
    try {
      const id = Number(req.params.id);
      if (!id || Number.isNaN(id)) {
        console.warn('[TicketCtrl] getDetail 收到无效ID:', req.params.id);
        return responseHelper.error(res, '无效的工单ID');
      }
      const result = await ticketService.getTicketDetail(id, req.user?.id);
      responseHelper.success(res, result, '获取成功');
    } catch (error) {
      console.error('[TicketCtrl] getDetail 失败:', error.message, { id: req.params.id });
      responseHelper.error(res, error.message, error.message.includes('不存在') ? 404 : 400);
    }
  }

  async adminList(req, res) {
    try {
      const options = {
        ...req.query,
        page: Math.max(1, parseInt(req.query.page) || 1),
        pageSize: Math.min(100, Math.max(1, parseInt(req.query.pageSize) || 10))
      };
      const result = await ticketService.adminGetList(options);
      responseHelper.paginate(res, result.rows, result.count, options.page, options.pageSize);
    } catch (error) {
      console.error('[TicketCtrl] adminList 失败:', error.message);
      responseHelper.error(res, error.message);
    }
  }

  async updateStatus(req, res) {
    try {
      const id = Number(req.params.id);
      if (!id || Number.isNaN(id)) {
        console.warn('[TicketCtrl] updateStatus 收到无效ID:', req.params.id);
        return responseHelper.error(res, '无效的工单ID');
      }
      const { status, adminId, adminName } = req.body;
      const validStatuses = ['pending', 'assigned', 'processing', 'resolved', 'closed'];
      if (!validStatuses.includes(status)) return responseHelper.error(res, '无效的状态值');

      const result = await ticketService.updateStatus(
        id, status, adminId || req.user?.id, adminName || req.user?.username
      );
      responseHelper.success(res, result, '状态更新成功');
    } catch (error) {
      console.error('[TicketCtrl] updateStatus 失败:', error.message, { id: req.params.id, status: req.body.status });
      responseHelper.error(res, error.message);
    }
  }

  async batchUpdateStatus(req, res) {
    try {
      const { ids, status } = req.body;
      if (!ids?.length) return responseHelper.error(res, '请选择工单');
      const affected = await ticketService.batchUpdateStatus(ids, status);
      responseHelper.success(res, { affected }, `已更新 ${affected} 条`);
    } catch (error) {
      console.error('[TicketCtrl] batchUpdateStatus 失败:', error.message);
      responseHelper.error(res, error.message);
    }
  }

  async reply(req, res) {
    try {
      const id = Number(req.params.id);
      if (!id || Number.isNaN(id)) {
        console.warn('[TicketCtrl] reply 收到无效ID:', req.params.id);
        return responseHelper.error(res, '无效的工单ID');
      }
      const { replyContent, adminId, adminName } = req.body;
      if (!replyContent?.trim()) return responseHelper.error(res, '回复内容不能为空');

      const result = await ticketService.replyToTicket(
        id, replyContent.trim(),
        adminId || req.user?.id, adminName || req.user?.username
      );
      responseHelper.success(res, result, '回复成功');
    } catch (error) {
      console.error('[TicketCtrl] reply 失败:', error.message, { id: req.params.id });
      responseHelper.error(res, error.message);
    }
  }

  async assign(req, res) {
    try {
      const id = Number(req.params.id);
      if (!id || Number.isNaN(id)) {
        console.warn('[TicketCtrl] assign 收到无效ID:', req.params.id);
        return responseHelper.error(res, '无效的工单ID');
      }
      const { agentId } = req.body;
      if (!agentId) return responseHelper.error(res, '请选择坐席');

      const result = await assignmentService.assignToAgent(
        id, agentId, req.user?.id
      );
      responseHelper.success(res, result, '分配成功');
    } catch (error) {
      console.error('[TicketCtrl] assign 失败:', error.message, { id: req.params.id });
      responseHelper.error(res, error.message);
    }
  }

  async submitRating(req, res) {
    try {
      const id = Number(req.params.id);
      if (!id || Number.isNaN(id)) {
        console.warn('[TicketCtrl] submitRating 收到无效ID:', req.params.id);
        return responseHelper.error(res, '无效的工单ID');
      }
      const result = await ticketService.submitRating(id, req.body);
      responseHelper.success(res, result, '感谢您的评价！');
    } catch (error) {
      console.error('[TicketCtrl] submitRating 失败:', error.message, { id: req.params.id });
      responseHelper.error(res, error.message);
    }
  }

  async delete(req, res) {
    try {
      const id = Number(req.params.id);
      if (!id || Number.isNaN(id)) {
        console.warn('[TicketCtrl] delete 收到无效ID:', req.params.id);
        return responseHelper.error(res, '无效的工单ID');
      }
      await ticketService.deleteTicket(id);
      responseHelper.success(res, {}, '删除成功');
    } catch (error) {
      console.error('[TicketCtrl] delete 失败:', error.message, { id: req.params.id });
      responseHelper.error(res, error.message);
    }
  }

  async batchDelete(req, res) {
    try {
      const { ids } = req.body;
      if (!ids?.length) return responseHelper.error(res, '请选择要删除的工单');
      const affected = await ticketService.batchDelete(ids);
      responseHelper.success(res, { affected }, `已删除 ${affected} 条`);
    } catch (error) {
      console.error('[TicketCtrl] batchDelete 失败:', error.message);
      responseHelper.error(res, error.message);
    }
  }
}

module.exports = new TicketController();
