module.exports = (sequelize, Sequelize) => {
    const { DataTypes } = Sequelize;

// 1. 轮播图/Banner Model
const Banner = sequelize.define('banner', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        field: 'id'
    },
    title: {
        type: DataTypes.STRING(100),
        allowNull: false,
        field: 'title',
        comment: '标题'
    },
    description: {
        type: DataTypes.STRING(255),
        field: 'description',
        comment: '描述'
    },
    imageUrl: {
        type: DataTypes.STRING(500),
        allowNull: false,
        field: 'image_url',
        comment: '图片URL'
    },
    linkType: {
        type: DataTypes.ENUM('page', 'product', 'activity', 'category', 'external'),
        defaultValue: 'page',
        field: 'link_type',
        comment: '链接类型'
    },
    linkValue: {
        type: DataTypes.STRING(500),
        field: 'link_value',
        comment: '链接值'
    },
    position: {
        type: DataTypes.TINYINT,
        defaultValue: 1,
        field: 'position',
        comment: '位置：1-首页轮播，2-分类页'
    },
    sortOrder: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        field: 'sort_order',
        comment: '排序'
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'is_active',
        comment: '是否启用'
    },
    startTime: {
        type: DataTypes.DATE,
        field: 'start_time',
        comment: '开始时间'
    },
    endTime: {
        type: DataTypes.DATE,
        field: 'end_time',
        comment: '结束时间'
    },
    clickCount: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        field: 'click_count',
        comment: '点击次数'
    }
}, {
    tableName: 'tb_banner',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at',
    indexes: [
        { fields: ['position', 'sort_order'] },
        { fields: ['is_active', 'start_time', 'end_time'] }
    ]
});

// 2. 快捷入口 Model
const QuickEntry = sequelize.define('quickEntry', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        field: 'id'
    },
    name: {
        type: DataTypes.STRING(50),
        allowNull: false,
        field: 'name',
        comment: '入口名称'
    },
    iconType: {
        type: DataTypes.ENUM('emoji', 'image', 'iconfont'),
        defaultValue: 'emoji',
        field: 'icon_type',
        comment: '图标类型'
    },
    iconValue: {
        type: DataTypes.STRING(200),
        allowNull: false,
        field: 'icon_value',
        comment: '图标值'
    },
    bgColor: {
        type: DataTypes.STRING(100),
        defaultValue: '#ff6b6b',
        field: 'bg_color',
        comment: '背景色/渐变'
    },
    linkType: {
        type: DataTypes.ENUM('page', 'tab', 'mini_program', 'external', 'action'),
        defaultValue: 'page',
        field: 'link_type',
        comment: '链接类型'
    },
    linkValue: {
        type: DataTypes.STRING(500),
        field: 'link_value',
        comment: '链接地址'
    },
    badgeText: {
        type: DataTypes.STRING(20),
        field: 'badge_text',
        comment: '角标文字'
    },
    badgeColor: {
        type: DataTypes.STRING(20),
        defaultValue: '#ff6b6b',
        field: 'badge_color',
        comment: '角标颜色'
    },
    sortOrder: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        field: 'sort_order',
        comment: '排序'
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'is_active',
        comment: '是否显示'
    }
}, {
    tableName: 'tb_quick_entry',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});

// 3. 公告/通知 Model
const Notice = sequelize.define('notice', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        field: 'id'
    },
    title: {
        type: DataTypes.STRING(200),
        allowNull: false,
        field: 'title',
        comment: '公告标题'
    },
    content: {
        type: DataTypes.TEXT,
        field: 'content',
        comment: '公告详情'
    },
    type: {
        type: DataTypes.ENUM('important', 'new', 'benefit', 'activity', 'system'),
        defaultValue: 'important',
        field: 'type',
        comment: '类型'
    },
    linkType: {
        type: DataTypes.ENUM('none', 'page', 'external'),
        defaultValue: 'none',
        field: 'link_type',
        comment: '点击跳转类型'
    },
    linkValue: {
        type: DataTypes.STRING(500),
        field: 'link_value',
        comment: '跳转链接'
    },
    isTop: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        field: 'is_top',
        comment: '是否置顶'
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'is_active',
        comment: '是否启用'
    },
    readCount: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        field: 'read_count',
        comment: '阅读次数'
    },
    startTime: {
        type: DataTypes.DATE,
        field: 'start_time',
        comment: '生效时间'
    },
    endTime: {
        type: DataTypes.DATE,
        field: 'end_time',
        comment: '失效时间'
    }
}, {
    tableName: 'tb_notice',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});

