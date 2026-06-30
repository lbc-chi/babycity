<template>
	<view class="level-detail-page">
		<!-- 顶部导航 -->
		<view class="nav-bar">
			<view class="back-btn" @click="goBack">‹</view>
			<view class="nav-title">会员等级</view>
			<view class="nav-placeholder"></view>
		</view>

		<!-- 当前会员信息卡片 -->
		<view class="current-level-card" v-if="userInfo">
			<view class="card-bg"></view>
			<view class="card-content">
				<view class="user-info">
					<image class="avatar" :src="userInfo.avatar || 'https://picsum.photos/id/64/200/200'" mode="aspectFill" />
					<view class="info">
						<text class="username">{{ userInfo.username || 'BabyCity用户' }}</text>
						<view class="level-badge-current">
							<text class="level-icon">{{ getCurrentLevelIcon() }}</text>
							<text class="level-name">{{ getCurrentLevelName() }}</text>
						</view>
					</view>
				</view>

				<view class="stats-row">
					<view class="stat-item">
						<text class="stat-value">{{ userAssets.points || 0 }}</text>
						<text class="stat-label">当前积分</text>
					</view>
					<view class="stat-divider"></view>
					<view class="stat-item">
						<text class="stat-value">{{ getNextLevelName() }}</text>
						<text class="stat-label">下一等级</text>
					</view>
					<view class="stat-divider"></view>
					<view class="stat-item">
						<text class="stat-value">{{ getPointsNeeded() }}</text>
						<text class="stat-label">还需积分</text>
					</view>
				</view>

				<!-- 升级进度条 -->
				<view class="progress-section" v-if="nextLevelConfig">
					<view class="progress-header">
						<text class="progress-text">升级进度</text>
						<text class="progress-percent">{{ getProgressPercent() }}%</text>
					</view>
					<view class="progress-bar">
						<view class="progress-fill" :style="{ width: getProgressPercent() + '%' }"></view>
					</view>
					<view class="progress-info">
						<text>{{ getCurrentLevelMinPoints() }}分</text>
						<text>还需 {{ getPointsNeeded() }} 积分升级</text>
						<text>{{ nextLevelConfig.minPoints }}分</text>
					</view>
				</view>
			</view>
		</view>

		<!-- 等级体系说明 -->
		<view class="section">
			<view class="section-header">
				<text class="section-title">📊 会员等级体系</text>
				<text class="section-desc">消费累积积分，自动升级享受更多权益</text>
			</view>

			<!-- 等级列表（可滚动） -->
			<scroll-view scroll-y class="levels-list">
				<view 
					v-for="(level, index) in allLevels" 
					:key="level.level"
					class="level-item"
					:class="{ 
						'is-current': level.level === currentLevel,
						'is-locked': level.level > currentLevel,
						'is-completed': level.level < currentLevel
					}"
				>
					<view class="level-left">
						<view class="level-number">
							<text v-if="level.level < currentLevel" class="check-icon">✓</text>
							<text v-else class="number">{{ index + 1 }}</text>
						</view>
						<view class="level-line" v-if="index < allLevels.length - 1"></view>
					</view>

					<view class="level-content">
						<view class="level-header">
							<view class="level-icon-large">{{ getLevelIcon(level.level) }}</view>
							<view class="level-info">
								<text class="level-name-text">{{ level.name }}</text>
								<text class="level-points-req">需要 {{ level.minPoints || 0 }} 积分</text>
							</view>
							<view class="level-status-tag" v-if="level.level === currentLevel">
								<text>当前等级</text>
							</view>
							<view class="level-status-tag completed" v-else-if="level.level < currentLevel">
								<text>已达成</text>
							</view>
							<view class="level-status-tag locked" v-else>
								<text>未解锁</text>
							</view>
						</view>

						<!-- 权益展示 -->
						<view class="benefits-list" v-if="level.benefits || level.discountRate < 100">
							<view class="benefit-item" v-if="level.discountRate < 100">
								<text class="benefit-icon">🏷️</text>
								<text class="benefit-text">专享折扣 {{ 100 - level.discountRate }}% OFF</text>
							</view>
							<view class="benefit-item" v-if="level.benefits">
								<text class="benefit-icon">🎁</text>
								<text class="benefit-text">{{ level.benefits }}</text>
							</view>
						</view>
					</view>
				</view>
			</scroll-view>
		</view>

		<!-- 权益对比表 -->
		<view class="section" v-if="allLevels.length > 0">
			<view class="section-header">
				<text class="section-title">⚖️ 权益对比</text>
			</view>

			<scroll-view scroll-x class="comparison-table">
				<view class="table-wrapper">
					<table>
						<thead>
							<tr>
								<th class="th-feature">权益项目</th>
								<th v-for="level in allLevels" :key="level.level" :class="{ 'th-current': level.level === currentLevel }">
									{{ level.name }}
								</th>
							</tr>
						</thead>
						<tbody>
							<tr>
								<td><text class="feature-name">🎯 最低积分</text></td>
								<td v-for="level in allLevels" :key="'points-' + level.level" :class="{ 'td-current': level.level === currentLevel }">
									{{ level.minPoints || 0 }}
								</td>
							</tr>
							<tr>
								<td><text class="feature-name">🏷️ 购物折扣</text></td>
								<td v-for="level in allLevels" :key="'discount-' + level.level" :class="{ 'td-current': level.level === currentLevel }">
									{{ level.discountRate === 100 ? '无折扣' : (100 - level.discountRate) + '% OFF' }}
								</td>
							</tr>
							<tr>
								<td><text class="feature-name">🚚 运费优惠</text></td>
								<td v-for="level in allLevels" :key="'shipping-' + level.level" :class="{ 'td-current': level.level === currentLevel }">
									{{ level.level >= 2 ? '包邮' : '运费9折' }}
								</td>
							</tr>
							<tr>
								<td><text class="feature-name">🎂 生日礼遇</text></td>
								<td v-for="level in allLevels" :key="'birthday-' + level.level" :class="{ 'td-current': level.level === currentLevel }">
									{{ level.level >= 3 ? '双倍积分' : '普通' }}
								</td>
							</tr>
							<tr>
								<td><text class="feature-name">💬 专属客服</text></td>
								<td v-for="level in allLevels" :key="'service-' + level.level" :class="{ 'td-current': level.level === currentLevel }">
									{{ level.level >= 4 ? '✅ 1对1' : '❌' }}
								</td>
							</tr>
							<tr v-if="allLevels.some(l => l.benefits)">
								<td><text class="feature-name">🎁 特别权益</text></td>
								<td v-for="level in allLevels" :key="'special-' + level.level" :class="{ 'td-current': level.level === currentLevel }">
									<text class="benefit-cell">{{ level.benefits || '-' }}</text>
								</td>
							</tr>
						</tbody>
					</table>
				</view>
			</scroll-view>
		</view>

		<!-- 升级规则说明 -->
		<view class="section rules-section">
			<view class="section-header">
				<text class="section-title">📖 升级规则</text>
			</view>
			
			<view class="rules-list">
				<view class="rule-item">
					<text class="rule-icon">💰</text>
					<view class="rule-content">
						<text class="rule-title">如何获得积分</text>
						<text class="rule-desc">每消费1元获得1积分，完成订单后自动到账</text>
					</view>
				</view>
				
				<view class="rule-item">
					<text class="rule-icon">⬆️</text>
					<view class="rule-content">
						<text class="rule-title">自动升级</text>
						<text class="rule-desc">积分达到要求后，下次登录或打开"我的"页面时自动升级</text>
					</view>
				</view>
				
				<view class="rule-item">
					<text class="rule-icon">♾️</text>
					<view class="rule-content">
						<text class="rule-title">永久有效</text>
						<text class="rule-desc">会员等级永久有效，不会因长时间未消费而降级</text>
					</view>
				</view>
				
				<view class="rule-item">
					<text class="rule-icon">🔄</text>
					<view class="rule-content">
						<text class="rule-title">权益即时生效</text>
						<text class="rule-desc">升级成功后立即享受新等级的所有权益和折扣</text>
					</view>
				</view>
			</view>
		</view>

		<!-- 底部提示 -->
		<view class="bottom-tip">
			<text>如有疑问，请联系客服</text>
		</view>
	</view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import { getMemberLevelsApi, getUserAssetsApi } from '@/api/member.js'

