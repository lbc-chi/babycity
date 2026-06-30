const express = require('express');
const router = express.Router();
const { MemberLevel } = require('../models');
const responseHelper = require('../utils/responseHelper');

// 字段映射：前端传入 -> 模型字段
const mapFields = (body) => ({
    levelId: body.level !== undefined ? body.level : body.levelId,
    levelName: body.name || body.levelName,
    minPoints: body.minPoints || 0,
    maxPoints: body.maxPoints || 0,
    discountRate: body.discountRate !== undefined ? body.discountRate : 100,
    benefits: body.benefits || '',
    icon: body.icon || '',
    color: body.color || '',
    isActive: body.isActive !== undefined ? body.isActive : true
});

// 格式化输出：模型 -> 前端友好
const formatLevel = (item) => {
    if (!item) return null;
    const data = item.toJSON ? item.toJSON() : item;
    return {
        id: data.id,
        level: data.levelId,
        name: data.levelName,
        minPoints: data.minPoints,
        maxPoints: data.maxPoints,
        discountRate: data.discountRate,
        benefits: data.benefits,
        icon: data.icon,
        color: data.color,
        isActive: data.isActive
    };
};

// 获取全部会员等级
router.get('/', async (req, res) => {
    try {
        const levels = await MemberLevel.findAll({
            order: [['levelId', 'ASC']]
        });
        responseHelper.success(res, levels.map(formatLevel), "获取会员等级列表成功");
    } catch (error) {
        console.error('[MemberLevels] Error fetching:', error);
        responseHelper.error(res, "获取会员等级列表失败: " + error.message);
    }
});

// 获取单个会员等级
router.get('/:id', async (req, res) => {
    try {
        const level = await MemberLevel.findByPk(req.params.id);
        if (level) {
            responseHelper.success(res, formatLevel(level));
        } else {
            responseHelper.error(res, "会员等级不存在");
        }
    } catch (error) {
        responseHelper.error(res, "获取会员等级失败: " + error.message);
    }
});

// 创建会员等级
router.post('/', async (req, res) => {
    try {
        const { level: levelVal, name } = req.body;
        if (!name || levelVal === undefined) {
            return responseHelper.error(res, "名称和等级值不能为空");
        }
        const existing = await MemberLevel.findOne({ where: { levelId: levelVal } });
        if (existing) {
            return responseHelper.error(res, `等级值 ${levelVal} 已存在`);
        }
        const data = mapFields(req.body);
        const result = await MemberLevel.create(data);
        responseHelper.success(res, formatLevel(result), "创建会员等级成功");
    } catch (error) {
        console.error('[MemberLevels] Error creating:', error);
        responseHelper.error(res, "创建会员等级失败: " + error.message);
    }
});

// 更新会员等级
router.put('/:id', async (req, res) => {
    try {
        const item = await MemberLevel.findByPk(req.params.id);
        if (!item) {
            return responseHelper.error(res, "会员等级不存在");
        }
        const data = mapFields(req.body);
        await item.update(data);
        responseHelper.success(res, formatLevel(item), "更新会员等级成功");
    } catch (error) {
        console.error('[MemberLevels] Error updating:', error);
        responseHelper.error(res, "更新会员等级失败: " + error.message);
    }
});

// 删除会员等级
router.delete('/:id', async (req, res) => {
    try {
        const item = await MemberLevel.findByPk(req.params.id);
        if (!item) {
            return responseHelper.error(res, "会员等级不存在");
        }
        await item.destroy();
        responseHelper.success(res, {}, "删除会员等级成功");
    } catch (error) {
        responseHelper.error(res, "删除会员等级失败: " + error.message);
    }
});

module.exports = router;