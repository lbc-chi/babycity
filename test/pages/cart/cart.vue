<template>
	<view class="cart-page">
		<!-- 顶部导航 -->
		<view class="nav-bar">
			<text class="title">{{ uiCopy.title }}</text>
			<text class="edit-btn" @click="toggleEdit" v-if="hasGoods">{{ uiCopy.editBtn }}</text>
		</view>

		<!-- 加载状态 -->
		<view class="loading-state" v-if="loading">
			<text>加载中...</text>
		</view>

		<!-- 空购物车状态 -->
		<view class="empty-cart" v-else-if="!hasGoods">
			<image class="empty-icon" src="https://picsum.photos/id/28/200/200" mode="aspectFill"></image>
			<text class="empty-text">{{ uiCopy.emptyText }}</text>
			<text class="empty-subtext">{{ uiCopy.emptySubtext }}</text>
			<button class="go-shopping-btn" @click="goShopping">{{ uiCopy.goShopping }}</button>
		</view>

		<!-- 商品列表 -->
		<view class="goods-section" v-else>
			<!-- 商城自营 -->
			<view class="section-header" v-if="shopGoods.length > 0">
				<view class="section-title">
					<checkbox-group>
						<checkbox :checked="selectAllShop" @change="toggleShopSelect('shop')" />
					</checkbox-group>
					<text>商城自营</text>
				</view>
				<text class="delete-btn" v-if="isEdit" @click="deleteShopItems('shop')">🗑️</text>
			</view>

			<view class="goods-list" v-if="shopGoods.length > 0">
				<view class="goods-item" v-for="(item, index) in shopGoods" :key="item.id">
					<view class="select-box">
						<checkbox-group @change="(e) => onCheckboxChange(e, 'shop', index)">
							<checkbox :value="String(index)" :checked="!!item.selected" />
						</checkbox-group>
					</view>
					<image class="goods-image" :src="item.image" mode="aspectFill"></image>
					<view class="goods-info">
						<text class="goods-name">{{ item.name }}</text>
						<text class="goods-spec">规格：{{ item.spec }}</text>
						<view class="goods-price">¥{{ item.price }}</view>
					</view>
					<view class="goods-quantity">
						<view class="quantity-btn" @click="decreaseQuantity('shop', index)" :class="{ disabled: item.quantity <= 1 }">-</view>
						<view class="quantity-input">{{ item.quantity }}</view>
						<view class="quantity-btn" @click="increaseQuantity('shop', index)">+</view>
					</view>
				</view>
			</view>

			<!-- 跨境购 -->
			<view class="section-header" v-if="crossGoods.length > 0">
				<view class="section-title">
					<checkbox-group>
						<checkbox :checked="selectAllCross" @change="toggleShopSelect('cross')" />
					</checkbox-group>
					<text>跨境购</text>
				</view>
				<text class="delete-btn" v-if="isEdit" @click="deleteShopItems('cross')">🗑️</text>
			</view>

			<view class="goods-list" v-if="crossGoods.length > 0">
				<view class="goods-item" v-for="(item, index) in crossGoods" :key="item.id">
					<view class="select-box">
						<checkbox-group @change="(e) => onCheckboxChange(e, 'cross', index)">
							<checkbox :value="String(index)" :checked="!!item.selected" />
						</checkbox-group>
					</view>
					<image class="goods-image" :src="item.image" mode="aspectFill"></image>
					<view class="goods-info">
						<text class="goods-name">{{ item.name }}</text>
						<text class="goods-spec">规格：{{ item.spec }}</text>
						<view class="goods-price">¥{{ item.price }}</view>
					</view>
					<view class="goods-quantity">
						<view class="quantity-btn" @click="decreaseQuantity('cross', index)" :class="{ disabled: item.quantity <= 1 }">-</view>
						<view class="quantity-input">{{ item.quantity }}</view>
						<view class="quantity-btn" @click="increaseQuantity('cross', index)">+</view>
					</view>
				</view>
			</view>
		</view>

		<!-- 底部结算栏 -->
		<view class="bottom-bar" v-if="hasGoods">
			<view class="select-all">
				<checkbox-group>
					<checkbox :checked="selectAll" @change="toggleSelectAll" />
				</checkbox-group>
				<text>{{ uiCopy.selectAll }}</text>
			</view>
			<view class="total-info">
				<text class="total-label">{{ uiCopy.totalLabel }}</text>
				<text class="total-price">¥{{ totalPrice }}</text>
			</view>
			<view class="checkout-btn" @click="checkout" :class="{ disabled: selectedCount === 0 }">
				{{ uiCopy.settleBtn }}({{ selectedCount }})
			</view>
		</view>


	</view>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { onLoad, onShow, onHide } from '@dcloudio/uni-app'
