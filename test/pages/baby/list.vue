<template>
	<view class="baby-page">
		<!-- 宝宝列表 -->
		<scroll-view scroll-y class="baby-list" v-if="!showForm">
			<view v-if="babyList.length === 0 && !loading" class="empty-state">
				<text class="empty-icon">👶</text>
				<text class="empty-text">还没有添加宝宝信息</text>
				<view class="add-first-btn" @click="openAddForm">添加第一个宝宝</view>
			</view>

			<view
				class="baby-card"
				v-for="(item, index) in babyList"
				:key="item.id"
				:class="{ 'is-default': item.isDefault }"
			>
				<view class="card-header">
					<view class="avatar" :class="item.gender === '男' ? 'gender-male' : item.gender === '女' ? 'gender-female' : 'gender-unknown'">
						<text>{{ getGenderIcon(item.gender) }}</text>
					</view>
					<view class="info">
						<view class="name-row">
							<text class="name">{{ item.name }}</text>
							<text v-if="item.isDefault" class="default-tag">默认</text>
						</view>
						<text class="age">{{ item.ageText || '--' }}</text>
					</view>
				</view>

				<view class="card-body">
					<view class="info-row">
						<text class="label">性别：</text>
						<text class="value">{{ item.gender || '未知' }}</text>
					</view>
					<view class="info-row">
						<text class="label">生日：</text>
						<text class="value">{{ formatDate(item.birthday) }}</text>
					</view>
					<view class="info-row" v-if="item.birthWeight">
						<text class="label">出生体重：</text>
						<text class="value">{{ item.birthWeight }}kg</text>
					</view>
					<view class="info-row" v-if="item.birthHeight">
						<text class="label">出生身高：</text>
						<text class="value">{{ item.birthHeight }}cm</text>
					</view>
					<view class="info-row" v-if="item.remark">
						<text class="label">备注：</text>
						<text class="value">{{ item.remark }}</text>
					</view>
				</view>

				<view class="card-footer">
					<view class="btn-group">
						<view v-if="!item.isDefault" class="action-btn btn-default" @click="handleSetDefault(item)">
							设为默认
						</view>
						<view class="action-btn btn-edit" @click="openEditForm(item)">编辑</view>
						<view class="action-btn btn-delete" @click="handleDelete(item)">删除</view>
					</view>
				</view>
			</view>
		</scroll-view>

		<!-- 添加/编辑表单 -->
		<view class="form-container" v-if="showForm">
			<view class="form-header">
				<text class="form-title">{{ isEdit ? '编辑宝宝信息' : '添加宝宝' }}</text>
				<text class="close-btn" @click="cancelForm">×</text>
			</view>

			<scroll-view scroll-y class="form-body">
				<view class="form-item">
					<text class="label required">昵称</text>
					<input class="input" v-model="formData.name" placeholder="请输入宝宝昵称" maxlength="20" />
				</view>

				<view class="form-item">
					<text class="label required">性别</text>
					<view class="gender-options">
						<view
							class="gender-option"
							:class="{ active: formData.gender === '男' }"
							@click="formData.gender = '男'"
						>👦 男宝</view>
						<view
							class="gender-option"
							:class="{ active: formData.gender === '女' }"
							@click="formData.gender = '女'"
						>👧 女宝</view>
						<view
							class="gender-option"
							:class="{ active: formData.gender === '未知' }"
							@click="formData.gender = '未知'"
						>🤔 保密</view>
					</view>
				</view>

				<view class="form-item">
					<text class="label required">出生日期</text>
					<picker mode="date" :value="formData.birthday" @change="onDateChange" :end="todayStr">
						<view class="date-picker">
							<text :class="{ placeholder: !formData.birthday }">
								{{ formData.birthday || '请选择出生日期' }}
							</text>
							<text class="arrow">›</text>
						</view>
					</picker>
				</view>

				<view class="form-item">
					<text class="label">出生体重(kg)</text>
					<input class="input" type="digit" v-model="formData.birthWeight" placeholder="如: 3.5" />
				</view>

				<view class="form-item">
					<text class="label">出生身高(cm)</text>
					<input class="input" type="digit" v-model="formData.birthHeight" placeholder="如: 50" />
				</view>

				<view class="form-item">
					<text class="label">备注</text>
					<textarea class="textarea" v-model="formData.remark" placeholder="选填，记录一些备注信息" maxlength="200" />
				</view>
			</scroll-view>

			<view class="form-footer">
				<view class="submit-btn" @click="handleSubmit">{{ isEdit ? '保存修改' : '确认添加' }}</view>
			</view>
		</view>

		<!-- 底部添加按钮（列表模式） -->
		<view class="bottom-bar" v-if="!showForm && babyList.length > 0">
			<view class="add-btn" @click="openAddForm">+ 添加宝宝</view>
		</view>
	</view>
</template>

<script setup>
import { ref, computed } from 'vue'
import { onLoad } from '@dcloudio/uni-app'
import {
	getBabyListApi,
	addBabyApi,
	updateBabyApi,
	deleteBabyApi,
	setDefaultBabyApi
} from '@/api/index.js'