const userInfo = ref(null)
const userAssets = ref({ points: 0 })
const allLevels = ref([])
const loading = ref(true)

const currentLevel = computed(() => userInfo.value?.level || 0)

onLoad(() => {
	loadData()
})

const loadData = async () => {
	try {
		const storedUserInfo = uni.getStorageSync('userInfo') || uni.getStorageSync('user')
		if (storedUserInfo) {
			userInfo.value = typeof storedUserInfo === 'string' ? JSON.parse(storedUserInfo) : storedUserInfo
		}

		const [levelsRes, assetsRes] = await Promise.all([
			getMemberLevelsApi(),
			userInfo.value?.id ? getUserAssetsApi(userInfo.value.id) : Promise.resolve({ code: 200 })
		])

		if (levelsRes.code === 200 && levelsRes.data) {
			allLevels.value = levelsRes.data.sort((a, b) => a.level - b.level)
		}

		if (assetsRes.code === 200 && assetsRes.data) {
			userAssets.value = {
				points: assetsRes.data.points || 0,
				wallet: assetsRes.data.walletBalance || 0,
				coupons: assetsRes.data.couponCount || 0
			}
		}
	} catch (e) {
		console.error('[LevelDetail] 加载数据失败:', e)
	} finally {
		loading.value = false
	}
}