import { 
  getCartListApi, 
  updateCartQuantityApi, 
  updateCartSelectedApi, 
  batchUpdateCartSelectedApi, 
  removeFromCartApi, 
  batchRemoveFromCartApi 
} from '@/api/index.js'
import { getImageUrl } from '@/utils/imageUrl.js'
import configManager from '@/utils/config.js'

const isEdit = ref(false)
const shopGoods = ref([])
const crossGoods = ref([])
const loading = ref(true)
const uiCopy = ref({
	title: '购物车',
	editBtn: '编辑',
	emptyText: '购物车还是空的',
	emptySubtext: '快去挑选心仪的商品吧',
	goShopping: '去购物',
	selectAll: '全选',
	totalLabel: '合计：',
	settleBtn: '结算'
})

onMounted(() => {
	uiCopy.value = {
		title: configManager.getUiCopy('cart', 'title', '购物车'),
		editBtn: configManager.getUiCopy('cart', 'edit_btn', '编辑'),
		emptyText: configManager.getUiCopy('cart', 'empty_text', '购物车还是空的'),
		emptySubtext: configManager.getUiCopy('cart', 'empty_subtext', '快去挑选心仪的商品吧'),
		goShopping: configManager.getUiCopy('cart', 'empty_btn', '去购物'),
		selectAll: configManager.getUiCopy('cart', 'select_all', '全选'),
		totalLabel: configManager.getUiCopy('cart', 'total_label', '合计：'),
		settleBtn: configManager.getUiCopy('cart', 'settle_btn', '结算')
	}
})

// 加载购物车商品列表
	const loadCartItems = async () => {
		try {
			loading.value = true
			const res = await getCartListApi()
			if (res.code === 200) {
				const cartItems = res.data || []
				console.log('[Cart] 加载购物车:', cartItems.length, '件, selected分布:', cartItems.map(c => c.selected))

				// 统一将 selected 转为布尔值（API返回的可能是 1/0/true/false）
				const normalizeSelected = (val) => val === true || val === 1 || val === 'true' || val === '1'

				shopGoods.value = cartItems.slice(0, 2).map((item) => ({
					id: item.id,
					name: item.product?.name || '未知商品',
					spec: item.spec || '默认',
					price: parseFloat(item.product?.price) || 0,
					quantity: parseInt(item.quantity) || 1,
					selected: normalizeSelected(item.selected),
					image: getImageUrl(item.product?.images?.length > 0 ? item.product.images[0] : null) || 'https://picsum.photos/id/20/200/200'
				}))

				crossGoods.value = cartItems.slice(2).map((item) => ({
					id: item.id,
					name: item.product?.name || '未知商品',
					spec: item.spec || '默认',
					price: parseFloat(item.product?.price) || 0,
					quantity: parseInt(item.quantity) || 1,
					selected: normalizeSelected(item.selected),
					image: getImageUrl(item.product?.images?.length > 0 ? item.product.images[0] : null) || 'https://picsum.photos/id/22/200/200'
				}))

				console.log('[Cart] shopGoods:', shopGoods.value.length, '件, crossGoods:', crossGoods.value.length, '件')
			}
		} catch (error) {
			console.error('加载购物车商品失败:', error)
			shopGoods.value = []
			crossGoods.value = []
		}
		finally {
			loading.value = false
		}
	}

// 页面加载时加载购物车商品
onLoad(() => {
	loadCartItems()
})

// 每次页面显示时刷新（确保支付/结算后实时更新）
onShow(() => {
	loadCartItems()
	// 监听购物车数量更新事件（来自详情页）
	uni.$on('cartCountUpdated', loadCartItems)
})

// 页面卸载时移除事件监听
onUnmounted(() => {
	uni.$off('cartCountUpdated', loadCartItems)
})

// 切换编辑状态
const toggleEdit = () => {
	isEdit.value = !isEdit.value
}

