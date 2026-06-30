<template>
	<view class="order-detail-page">
		<!-- 顶部导航 -->
		<view class="nav-bar">
			<view class="back-btn" @click="goBack">‹</view>
			<view class="nav-title">订单详情</view>
			<view class="nav-right"></view>
		</view>

		<!-- 加载状态 -->
		<view class="loading-state" v-if="loading">
			<text>加载中...</text>
		</view>

		<!-- 订单详情内容 -->
		<view class="detail-content" v-else-if="orderDetail">
			<!-- 订单状态卡片 -->
			<view class="status-card" :class="orderDetail.status">
				<view class="status-icon">{{ getStatusIcon(orderDetail.status) }}</view>
				<view class="status-info">
					<text class="status-text">{{ getStatusText(orderDetail.status) }}</text>
					<text class="status-desc">{{ getStatusDesc(orderDetail.status) }}</text>
				</view>
			</view>

			<!-- 收货地址 -->
			<view class="address-card" v-if="orderDetail.shippingAddress">
				<view class="address-icon">📍</view>
				<view class="address-info">
					<view class="address-header">
						<text class="user-name">{{ orderDetail.userName }}</text>
						<text class="user-phone">{{ orderDetail.userPhone }}</text>
					</view>
					<text class="address-text">{{ orderDetail.shippingAddress }}</text>
				</view>
			</view>

			<!-- 商品列表 -->
			<view class="goods-card">
				<view class="card-title">商品信息</view>
				<view class="goods-list">
					<view class="goods-item" v-for="(goods, index) in orderDetail.items" :key="index">
						<image class="goods-image" :src="goods.image || 'https://picsum.photos/id/1/200/200'" mode="aspectFill"></image>
						<view class="goods-info">
							<text class="goods-name">{{ goods.name }}</text>
							<view class="goods-price-row">
								<text class="goods-price">¥{{ goods.price }}</text>
								<text class="goods-quantity">x{{ goods.quantity }}</text>
							</view>
						</view>
					</view>
				</view>
			</view>

			<!-- 订单信息 -->
			<view class="info-card">
				<view class="card-title">订单信息</view>
				<view class="info-list">
					<view class="info-item">
						<text class="info-label">订单号</text>
						<text class="info-value">{{ orderDetail.orderNo }}</text>
					</view>
					<view class="info-item">
						<text class="info-label">下单时间</text>
						<text class="info-value">{{ formatDate(orderDetail.createdAt) }}</text>
					</view>
					<view class="info-item" v-if="orderDetail.paymentMethod">
						<text class="info-label">支付方式</text>
						<text class="info-value">{{ getPaymentMethodText(orderDetail.paymentMethod) }}</text>
					</view>
					<view class="info-item" v-if="orderDetail.trackingNo">
						<text class="info-label">物流单号</text>
						<text class="info-value">{{ orderDetail.trackingNo }}</text>
					</view>
					<view class="info-item" v-if="orderDetail.carrier">
						<text class="info-label">物流公司</text>
						<text class="info-value">{{ orderDetail.carrier }}</text>
					</view>
				</view>
			</view>

			<!-- 价格明细 -->
			<view class="price-card">
				<view class="card-title">价格明细</view>
				<view class="price-list">
					<view class="price-item">
						<text class="price-label">商品总额</text>
						<text class="price-value">¥{{ orderDetail.totalAmount }}</text>
					</view>
					<view class="price-item total">
						<text class="price-label">实付款</text>
						<text class="price-value">¥{{ orderDetail.totalAmount }}</text>
					</view>
				</view>
			</view>

			<!-- 退款/售后状态卡片 -->
			<view class="refund-card" v-if="refundInfo && (refundInfo.isRefunding || refundInfo.isRefunded)">
				<view class="refund-header" :class="{ 'refunding': refundInfo.isRefunding, 'refunded': refundInfo.isRefunded }">
					<view class="refund-icon">{{ refundInfo.isRefunding ? '⏳' : '✅' }}</view>
					<view class="refund-info">
						<text class="refund-status-text">{{ refundInfo.isRefunding ? '退款中' : '已退款' }}</text>
						<text class="refund-desc">{{ refundInfo.isRefunding ? '商家正在审核您的退款申请，请耐心等待' : '退款已完成，款项将原路退回' }}</text>
					</view>
					<text class="refund-amount">¥{{ orderDetail.totalAmount }}</text>
				</view>
				
				<!-- 退款进度时间线 -->
				<view class="refund-timeline" v-if="refundInfo.timeline && refundInfo.timeline.length > 0">
					<view class="timeline-item" v-for="(step, idx) in refundInfo.timeline" :key="idx">
						<view class="timeline-dot" :class="step.action"></view>
						<view class="timeline-content">
							<text class="timeline-action">{{ step.actionText }}</text>
							<text class="timeline-remark" v-if="step.remark">{{ step.remark }}</text>
							<text class="timeline-time">{{ formatTimelineTime(step.time) }}</text>
						</view>
					</view>
				</view>
			</view>

			<!-- 评价信息 -->
			<view class="review-card" v-if="orderComments.length > 0">
				<view class="card-title">评价信息</view>
				<view class="review-list">
					<view class="review-item" v-for="(comment, index) in orderComments" :key="index">
						<view class="review-header">
							<view class="review-product">{{ comment.product?.name || '商品' }}</view>
							<view class="review-rating">
								<text class="star" v-for="i in 5" :key="i">{{ i <= comment.rating ? '★' : '☆' }}</text>
							</view>
						</view>
						<view class="review-content">{{ comment.content }}</view>
						<view class="review-images" v-if="comment.images && comment.images.length > 0">
							<image
								v-for="(img, imgIndex) in comment.images"
								:key="imgIndex"
								:src="img"
								mode="aspectFill"
								class="review-image"
							></image>
						</view>
						<view class="review-footer">
							<text class="review-time">{{ formatDate(comment.createdAt) }}</text>
							<view class="review-status" :class="comment.status">
								{{ comment.statusText }}
							</view>
						</view>
					</view>
				</view>
			</view>

			<!-- 底部操作按钮 -->
			<view class="bottom-actions">
				<!-- 待付款订单操作 -->
				<template v-if="orderDetail.status === 'pending_payment'">
					<view class="action-btn cancel" @click="cancelOrder">取消订单</view>
					<view class="action-btn pay" @click="payOrder">去付款</view>
				</template>
				<!-- 待发货订单操作 -->
				<template v-else-if="['payment_confirmed', 'pending_shipment'].includes(orderDetail.status)">
					<view class="action-btn cancel" @click="cancelOrder">取消订单</view>
					<view class="action-btn remind" @click="remindShip">提醒发货</view>
				</template>
				<!-- 待收货订单操作 -->
				<template v-else-if="orderDetail.status === 'shipped'">
					<view class="action-btn logistics" @click="viewLogistics">查看物流</view>
					<view class="action-btn confirm" @click="confirmReceive">确认收货</view>
				</template>
				<!-- 已完成订单操作 -->
				<template v-else-if="orderDetail.status === 'completed'">
					<view class="action-btn review" @click="reviewOrder" v-if="!allItemsReviewed">去评价</view>
					<view class="action-btn refund" @click="openRefundPopup" v-if="refundInfo?.canApplyRefund">申请退款</view>
					<view class="action-btn rebuy" @click="rebuyOrder">再次购买</view>
				</template>
				<!-- 退款中/已退款状态 -->
				<template v-else-if="['refunding', 'refunded'].includes(orderDetail.status)">
					<view class="action-btn refund" :class="{ disabled: orderDetail.status === 'refunded' }" @click="orderDetail.status === 'refunding' ? null : openRefundPopup()">
						{{ orderDetail.status === 'refunding' ? '退款中' : '退款详情' }}
					</view>
					<view class="action-btn cancel" v-if="orderDetail.status === 'refunding'" @click="cancelRefund">
						撤销申请
					</view>
				</template>
				<!-- 其他可退款状态（待发货/已发货） -->
				<template v-else-if="refundInfo?.canApplyRefund">
					<view class="action-btn refund" @click="openRefundPopup">申请退款</view>
				</template>
				<!-- 已取消订单操作 -->
				<template v-else-if="orderDetail.status === 'cancelled'">
					<view class="action-btn delete" @click="deleteOrder">删除订单</view>
				</template>
			</view>
		</view>

		<!-- 错误状态 -->
		<view class="error-state" v-else>
			<text>订单不存在或加载失败</text>
			<view class="back-btn-text" @click="goBack">返回上一页</view>
		</view>

		<!-- 申请退款弹窗 -->
		<view class="refund-popup-mask" v-if="showRefundPopup" @click="closeRefundPopup">
			<view class="refund-popup" @click.stop>
				<view class="popup-header">
					<text class="popup-title">申请退款</text>
					<view class="popup-close" @click="closeRefundPopup">✕</view>
				</view>

				<scroll-view scroll-y class="popup-body">
					<!-- 退款金额 -->
					<view class="form-section">
						<text class="section-label">退款金额</text>
						<view class="refund-amount-display">
							<text class="amount-symbol">¥</text>
							<text class="amount-value">{{ orderDetail?.totalAmount || 0 }}</text>
							<text class="amount-note">(全额退款)</text>
						</view>
					</view>

					<!-- 退款原因 -->
					<view class="form-section">
						<text class="section-label">退款原因 <text class="required">*</text></text>
						<view class="reason-grid">
							<view
								class="reason-item"
								v-for="reason in refundReasons"
								:key="reason.key"
								:class="{ active: selectedReason === reason.key }"
								@click="selectRefundReason(reason)"
							>
								{{ reason.label }}
							</view>
						</view>
					</view>

					<!-- 详细说明 -->
					<view class="form-section">
						<text class="section-label">详细说明</text>
						<textarea
							class="reason-textarea"
							v-model="refundReasonText"
							placeholder="请详细描述退款原因，便于商家快速处理（选填）"
							maxlength="200"
						></textarea>
					</view>

					<!-- 上传凭证 -->
					<view class="form-section">
						<text class="section-label">上传凭证（选填，最多3张）</text>
						<view class="image-upload-area">
							<view class="uploaded-images">
								<view
									class="upload-item"
									v-for="(img, idx) in refundImages"
									:key="idx"
								>
									<image :src="img" mode="aspectFill" class="preview-img"></image>
									<view class="remove-img" @click="removeRefundImage(idx)">✕</view>
								</view>
								<view
									class="add-image-btn"
									v-if="refundImages.length < 3"
									@click="chooseRefundImage"
								>
									<text class="add-icon">+</text>
									<text class="add-text">添加图片</text>
								</view>
							</view>
						</view>
					</view>
				</scroll-view>

				<view class="popup-footer">
					<view class="cancel-btn" @click="closeRefundPopup">取消</view>
					<view class="submit-btn" :class="{ disabled: isSubmittingRefund }" @click="submitRefundRequest">
						{{ isSubmittingRefund ? '提交中...' : '提交申请' }}
					</view>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { getOrderDetailApi, cancelOrderApi, confirmReceiveApi, deleteOrderApi, payOrderApi, getOrderCommentsApi, getRefundReasonsApi, getRefundDetailApi, requestRefundApi, cancelRefundApi } from '@/api/index.js'
