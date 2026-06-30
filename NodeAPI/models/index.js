const Sequelize = require('sequelize');
const Op = Sequelize.Op;
const model_user = require('./user.model');
const model_product = require('./product.model');
const model_protype = require('./protype.model');
const model_image = require('./image.model');
const model_address = require('./address.model');
const model_order = require('./order.model');
const model_order_item = require('./order-item.model');
const model_admin = require('./admin.model');
const model_role = require('./role.model');
const model_permission = require('./permission.model');
const model_role_permission = require('./role-permission.model');
const model_admin_role = require('./admin-role.model');

const model_comment = require('./comment.model');
const model_cart = require('./cart.model');
const model_coupon = require('./coupon.model');
const model_coupon_usage = require('./coupon-usage.model');
const model_app_config = require('./app-config.model');
const model_baby = require('./baby.model');
const model_customer_service = require('./customer-service.model');
const model_browsing_history = require('./browsing-history.model');
const model_chat_message = require('./chat-message.model');
const model_points_log = require('./points-log.model');
const model_member_log = require('./member-log.model');
const model_order_log = require('./order-log.model');

const model_refund = require('./refund.model');
const model_refund_item = require('./refund-item.model');

// 客服中心v2模型
const csSessionModel = require('../modules/customer-service/model/session.model');
const csTicketModel = require('../modules/customer-service/model/ticket.model');
const csMessageModel = require('../modules/customer-service/model/chat-message.model');
const csRatingModel = require('../modules/customer-service/model/rating.model');
const csAgentModel = require('../modules/customer-service/model/agent.model');
const csAssignmentModel = require('../modules/customer-service/model/assignment.model');
const csKnowledgeModel = require('../modules/customer-service/model/knowledge.model');
const csFaqModel = require('../modules/customer-service/model/faq.model');
const csQuickReplyModel = require('../modules/customer-service/model/quick-reply.model');

// AI助手模型
const aiChatHistoryModel = require('../modules/ai-assistant/model/chat-history.model');
const aiUserPreferencesModel = require('../modules/ai-assistant/model/user-preferences.model');
const aiSessionModel = require('../modules/ai-assistant/model/session.model');

// P0/P1 动态配置模型
const model_p0p1 = require('./p0p1.model');
const model_cms = require('./cms.model');



const sequelize = new Sequelize(
  process.env.DB_NAME || 'dbbabycity',
  process.env.DB_USER || 'root',
  process.env.DB_PASSWORD || '',
  {
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    dialect: 'mysql',
    logging: process.env.NODE_ENV === 'development' ? console.log : false
  }
);
let user = model_user(sequelize, Sequelize);
let product = model_product(sequelize, Sequelize);
let protype = model_protype(sequelize, Sequelize);
let image = model_image(sequelize, Sequelize);
let address = model_address(sequelize, Sequelize);
let order = model_order(sequelize, Sequelize);
let orderItem = model_order_item(sequelize, Sequelize);
let admin = model_admin(sequelize, Sequelize);
let role = model_role(sequelize, Sequelize);
let permission = model_permission(sequelize, Sequelize);
let rolePermission = model_role_permission(sequelize, Sequelize);
let adminRole = model_admin_role(sequelize, Sequelize);
let comment = model_comment(sequelize, Sequelize);
let cart = model_cart(sequelize, Sequelize);
let coupon = model_coupon(sequelize, Sequelize);
let couponUsage = model_coupon_usage(sequelize, Sequelize);
let appConfig = model_app_config(sequelize, Sequelize);
let baby = model_baby(sequelize, Sequelize);
let customerService = model_customer_service(sequelize, Sequelize);
let browsingHistory = model_browsing_history(sequelize, Sequelize);
let chatMessage = model_chat_message(sequelize, Sequelize);
let pointsLog = model_points_log(sequelize, Sequelize);
let memberLog = model_member_log(sequelize, Sequelize);
let orderLog = model_order_log(sequelize, Sequelize);

let refund = model_refund(sequelize, Sequelize);
let refundItem = model_refund_item(sequelize, Sequelize);

// 客服中心v2模型初始化
let CsSession = csSessionModel(sequelize, Sequelize);
let CsTicket = csTicketModel(sequelize, Sequelize);
let CsMessage = csMessageModel(sequelize, Sequelize);
let CsRating = csRatingModel(sequelize, Sequelize);
let CsAgent = csAgentModel(sequelize, Sequelize);
let CsAssignment = csAssignmentModel(sequelize, Sequelize);
let CsKnowledge = csKnowledgeModel(sequelize, Sequelize);
let CsFaq = csFaqModel(sequelize, Sequelize);
let CsQuickReply = csQuickReplyModel(sequelize, Sequelize);

// AI助手模型初始化
let AiChatHistory = aiChatHistoryModel(sequelize, Sequelize);
let AiUserPreferences = aiUserPreferencesModel(sequelize, Sequelize);
let AiSession = aiSessionModel(sequelize, Sequelize);

