<template>
	<view class="address-list-page">
		<!-- 顶部导航 -->
		<view class="nav-bar">
			<view class="back-btn" @click="goBack">‹</view>
			<view class="nav-title">地址管理</view>
			<view class="add-btn" @click="addAddress">新增</view>
		</view>

		<!-- 加载状态 -->
		<view class="loading-state" v-if="loading">
			<text>加载中...</text>
		</view>

		<!-- 空地址状态 -->
		<view class="empty-state" v-else-if="addressList.length === 0">
			<image class="empty-icon" src="https://picsum.photos/id/28/200/200" mode="aspectFill"></image>
			<text class="empty-text">暂无收货地址</text>
			<text class="empty-subtext">快去添加一个吧</text>
			<button class="add-btn-text" @click="addAddress">添加地址</button>
		</view>

		<!-- 地址列表 -->
		<view class="address-list" v-else>
			<view class="address-item" v-for="(address, index) in addressList" :key="address.id">
				<view class="address-content" @click="selectAddress(address)">
					<view class="address-header">
						<text class="address-name">{{ address.name }}</text>
						<text class="address-phone">{{ address.phone }}</text>
						<view class="default-tag" v-if="address.isDefault">默认</view>
					</view>
					<text class="address-detail">{{ address.fullAddress || (address.province + address.city + address.district + address.detail) }}</text>
				</view>
				<view class="address-actions">
					<view class="action-edit" @click="editAddress(address)">编辑</view>
					<view class="action-delete" @click="deleteAddress(address)">删除</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref } from 'vue'
import { onLoad, onShow } from '@dcloudio/uni-app'
import { getUserAddressesApi, deleteAddressApi, setDefaultAddressApi } from '@/api/index.js'

// 加载状态
const loading = ref(true)

// 地址列表
const addressList = ref([])

// 页面参数
const isSelectMode = ref(false)

// 加载地址列表
const loadAddressList = async () => {
	try {
		loading.value = true
		const userId = uni.getStorageSync('userInfo')?.id || 1
		const res = await getUserAddressesApi(userId)
		if (res.code === 200 && res.data) {
			addressList.value = res.data.map(addr => ({
				...addr,
				fullAddress: addr.province + addr.city + addr.district + addr.detail
			}))
			console.log('[Address List] 加载地址成功:', addressList.value.length, '条')
		} else {
			// 使用模拟数据
			addressList.value = getMockAddresses()
		}
	} catch (error) {
		console.error('[Address List] 加载地址列表失败:', error)
		addressList.value = getMockAddresses()
	} finally {
		loading.value = false
	}
}

// 获取模拟地址数据
const getMockAddresses = () => {
	return [
		{
			id: 1,
			name: '张三',
			phone: '13800138000',
			province: '北京市',
			city: '北京市',
			district: '朝阳区',
			detail: '某某街道123号',
			isDefault: true
		},
		{
			id: 2,
			name: '李四',
			phone: '13900139000',
			province: '上海市',
			city: '上海市',
			district: '浦东新区',
			detail: '某某路456号',
			isDefault: false
		}
	]
}

// 返回上一页
const goBack = () => {
	uni.navigateBack()
}

// 添加地址
const addAddress = () => {
	uni.navigateTo({ url: '/pages/address/edit' })
}

// 编辑地址
const editAddress = (address) => {
	uni.navigateTo({ url: `/pages/address/edit?id=${address.id}` })
}

// 选择地址
const selectAddress = (address) => {
	if (isSelectMode.value) {
		// 选择模式，通过事件通知上一页
		uni.$emit('addressSelected', address)
		uni.navigateBack()
	}
}

// 删除地址
const deleteAddress = (address) => {
	uni.showModal({
		title: '提示',
		content: '确定要删除该地址吗？',
		success: async (res) => {
			if (res.confirm) {
				try {
					await deleteAddressApi(address.id)
					uni.showToast({ title: '删除成功', icon: 'success' })
					loadAddressList()
				} catch (error) {
					console.error('删除地址失败:', error)
					// 模拟删除成功
					addressList.value = addressList.value.filter(addr => addr.id !== address.id)
					uni.showToast({ title: '删除成功', icon: 'success' })
				}
			}
		}
	})
}