const goBack = () => uni.navigateBack()

const getCurrentLevelIcon = () => getLevelIcon(currentLevel.value)
const getCurrentLevelName = () => {
	const found = allLevels.value.find(l => l.level === currentLevel.value)
	return found?.name || '普通会员'
}
const getNextLevelName = () => {
	const next = allLevels.value.find(l => l.level > currentLevel.value)
	return next?.name || '最高等级'
}
const getPointsNeeded = () => {
	const next = allLevels.value.find(l => l.level > currentLevel.value)
	if (!next) return 0
	return Math.max(0, next.minPoints - (userAssets.value.points || 0))
}
const getCurrentLevelMinPoints = () => {
	const curr = allLevels.value.find(l => l.level === currentLevel.value)
	return curr?.minPoints || 0
}
const nextLevelConfig = computed(() => allLevels.value.find(l => l.level > currentLevel.value))

const getProgressPercent = () => {
	if (!nextLevelConfig.value) return 100
	const curr = allLevels.value.find(l => l.level === currentLevel.value)
	if (!curr) return 0
	const range = nextLevelConfig.value.minPoints - curr.minPoints
	if (range <= 0) return 0
	const progress = ((userAssets.value.points || 0) - curr.minPoints) / range * 100
	return Math.min(Math.max(Math.round(progress), 0), 100)
}

const getLevelIcon = (level) => ({ 0: '🌱', 1: '🥉', 2: '🥈', 3: '🥇', 4: '💎', 5: '👑' }[level] || '🌱')
</script>

