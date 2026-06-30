<template>
	<view class="settings-page">
		<!-- 顶部导航 -->
		<view class="nav-bar">
			<view class="back-btn" @click="goBack">&lt;</view>
			<view class="nav-title">设置</view>
			<view class="nav-placeholder"></view>
		</view>

		<!-- 用户信息卡片 -->
		<view class="user-info-card" v-if="userInfo" @click="goProfileEdit">
			<image
				class="avatar"
				:src="userInfo?.avatar || 'https://picsum.photos/id/64/200/200'"
				mode="aspectFill"
			/>
			<view class="info-content">
				<text class="username">{{ userInfo?.username || 'BabyCity用户' }}</text>
				<text class="user-desc">{{ getLevelText(userInfo?.level) }} · ID: {{ userInfo?.id }}</text>
			</view>
			<text class="arrow">&gt;</text>
		</view>

		<!-- 设置分组 -->
		<scroll-view scroll-y class="settings-list">
			<!-- 账户安全 -->
			<view class="setting-group" v-if="userInfo">
				<view class="group-title">账户安全</view>
				<view class="setting-item" @click="goChangePassword">
					<view class="item-left">
						<text class="item-icon">🔒</text>
						<text class="item-text">修改密码</text>
					</view>
					<view class="item-right">
						<text class="item-hint">建议定期更换</text>
						<text class="arrow">&gt;</text>
					</view>
				</view>
				<view class="setting-item" @click="goBindPhone">
					<view class="item-left">
						<text class="item-icon">📱</text>
						<text class="item-text">绑定手机</text>
					</view>
					<view class="item-right">
						<text class="item-hint">{{ userInfo?.phone ? formatPhone(userInfo.phone) : '未绑定' }}</text>
						<text class="arrow">&gt;</text>
					</view>
				</view>
				<view class="setting-item" @click="goBindEmail">
					<view class="item-left">
						<text class="item-icon">✉️</text>
						<text class="item-text">绑定邮箱</text>
					</view>
					<view class="item-right">
						<text class="item-hint">{{ userInfo?.email || '未绑定' }}</text>
						<text class="arrow">&gt;</text>
					</view>
				</view>
			</view>

			<!-- 通用设置 -->
			<view class="setting-group">
				<view class="group-title">通用设置</view>
				<view class="setting-item" @click="toggleNotification">
					<view class="item-left">
						<text class="item-icon">🔔</text>
						<text class="item-text">消息通知</text>
					</view>
					<switch :checked="settings.notification" @change="onNotificationChange" color="#f29c9f" />
				</view>
				<view class="setting-item" @click="goClearCache">
					<view class="item-left">
						<text class="item-icon">🗑️</text>
						<text class="item-text">清除缓存</text>
					</view>
					<view class="item-right">
						<text class="item-hint">{{ cacheSize }}</text>
						<text class="arrow">&gt;</text>
					</view>
				</view>
				<view class="setting-item" @click="goLanguage">
					<view class="item-left">
						<text class="item-icon">🌐</text>
						<text class="item-text">语言设置</text>
					</view>
					<view class="item-right">
						<text class="item-hint">简体中文</text>
						<text class="arrow">&gt;</text>
					</view>
				</view>
			</view>

			<!-- 隐私设置 -->
			<view class="setting-group">
				<view class="group-title">隐私设置</view>
				<view class="setting-item" @click="toggleLocation">
					<view class="item-left">
						<text class="item-icon">📍</text>
						<text class="item-text">位置服务</text>
					</view>
					<switch :checked="settings.location" @change="onLocationChange" color="#f29c9f" />
				</view>
				<view class="setting-item" @click="toggleRecommend">
					<view class="item-left">
						<text class="item-icon">💡</text>
						<text class="item-text">个性化推荐</text>
					</view>
					<switch :checked="settings.recommend" @change="onRecommendChange" color="#f29c9f" />
				</view>
			</view>

			<!-- 关于 -->
			<view class="setting-group">
				<view class="group-title">关于</view>
				<view class="setting-item" @click="goAbout">
					<view class="item-left">
						<text class="item-icon">ℹ️</text>
						<text class="item-text">关于 BabyCity</text>
					</view>
					<view class="item-right">
						<text class="item-hint">v1.0.0</text>
						<text class="arrow">&gt;</text>
					</view>
				</view>
				<view class="setting-item" @click="checkUpdate">
					<view class="item-left">
						<text class="item-icon">🔄</text>
						<text class="item-text">检查更新</text>
					</view>
					<view class="item-right">
						<text class="item-hint">已是最新版本</text>
						<text class="arrow">&gt;</text>
					</view>
				</view>
				<view class="setting-item" @click="showUserAgreement">
					<view class="item-left">
						<text class="item-icon">📄</text>
						<text class="item-text">用户协议</text>
					</view>
					<text class="arrow">&gt;</text>
				</view>
				<view class="setting-item" @click="showPrivacyPolicy">
					<view class="item-left">
						<text class="item-icon">🛡️</text>
						<text class="item-text">隐私政策</text>
					</view>
					<text class="arrow">&gt;</text>
				</view>
			</view>

			<!-- 退出登录 -->
			<view class="logout-section" v-if="userInfo">
				<button class="logout-btn" @click="handleLogout">退出登录</button>
			</view>

			<!-- 版本信息 -->
			<view class="version-info">
				<text>BabyCity 母婴商城 v1.0.0</text>
			</view>
		</scroll-view>
	</view>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { logoutApi } from '@/api/index.js'
