module.exports = (sequelize, Sequelize) => {
    const { DataTypes } = Sequelize;

// =============================================
// P0/P1 动态化 Model 定义
// =============================================

// 1. 订单状态配置 Model
const OrderStatusConfig = sequelize.define('orderStatusConfig', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        field: 'id'
    },
    statusCode: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true,
        field: 'status_code',
        comment: '状态码'
    },
    displayName: {
        type: DataTypes.STRING(100),
        allowNull: false,
        field: 'display_name',
        comment: '显示名称'
    },
    colorType: {
        type: DataTypes.ENUM('primary', 'success', 'warning', 'danger', 'info', 'default'),
        defaultValue: 'primary',
        field: 'color_type',
        comment: '颜色类型'
    },
    colorValue: {
        type: DataTypes.STRING(20),
        field: 'color_value',
        comment: '自定义颜色值（如#ff0000）'
    },
    icon: {
        type: DataTypes.STRING(50),
        field: 'icon',
        comment: '图标标识'
    },
    description: {
        type: DataTypes.TEXT,
        field: 'description',
        comment: '状态描述'
    },
    tabName: {
        type: DataTypes.STRING(50),
        field: 'tab_name',
        comment: '所属标签页（如"全部"、"待发货"）'
    },
    buttonText: {
        type: DataTypes.STRING(50),
        field: 'button_text',
        comment: '操作按钮文案'
    },
    buttonStyle: {
        type: DataTypes.ENUM('primary', 'default', 'warning', 'danger'),
        defaultValue: 'default',
        field: 'button_style',
        comment: '按钮样式'
    },
    allowCancel: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        field: 'allow_cancel',
        comment: '是否允许取消'
    },
    nextStatuses: {
        type: DataTypes.TEXT,
        field: 'next_statuses',
        comment: '可流转的下一状态列表（逗号分隔）'
    },
    timeoutMinutes: {
        type: DataTypes.INTEGER,
        field: 'timeout_minutes',
        comment: '超时时间（分钟），null表示不超时'
    },
    sortOrder: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        field: 'sort_order',
        comment: '排序序号'
    },
    isVisibleInTab: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'is_visible_in_tab',
        comment: '是否在Tab页显示'
    },
    isVisibleInList: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'is_visible_in_list',
        comment: '是否在订单列表显示'
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'is_active',
        comment: '是否启用'
    }
}, {
    tableName: 'tb_order_status_config',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});

// 2. 会员等级配置 Model
const MemberLevel = sequelize.define('memberLevel', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        field: 'id'
    },
    levelId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: true,
        field: 'level_id',
        comment: '等级ID（0=普通, 1=铜牌, 2=银牌, 3=金牌, 4=钻石）'
    },
    levelName: {
        type: DataTypes.STRING(50),
        allowNull: false,
        field: 'level_name',
        comment: '等级名称'
    },
    minPoints: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        field: 'min_points',
        comment: '最低积分要求'
    },
    maxPoints: {
        type: DataTypes.INTEGER,
        field: 'max_points',
        comment: '最高积分上限（null表示无上限）'
    },
    discountRate: {
        type: DataTypes.INTEGER,
        defaultValue: 100,
        field: 'discount_rate',
        comment: '折扣率（100=原价, 95=95折, 88=88折）'
    },
    icon: {
        type: DataTypes.STRING(100),
        field: 'icon',
        comment: '等级图标URL'
    },
    color: {
        type: DataTypes.STRING(20),
        field: 'color',
        comment: '主题色（如#b87333）'
    },
    benefits: {
        type: DataTypes.TEXT,
        field: 'benefits',
        comment: '权益列表（JSON数组格式）'
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'is_active',
        comment: '是否启用'
    }
}, {
    tableName: 'tb_member_level',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});

// 3. 系统全局配置 Model
const SystemConfig = sequelize.define('systemConfig', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        field: 'id'
    },
    configKey: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
        field: 'config_key',
        comment: '配置键名（如 order.auto_cancel_minutes）'
    },
    configName: {
        type: DataTypes.STRING(100),
        allowNull: false,
        field: 'config_name',
        comment: '配置显示名称'
    },
    configValue: {
        type: DataTypes.TEXT,
        field: 'config_value',
        comment: '配置值（字符串/数字/JSON等）'
    },
    valueType: {
        type: DataTypes.ENUM('string', 'number', 'boolean', 'json', 'array'),
        defaultValue: 'string',
        field: 'value_type',
        comment: '值类型'
    },
    configGroup: {
        type: DataTypes.STRING(50),
        defaultValue: 'general',
        field: 'config_group',
        comment: '配置分组（order/points/coupon/cart/contact/app）'
    },
    description: {
        type: DataTypes.TEXT,
        field: 'description',
        comment: '配置说明'
    },
    isPublic: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        field: 'is_public',
        comment: '客户端是否可见'
    },
    isEditable: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'is_editable',
        comment: '是否可编辑'
    },
    sortOrder: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        field: 'sort_order',
        comment: '排序权重'
    }
}, {
    tableName: 'tb_system_config',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});

