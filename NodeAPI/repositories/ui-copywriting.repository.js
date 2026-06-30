const { UiCopywriting } = require('../models');
const { Op } = require('sequelize');

class UiCopywritingDAL {
  async getList(params = {}) {
    const {
      page = 1,
      pageSize = 20,
      pageKey,
      language,
      platform,
      isActive
    } = params;

    const where = {};
    if (pageKey) where.page_key = pageKey;
    if (language) where.language = language;
    if (platform) where.platform = platform;
    if (isActive !== undefined) where.is_active = isActive;

    const offset = (page - 1) * pageSize;
    const { count, rows } = await UiCopywriting.findAndCountAll({
      where,
      order: [['page_key', 'ASC'], ['element_key', 'ASC']],
      offset,
      limit: parseInt(pageSize)
    });

    return { list: rows, total: count, page, pageSize };
  }

  async getById(id) {
    return await UiCopywriting.findByPk(id);
  }

  async create(data) {
    return await UiCopywriting.create({
      page_key: data.pageKey,
      element_key: data.elementKey,
      text_content: data.textContent,
      text_color: data.textColor || null,
      background_color: data.backgroundColor || null,
      font_size: data.fontSize || null,
      font_weight: data.fontWeight || 'normal',
      language: data.language || 'zh',
      platform: data.platform || 'mini',
      is_active: data.isActive !== false
    });
  }

  async update(id, data) {
    const updateData = {};
    if (data.pageKey !== undefined) updateData.page_key = data.pageKey;
    if (data.elementKey !== undefined) updateData.element_key = data.elementKey;
    if (data.textContent !== undefined) updateData.text_content = data.textContent;
    if (data.textColor !== undefined) updateData.text_color = data.textColor;
    if (data.backgroundColor !== undefined) updateData.background_color = data.backgroundColor;
    if (data.fontSize !== undefined) updateData.font_size = data.fontSize;
    if (data.fontWeight !== undefined) updateData.font_weight = data.fontWeight;
    if (data.language !== undefined) updateData.language = data.language;
    if (data.platform !== undefined) updateData.platform = data.platform;
    if (data.isActive !== undefined) updateData.is_active = data.isActive;

    const [count] = await UiCopywriting.update(updateData, { where: { id } });
    return count > 0;
  }

  async delete(id) {
    return await UiCopywriting.destroy({ where: { id } });
  }

  async batchDelete(ids) {
    return await UiCopywriting.destroy({ where: { id: { [Op.in]: ids } } });
  }

  async getByPage(pageKey, options = {}) {
    const where = { page_key: pageKey, is_active: true };
    if (options.language) where.language = options.language;
    if (options.platform) where.platform = options.platform;

    const rows = await UiCopywriting.findAll({
      where,
      order: [['element_key', 'ASC']]
    });

    const result = {};
    rows.forEach(row => {
      result[row.element_key] = {
        text: row.text_content,
        color: row.text_color || undefined,
        backgroundColor: row.background_color || undefined,
        fontSize: row.font_size || undefined,
        fontWeight: row.font_weight || undefined
      };
    });
    return result;
  }

  async getAllActive(options = {}) {
    const where = { is_active: true };
    if (options.language) where.language = options.language;
    if (options.platform) where.platform = options.platform;

    const rows = await UiCopywriting.findAll({
      where,
      order: [['page_key', 'ASC'], ['element_key', 'ASC']]
    });

    const result = {};
    rows.forEach(row => {
      if (!result[row.page_key]) result[row.page_key] = {};
      result[row.page_key][row.element_key] = {
        text: row.text_content,
        color: row.text_color || undefined,
        backgroundColor: row.background_color || undefined,
        fontSize: row.font_size || undefined,
        fontWeight: row.font_weight || undefined
      };
    });
    return result;
  }
}

module.exports = new UiCopywritingDAL();