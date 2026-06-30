const responseHelper = {
    success(res, data = {}, message = '成功', code = 200) {
        res.json({
            code,
            data,
            message
        });
    },

    error(res, message = '失败', code = 400, data = {}) {
        res.json({
            code,
            data,
            message
        });
    },

    // 分页数据格式化
    paginate(res, data, total, page, limit, message = '成功') {
        const safeLimit = Math.max(1, Number(limit) || 10);
        const safeTotal = Number(total) || 0;
        res.json({
            code: 200,
            data: {
                list: data,
                rows: data, // 兼容某些前端页面
                count: safeTotal, // 兼容某些前端页面
                pagination: {
                    total: safeTotal,
                    page: Number(page) || 1,
                    limit: safeLimit,
                    pages: Math.ceil(safeTotal / safeLimit)
                }
            },
            message
        });
    }
};

module.exports = responseHelper;