import { getImageUrl } from '@/utils/imageUrl.js'
import configManager from '@/utils/config.js'

// 订单ID
const orderId = ref(null)

// 加载状态
const loading = ref(true)

// 订单详情
const orderDetail = ref(null)

// 订单评价列表
const orderComments = ref([])

// ===== 退款/售后 相关状态 =====
const refundInfo = ref(null)
const showRefundPopup = ref(false)
const refundReasons = ref([])
const selectedReason = ref('')
const selectedReasonLabel = ref('')
const refundReasonText = ref('')
const refundImages = ref([])
const isSubmittingRefund = ref(false)

// 获取状态文本（使用动态配置）
const getStatusText = (status) => {
	try {
		const statusConfig = configManager.getOrderStatus(status)
		return statusConfig?.text || status || '未知状态'
	} catch (e) {
		return status || '未知状态'
	}
}

// 获取状态图标（使用动态配置）
const getStatusIcon = (status) => {
	try {
		const statusConfig = configManager.getOrderStatus(status)
		return statusConfig?.icon || '📋'
	} catch (e) {
		return '📋'
	}
}

// 获取状态描述（使用动态配置）
const getStatusDesc = (status) => {
	try {
		const statusConfig = configManager.getOrderStatus(status)
		return statusConfig?.description || ''
	} catch (e) {
		return ''
	}
}

