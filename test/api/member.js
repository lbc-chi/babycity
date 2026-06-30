import request from '@/utils/request.js'

/**
 * 获取会员等级列表
 */
export const getMemberLevelsApi = () => {
	return request({
		url: '/member-levels',
		method: 'GET'
	})
}

/**
 * 获取用户会员资产（积分、钱包等）
 */
export const getUserAssetsApi = (userId) => {
	return request({
		url: `/users/${userId}/assets`,
		method: 'GET'
	})
}

/**
 * 获取用户会员信息（含等级详情）
 */
export const getMemberInfoApi = (userId) => {
	return request({
		url: `/users/${userId}/info`,
		method: 'GET'
	})
}

/**
 * 获取用户订单统计
 */
export const getMemberOrderStatsApi = (userId) => {
	return request({
		url: `/users/${userId}/order-stats`,
		method: 'GET'
	})
}

/**
 * 快速获取等级同步信息（轻量级，带缓存校验）
 */
export const getLevelSyncApi = (userId) => {
	return request({
		url: `/users/me/level-sync?userId=${userId}`,
		method: 'GET'
	})
}

/**
 * 验证等级一致性（对比本地缓存与服务器数据）
 */
export const verifyLevelConsistencyApi = (userId, cachedLevel, cachedPoints) => {
	return request({
		url: '/users/verify-level-consistency',
		method: 'POST',
		data: { userId, cachedLevel, cachedPoints }
	})
}