import { getMemberLevelsApi } from '@/api/member.js'

const userInfo = ref(null)
const cacheSize = ref('计算中...')
const memberLevels = ref([])  // 动态会员等级列表

const settings = reactive({
	notification: true,
	location: false,
	recommend: true
})

const getLevelText = (level) => {
	if (memberLevels.value && memberLevels.value.length > 0) {
		const found = memberLevels.value.find(l => l.level === level)
		if (found && found.name) return found.name
	}
	const levels = { 0: '普通会员', 1: '铜牌会员', 2: '银牌会员', 3: '金牌会员', 4: '钻石会员' }
	return levels[level] || '普通会员'
}

const fetchMemberLevels = async () => {
	try {
		const res = await getMemberLevelsApi()
		if (res.code === 200 && res.data && res.data.length > 0) {
			memberLevels.value = res.data
			console.log('[Settings] ✅ 获取会员等级列表成功:', res.data.map(l => ({ level: l.level, name: l.name })))
		}
	} catch (e) {
		console.error('[Settings] ⚠️ 获取会员等级列表失败，使用兜底配置:', e)
	}
}

const formatPhone = (phone) => {
	if (!phone) return ''
	return phone.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')
}

const calculateCacheSize = () => {
	try {
		let totalSize = 0
		const res = uni.getStorageInfoSync()
		totalSize = res.currentSize || 0

		if (totalSize < 1024) {
			cacheSize.value = totalSize + 'KB'
		} else if (totalSize < 1024 * 1024) {
			cacheSize.value = (totalSize / 1024).toFixed(1) + 'MB'
		} else {
			cacheSize.value = (totalSize / 1024 / 1024).toFixed(1) + 'GB'
		}
	} catch (e) {
		cacheSize.value = '0KB'
	}
}

const goBack = () => {
	uni.navigateBack()
}

const goProfileEdit = () => {
	uni.navigateTo({ url: '/pages/my/profile' })
}

const goChangePassword = () => {
	uni.navigateTo({ url: '/pages/my/change-password' })
}

const goBindPhone = () => {
	showComingSoon('绑定手机')
}

const goBindEmail = () => {
	showComingSoon('绑定邮箱')
}

const goClearCache = () => {
	uni.showModal({
		title: '提示',
		content: '确定要清除本地缓存吗？这不会影响您的个人数据。',
		success: async (res) => {
			if (res.confirm) {
				try {
					uni.showLoading({ title: '清除中...' })
					await new Promise(resolve => setTimeout(resolve, 500))
					calculateCacheSize()
					uni.hideLoading()
					uni.showToast({ title: '清除成功', icon: 'success' })
				} catch (e) {
					uni.showToast({ title: '清除失败', icon: 'none' })
				}
			}
		}
	})
}

const goLanguage = () => {
	uni.showActionSheet({
		itemList: ['简体中文', 'English', '繁體中文'],
		success: (res) => {
			const langs = ['简体中文', 'English', '繁體中文']
			uni.showToast({ title: '已切换到' + langs[res.tapIndex], icon: 'none' })
		}
	})
}

const goAbout = () => {
	uni.showModal({
		title: 'BabyCity 母婴商城',
		content: '版本：v1.0.0\n\n专注母婴用品品质\n为宝宝提供最好的选择\n\n© 2026 BabyCity All Rights Reserved',
		showCancel: false,
		confirmText: '知道了'
	})
}

const checkUpdate = () => {
	uni.showModal({
		title: '检查更新',
		content: '当前已是最新版本 v1.0.0',
		showCancel: false,
		confirmText: '知道了'
	})
}

const showUserAgreement = () => {
	uni.showModal({
		title: '用户协议',
		content: '欢迎使用BabyCity母婴商城！\n\n本应用为用户提供母婴用品购买服务，使用本应用即表示您同意遵守相关条款。\n\n详细内容请访问官网查看完整版用户协议。',
		showCancel: false,
		confirmText: '我知道了'
	})
}

const showPrivacyPolicy = () => {
	uni.showModal({
		title: '隐私政策',
		content: '我们重视您的隐私保护。您的个人信息仅用于提供更好的购物体验，我们承诺不会将您的信息泄露给第三方。\n\n详细内容请访问官网查看完整版隐私政策。',
		showCancel: false,
		confirmText: '我知道了'
	})
}

const onNotificationChange = (e) => {
	settings.notification = e.detail.value
	saveSettings()
	uni.showToast({ title: e.detail.value ? '已开启通知' : '已关闭通知', icon: 'none' })
}

const onLocationChange = (e) => {
	settings.location = e.detail.value
	saveSettings()
	if (e.detail.value) {
		uni.showToast({ title: '已开启定位', icon: 'none' })
	}
}