// P0/P1 和 CMS 模型初始化
const p0p1Models = model_p0p1(sequelize, Sequelize);
const cmsModels = model_cms(sequelize, Sequelize);

// 建立表之间的关联关系
// 建立商品分类与商品的一对多关系
protype.hasMany(product, { foreignKey: "protype_id", as: "products" });
product.belongsTo(protype, { foreignKey: "protype_id", as: "protype" });

// 建立商品与商品图片的一对多关系
product.hasMany(image, { foreignKey: "product_id", as: "images" });
image.belongsTo(product, { foreignKey: "product_id", as: "product" });

// 建立用户与地址的一对多关系
user.hasMany(address, { foreignKey: "userId", as: "addresses" });
address.belongsTo(user, { foreignKey: "userId", as: "user" });

// 建立用户与订单的一对多关系
user.hasMany(order, { foreignKey: "user_id", as: "orders" });
order.belongsTo(user, { foreignKey: "user_id", as: "user" });

// 建立订单与订单详情的一对多关系
order.hasMany(orderItem, { foreignKey: "orderId", as: "orderItems" });
orderItem.belongsTo(order, { foreignKey: "orderId", as: "order" });

// 建立RBAC关联关系
// 管理员与角色的多对多关系
admin.belongsToMany(role, { through: adminRole, foreignKey: 'adminId', as: 'roles' });
role.belongsToMany(admin, { through: adminRole, foreignKey: 'roleId', as: 'admins' });

// 角色与权限的多对多关系
role.belongsToMany(permission, { through: rolePermission, foreignKey: 'roleId', as: 'permissions' });
permission.belongsToMany(role, { through: rolePermission, foreignKey: 'permissionId', as: 'roles' });

// 建立评论关联关系
// 订单与评论的一对多关系
order.hasMany(comment, { foreignKey: 'orderId', as: 'comments' });
comment.belongsTo(order, { foreignKey: 'orderId', as: 'order' });

// 订单项与评论的一对多关系（暂时禁用，因为 comment 表可能没有 orderItemId 列）
// orderItem.hasMany(comment, { foreignKey: 'orderItemId', as: 'comments' });
// comment.belongsTo(orderItem, { foreignKey: 'orderItemId', as: 'orderItem' });

// 商品与评论的一对多关系
product.hasMany(comment, { foreignKey: 'productId', as: 'comments' });
comment.belongsTo(product, { foreignKey: 'productId', as: 'product' });

// 用户与评论的一对多关系
user.hasMany(comment, { foreignKey: 'userId', as: 'comments' });
comment.belongsTo(user, { foreignKey: 'userId', as: 'user' });

// 建立购物车关联关系
// 用户与购物车的一对多关系
user.hasMany(cart, { foreignKey: 'userId', as: 'carts' });
cart.belongsTo(user, { foreignKey: 'userId', as: 'user' });

// 购物车与商品的一对一关系
cart.belongsTo(product, { foreignKey: "productId", as: "product" });

// 推荐位配置与推荐商品的关联
cmsModels.RecommendConfig.hasMany(cmsModels.RecommendItem, { foreignKey: "configId", as: "items" });
cmsModels.RecommendItem.belongsTo(cmsModels.RecommendConfig, { foreignKey: "configId", as: "config" });

// 推荐商品与商品的关联
product.hasMany(cmsModels.RecommendItem, { foreignKey: "productId", as: "recommendItems" });
cmsModels.RecommendItem.belongsTo(product, { foreignKey: "productId", as: "product" });

// 用户与宝宝的一对多关系
user.hasMany(baby, { foreignKey: "userId", as: "babies" });
baby.belongsTo(user, { foreignKey: "userId", as: "user" });

// 用户与浏览记录的一对多关系
user.hasMany(browsingHistory, { foreignKey: "user_id", as: "browsingHistories" });
browsingHistory.belongsTo(user, { foreignKey: "user_id", as: "user" });

// 商品与浏览记录的一对多关系
product.hasMany(browsingHistory, { foreignKey: "product_id", as: "browsingHistories" });
browsingHistory.belongsTo(product, { foreignKey: "product_id", as: "product" });

// ========== 客服中心v2模型关联关系 ==========
// CsSession 关联
CsSession.belongsTo(user, { foreignKey: 'userId', as: 'user' });
CsSession.hasMany(CsMessage, { foreignKey: 'sessionId', as: 'messages' });
CsSession.hasMany(CsTicket, { foreignKey: 'sessionId', as: 'tickets' });

// CsTicket 关联
CsTicket.belongsTo(user, { foreignKey: 'userId', as: 'user' });
CsTicket.belongsTo(CsSession, { foreignKey: 'sessionId', as: 'session' });
CsTicket.belongsTo(CsAgent, { foreignKey: 'assigneeId', as: 'assignee' });
CsTicket.hasMany(CsMessage, { foreignKey: 'ticketId', as: 'messages' });
CsTicket.hasMany(CsRating, { foreignKey: 'ticketId', as: 'ratings' });
CsTicket.hasMany(CsAssignment, { foreignKey: 'ticketId', as: 'assignments' });