// 切换商品选择状态（checkbox-group @change 事件）
const onCheckboxChange = async (event, shopType, index) => {
	try {
		let item
		const list = shopType === 'shop' ? shopGoods.value : crossGoods.value
		item = list[index]
		if (!item) return

		// 从事件中获取当前是否选中（UniApp checkbox-group 返回 value 数组）
		const values = event.detail.value
		const isChecked = values.includes(String(index))
		console.log('[Cart] checkbox变化:', item.name, '→', isChecked, '所有选中值:', values)

		// 更新本地状态（必须用布尔值）
		item.selected = !!isChecked

		// 调用API同步到后端
		await updateCartSelectedApi(item.id, item.selected)
		console.log('[Cart] 已同步到后端:', item.name, 'selected=', item.selected)
	} catch (error) {
		console.error('更新选中状态失败:', error)
		uni.showToast({ title: '操作失败', icon: 'none' })
	}
}

// 切换店铺选择状态
const toggleShopSelect = async (shopType) => {
	try {
		if (shopType === 'shop') {
			const allSelected = shopGoods.value.every(item => item.selected)
			const newSelected = !allSelected
			// 先更新本地状态
			shopGoods.value.forEach(item => {
				item.selected = newSelected
			})
			// 调用API更新每个商品的选中状态
			const promises = shopGoods.value.map(item => 
				updateCartSelectedApi(item.id, newSelected)
			)
			await Promise.all(promises)
		} else {
			const allSelected = crossGoods.value.every(item => item.selected)
			const newSelected = !allSelected
			// 先更新本地状态
			crossGoods.value.forEach(item => {
				item.selected = newSelected
			})
			// 调用API更新每个商品的选中状态
			const promises = crossGoods.value.map(item => 
				updateCartSelectedApi(item.id, newSelected)
			)
			await Promise.all(promises)
		}
	} catch (error) {
		console.error('更新店铺选择状态失败:', error)
		// 重新加载购物车数据以恢复正确状态
		await loadCartItems()
		uni.showToast({ title: '更新失败', icon: 'none' })
	}
}

// 切换全选状态
const toggleSelectAll = async () => {
	try {
		const allSelected = selectAll.value
		const newSelected = !allSelected
		// 先更新本地状态
		shopGoods.value.forEach(item => {
			item.selected = newSelected
		})
		crossGoods.value.forEach(item => {
			item.selected = newSelected
		})
		// 调用API批量更新选中状态
		await batchUpdateCartSelectedApi(newSelected)
	} catch (error) {
		console.error('更新全选状态失败:', error)
		// 重新加载购物车数据以恢复正确状态
		await loadCartItems()
		uni.showToast({ title: '更新失败', icon: 'none' })
	}
}

// 减少商品数量
const decreaseQuantity = async (shopType, index) => {
	try {
		let item;
		if (shopType === 'shop' && shopGoods.value[index].quantity > 1) {
			item = shopGoods.value[index]
			item.quantity--
		} else if (shopType === 'cross' && crossGoods.value[index].quantity > 1) {
			item = crossGoods.value[index]
			item.quantity--
		} else {
			return
		}
		// 调用API更新数量
		await updateCartQuantityApi(item.id, item.quantity)
	} catch (error) {
		console.error('更新数量失败:', error)
		// 恢复原来的数量
		if (shopType === 'shop') {
			shopGoods.value[index].quantity++
		} else {
			crossGoods.value[index].quantity++
		}
		uni.showToast({ title: '更新失败', icon: 'none' })
	}
}

// 增加商品数量
const increaseQuantity = async (shopType, index) => {
	try {
		let item;
		if (shopType === 'shop') {
			item = shopGoods.value[index]
			item.quantity++
		} else {
			item = crossGoods.value[index]
			item.quantity++
		}
		// 调用API更新数量
		await updateCartQuantityApi(item.id, item.quantity)
	} catch (error) {
		console.error('更新数量失败:', error)
		// 恢复原来的数量
		if (shopType === 'shop') {
			shopGoods.value[index].quantity--
		} else {
			crossGoods.value[index].quantity--
		}
		uni.showToast({ title: '更新失败', icon: 'none' })
	}
}

