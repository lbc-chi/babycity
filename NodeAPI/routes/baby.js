const express = require('express');
const router = express.Router();
const responseHelper = require('../utils/responseHelper');
const babyDal = require('../repositories/baby.repository');
const { baby } = require('../models');
const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';

const getUserId = (req) => {
  // 优先从 req.user 获取（已认证的请求）
  if (req.user && req.user.id) return req.user.id;

  // 尝试从 Authorization header 解码 token
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      const token = authHeader.substring(7);
      const decoded = jwt.verify(token, JWT_SECRET);
      if (decoded && decoded.id) return decoded.id;
    } catch (e) {
      console.log('[Baby] Token解析失败:', e.message);
    }
  }

  // 默认返回1（未登录用户）
  return 1;
};

// 获取当前用户的宝宝列表
router.get('/list', async function (req, res) {
  try {
    const userId = getUserId(req);
    console.log('[Baby] 获取宝宝列表, userId:', userId);
    const babies = await babyDal.getBabiesByUserId(userId);
    responseHelper.success(res, babies, "获取宝宝列表成功");
  } catch (error) {
    console.error('[Baby] 获取宝宝列表失败:', error);
    responseHelper.error(res, error.message);
  }
});

// 获取默认宝宝信息
router.get('/default', async function (req, res) {
  try {
    const userId = getUserId(req);
    const baby = await babyDal.getDefaultBaby(userId);
    if (!baby) return responseHelper.error(res, "暂无宝宝信息", 404);
    responseHelper.success(res, baby, "获取默认宝宝成功");
  } catch (error) {
    responseHelper.error(res, error.message);
  }
});

// 获取单个宝宝详情
router.get('/:id', async function (req, res) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return responseHelper.error(res, "ID不合法");
    const userId = getUserId(req);
    const baby = await babyDal.getBabyById(id, userId);
    if (!baby) return responseHelper.error(res, "宝宝信息不存在", 404);
    responseHelper.success(res, baby, "获取宝宝详情成功");
  } catch (error) {
    responseHelper.error(res, error.message);
  }
});

// 添加宝宝
router.post('/', async function (req, res) {
  try {
    let userId = getUserId(req);
    const { name, gender, birthday, avatar, birthWeight, birthHeight, remark, userId: reqUserId } = req.body;

    if (!name) return responseHelper.error(res, "宝宝昵称不能为空");
    if (!birthday) return responseHelper.error(res, "出生日期不能为空");

    // 如果请求中带了userId（后台管理需要），优先使用
    if (reqUserId) userId = parseInt(reqUserId);
    if (!userId || isNaN(userId)) userId = 1;

    const existingBabies = await babyDal.getBabiesByUserId(userId);
    const isDefault = existingBabies.length === 0;

    const babyData = {
      userId,
      name,
      gender: gender || '未知',
      birthday,
      avatar: avatar || '',
      birthWeight: birthWeight || null,
      birthHeight: birthHeight || null,
      isDefault,
      remark: remark || ''
    };

    const baby = await babyDal.createBaby(babyData);
    const result = babyDal.formatBabyWithAge(baby);
    console.log('[Baby] 添加宝宝成功:', { id: result.id, name: result.name, userId });
    responseHelper.success(res, result, "添加宝宝成功");
  } catch (error) {
    console.error('[Baby] 添加宝宝失败:', error);
    responseHelper.error(res, error.message);
  }
});

// 更新宝宝信息
router.put('/:id', async function (req, res) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return responseHelper.error(res, "ID不合法");
    const userId = getUserId(req);

    const updateData = {};
    if (req.body.name !== undefined) updateData.name = req.body.name;
    if (req.body.gender !== undefined) updateData.gender = req.body.gender;
    if (req.body.birthday !== undefined) updateData.birthday = req.body.birthday;
    if (req.body.avatar !== undefined) updateData.avatar = req.body.avatar;
    if (req.body.birthWeight !== undefined) updateData.birthWeight = req.body.birthWeight;
    if (req.body.birthHeight !== undefined) updateData.birthHeight = req.body.birthHeight;
    if (req.body.remark !== undefined) updateData.remark = req.body.remark;

    const baby = await babyDal.updateBaby(id, userId, updateData);
    const result = babyDal.formatBabyWithAge(baby);
    console.log('[Baby] 更新宝宝成功:', { id: result.id, name: result.name });
    responseHelper.success(res, result, "更新宝宝成功");
  } catch (error) {
    console.error('[Baby] 更新宝宝失败:', error);
    responseHelper.error(res, error.message);
  }
});

// 删除宝宝
router.delete('/:id', async function (req, res) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return responseHelper.error(res, "ID不合法");
    const userId = getUserId(req);

    await babyDal.deleteBaby(id, userId);
    console.log('[Baby] 删除宝宝成功, id:', id);
    responseHelper.success(res, null, "删除宝宝成功");
  } catch (error) {
    console.error('[Baby] 删除宝宝失败:', error);
    responseHelper.error(res, error.message);
  }
});