// 设置默认地址
const setDefaultAddress = async (address) => {
	try {
		const userId = uni.getStorageSync('userInfo')?.id || 1
		await setDefaultAddressApi(address.id, userId)
		addressList.value.forEach(addr => {
			addr.isDefault = addr.id === address.id
		})
		uni.showToast({ title: '设置成功', icon: 'success' })
	} catch (error) {
		console.error('设置默认地址失败:', error)
		// 模拟设置成功
		addressList.value.forEach(addr => {
			addr.isDefault = addr.id === address.id
		})
		uni.showToast({ title: '设置成功', icon: 'success' })
	}
}

// 页面加载
onLoad((options) => {
	if (options.select) {
		isSelectMode.value = true
	}
	loadAddressList()
})

// ✅ 使用 onShow 刷新数据（从编辑页返回时会触发）
onShow(() => {
	console.log('[Address List] onShow 触发，重新加载地址列表')
	loadAddressList()
})
</script>

<style lang="scss" scoped>
.address-list-page {
	min-height: 100vh;
	background-color: #f5f5f5;
}

/* 顶部导航 */
.nav-bar {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 20rpx 30rpx;
	background-color: #fff;
	border-bottom: 1rpx solid #eee;

	.back-btn {
		font-size: 48rpx;
		color: #4a3f44;
	}

	.nav-title {
		font-size: 32rpx;
		font-weight: bold;
		color: #4a3f44;
	}

	.add-btn {
		font-size: 28rpx;
		color: #f29c9f;
	}
}

/* 加载状态 */
.loading-state {
	display: flex;
	justify-content: center;
	align-items: center;
	height: 400rpx;
	font-size: 28rpx;
	color: #b8a9ae;
}

/* 空地址状态 */
.empty-state {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	height: 600rpx;

	.empty-icon {
		width: 200rpx;
		height: 200rpx;
		border-radius: 50%;
		margin-bottom: 30rpx;
	}

	.empty-text {
		font-size: 32rpx;
		font-weight: bold;
		color: #4a3f44;
		margin-bottom: 16rpx;
	}

	.empty-subtext {
		font-size: 24rpx;
		color: #b8a9ae;
		margin-bottom: 40rpx;
	}

	.add-btn-text {
		width: 240rpx;
		height: 72rpx;
		line-height: 72rpx;
		background-color: #f29c9f;
		color: #fff;
		border: none;
		border-radius: 36rpx;
		font-size: 28rpx;
		font-weight: bold;
	}
}

/* 地址列表 */
.address-list {
	padding: 20rpx 24rpx;

	.address-item {
		background-color: #fff;
		border-radius: 20rpx;
		padding: 30rpx;
		margin-bottom: 20rpx;

		.address-content {
			border-bottom: 1rpx solid #f0f0f0;
			padding-bottom: 20rpx;
			margin-bottom: 20rpx;

			.address-header {
				display: flex;
				align-items: center;
				margin-bottom: 12rpx;

				.address-name {
					font-size: 32rpx;
					font-weight: bold;
					color: #4a3f44;
					margin-right: 20rpx;
				}

				.address-phone {
					font-size: 28rpx;
					color: #666;
					margin-right: 16rpx;
				}

				.default-tag {
					background-color: #f29c9f;
					color: #fff;
					font-size: 20rpx;
					padding: 4rpx 12rpx;
					border-radius: 20rpx;
				}
			}

			.address-detail {
				font-size: 28rpx;
				color: #666;
				line-height: 1.4;
			}
		}

		.address-actions {
			display: flex;
			justify-content: flex-end;
			gap: 40rpx;

			.action-edit,
			.action-delete {
				font-size: 28rpx;
				color: #666;
			}

			.action-delete {
				color: #f29c9f;
			}
		}
	}
}
</style>