// 获取支付方式文本
const getPaymentMethodText = (method) => {
	const methodMap = {
		'wechat': '微信支付',
		'alipay': '支付宝',
		'balance': '余额支付'
	}
	return methodMap[method] || method
}

// 格式化日期
const formatDate = (dateString) => {
	if (!dateString) return ''
	const date = new Date(dateString)
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
}

// 格式化时间线时间
const formatTimelineTime = (timeStr) => {
	if (!timeStr) return ''
	const date = new Date(timeStr)
	const now = new Date()
	const diffMs = now - date
	const diffMin = Math.floor(diffMs / 60000)
	if (diffMin < 1) return '刚刚'
	if (diffMin < 60) return `${diffMin}分钟前`
	const diffHour = Math.floor(diffMin / 60)
	if (diffHour < 24) return `${diffHour}小时前`
	const diffDay = Math.floor(diffHour / 24)
	if (diffDay < 7) return `${diffDay}天前`
	return formatDate(timeStr)
}

// 加载订单详情
const loadOrderDetail = async () => {
	if (!orderId.value) {
		uni.showToast({ title: '订单ID不存在', icon: 'none' })
		return
	}

	try {
		loading.value = true
		console.log('[Order Detail] 加载订单详情, ID:', orderId.value)
		const res = await getOrderDetailApi(orderId.value)
		console.log('[Order Detail] 后端响应:', res)

		if (res.code === 200 && res.data) {
			const data = res.data
			if (data.items && data.items.length > 0) {
				data.items = data.items.map(item => ({
					...item,
					image: getImageUrl(item.image)
				}))
			}
			orderDetail.value = data
			console.log('[Order Detail] 订单状态:', orderDetail.value.status)
			await loadOrderComments()
			await loadRefundInfo()
		} else {
			console.warn('[Order Detail] 后端返回异常:', res)
			uni.showToast({ title: res.message || '加载失败', icon: 'none' })
		}
	} catch (error) {
		console.error('[Order Detail] 加载订单详情失败:', error)
		uni.showToast({ title: '加载订单详情失败', icon: 'none' })
	} finally {
		loading.value = false
	}
}

