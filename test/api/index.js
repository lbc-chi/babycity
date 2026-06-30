// 导入各个模块的API
import { getProductsApi, getProductDetailApi, getProductCommentsApi, addToCartApi, searchProductsApi } from './product.js';
import {
	getCartListApi,
	addToCartApi as addToCartFromCart,
	updateCartQuantityApi,
	updateCartSelectedApi,
	batchUpdateCartSelectedApi,
	removeFromCartApi,
	batchRemoveFromCartApi,
	clearCartApi,
	getSelectedCartItemsApi
} from './cart.js';
import {
	getUserAddressesApi,
	getAddressByIdApi,
	addAddressApi,
	updateAddressApi,
	deleteAddressApi,
	setDefaultAddressApi
} from './user.js';
import {
	getCategoriesApi,
	getCategoryByIdApi,
	addCategoryApi,
	updateCategoryApi,
	deleteCategoryApi,
	getBrandsApi
} from './category.js';
import {
	loginApi,
	registerApi,
	logoutApi,
	getUserInfoApi,
	updateUserInfoApi,
	changePasswordApi,
	resetPasswordApi,
	sendSmsCodeApi,
	verifySmsCodeApi
} from './user.js';
import {
	getOrdersApi,
	getOrderDetailApi,
	createOrderApi,
	addOrderApi,
	cancelOrderApi,
	confirmReceiveApi,
	deleteOrderApi,
	payOrderApi,
	getOrderStatusCountsApi,
	getOrderCommentsApi,
	submitReviewApi,
	uploadImageApi,
	getRefundReasonsApi,
	getRefundDetailApi,
	requestRefundApi,
	cancelRefundApi
} from './order.js';
import {
	getAvailableCouponsApi,
	claimCouponApi,
	getMyCouponsApi,
	getOrderAvailableCouponsApi,
	calculateCouponDiscountApi
} from './coupon.js';
import {
	getBabyListApi,
	getDefaultBabyApi,
	getBabyDetailApi,
	addBabyApi,
	updateBabyApi,
	deleteBabyApi,
	setDefaultBabyApi
} from './baby.js';
import {
	createSessionApi,
	getCurrentSessionApi,
	submitTicketApi,
	getMyTicketsApi,
	getMyConsultationsApi,
	getTicketDetailApi,
	sendChatMessageApi,
	getChatHistoryApi,
	markChatReadApi,
	getUnreadCountApi,
	getQuickQuestionsApi,
	getFaqListApi,
	submitTicketRatingApi,
	submitChatRatingApi
} from './service.js';
import {
	getBrowsingHistoryApi,
	addBrowsingHistoryApi,
	deleteBrowsingHistoryApi,
	clearBrowsingHistoryApi
} from './history.js';
import {
	getMemberLevelsApi,
	getUserAssetsApi,
	getMemberInfoApi,
	getMemberOrderStatsApi
} from './member.js';

import {
	sendAiMessageApi,
	getAiHistoryApi,
	getAiSessionsApi,
	createAiSessionApi,
	deleteAiSessionApi,
	getAiRecommendationsApi,
	getAiSuggestionsApi
} from './ai-assistant.js';

// 导出 product 的 API
export {
	getProductsApi,
	getProductDetailApi,
	getProductCommentsApi,
	addToCartApi,
	searchProductsApi
};

// 导出 cart 的 API
export {
	getCartListApi,
	addToCartFromCart,
	updateCartQuantityApi,
	updateCartSelectedApi,
	batchUpdateCartSelectedApi,
	removeFromCartApi,
	batchRemoveFromCartApi,
	clearCartApi,
	getSelectedCartItemsApi
};

// 导出 address 的 API
export {
	getUserAddressesApi,
	getAddressByIdApi,
	addAddressApi,
	updateAddressApi,
	deleteAddressApi,
	setDefaultAddressApi
};

// 导出 category 的 API
export {
	getCategoriesApi,
	getCategoryByIdApi,
	addCategoryApi,
	updateCategoryApi,
	deleteCategoryApi,
	getBrandsApi
};

// 导出 user 的 API
export {
	loginApi,
	registerApi,
	logoutApi,
	getUserInfoApi,
	updateUserInfoApi,
	changePasswordApi,
	resetPasswordApi,
	sendSmsCodeApi,
	verifySmsCodeApi
};

// 导出 order 的 API
export {
	getOrdersApi,
	getOrderDetailApi,
	createOrderApi,
	addOrderApi,
	cancelOrderApi,
	confirmReceiveApi,
	deleteOrderApi,
	payOrderApi,
	getOrderStatusCountsApi,
	getOrderCommentsApi,
	submitReviewApi,
	uploadImageApi,
	getRefundReasonsApi,
	getRefundDetailApi,
	requestRefundApi,
	cancelRefundApi
};

// 导出 coupon 的 API
export {
	getAvailableCouponsApi,
	claimCouponApi,
	getMyCouponsApi,
	getOrderAvailableCouponsApi,
	calculateCouponDiscountApi
};

// 导出 baby 的 API
export {
	getBabyListApi,
	getDefaultBabyApi,
	getBabyDetailApi,
	addBabyApi,
	updateBabyApi,
	deleteBabyApi,
	setDefaultBabyApi
};

// 导出 service (客服v2) 的 API
export {
	createSessionApi,
	getCurrentSessionApi,
	submitTicketApi,
	getMyTicketsApi,
	getMyConsultationsApi,
	getTicketDetailApi,
	sendChatMessageApi,
	getChatHistoryApi,
	markChatReadApi,
	getUnreadCountApi,
	getQuickQuestionsApi,
	getFaqListApi,
	submitTicketRatingApi,
	submitChatRatingApi
};

// 导出 browsingHistory 的 API
export {
	getBrowsingHistoryApi,
	addBrowsingHistoryApi,
	deleteBrowsingHistoryApi,
	clearBrowsingHistoryApi
};

// 导出 member 的 API
export {
	getMemberLevelsApi,
	getUserAssetsApi,
	getMemberInfoApi,
	getMemberOrderStatsApi
};

// 导出 AI助手 的 API
export {
	sendAiMessageApi,
	getAiHistoryApi,
	getAiSessionsApi,
	createAiSessionApi,
	deleteAiSessionApi,
	getAiRecommendationsApi,
	getAiSuggestionsApi
};

// CMS内容管理系统 API
import request from '../utils/request.js';

/**
 * 获取首页完整配置（轮播图、入口、公告、活动、推荐等）
 */
export const getHomeConfigApi = () => {
	return request({
		url: '/cms/home',
		method: 'GET'
	});
};

/**
 * 记录Banner点击
 */
export const recordBannerClickApi = (bannerId) => {
	return request({
		url: `/cms/banner/${bannerId}/click`,
		method: 'POST'
	});
};

/**
 * 获取公告列表
 */
export const getNoticesApi = (params) => {
	return request({
		url: '/cms/notices',
		method: 'GET',
		params
	});
};

/**
 * 获取限时特惠活动
 */
export const getFlashSaleApi = (params) => {
	return request({
		url: '/cms/flash-sale',
		method: 'GET',
		params
	});
};

/**
 * 根据编码获取推荐商品
 */
export const getRecommendProductsApi = (code, limit = 10) => {
	return request({
		url: `/cms/recommend/${code}`,
		method: 'GET',
		params: { limit }
	});
};

// 测试接口
export const testApi = () => {
	return new Promise((resolve) => {
		setTimeout(() => {
			resolve({ code: 200, message: 'success' });
		}, 100);
	});
};