// 删除店铺商品
const deleteShopItems = async (shopType) => {
	try {
		let selectedItems;
		if (shopType === 'shop') {
			selectedItems = shopGoods.value.filter(item => item.selected)
		} else {
			selectedItems = crossGoods.value.filter(item => item.selected)
		}
		
		if (selectedItems.length === 0) {
			uni.showToast({ title: '请选择要删除的商品', icon: 'none' })
			return
		}
		
		// 调用API删除商品
		const ids = selectedItems.map(item => item.id)
		await batchRemoveFromCartApi(ids)
		
		// 更新本地状态
		if (shopType === 'shop') {
			shopGoods.value = shopGoods.value.filter(item => !item.selected)
		} else {
			crossGoods.value = crossGoods.value.filter(item => !item.selected)
		}
		
		uni.showToast({ title: '删除成功', icon: 'success' })
	} catch (error) {
		console.error('删除商品失败:', error)
		uni.showToast({ title: '删除失败', icon: 'none' })
	}
}

// 计算属性：商城自营全选状态
const selectAllShop = computed(() => {
	return shopGoods.value.length > 0 && shopGoods.value.every(item => item.selected === true)
})

// 计算属性：跨境购全选状态
const selectAllCross = computed(() => {
	return crossGoods.value.length > 0 && crossGoods.value.every(item => item.selected === true)
})

// 计算属性：全选状态
const selectAll = computed(() => {
	const allShopSelected = shopGoods.value.length === 0 || shopGoods.value.every(item => item.selected === true)
	const allCrossSelected = crossGoods.value.length === 0 || crossGoods.value.every(item => item.selected === true)
	return allShopSelected && allCrossSelected
})

// 计算属性：选中商品数量（严格布尔过滤）
const selectedCount = computed(() => {
	const shopCount = shopGoods.value
		.filter(item => item.selected === true)
		.reduce((sum, item) => sum + (parseInt(item.quantity) || 1), 0)
	const crossCount = crossGoods.value
		.filter(item => item.selected === true)
		.reduce((sum, item) => sum + (parseInt(item.quantity) || 1), 0)
	return shopCount + crossCount
})

// 计算属性：合计金额（严格布尔过滤）
const totalPrice = computed(() => {
	const shopTotal = shopGoods.value
		.filter(item => item.selected === true)
		.reduce((sum, item) => sum + (parseFloat(item.price) || 0) * (parseInt(item.quantity) || 1), 0)
	const crossTotal = crossGoods.value
		.filter(item => item.selected === true)
		.reduce((sum, item) => sum + (parseFloat(item.price) || 0) * (parseInt(item.quantity) || 1), 0)
	return (shopTotal + crossTotal).toFixed(1)
})

// 结算
	const checkout = async () => {
		if (selectedCount.value === 0) {
			uni.showToast({ title: '请选择商品', icon: 'none' })
			return
		}

		try {
			// 严格按布尔值过滤选中的商品（与 totalPrice/selectedCount 计算属性一致）
			const selectedShopGoods = shopGoods.value.filter(item => item.selected === true)
			const selectedCrossGoods = crossGoods.value.filter(item => item.selected === true)
			const selectedGoods = [...selectedShopGoods, ...selectedCrossGoods]

			console.log('[Cart] 结算 - 选中商品:', selectedGoods.length, '件', selectedGoods.map(g => g.name + '(' + g.price + ')'))

			if (selectedGoods.length === 0) {
				uni.showToast({ title: '请选择商品', icon: 'none' })
				return
			}

			// 将选中商品的购物车项ID列表存入本地存储，供确认订单页使用
			const selectedCartIds = selectedGoods.map(item => item.id)
			uni.setStorageSync('checkoutCartIds', selectedCartIds)
			console.log('[Cart] 结算 - 存储的IDs:', selectedCartIds)

			// 跳转到订单确认页面
			uni.navigateTo({
				url: '/pages/order/confirm'
			})
		} catch (error) {
			console.error('结算失败:', error)
			uni.showToast({ title: '结算失败', icon: 'none' })
		}
	}

// 计算属性：是否有商品
const hasGoods = computed(() => {
	return shopGoods.value.length > 0 || crossGoods.value.length > 0
})

// 去购物
const goShopping = () => {
	uni.switchTab({
		url: '/pages/index/index'
	})
}
</script>

<style lang="scss">
.cart-page {
	min-height: 100vh;
	background-color: #fdf6f0;
	padding-bottom: 120rpx; // 为底部结算栏和 tabBar 留出空间
}