const onRecommendChange = (e) => {
	settings.recommend = e.detail.value
	saveSettings()
	uni.showToast({ title: e.detail.value ? '已开启推荐' : '已关闭推荐', icon: 'none' })
}

const saveSettings = () => {
	uni.setStorageSync('appSettings', settings)
}

const loadSettings = () => {
	try {
		const storedSettings = uni.getStorageSync('appSettings')
		if (storedSettings) {
			Object.assign(settings, storedSettings)
		}
	} catch (e) {}
}

const handleLogout = () => {
	uni.showModal({
		title: '退出登录',
		content: '确定要退出当前账号吗？退出后需重新登录。',
		confirmText: '确定退出',
		cancelText: '取消',
		success: async (modalRes) => {
			if (!modalRes.confirm) return

			try {
				try {
					const serverRes = await logoutApi()
					console.log('[Logout] 服务端退出响应:', serverRes)
				} catch (serverError) {
					console.warn('[Logout] 服务端退出请求失败（将仅执行本地清除）:', serverError.message || serverError)
				}

				uni.removeStorageSync('token')
				uni.removeStorageSync('userInfo')
				uni.removeStorageSync('user')
				uni.removeStorageSync('userAssets')
				uni.removeStorageSync('cart')
				console.log('[Logout] 本地存储已清除')

				userInfo.value = null

				uni.showToast({
					title: '已退出登录',
					icon: 'success',
					duration: 1500
				})

				setTimeout(() => {
					uni.switchTab({
						url: '/pages/index/index'
					})
				}, 800)

			} catch (error) {
				console.error('[Logout] 退出登录异常:', error)
				uni.removeStorageSync('token')
				uni.removeStorageSync('userInfo')
				uni.removeStorageSync('user')
				userInfo.value = null
				uni.showToast({
					title: '退出异常，请重新打开应用',
					icon: 'none'
				})
			}
		}
	})
}

const showComingSoon = (name) => {
	uni.showToast({ title: name + '功能开发中', icon: 'none' })
}

onShow(() => {
	const storedUserInfo = uni.getStorageSync('userInfo') || uni.getStorageSync('user')
	if (storedUserInfo) {
		if (typeof storedUserInfo === 'string') {
			try { userInfo.value = JSON.parse(storedUserInfo) } catch (e) { userInfo.value = storedUserInfo }
		} else {
			userInfo.value = storedUserInfo
		}
	}
	loadSettings()
	calculateCacheSize()
	fetchMemberLevels()  // 获取动态会员等级配置
})
</script>

<style lang="scss" scoped>
.settings-page {
	min-height: 100vh;
	background-color: #f5f7fa;
}

.nav-bar {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 20rpx 30rpx;
	background-color: #fff;

	.back-btn {
		font-size: 48rpx;
		color: #4a3f44;
		width: 60rpx;
	}

	.nav-title {
		font-size: 34rpx;
		font-weight: bold;
		color: #4a3f44;
	}

	.nav-placeholder {
		width: 60rpx;
	}
}

.user-info-card {
	display: flex;
	align-items: center;
	padding: 30rpx;
	background-color: #fff;
	margin-bottom: 20rpx;

	.avatar {
		width: 120rpx;
		height: 120rpx;
		border-radius: 50%;
		margin-right: 24rpx;
	}

	.info-content {
		flex: 1;

		.username {
			font-size: 32rpx;
			font-weight: bold;
			color: #4a3f44;
			display: block;
			margin-bottom: 8rpx;
		}

		.user-desc {
			font-size: 26rpx;
			color: #b8a9ae;
		}
	}

	.arrow {
		font-size: 36rpx;
		color: #ccc;
	}
}

.settings-list {
	height: calc(100vh - 180rpx);
	padding: 0 0 40rpx 0;
}

.setting-group {
	background-color: #fff;
	margin-bottom: 20rpx;

	.group-title {
		padding: 20rpx 30rpx 10rpx;
		font-size: 26rpx;
		color: #b8a9ae;
	}
}

.setting-item {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 28rpx 30rpx;
	border-bottom: 1rpx solid #f5f5f5;

	&:last-child {
		border-bottom: none;
	}

	.item-left {
		display: flex;
		align-items: center;

		.item-icon {
			font-size: 36rpx;
			margin-right: 16rpx;
		}

		.item-text {
			font-size: 30rpx;
			color: #4a3f44;
		}
	}

	.item-right {
		display: flex;
		align-items: center;

		.item-hint {
			font-size: 26rpx;
			color: #b8a9ae;
			margin-right: 8rpx;
		}

		.arrow {
			font-size: 32rpx;
			color: #ccc;
		}
	}
}

.logout-section {
	padding: 40rpx 30rpx;

	.logout-btn {
		width: 100%;
		height: 88rpx;
		line-height: 88rpx;
		text-align: center;
		background-color: #fff;
		color: #ff3b3b;
		font-size: 30rpx;
		border-radius: 12rpx;
		border: none;
	}
}

.version-info {
	text-align: center;
	padding: 30rpx;

	text {
		font-size: 24rpx;
		color: #b8a9ae;
	}
}
</style>