// 设置默认宝宝
router.put('/:id/default', async function (req, res) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return responseHelper.error(res, "ID不合法");
    const userId = getUserId(req);

    const baby = await babyDal.setDefaultBaby(id, userId);
    const result = babyDal.formatBabyWithAge(baby);
    responseHelper.success(res, result, "设置默认宝宝成功");
  } catch (error) {
    responseHelper.error(res, error.message);
  }
});

// 数据迁移（从 tb_user 迁移到 tb_baby）
router.post('/migrate', async function (req, res) {
  try {
    const result = await babyDal.migrateFromUserTable();
    responseHelper.success(res, result, `数据迁移完成，共迁移 ${result.migratedCount} 条记录`);
  } catch (error) {
    responseHelper.error(res, error.message);
  }
});

// =============================================
// 后台管理 API
// =============================================

// 获取所有宝宝列表（分页，支持多维度筛选和排序）
router.get('/admin/list', async function (req, res) {
  try {
    const {
      page = 1,
      pageSize = 10,
      userId,
      name,
      keyword,
      gender,
      startDate,
      endDate,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    const { baby: Baby, user } = require('../models');
    const { Op } = require('sequelize');

    const where = {};
    if (userId) where.userId = parseInt(userId);
    if (name) where.name = { [Op.like]: `%${name}%` };
    if (gender) where.gender = gender;
    if (keyword) {
      where[Op.or] = [
        { name: { [Op.like]: `%${keyword}%` } },
        { gender: { [Op.like]: `%${keyword}%` } },
        { remark: { [Op.like]: `%${keyword}%` } }
      ];
    }
    if (startDate) {
      where.createdAt = { ...where.createdAt, [Op.gte]: new Date(startDate + ' 00:00:00') };
    }
    if (endDate) {
      where.createdAt = { ...where.createdAt, [Op.lte]: new Date(endDate + ' 23:59:59') };
    }

    // 排序映射 - tb_baby表字段名是createdAt
    const orderMap = {
      createdAt: ['createdAt', sortOrder === 'asc' ? 'ASC' : 'DESC'],
      name: ['name', sortOrder === 'asc' ? 'ASC' : 'DESC'],
      age: ['birthday', sortOrder === 'asc' ? 'ASC' : 'DESC']
    };
    const order = orderMap[sortBy] || ['createdAt', 'DESC'];

    const { count, rows } = await Baby.findAndCountAll({
      where,
      offset: (parseInt(page) - 1) * parseInt(pageSize),
      limit: parseInt(pageSize),
      order: [order],
      include: [{
        model: user,
        as: 'user',
        attributes: ['id', 'username', 'phone']
      }]
    });

    const result = rows.map(b => babyDal.formatBabyWithAge(b.toJSON()));
    responseHelper.success(res, { total: count, list: result }, "获取成功");
  } catch (error) {
    console.error('[Baby Admin] 获取列表失败:', error);
    responseHelper.error(res, error.message);
  }
});

// 获取所有用户列表（用于筛选）
router.get('/admin/users', async function (req, res) {
  try {
    const { user } = require('../models');
    const users = await user.findAll({
      attributes: ['id', 'username', 'phone'],
      order: [['createdAt', 'DESC']]
    });
    responseHelper.success(res, users, "获取用户列表成功");
  } catch (error) {
    responseHelper.error(res, error.message);
  }
});

// 管理员更新宝宝信息
router.put('/admin/:id', async function (req, res) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return responseHelper.error(res, "ID不合法");

    const updateData = {};
    if (req.body.name !== undefined) updateData.name = req.body.name;
    if (req.body.gender !== undefined) updateData.gender = req.body.gender;
    if (req.body.birthday !== undefined) updateData.birthday = req.body.birthday;
    if (req.body.avatar !== undefined) updateData.avatar = req.body.avatar;
    if (req.body.birthWeight !== undefined) updateData.birthWeight = req.body.birthWeight;
    if (req.body.birthHeight !== undefined) updateData.birthHeight = req.body.birthHeight;
    if (req.body.remark !== undefined) updateData.remark = req.body.remark;
    if (req.body.isDefault !== undefined) updateData.isDefault = req.body.isDefault;

    const { baby } = require('../models');
    const babyRecord = await baby.findByPk(id);
    if (!babyRecord) return responseHelper.error(res, "宝宝信息不存在", 404);

    await babyRecord.update(updateData);
    const result = babyDal.formatBabyWithAge(babyRecord.toJSON());
    console.log('[Baby Admin] 更新宝宝:', { id: result.id, name: result.name });
    responseHelper.success(res, result, "更新成功");
  } catch (error) {
    console.error('[Baby Admin] 更新失败:', error);
    responseHelper.error(res, error.message);
  }
});

// 管理员删除宝宝
router.delete('/admin/:id', async function (req, res) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) return responseHelper.error(res, "ID不合法");
    const { baby } = require('../models');
    const babyRecord = await baby.findByPk(id);
    if (!babyRecord) return responseHelper.error(res, "宝宝信息不存在", 404);
    await babyRecord.destroy();
    console.log('[Baby Admin] 删除宝宝, id:', id);
    responseHelper.success(res, null, "删除成功");
  } catch (error) {
    console.error('[Baby Admin] 删除失败:', error);
    responseHelper.error(res, error.message);
  }
});

module.exports = router;