// 加载订单评价
const loadOrderComments = async () => {
	try {
		const res = await getOrderCommentsApi(orderId.value)
		if (res.code === 200 && res.data) {
			orderComments.value = Array.isArray(res.data) ? res.data : []
		}
	} catch (error) {
		console.error('[Order Detail] 加载订单评价失败:', error)
	}
}

// 检查商品是否已评价
const isItemReviewed = (itemId) => {
	return orderComments.value.some(c => c.orderItemId === itemId)
}

const allItemsReviewed = computed(() => {
	if (!orderDetail.value || !orderDetail.value.items) return false
	return orderDetail.value.items.every(item => isItemReviewed(item.id || item.productId))
})

// 返回上一页
const goBack = () => {
	uni.navigateBack()
}

// 取消订单
const cancelOrder = () => {
	uni.showModal({
		title: '提示',
		content: '确定要取消该订单吗？',
		success: async (res) => {
			if (res.confirm) {
				try {
					const apiRes = await cancelOrderApi(orderId.value)
					if (apiRes.code === 200) {
						uni.showToast({ title: '订单已取消', icon: 'success' })
						loadOrderDetail()
					} else {
						uni.showToast({ title: apiRes.message || '取消失败', icon: 'none' })
					}
				} catch (error) {
					console.error('取消订单失败:', error)
					uni.showToast({ title: '取消订单失败', icon: 'none' })
				}
			}
		}
	})
}

// 去付款
const payOrder = async () => {
	try {
		uni.showLoading({ title: '支付中...' })
		const res = await payOrderApi(orderId.value)
		uni.hideLoading()

		if (res.code === 200) {
			uni.showToast({ title: '支付成功', icon: 'success' })
			setTimeout(() => {
				loadOrderDetail()
			}, 1000)
		} else {
			uni.showToast({ title: res.message || '支付失败', icon: 'none' })
		}
	} catch (error) {
		uni.hideLoading()
		console.error('支付失败:', error)
		uni.showToast({ title: '支付失败', icon: 'none' })
	}
}

// 提醒发货
const remindShip = () => {
	uni.showToast({ title: '已提醒商家发货', icon: 'success' })
}

// 查看物流
const viewLogistics = () => {
	uni.showToast({ title: '查看物流信息', icon: 'none' })
}

// 确认收货
const confirmReceive = () => {
	uni.showModal({
		title: '提示',
		content: '确认收到货物了吗？',
		success: async (res) => {
			if (res.confirm) {
				try {
					const apiRes = await confirmReceiveApi(orderId.value)
					if (apiRes.code === 200) {
						uni.showToast({ title: '已确认收货', icon: 'success' })
						loadOrderDetail()
					} else {
						uni.showToast({ title: apiRes.message || '操作失败', icon: 'none' })
					}
				} catch (error) {
					console.error('确认收货失败:', error)
					uni.showToast({ title: '操作失败', icon: 'none' })
				}
			}
		}
	})
}

// 评价订单
const reviewOrder = () => {
	uni.navigateTo({ url: `/pages/review/add?orderId=${orderId.value}` })
}

// 再次购买
const rebuyOrder = () => {
	uni.showToast({ title: '商品已加入购物车', icon: 'success' })
}

// 删除订单
const deleteOrder = async () => {
	uni.showModal({
		title: '提示',
		content: '确定要删除该订单吗？删除后不可恢复',
		success: async (res) => {
			if (res.confirm) {
				try {
					const apiRes = await deleteOrderApi(orderId.value)
					if (apiRes.code === 200) {
						uni.showToast({ title: '订单已删除', icon: 'success' })
						setTimeout(() => {
							uni.navigateBack()
						}, 1500)
					} else {
						uni.showToast({ title: apiRes.message || '删除失败', icon: 'none' })
					}
				} catch (error) {
					console.error('删除订单失败:', error)
					uni.showToast({ title: '删除订单失败', icon: 'none' })
				}
			}
		}
	})
}

// ===== 退款/售后 方法 =====

// 加载退款信息
const loadRefundInfo = async () => {
	if (!orderId.value) return
	try {
		const res = await getRefundDetailApi(orderId.value)
		if (res.code === 200) {
			refundInfo.value = res.data
			console.log('[Order Detail] 退款信息:', res.data)
		}
	} catch (e) {
		console.warn('[Order Detail] 加载退款信息失败:', e.message)
	}
}