// 4. 限时特惠活动 Model
const FlashSale = sequelize.define('flashSale', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        field: 'id'
    },
    productId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'product_id',
        comment: '关联商品ID'
    },
    productName: {
        type: DataTypes.STRING(200),
        allowNull: false,
        field: 'product_name',
        comment: '商品名称'
    },
    productImage: {
        type: DataTypes.STRING(500),
        allowNull: false,
        field: 'product_image',
        comment: '商品图片'
    },
    originalPrice: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        field: 'original_price',
        comment: '原价'
    },
    salePrice: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        field: 'sale_price',
        comment: '秒杀价'
    },
    discountPercent: {
        type: DataTypes.TINYINT,
        defaultValue: 0,
        field: 'discount_percent',
        comment: '折扣百分比'
    },
    stockTotal: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        field: 'stock_total',
        comment: '总库存'
    },
    stockSold: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        field: 'stock_sold',
        comment: '已售数量'
    },
    limitPerUser: {
        type: DataTypes.INTEGER,
        defaultValue: 1,
        field: 'limit_per_user',
        comment: '每人限购数量'
    },
    startTime: {
        type: DataTypes.DATE,
        allowNull: false,
        field: 'start_time',
        comment: '活动开始时间'
    },
    endTime: {
        type: DataTypes.DATE,
        allowNull: false,
        field: 'end_time',
        comment: '活动结束时间'
    },
    status: {
        type: DataTypes.ENUM('upcoming', 'active', 'ended', 'cancelled'),
        defaultValue: 'upcoming',
        field: 'status',
        comment: '状态'
    },
    sortOrder: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        field: 'sort_order',
        comment: '排序'
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'is_active',
        comment: '是否在首页显示'
    }
}, {
    tableName: 'tb_flash_sale',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});

// 5. 推荐位配置 Model
const RecommendConfig = sequelize.define('recommendConfig', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        field: 'id'
    },
    code: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true,
        field: 'code',
        comment: '推荐位编码'
    },
    name: {
        type: DataTypes.STRING(100),
        allowNull: false,
        field: 'name',
        comment: '推荐位名称'
    },
    description: {
        type: DataTypes.STRING(255),
        field: 'description',
        comment: '描述'
    },
    type: {
        type: DataTypes.ENUM('manual', 'auto_sales', 'auto_new', 'auto_category'),
        defaultValue: 'manual',
        field: 'type',
        comment: '推荐方式'
    },
    displayCount: {
        type: DataTypes.INTEGER,
        defaultValue: 10,
        field: 'display_count',
        comment: '显示数量上限'
    },
    refreshInterval: {
        type: DataTypes.INTEGER,
        defaultValue: 60,
        field: 'refresh_interval',
        comment: '刷新间隔（分钟）'
    },
    extraConfig: {
        type: DataTypes.JSON,
        field: 'extra_config',
        comment: '额外配置'
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'is_active',
        comment: '是否启用'
    }
}, {
    tableName: 'tb_recommend_config',
    timestamps: false
});

// 6. 手动推荐商品关联 Model
const RecommendItem = sequelize.define('recommendItem', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        field: 'id'
    },
    configId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'config_id',
        comment: '推荐位配置ID'
    },
    productId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        field: 'product_id',
        comment: '商品ID'
    },
    sortOrder: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        field: 'sort_order',
        comment: '排序'
    },
    tagName: {
        type: DataTypes.STRING(50),
        field: 'tag_name',
        comment: '标签名'
    },
    tagColor: {
        type: DataTypes.STRING(20),
        defaultValue: '#ff6b6b',
        field: 'tag_color',
        comment: '标签颜色'
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'is_active',
        comment: '是否显示'
    }
}, {
    tableName: 'tb_recommend_item',
    timestamps: false
});

// 7. 首页品牌专区 Model
const HomeBrand = sequelize.define('homeBrand', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        field: 'id'
    },
    brandId: {
        type: DataTypes.INTEGER,
        field: 'brand_id',
        comment: '品牌ID'
    },
    brandName: {
        type: DataTypes.STRING(100),
        allowNull: false,
        field: 'brand_name',
        comment: '品牌名称'
    },
    brandLogo: {
        type: DataTypes.STRING(500),
        allowNull: false,
        field: 'brand_logo',
        comment: '品牌Logo'
    },
    brandDesc: {
        type: DataTypes.STRING(255),
        field: 'brand_desc',
        comment: '品牌简介'
    },
    linkType: {
        type: DataTypes.ENUM('brand_page', 'category', 'external'),
        defaultValue: 'brand_page',
        field: 'link_type',
        comment: '链接类型'
    },
    linkValue: {
        type: DataTypes.STRING(500),
        field: 'link_value',
        comment: '链接地址'
    },
    sortOrder: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        field: 'sort_order',
        comment: '排序'
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'is_active',
        comment: '是否显示'
    },
    clickCount: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        field: 'click_count',
        comment: '点击次数'
    }
}, {
    tableName: 'tb_home_brand',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});

return {
    Banner,
    QuickEntry,
    Notice,
    FlashSale,
    RecommendConfig,
    RecommendItem,
    HomeBrand
};
};