const loading = ref(false)
const babyList = ref([])
const showForm = ref(false)
const isEdit = ref(false)
const editingId = ref(null)

const todayStr = new Date().toISOString().split('T')[0]

const formData = ref({
	name: '',
	gender: '男',
	birthday: '',
	birthWeight: '',
	birthHeight: '',
	remark: ''
})

const loadBabies = async () => {
	loading.value = true
	try {
		const res = await getBabyListApi()
		if (res.code === 200) {
			babyList.value = res.data || []
		}
	} catch (e) {
		console.error('获取宝宝列表失败:', e)
	}
	loading.value = false
}

const openAddForm = () => {
	isEdit.value = false
	editingId.value = null
	formData.value = { name: '', gender: '男', birthday: '', birthWeight: '', birthHeight: '', remark: '' }
	showForm.value = true
}

const openEditForm = (item) => {
	isEdit.value = true
	editingId.value = item.id
	formData.value = {
		name: item.name,
		gender: item.gender || '男',
		birthday: item.birthday ? item.birthday.split('T')[0] : '',
		birthWeight: item.birthWeight ? String(item.birthWeight) : '',
		birthHeight: item.birthHeight ? String(item.birthHeight) : '',
		remark: item.remark || ''
	}
	showForm.value = true
}

const cancelForm = () => {
	showForm.value = false
}

const onDateChange = (e) => {
	formData.value.birthday = e.detail.value
}

const handleSubmit = async () => {
	if (!formData.value.name.trim()) {
		return uni.showToast({ title: '请输入昵称', icon: 'none' })
	}
	if (!formData.value.birthday) {
		return uni.showToast({ title: '请选择出生日期', icon: 'none' })
	}

	try {
		let res
		if (isEdit.value) {
			res = await updateBabyApi(editingId.value, {
				name: formData.value.name.trim(),
				gender: formData.value.gender,
				birthday: formData.value.birthday,
				birthWeight: formData.value.birthWeight ? parseFloat(formData.value.birthWeight) : null,
				birthHeight: formData.value.birthHeight ? parseFloat(formData.value.birthHeight) : null,
				remark: formData.value.remark.trim()
			})
		} else {
			res = await addBabyApi({
				name: formData.value.name.trim(),
				gender: formData.value.gender,
				birthday: formData.value.birthday,
				birthWeight: formData.value.birthWeight ? parseFloat(formData.value.birthWeight) : null,
				birthHeight: formData.value.birthHeight ? parseFloat(formData.value.birthHeight) : null,
				remark: formData.value.remark.trim()
			})
		}

		if (res.code === 200) {
			uni.showToast({ title: isEdit.value ? '修改成功' : '添加成功', icon: 'success' })
			showForm.value = false
			loadBabies()
		} else {
			uni.showToast({ title: res.message || '操作失败', icon: 'none' })
		}
	} catch (e) {
		uni.showToast({ title: '操作失败', icon: 'none' })
	}
}

const handleSetDefault = async (item) => {
	try {
		const res = await setDefaultBabyApi(item.id)
		if (res.code === 200) {
			uni.showToast({ title: '已设为默认', icon: 'success' })
			loadBabies()
		}
	} catch (e) {
		uni.showToast({ title: '设置失败', icon: 'none' })
	}
}

const handleDelete = (item) => {
	uni.showModal({
		title: '确认删除',
		content: `确定要删除"${item.name}"的宝宝信息吗？`,
		success: async (confirm) => {
			if (confirm.confirm) {
				try {
					const res = await deleteBabyApi(item.id)
					if (res.code === 200) {
						uni.showToast({ title: '删除成功', icon: 'success' })
						loadBabies()
					}
				} catch (e) {
					uni.showToast({ title: '删除失败', icon: 'none' })
				}
			}
		}
	})
}

const getGenderIcon = (gender) => {
	switch (gender) {
		case '男': return '👦'
		case '女': return '👧'
		default: return '🤱'
	}
}