// CsMessage 关联
CsMessage.belongsTo(CsSession, { foreignKey: 'sessionId', as: 'session' });
CsMessage.belongsTo(CsTicket, { foreignKey: 'ticketId', as: 'ticket' });
CsMessage.belongsTo(user, { foreignKey: 'userId', as: 'user' });
CsMessage.belongsTo(CsQuickReply, { foreignKey: 'templateId', as: 'template' });

// CsRating 关联
CsRating.belongsTo(CsTicket, { foreignKey: 'ticketId', as: 'ticket' });
CsRating.belongsTo(CsSession, { foreignKey: 'sessionId', as: 'session' });
CsRating.belongsTo(user, { foreignKey: 'userId', as: 'user' });

// CsAgent 关联
CsAgent.belongsTo(admin, { foreignKey: 'adminId', as: 'admin' });
CsAgent.hasMany(CsTicket, { foreignKey: 'assigneeId', as: 'assignedTickets' });
CsAgent.hasMany(CsAssignment, { foreignKey: 'agentId', as: 'assignments' });

// CsAssignment 关联
CsAssignment.belongsTo(CsTicket, { foreignKey: 'ticketId', as: 'ticket' });
CsAssignment.belongsTo(CsAgent, { foreignKey: 'agentId', as: 'agent' });
CsAssignment.belongsTo(admin, { foreignKey: 'assignedBy', as: 'assigner' });
CsAssignment.belongsTo(CsAgent, { foreignKey: 'transferredTo', as: 'transferredToAgent' });

// CsKnowledge 关联
CsKnowledge.belongsTo(admin, { foreignKey: 'createdBy', as: 'creator' });

// CsQuickReply 关联
CsQuickReply.belongsTo(admin, { foreignKey: 'createdBy', as: 'creator' });
CsQuickReply.hasMany(CsMessage, { foreignKey: 'templateId', as: 'usedInMessages' });

// ========== 退款关联关系 ==========
refund.belongsTo(order, { foreignKey: 'orderId', as: 'order' });
refund.belongsTo(user, { foreignKey: 'userId', as: 'user' });
refund.hasMany(refundItem, { foreignKey: 'refundId', as: 'items' });
refundItem.belongsTo(refund, { foreignKey: 'refundId', as: 'refund' });


module.exports.sequelize = sequelize;
module.exports.Op = Op;
module.exports.user = user;

module.exports.product = product;
module.exports.protype = protype;
module.exports.image = image;
module.exports.address = address;
module.exports.order = order;
module.exports.orderItem = orderItem;
module.exports.admin = admin;
module.exports.role = role;
module.exports.permission = permission;
module.exports.rolePermission = rolePermission;
module.exports.adminRole = adminRole;
module.exports.comment = comment;
module.exports.cart = cart;
module.exports.coupon = coupon;
module.exports.couponUsage = couponUsage;
module.exports.appConfig = appConfig;
module.exports.baby = baby;
module.exports.CustomerService = customerService;
module.exports.BrowsingHistory = browsingHistory;
module.exports.ChatMessage = chatMessage;
module.exports.PointsLog = pointsLog;
module.exports.MemberLog = memberLog;
module.exports.OrderLog = orderLog;

// 客服中心v2模型导出
module.exports.CsSession = CsSession;
module.exports.CsTicket = CsTicket;
module.exports.CsMessage = CsMessage;
module.exports.CsRating = CsRating;
module.exports.CsAgent = CsAgent;
module.exports.CsAssignment = CsAssignment;
module.exports.CsKnowledge = CsKnowledge;
module.exports.CsFaq = CsFaq;
module.exports.CsQuickReply = CsQuickReply;

// AI助手模型导出
module.exports.AiChatHistory = AiChatHistory;
module.exports.AiUserPreferences = AiUserPreferences;
module.exports.AiSession = AiSession;

// P0/P1 动态配置模型导出
module.exports.OrderStatusConfig = p0p1Models.OrderStatusConfig;
module.exports.MemberLevel = p0p1Models.MemberLevel;
module.exports.SystemConfig = p0p1Models.SystemConfig;
module.exports.MyMenu = p0p1Models.MyMenu;
module.exports.UiCopywriting = p0p1Models.UiCopywriting;

// CMS内容管理模型导出
module.exports.Banner = cmsModels.Banner;
module.exports.QuickEntry = cmsModels.QuickEntry;
module.exports.Notice = cmsModels.Notice;
module.exports.FlashSale = cmsModels.FlashSale;
module.exports.RecommendConfig = cmsModels.RecommendConfig;
module.exports.RecommendItem = cmsModels.RecommendItem;
module.exports.HomeBrand = cmsModels.HomeBrand;
module.exports.HomeConfig = cmsModels.HomeConfig;

// 退款模型导出
module.exports.refund = refund;
module.exports.RefundItem = refundItem;