/* 顶部导航 */
.nav-bar {
	display: flex;
	justify-content: space-between;
	align-items: center;
	padding: 20rpx 30rpx;
	background-color: #ffffff;
	border-bottom: 1rpx solid #f0e4e0;
	
	.title {
		font-size: 32rpx;
		font-weight: bold;
		color: #4a3f44;
	}
	
	.edit-btn {
		font-size: 28rpx;
		color: #8c7d82;
	}
}

/* 商品列表 */
.goods-section {
	margin-top: 20rpx;
	
	.section-header {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 20rpx 30rpx;
		background-color: #ffffff;
		
		.section-title {
			display: flex;
			align-items: center;
			
			checkbox {
				margin-right: 12rpx;
			}
			
			text {
				font-size: 28rpx;
				color: #4a3f44;
			}
		}
		
		.delete-btn {
			font-size: 28rpx;
		}
	}
	
	.goods-list {
		background-color: #ffffff;
		padding: 0 30rpx;
		
		.goods-item {
			display: flex;
			align-items: center;
			padding: 20rpx 0;
			border-top: 1rpx solid #f5ece8;
			
			.select-box {
				margin-right: 20rpx;
			}
			
			.goods-image {
				width: 160rpx;
				height: 160rpx;
				border-radius: 12rpx;
				margin-right: 20rpx;
			}
			
			.goods-info {
				flex: 1;
				
				.goods-name {
					font-size: 28rpx;
					color: #4a3f44;
					line-height: 40rpx;
					margin-bottom: 8rpx;
					display: block;
				}
				
				.goods-spec {
					font-size: 24rpx;
					color: #b8a9ae;
					margin-bottom: 12rpx;
					display: block;
				}
				
				.goods-price {
					font-size: 32rpx;
					font-weight: bold;
					color: #e88488;
				}
			}
			
			.goods-quantity {
				display: flex;
				align-items: center;
				
				.quantity-btn {
					width: 48rpx;
					height: 48rpx;
					line-height: 48rpx;
					text-align: center;
					border: 1rpx solid #f0e4e0;
					font-size: 32rpx;
					
					&:first-child {
						border-radius: 8rpx 0 0 8rpx;
					}
					
					&:last-child {
						border-radius: 0 8rpx 8rpx 0;
					}
					
					&.disabled {
						color: #d4c8cc;
					}
				}
				
				.quantity-input {
					width: 60rpx;
					height: 48rpx;
					line-height: 48rpx;
					text-align: center;
					border-top: 1rpx solid #f0e4e0;
					border-bottom: 1rpx solid #f0e4e0;
					font-size: 28rpx;
				}
			}
		}
	}
}

/* 底部结算栏 */
.bottom-bar {
	position: fixed;
	bottom: 0;
	left: 0;
	right: 0;
	display: flex;
	align-items: center;
	padding: 20rpx 30rpx;
	background-color: #ffffff;
	border-top: 1rpx solid #f0e4e0;
	z-index: 999;

	.select-all {
		display: flex;
		align-items: center;
		margin-right: 30rpx;

		checkbox {
			margin-right: 12rpx;
		}

		text {
			font-size: 28rpx;
			color: #4a3f44;
		}
	}

	.total-info {
		flex: 1;
		display: flex;
		align-items: center;

		.total-label {
			font-size: 28rpx;
			color: #4a3f44;
			margin-right: 8rpx;
		}

		.total-price {
			font-size: 36rpx;
			font-weight: bold;
			color: #e88488;
		}
	}

	.checkout-btn {
		width: 200rpx;
		height: 72rpx;
		line-height: 72rpx;
		text-align: center;
		background-color: #e88488;
		color: #fff;
		border-radius: 36rpx;
		font-size: 28rpx;
		font-weight: bold;
		
		&.disabled {
			background-color: #d4c8cc;
			cursor: not-allowed;
		}
	}
}

/* 加载状态 */
.loading-state {
	display: flex;
	justify-content: center;
	align-items: center;
	height: 500rpx;
	font-size: 28rpx;
	color: #b8a9ae;
}

/* 空购物车状态 */
.empty-cart {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	height: 600rpx;
	padding: 0 40rpx;
	text-align: center;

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

	.go-shopping-btn {
		width: 200rpx;
		height: 72rpx;
		line-height: 72rpx;
		background-color: #e88488;
		color: #fff;
		border: none;
		border-radius: 36rpx;
		font-size: 28rpx;
		font-weight: bold;
	}
}


</style>