// 4. 个人中心菜单配置 Model
const MyMenu = sequelize.define('myMenu', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        field: 'id'
    },
    menuId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: true,
        field: 'menu_id',
        comment: '菜单ID'
    },
    menuName: {
        type: DataTypes.STRING(50),
        allowNull: false,
        field: 'menu_name',
        comment: '菜单名称'
    },
    menuIcon: {
        type: DataTypes.STRING(50),
        field: 'menu_icon',
        comment: '菜单图标（emoji或iconfont类名）'
    },
    menuUrl: {
        type: DataTypes.STRING(200),
        field: 'menu_url',
        comment: '跳转路径'
    },
    menuType: {
        type: DataTypes.ENUM('tool', 'service', 'promotion', 'other'),
        defaultValue: 'tool',
        field: 'menu_type',
        comment: '菜单类型'
    },
    targetUser: {
        type: DataTypes.ENUM('all', 'member', 'vip_only'),
        defaultValue: 'all',
        field: 'target_user',
        comment: '目标用户群体（all-全部, member-已登录, vip_only-VIP会员）'
    },
    showBadge: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        field: 'show_badge',
        comment: '是否显示角标'
    },
    badgeKey: {
        type: DataTypes.STRING(50),
        field: 'badge_key',
        comment: '角标数据键名（如 pendingPaymentCount）'
    },
    needLogin: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'need_login',
        comment: '是否需要登录'
    },
    isNew: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        field: 'is_new',
        comment: '是否标记为新功能'
    },
    isHot: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        field: 'is_hot',
        comment: '是否热门推荐'
    },
    description: {
        type: DataTypes.STRING(200),
        field: 'description',
        comment: '菜单描述说明'
    },
    clickCount: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        field: 'click_count',
        comment: '点击次数统计'
    },
    sortOrder: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        field: 'sort_order',
        comment: '排序序号'
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'is_active',
        comment: '是否启用'
    }
}, {
    tableName: 'tb_my_menu',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});

// 5. 店铺配置 Model
const ShopConfig = sequelize.define('shopConfig', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        field: 'id'
    },
    shopId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: true,
        field: 'shop_id',
        comment: '店铺ID'
    },
    shopName: {
        type: DataTypes.STRING(100),
        allowNull: false,
        field: 'shop_name',
        comment: '店铺名称'
    },
    logo: {
        type: DataTypes.STRING(255),
        field: 'logo',
        comment: '店铺Logo URL'
    },
    banner: {
        type: DataTypes.STRING(255),
        field: 'banner',
        comment: '店铺Banner URL'
    },
    address: {
        type: DataTypes.STRING(255),
        field: 'address',
        comment: '店铺地址'
    },
    phone: {
        type: DataTypes.STRING(20),
        field: 'phone',
        comment: '联系电话'
    },
    description: {
        type: DataTypes.TEXT,
        field: 'description',
        comment: '店铺简介'
    },
    businessHours: {
        type: DataTypes.STRING(100),
        field: 'business_hours',
        comment: '营业时间'
    },
    isDefault: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
        field: 'is_default',
        comment: '是否默认店铺'
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'is_active',
        comment: '是否启用'
    },
    sortOrder: {
        type: DataTypes.INTEGER,
        defaultValue: 0,
        field: 'sort_order',
        comment: '排序序号'
    }
}, {
    tableName: 'tb_shop_config',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});

// 6. UI文案配置 Model
const UiCopywriting = sequelize.define('uiCopywriting', {
    id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        field: 'id'
    },
    pageKey: {
        type: DataTypes.STRING(50),
        allowNull: false,
        field: 'page_key',
        comment: '页面标识（login/cart/my/order等）'
    },
    elementKey: {
        type: DataTypes.STRING(100),
        allowNull: false,
        field: 'element_key',
        comment: '元素标识（title/btn_submit/empty_text等）'
    },
    textContent: {
        type: DataTypes.STRING(500),
        allowNull: false,
        field: 'text_content',
        comment: '文本内容'
    },
    textColor: {
        type: DataTypes.STRING(20),
        field: 'text_color',
        comment: '文字颜色（如#333333）'
    },
    backgroundColor: {
        type: DataTypes.STRING(20),
        field: 'background_color',
        comment: '背景颜色（可选）'
    },
    fontSize: {
        type: DataTypes.STRING(10),
        field: 'font_size',
        comment: '字号（如14px、16px）'
    },
    fontWeight: {
        type: DataTypes.ENUM('normal', 'bold', 'lighter'),
        defaultValue: 'normal',
        field: 'font_weight',
        comment: '字重'
    },
    language: {
        type: DataTypes.STRING(10),
        defaultValue: 'zh',
        field: 'language',
        comment: '语言（zh/en/ja等）'
    },
    platform: {
        type: DataTypes.ENUM('mini', 'h5', 'app'),
        defaultValue: 'mini',
        field: 'platform',
        comment: '平台（小程序/H5/APP）'
    },
    isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
        field: 'is_active',
        comment: '是否启用'
    }
}, {
    tableName: 'tb_ui_copywriting',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
});

return {
    OrderStatusConfig,
    MemberLevel,
    SystemConfig,
    MyMenu,
    ShopConfig,
    UiCopywriting
};
};
