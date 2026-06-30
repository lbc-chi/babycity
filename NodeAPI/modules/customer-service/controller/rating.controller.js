const responseHelper = require('../../../utils/responseHelper');
const ratingRepo = require('../repository/rating.repo');
const ticketService = require('../service/ticket.service');

class RatingController {
  async getList(req, res) {
    try {
      const userId = Number(req.params.userId);
      if (!userId || Number.isNaN(userId)) {
        console.warn('[RatingCtrl] getList 收到无效userId:', req.params.userId);
        return responseHelper.error(res, '无效的用户ID');
      }
      const { page = 1, pageSize = 10 } = req.query;
      const result = await ratingRepo.findUserRatings(userId, { page: Number(page), pageSize: Number(pageSize) });
      responseHelper.paginate(res, result.rows, result.count, page, pageSize);
    } catch (error) {
      console.error('[RatingCtrl] getList 失败:', error.message, { userId: req.params.userId });
      responseHelper.error(res, error.message);
    }
  }

  async getReport(req, res) {
    try {
      const [avgScores, distribution, tagStats] = await Promise.all([
        ratingRepo.getAverageScores(),
        ratingRepo.getSatisfactionDistribution(),
        ratingRepo.getTagStats()
      ]);
      responseHelper.success(res, { avgScores, distribution, tagStats });
    } catch (error) {
      console.error('[RatingCtrl] getReport 失败:', error.message);
      responseHelper.error(res, error.message);
    }
  }
}

module.exports = new RatingController();