// 打开申请退款弹窗
const openRefundPopup = async () => {
	if (refundReasons.value.length === 0) {
		try {
			const res = await getRefundReasonsApi()
			if (res.code === 200) {
				refundReasons.value = res.data || []
			}
		} catch (e) {
			console.warn('[Refund] 获取原因列表失败:', e.message)
			refundReasons.value = [
				{ key: 'not_want', label: '不想要了/拍错了' },
				{ key: 'quality_issue', label: '商品质量问题' },
				{ key: 'damaged', label: '商品破损/污渍' },
				{ key: 'wrong_item', label: '发错货/少发' },
				{ key: 'late_delivery', label: '物流太慢/未收到' },
				{ key: 'other', label: '其他原因' }
			]
		}
	}
	selectedReason.value = ''
	selectedReasonLabel.value = ''
	refundReasonText.value = ''
	refundImages.value = []
	showRefundPopup.value = true
}

// 选择退款原因
const selectRefundReason = (reason) => {
	selectedReason.value = reason.key
	selectedReasonLabel.value = reason.label
}

// 选择图片上传
const chooseRefundImage = () => {
	uni.chooseImage({
		count: 3 - refundImages.value.length,
		sizeType: ['compressed'],
		sourceType: ['album', 'camera'],
		success: (res) => {
			refundImages.value = [...refundImages.value, ...res.tempFilePaths]
		}
	})
}

// 删除已选图片
const removeRefundImage = (index) => {
	refundImages.value.splice(index, 1)
}

// 提交退款申请
const submitRefundRequest = async () => {
	if (!selectedReason.value) {
		uni.showToast({ title: '请选择退款原因', icon: 'none' })
		return
	}

	isSubmittingRefund.value = true

	try {
		const data = {
			reasonCategory: selectedReason.value,
			reason: refundReasonText.value || selectedReasonLabel.value,
			refundType: 'full',
			images: refundImages.value.length > 0 ? [...refundImages.value] : []
		}

		const res = await requestRefundApi(orderId.value, data)

		if (res.code === 200) {
			uni.showToast({ title: '退款申请已提交', icon: 'success' })
			showRefundPopup.value = false
			setTimeout(() => {
				loadOrderDetail()
				loadRefundInfo()
			}, 1000)
		} else {
			uni.showToast({ title: res.message || '提交失败', icon: 'none' })
		}
	} catch (error) {
		console.error('[Refund] 提交退款失败:', error)
		uni.showToast({ title: '提交失败，请重试', icon: 'none' })
	} finally {
		isSubmittingRefund.value = false
	}
}

// 撤销退款申请
const cancelRefund = () => {
	uni.showModal({
		title: '确认撤销',
		content: '确定要撤销该退款申请吗？撤销后订单将回到之前的状态。',
		success: async (res) => {
			if (res.confirm) {
				try {
					uni.showLoading({ title: '撤销中...' })
					const result = await cancelRefundApi(orderId.value)
					if (result.code === 200) {
						uni.showToast({ title: '退款申请已撤销', icon: 'success' })
						setTimeout(() => {
							loadOrderDetail()
						}, 800)
					} else {
						uni.showToast({ title: result.message || '撤销失败', icon: 'none' })
					}
				} catch (error) {
					uni.showToast({ title: '撤销失败: ' + (error.message || '网络错误'), icon: 'none' })
				} finally {
					uni.hideLoading()
				}
			}
		}
	})
}

// 关闭退款弹窗
const closeRefundPopup = () => {
	showRefundPopup.value = false
}

// 页面加载
onLoad((options) => {
	if (options.id) {
		orderId.value = parseInt(options.id)
	}
	// 如果从列表页带 action=refund 参数，标记需要自动打开退款弹窗
	if (options.action === 'refund') {
		setTimeout(() => {
			openRefundPopup()
		}, 800)
	}
})

// 页面显示时加载数据
onMounted(() => {
	loadOrderDetail()
})
</script>

