const db = require('../models');
const CrudHelper = require('../utils/CrudHelper');
const { Op } = db.Sequelize || require('sequelize');

/**
 * 通用 DAL（数据访问层）工厂函数
 * 消除 cmsdal.js 等文件中大量重复的 CRUD 代码
 */

/**
 * 创建通用分页查询函数
 * @param {Model} Model - Sequelize 模型
 * @param {Array} defaultOrder - 默认排序，如 [['sortOrder', 'ASC']]
 * @returns {Function} async (params) => { list, total, page, pageSize }
 */
// 内部系统参数（不应作为数据库字段过滤）
const SYSTEM_PARAMS = new Set(['_t', 'timestamp', 'cache', 'nocache', '_', 'callback', 'format']);

const createPaginatedFinder = (Model, defaultOrder = [['id', 'DESC']]) => {
    return async function(params = {}) {
        const { page = 1, pageSize = 20, ...filters } = params;
        const where = {};

        for (const [key, value] of Object.entries(filters)) {
            if (value !== undefined && value !== '' && value !== null) {
                if (!SYSTEM_PARAMS.has(key)) {
                    where[key] = value;
                }
            }
        }

        const offset = (parseInt(page) - 1) * parseInt(pageSize);
        const result = await Model.findAndCountAll({
            where,
            offset,
            limit: parseInt(pageSize),
            order: defaultOrder
        });

        return {
            list: result.rows,
            total: result.count,
            page: parseInt(page),
            pageSize: parseInt(pageSize)
        };
    };
};

/**
 * 创建通用根据 ID 查询单个记录的函数
 * @param {Model} Model - Sequelize 模型
 * @param {String} entityName - 实体名称（用于错误提示）
 * @returns {Function} async (id) => record
 */
const createByIdFinder = (Model, entityName = '记录') => {
    return async function(id) {
        const record = await Model.findByPk(id);
        if (!record) {
            throw new Error(`${entityName}不存在`);
        }
        return record;
    };
};

/**
 * 创建通用新增函数
 * @param {Model} Model - Sequelize 模型
 * @param {Array} allowedFields - 允许写入的字段列表
 * @param {String} uniqueFieldName - 唯一标识字段名称（用于冲突错误提示）
 * @returns {Function} async (data) => { success, data, message }
 */
const createCreator = (Model, allowedFields, uniqueFieldName = 'ID') => {
    return async function(data) {
        const filteredData = CrudHelper.filterUpdateData(data, allowedFields);
        return CrudHelper.create(Model, filteredData, uniqueFieldName);
    };
};

/**
 * 创建通用更新函数
 * @param {Model} Model - Sequelize 模型
 * @param {Array} allowedFields - 允许更新的字段列表
 * @returns {Function} async (id, data) => { success, message }
 */
const createUpdater = (Model, allowedFields) => {
    return async function(id, data) {
        const updateData = CrudHelper.filterUpdateData(data, allowedFields);
        return CrudHelper.updateById(Model, id, updateData);
    };
};

/**
 * 创建通用删除函数
 * @param {Model} Model - Sequelize 模型
 * @returns {Function} async (id) => { success, message }
 */
const createDeleter = (Model) => {
    return async function(id) {
        return CrudHelper.deleteById(Model, id);
    };
};

module.exports = {
    createPaginatedFinder,
    createByIdFinder,
    createCreator,
    createUpdater,
    createDeleter
};