const formatDate = (dateStr) => {
	if (!dateStr) return '--'
	const d = new Date(dateStr)
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

onLoad(() => {
	loadBabies()
})
</script>

<style lang="scss" scoped>
.baby-page {
	min-height: 100vh;
	background-color: #f5f7fa;
}

.baby-list {
	height: calc(100vh - 120rpx);
	padding: 20rpx;
	padding-bottom: 140rpx;
}

.empty-state {
	display: flex;
	flex-direction: column;
	align-items: center;
	padding-top: 200rpx;

	.empty-icon {
		font-size: 100rpx;
		margin-bottom: 24rpx;
	}

	.empty-text {
		font-size: 28rpx;
		color: #b8a9ae;
		margin-bottom: 30rpx;
	}

	.add-first-btn {
		padding: 20rpx 60rpx;
		background: linear-gradient(135deg, #f29c9f, #e88488);
		color: #fff;
		border-radius: 40rpx;
		font-size: 28rpx;
	}
}

.baby-card {
	background-color: #fff;
	border-radius: 20rpx;
	margin-bottom: 20rpx;
	overflow: hidden;
	border-left: 8rpx solid #ddd;

	&.is-default {
		border-left-color: #f29c9f;
	}

	.card-header {
		display: flex;
		align-items: center;
		padding: 30rpx;

		.avatar {
			width: 100rpx;
			height: 100rpx;
			border-radius: 50%;
			display: flex;
			align-items: center;
			justify-content: center;
			margin-right: 24rpx;
			font-size: 48rpx;
			background-color: #f0f0f0;

			&.gender-male { background-color: #e8f4fd; }
			&.gender-female { background-color: #fce4ec; }
		}

		.info {
			flex: 1;

			.name-row {
				display: flex;
				align-items: center;

				.name {
					font-size: 32rpx;
					font-weight: bold;
					color: #4a3f44;
				}

				.default-tag {
					margin-left: 12rpx;
					padding: 2rpx 14rpx;
					background-color: #f29c9f;
					color: #fff;
					border-radius: 16rpx;
					font-size: 20rpx;
				}
			}

			.age {
				font-size: 26rpx;
				color: #ff9500;
				margin-top: 6rpx;
			}
		}
	}

	.card-body {
		padding: 0 30rpx 20rpx;

		.info-row {
			display: flex;
			padding: 8rpx 0;
			font-size: 26rpx;

			.label {
				color: #b8a9ae;
				width: 160rpx;
			}

			.value {
				color: #666;
				flex: 1;
			}
		}
	}

	.card-footer {
		padding: 16rpx 30rpx;
		border-top: 1rpx solid #f5f5f5;

		.btn-group {
			display: flex;
			justify-content: flex-end;
			gap: 16rpx;

			.action-btn {
				padding: 10rpx 28rpx;
				border-radius: 24rpx;
				font-size: 24rpx;
			}

			.btn-default { background-color: #e8f4fd; color: #1890ff; }
			.btn-edit { background-color: #fff7e6; color: #fa8c16; }
			.btn-delete { background-color: #fff1f0; color: #ff4d4f; }
		}
	}
}

/* 表单 */
.form-container {
	min-height: 100vh;
	background-color: #fff;
	display: flex;
	flex-direction: column;

	.form-header {
		display: flex;
		align-items: center;
		justify-content: space-between;
		padding: 30rpx;
		border-bottom: 1rpx solid #eee;

		.form-title {
			font-size: 34rpx;
			font-weight: bold;
			color: #4a3f44;
		}

		.close-btn {
			font-size: 48rpx;
			color: #b8a9ae;
			padding: 0 15rpx;
		}
	}

	.form-body {
		flex: 1;
		padding: 30rpx;

		.form-item {
			margin-bottom: 30rpx;

			.label {
				display: block;
				font-size: 28rpx;
				color: #4a3f44;
				margin-bottom: 12rpx;
				font-weight: 500;

				&.required::before {
					content: '*';
					color: #ff3b3b;
					margin-right: 6rpx;
				}
			}

			.input, .textarea {
				width: 100%;
				height: 80rpx;
				padding: 0 24rpx;
				border: 2rpx solid #e5e5e5;
				border-radius: 12rpx;
				font-size: 28rpx;
				box-sizing: border-box;
			}

			.textarea {
				height: 150rpx;
				padding-top: 20rpx;
			}

			.date-picker {
				height: 80rpx;
				padding: 0 24rpx;
				border: 2rpx solid #e5e5e5;
				border-radius: 12rpx;
				display: flex;
				align-items: center;
				justify-content: space-between;
				font-size: 28rpx;

				text { color: #4a3f44; &.placeholder { color: #ccc; } }
				.arrow { color: #ccc; font-size: 32rpx; }
			}

			.gender-options {
				display: flex;
				gap: 16rpx;

				.gender-option {
					flex: 1;
					height: 80rpx;
					line-height: 80rpx;
					text-align: center;
					border: 2rpx solid #e5e5e5;
					border-radius: 12rpx;
					font-size: 28rpx;
					color: #666;

					&.active {
						border-color: #f29c9f;
						background-color: #fff5f5;
						color: #ff3b3b;
					}
				}
			}
		}
	}

	.form-footer {
		padding: 30rpx;
		padding-bottom: calc(30rpx + env(safe-area-inset-bottom));

		.submit-btn {
			width: 100%;
			height: 88rpx;
			line-height: 88rpx;
			text-align: center;
			background: linear-gradient(135deg, #f29c9f, #e88488);
			color: #fff;
			border-radius: 44rpx;
			font-size: 32rpx;
			font-weight: bold;
		}
	}
}

.bottom-bar {
	position: fixed;
	bottom: 0;
	left: 0;
	right: 0;
	padding: 20rpx 40rpx;
	padding-bottom: calc(20rpx + env(safe-area-inset-bottom));
	background-color: #fff;
	box-shadow: 0 -2rpx 12rpx rgba(0, 0, 0, 0.05);

	.add-btn {
		width: 100%;
		height: 88rpx;
		line-height: 88rpx;
		text-align: center;
		background: linear-gradient(135deg, #f29c9f, #e88488);
		color: #fff;
		border-radius: 44rpx;
		font-size: 32rpx;
		font-weight: bold;
	}
}
</style>