<style lang="scss" scoped>
.order-detail-page {
	min-height: 100vh;
	background-color: #f5f5f5;
	padding-bottom: 120rpx;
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

	.nav-right {
		width: 60rpx;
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

/* 错误状态 */
.error-state {
	display: flex;
	flex-direction: column;
	align-items: center;
	justify-content: center;
	height: 600rpx;
	font-size: 28rpx;
	color: #b8a9ae;

	.back-btn-text {
		margin-top: 30rpx;
		padding: 16rpx 40rpx;
		background-color: #f29c9f;
		color: #fff;
		border-radius: 30rpx;
		font-size: 26rpx;
	}
}

/* 状态卡片 */
.status-card {
	display: flex;
	align-items: center;
	padding: 40rpx 30rpx;
	margin: 20rpx 24rpx;
	border-radius: 20rpx;
	color: #fff;

	&.pending_payment {
		background: linear-gradient(135deg, #f8b8a0 0%, #f29c9f 100%);
	}

	&.payment_confirmed,
	&.pending_shipment {
		background: linear-gradient(135deg, #89c4e8 0%, #a8d8f0 100%);
	}

	&.shipped,
	&.delivered {
		background: linear-gradient(135deg, #43e97b 0%, #38f9d7 100%);
	}

	&.completed {
		background: linear-gradient(135deg, #fa709a 0%, #fee140 100%);
	}

	&.cancelled {
		background: linear-gradient(135deg, #bdc3c7 0%, #95a5a6 100%);
	}

	.status-icon {
		font-size: 80rpx;
		margin-right: 30rpx;
	}

	.status-info {
		flex: 1;

		.status-text {
			font-size: 36rpx;
			font-weight: bold;
			display: block;
			margin-bottom: 10rpx;
		}

		.status-desc {
			font-size: 24rpx;
			opacity: 0.9;
		}
	}
}

/* ===== 退款/售后 样式 ===== */

.refund-card {
	background-color: #fff;
	border-radius: 20rpx;
	margin: 20rpx 24rpx;
	padding: 30rpx;
	overflow: hidden;

	.refund-header {
		display: flex;
		align-items: center;
		padding: 24rpx;
		border-radius: 16rpx;
		margin-bottom: 20rpx;

		&.refunding {
			background: linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%);
		}

		&.refunded {
			background: linear-gradient(135deg, #d4fc79 0%, #96e6a1 100%);
		}

		.refund-icon {
			font-size: 56rpx;
			margin-right: 20rpx;
		}

		.refund-info {
			flex: 1;

			.refund-status-text {
				font-size: 32rpx;
				font-weight: bold;
				color: #4a3f44;
				display: block;
				margin-bottom: 6rpx;
			}

			.refund-desc {
				font-size: 24rpx;
				color: #666;
				opacity: 0.85;
			}
		}

		.refund-amount {
			font-size: 36rpx;
			font-weight: bold;
			color: #f29c9f;
		}
	}

	.refund-timeline {
		padding-left: 10rpx;

		.timeline-item {
			display: flex;
			padding: 16rpx 0;
			position: relative;

			&:not(:last-child)::after {
				content: '';
				position: absolute;
				left: 14rpx;
				top: 44rpx;
				width: 2rpx;
				height: calc(100% - 20rpx);
				background-color: #e8e8e8;
			}

			.timeline-dot {
				width: 30rpx;
				height: 30rpx;
				border-radius: 50%;
				flex-shrink: 0;
				margin-right: 16rpx;
				margin-top: 4rpx;
				background-color: #ddd;

				&.refund_request { background-color: #faad14; }
				&.refund_approve { background-color: #52c41a; }
				&.refund_reject { background-color: #ff4d4f; }
			}

			.timeline-content {
				flex: 1;

				.timeline-action {
					font-size: 28rpx;
					color: #4a3f44;
					font-weight: 500;
					display: block;
				}

				.timeline-remark {
					font-size: 24rpx;
					color: #b8a9ae;
					display: block;
					margin-top: 4rpx;
					line-height: 1.4;
				}

				.timeline-time {
					font-size: 22rpx;
					color: #bbb;
					display: block;
					margin-top: 4rpx;
				}
			}
		}
	}
}

/* 退款按钮样式 */
.bottom-actions .action-btn.refund {
	border-color: #ff9500;
	color: #ff9500;

	&.disabled {
		border-color: #ccc;
		color: #b8a9ae;
	}
}

/* 申请退款弹窗 */
.refund-popup-mask {
	position: fixed;
	top: 0;
	left: 0;
	right: 0;
	bottom: 0;
	background-color: rgba(0, 0, 0, 0.5);
	z-index: 999;
	display: flex;
	align-items: flex-end;
}

.refund-popup {
	width: 100%;
	max-height: 85vh;
	background-color: #fff;
	border-radius: 30rpx 30rpx 0 0;
	display: flex;
	flex-direction: column;

	.popup-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 30rpx;
		border-bottom: 1rpx solid #f0f0f0;

		.popup-title {
			font-size: 34rpx;
			font-weight: bold;
			color: #4a3f44;
		}

		.popup-close {
			font-size: 40rpx;
			color: #b8a9ae;
			width: 60rpx;
			height: 60rpx;
			display: flex;
			align-items: center;
			justify-content: center;
		}
	}

	.popup-body {
		flex: 1;
		padding: 20rpx 30rpx;
		max-height: 60vh;

		.form-section {
			margin-bottom: 24rpx;

			.section-label {
				font-size: 28rpx;
				color: #4a3f44;
				font-weight: 500;
				display: block;
				margin-bottom: 16rpx;

				.required {
					color: #ff4d4f;
				}
			}

			.refund-amount-display {
				display: flex;
				align-items: baseline;
				padding: 20rpx;
				background-color: #fff7e6;
				border-radius: 12rpx;

				.amount-symbol {
					font-size: 32rpx;
					color: #f29c9f;
					font-weight: bold;
				}

				.amount-value {
					font-size: 48rpx;
					color: #f29c9f;
					font-weight: bold;
					margin-right: 12rpx;
				}

				.amount-note {
					font-size: 24rpx;
					color: #b8a9ae;
				}
			}

			.reason-grid {
				display: flex;
				flex-wrap: wrap;
				gap: 16rpx;

				.reason-item {
					padding: 14rpx 24rpx;
					border-radius: 30rpx;
					border: 1rpx solid #ddd;
					font-size: 26rpx;
					color: #666;
					background-color: #fafafa;

					&.active {
						border-color: #f29c9f;
						color: #f29c9f;
						background-color: #fff5f5;
					}
				}
			}

			.reason-textarea {
				width: 100%;
				height: 160rpx;
				padding: 20rpx;
				border: 1rpx solid #eee;
				border-radius: 12rpx;
				font-size: 26rpx;
				color: #4a3f44;
				box-sizing: border-box;
			}

			.image-upload-area {
				.uploaded-images {
					display: flex;
					flex-wrap: wrap;
					gap: 16rpx;

					.upload-item {
						position: relative;
						width: 140rpx;
						height: 140rpx;
						border-radius: 12rpx;
						overflow: hidden;

						.preview-img {
							width: 100%;
							height: 100%;
						}

						.remove-img {
							position: absolute;
							top: 0;
							right: 0;
							width: 40rpx;
							height: 40rpx;
							background-color: rgba(0, 0, 0, 0.5);
							color: #fff;
							font-size: 22rpx;
							display: flex;
							align-items: center;
							justify-content: center;
						}
					}

					.add-image-btn {
						width: 140rpx;
						height: 140rpx;
						border: 2rpx dashed #ddd;
						border-radius: 12rpx;
						display: flex;
						flex-direction: column;
						align-items: center;
						justify-content: center;
						background-color: #fafafa;

						.add-icon {
							font-size: 48rpx;
							color: #ccc;
							line-height: 1;
						}

						.add-text {
							font-size: 20rpx;
							color: #b8a9ae;
							margin-top: 4rpx;
						}
					}
				}
			}
		}
	}

	.popup-footer {
		display: flex;
		gap: 20rpx;
		padding: 20rpx 30rpx;
		padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
		border-top: 1rpx solid #f0f0f0;

		.cancel-btn {
			flex: 1;
			height: 88rpx;
			line-height: 88rpx;
			text-align: center;
			border-radius: 44rpx;
			border: 1rpx solid #ddd;
			font-size: 30rpx;
			color: #666;
		}

		.submit-btn {
			flex: 1;
			height: 88rpx;
			line-height: 88rpx;
			text-align: center;
			border-radius: 44rpx;
			background-color: #f29c9f;
			color: #fff;
			font-size: 30rpx;
			font-weight: bold;

			&.disabled {
				background-color: #ccc;
			}
		}
	}
}

/* 收货地址 */
.address-card {
	display: flex;
	align-items: flex-start;
	background-color: #fff;
	margin: 20rpx 24rpx;
	padding: 30rpx;
	border-radius: 20rpx;

	.address-icon {
		font-size: 40rpx;
		margin-right: 20rpx;
		margin-top: 4rpx;
	}

	.address-info {
		flex: 1;

		.address-header {
			display: flex;
			align-items: center;
			margin-bottom: 12rpx;

			.user-name {
				font-size: 30rpx;
				font-weight: bold;
				color: #4a3f44;
				margin-right: 20rpx;
			}

			.user-phone {
				font-size: 28rpx;
				color: #666;
			}
		}

		.address-text {
			font-size: 26rpx;
			color: #666;
			line-height: 1.5;
		}
	}
}

/* 商品卡片、信息卡片、价格卡片 */
.goods-card,
.info-card,
.price-card {
	background-color: #fff;
	margin: 20rpx 24rpx;
	padding: 30rpx;
	border-radius: 20rpx;

	.card-title {
		font-size: 30rpx;
		font-weight: bold;
		color: #4a3f44;
		margin-bottom: 24rpx;
		padding-bottom: 20rpx;
		border-bottom: 1rpx solid #f0f0f0;
	}
}

/* 商品列表 */
.goods-list {
	.goods-item {
		display: flex;
		padding: 20rpx 0;
		border-bottom: 1rpx solid #f0f0f0;

		&:last-child {
			border-bottom: none;
		}

		.goods-image {
			width: 160rpx;
			height: 160rpx;
			border-radius: 12rpx;
			margin-right: 20rpx;
		}

		.goods-info {
			flex: 1;
			display: flex;
			flex-direction: column;
			justify-content: space-between;

			.goods-name {
				font-size: 28rpx;
				color: #4a3f44;
				line-height: 1.4;
			}

			.goods-price-row {
				display: flex;
				justify-content: space-between;
				align-items: center;

				.goods-price {
					font-size: 30rpx;
					color: #f29c9f;
					font-weight: bold;
				}

				.goods-quantity {
					font-size: 26rpx;
					color: #b8a9ae;
				}
			}
		}
	}
}

/* 信息列表 */
.info-list {
	.info-item {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 16rpx 0;
		border-bottom: 1rpx solid #f8f8f8;

		&:last-child {
			border-bottom: none;
		}

		.info-label {
			font-size: 26rpx;
			color: #b8a9ae;
		}

		.info-value {
			font-size: 26rpx;
			color: #4a3f44;
		}
	}
}

/* 价格列表 */
.price-list {
	.price-item {
		display: flex;
		justify-content: space-between;
		align-items: center;
		padding: 16rpx 0;

		.price-label {
			font-size: 26rpx;
			color: #666;
		}

		.price-value {
			font-size: 26rpx;
			color: #4a3f44;
		}

		&.total {
			margin-top: 20rpx;
			padding-top: 20rpx;
			border-top: 1rpx solid #f0f0f0;

			.price-label {
				font-size: 28rpx;
				font-weight: bold;
				color: #4a3f44;
			}

			.price-value {
				font-size: 32rpx;
				font-weight: bold;
				color: #f29c9f;
			}
		}
	}
}

/* 底部操作按钮 */
.bottom-actions {
	position: fixed;
	bottom: 0;
	left: 0;
	right: 0;
	display: flex;
	justify-content: flex-end;
	align-items: center;
	padding: 20rpx 30rpx;
	background-color: #fff;
	box-shadow: 0 -2rpx 10rpx rgba(0, 0, 0, 0.05);
	gap: 16rpx;

	.action-btn {
		padding: 16rpx 32rpx;
		border-radius: 30rpx;
		font-size: 26rpx;
		border: 1rpx solid #ddd;
		color: #666;

		&.cancel {
			border-color: #ddd;
			color: #666;
		}

		&.pay {
			background-color: #f29c9f;
			color: #fff;
			border: none;
		}

		&.remind {
			border-color: #f29c9f;
			color: #f29c9f;
		}

		&.logistics {
			border-color: #ddd;
			color: #666;
		}

		&.confirm {
			background-color: #f29c9f;
			color: #fff;
			border: none;
		}

		&.review {
			border-color: #f29c9f;
			color: #f29c9f;
		}

		&.rebuy {
			background-color: #f29c9f;
			color: #fff;
			border: none;
		}

		&.delete {
			border-color: #ddd;
			color: #b8a9ae;
		}
	}
}

/* 评价信息卡片 */
.review-card {
	background-color: #fff;
	border-radius: 16rpx;
	padding: 24rpx;
	margin-bottom: 20rpx;

	.card-title {
		font-size: 28rpx;
		font-weight: bold;
		color: #4a3f44;
		margin-bottom: 20rpx;
	}

	.review-list {
		.review-item {
			padding: 20rpx 0;
			border-bottom: 1rpx solid #f0f0f0;

			&:last-child {
				border-bottom: none;
			}

			.review-header {
				display: flex;
				justify-content: space-between;
				align-items: center;
				margin-bottom: 12rpx;

				.review-product {
					font-size: 26rpx;
					color: #4a3f44;
					font-weight: 500;
				}

				.review-rating {
					.star {
						color: #f29c9f;
						font-size: 24rpx;
					}
				}
			}

			.review-content {
				font-size: 26rpx;
				color: #666;
				line-height: 1.6;
				margin-bottom: 12rpx;
			}

			.review-images {
				display: flex;
				flex-wrap: wrap;
				gap: 12rpx;
				margin-bottom: 12rpx;

				.review-image {
					width: 120rpx;
					height: 120rpx;
					border-radius: 8rpx;
				}
			}

			.review-footer {
				display: flex;
				justify-content: space-between;
				align-items: center;

				.review-time {
					font-size: 22rpx;
					color: #b8a9ae;
				}

				.review-status {
					font-size: 22rpx;
					padding: 4rpx 12rpx;
					border-radius: 4rpx;

					&.pending {
						background-color: #fff7e6;
						color: #fa8c16;
					}

					&.approved {
						background-color: #f6ffed;
						color: #52c41a;
					}

					&.rejected {
						background-color: #fff1f0;
						color: #ff4d4f;
					}
				}
			}
		}
	}
}
</style>