<style lang="scss" scoped>
.level-detail-page {
	min-height: 100vh;
	background: linear-gradient(180deg, #f29c9f 0%, #f5c77e 100%);
	padding-bottom: env(safe-area-inset-bottom);
}

.nav-bar {
	display: flex;
	align-items: center;
	justify-content: space-between;
	padding: 20rpx 30rpx;
	padding-top: calc(20rpx + var(--status-bar-height));

	.back-btn {
		font-size: 48rpx;
		color: white;
		width: 60rpx;
	}

	.nav-title {
		font-size: 34rpx;
		font-weight: 600;
		color: white;
	}

	.nav-placeholder {
		width: 60rpx;
	}
}

.current-level-card {
	margin: 30rpx;
	border-radius: 24rpx;
	overflow: hidden;
	position: relative;

	.card-bg {
		position: absolute;
		top: 0; left: 0; right: 0; bottom: 0;
		background: rgba(255, 255, 255, 0.95);
	}

	.card-content {
		position: relative;
		z-index: 1;
		padding: 40rpx;
	}

	.user-info {
		display: flex;
		align-items: center;
		gap: 24rpx;
		margin-bottom: 32rpx;

		.avatar {
			width: 120rpx;
			height: 120rpx;
			border-radius: 50%;
			border: 4rpx solid #fff;
			box-shadow: 0 8rpx 24rpx rgba(0,0,0,0.1);
		}

		.info {
			flex: 1;

			.username {
				font-size: 36rpx;
				font-weight: 600;
				color: #4a3f44;
				display: block;
				margin-bottom: 12rpx;
			}

			.level-badge-current {
				display: inline-flex;
				align-items: center;
				gap: 8rpx;
				background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
				padding: 8rpx 20rpx;
				border-radius: 20rpx;

				.level-icon { font-size: 28rpx; }
				.level-name { font-size: 24rpx; color: white; font-weight: 500; }
			}
		}
	}

	.stats-row {
		display: flex;
		align-items: center;
		justify-content: space-around;
		padding: 24rpx 0;
		background: #f8f9fa;
		border-radius: 16rpx;
		margin-bottom: 28rpx;

		.stat-item {
			text-align: center;
			flex: 1;

			.stat-value {
				font-size: 36rpx;
				font-weight: 700;
				color: #4a3f44;
				display: block;
			}

			.stat-label {
				font-size: 22rpx;
				color: #b8a9ae;
				margin-top: 8rpx;
			}
		}

		.stat-divider {
			width: 1rpx;
			height: 60rpx;
			background: #ddd;
		}
	}

	.progress-section {
		.progress-header {
			display: flex;
			justify-content: space-between;
			margin-bottom: 16rpx;

			.progress-text { font-size: 26rpx; color: #666; }
			.progress-percent { font-size: 26rpx; color: #667eea; font-weight: 600; }
		}

		.progress-bar {
			height: 16rpx;
			background: #e9ecef;
			border-radius: 8rpx;
			overflow: hidden;
			margin-bottom: 12rpx;

			.progress-fill {
				height: 100%;
				background: linear-gradient(90deg, #667eea 0%, #764ba2 100%);
				border-radius: 8rpx;
				transition: width 0.3s ease;
			}
		}

		.progress-info {
			display: flex;
			justify-content: space-between;
			font-size: 22rpx;
			color: #b8a9ae;
		}
	}
}

.section {
	margin: 30rpx;
	background: white;
	border-radius: 24rpx;
	padding: 32rpx;
	box-shadow: 0 4rpx 20rpx rgba(0,0,0,0.05);

	.section-header {
		margin-bottom: 28rpx;

		.section-title {
			font-size: 32rpx;
			font-weight: 600;
			color: #4a3f44;
			display: block;
			margin-bottom: 8rpx;
		}

		.section-desc {
			font-size: 24rpx;
			color: #b8a9ae;
		}
	}
}

.levels-list {
	max-height: 800rpx;

	.level-item {
		display: flex;
		gap: 24rpx;
		padding: 28rpx 0;
		border-bottom: 1rpx solid #f0f0f0;
		position: relative;

		&:last-child { border-bottom: none; }

		&.is-current {
			background: linear-gradient(135deg, rgba(102,126,234,0.08) 0%, rgba(118,75,162,0.08) 100%);
			margin: 0 -20rpx;
			padding-left: 20rpx;
			padding-right: 20rpx;
			border-radius: 16rpx;
		}

		&.is-locked { opacity: 0.6; }

		.level-left {
			display: flex;
			flex-direction: column;
			align-items: center;
			width: 50rpx;

			.level-number {
				width: 48rpx;
				height: 48rpx;
				border-radius: 50%;
				background: #f0f0f0;
				display: flex;
				align-items: center;
				justify-content: center;
				font-size: 26rpx;
				font-weight: 600;
				color: #b8a9ae;
				flex-shrink: 0;

				.check-icon {
					color: #52c41a;
					font-size: 28rpx;
					font-weight: bold;
				}
			}

			.is-current & .level-number,
			.is-completed & .level-number {
				background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
				color: white;
			}

			.level-line {
				width: 2rpx;
				flex: 1;
				background: #e0e0e0;
				margin-top: 8rpx;
			}
		}

		.level-content {
			flex: 1;

			.level-header {
				display: flex;
				align-items: center;
				gap: 16rpx;
				margin-bottom: 12rpx;

				.level-icon-large { font-size: 40rpx; }

				.level-info {
					flex: 1;

					.level-name-text {
						font-size: 30rpx;
						font-weight: 600;
						color: #4a3f44;
					}

					.level-points-req {
						font-size: 24rpx;
						color: #b8a9ae;
					}
				}

				.level-status-tag {
					padding: 6rpx 16rpx;
					border-radius: 16rpx;
					font-size: 20rpx;
					background: #667eea;
					color: white;

					&.completed { background: #52c41a; }
					&.locked { background: #d9d9d9; color: #b8a9ae; }
				}
			}

			.benefits-list {
				.benefit-item {
					display: flex;
					align-items: center;
					gap: 12rpx;
					margin-top: 8rpx;

					.benefit-icon { font-size: 24rpx; }
					.benefit-text { font-size: 24rpx; color: #666; }
				}
			}
		}
	}
}

.comparison-table {
	white-space: nowrap;
	margin: 0 -20rpx;

	.table-wrapper {
		padding: 0 20rpx;
		min-width: 600rpx;
	}

	table {
		width: 100%;
		border-collapse: collapse;
		font-size: 24rpx;

		th, td {
		padding: 20rpx 12rpx;
		text-align: center;
		border: 1rpx solid #f0f0f0;
	}

	th {
		background: #fafafa;
		font-weight: 600;
		color: #4a3f44;

		&.th-feature {
			text-align: left;
			min-width: 160rpx;
		}

		&.th-current {
			background: linear-gradient(135deg, rgba(102,126,234,0.15) 0%, rgba(118,75,162,0.15) 100%);
			color: #667eea;
		}
	}

	td {
		&.td-current {
			background: rgba(102,126,234,0.05);
			font-weight: 500;
		}

		.feature-name {
			text-align: left;
			font-weight: 500;
		}

		.benefit-cell {
			font-size: 20rpx;
			color: #666;
		}
	}
	}
}

.rules-section {
	.rules-list {
		.rule-item {
			display: flex;
			gap: 20rpx;
			padding: 24rpx 0;
			border-bottom: 1rpx solid #f5f5f5;

			&:last-child { border-bottom: none; }

			.rule-icon {
				font-size: 40rpx;
				width: 60rpx;
				height: 60rpx;
				display: flex;
				align-items: center;
				justify-content: center;
				background: #f8f9fa;
				border-radius: 12rpx;
				flex-shrink: 0;
			}

			.rule-content {
				flex: 1;

				.rule-title {
					font-size: 28rpx;
					font-weight: 500;
					color: #4a3f44;
					display: block;
					margin-bottom: 8rpx;
				}

				.rule-desc {
					font-size: 24rpx;
					color: #b8a9ae;
					line-height: 1.5;
				}
			}
		}
	}
}

.bottom-tip {
	text-align: center;
	padding: 40rpx 30rpx;
	
	text {
		font-size: 24rpx;
		color: rgba(255,255,255,0.7);
	}
}
</style>
