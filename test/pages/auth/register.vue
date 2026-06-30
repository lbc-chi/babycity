<template>
	<view class="register-page">
		<view class="register-container">
			<view class="register-header">
				<text class="register-title">用户注册</text>
				<text class="register-subtitle">欢迎加入宝宝城</text>
			</view>

			<view class="register-form">
				<view class="form-item">
					<view class="form-label">用户名</view>
					<input 
						class="form-input" 
						v-model="registerForm.username" 
						placeholder="请输入用户名" 
						placeholder-class="placeholder-style"
					/>
				</view>

				<view class="form-item">
					<view class="form-label">密码</view>
					<input 
						class="form-input" 
						v-model="registerForm.password" 
						type="password" 
						placeholder="请输入密码" 
						placeholder-class="placeholder-style"
					/>
				</view>

				<view class="form-item">
					<view class="form-label">确认密码</view>
					<input 
						class="form-input" 
						v-model="registerForm.confirmPassword" 
						type="password" 
						placeholder="请再次输入密码" 
						placeholder-class="placeholder-style"
					/>
				</view>

				<view class="form-item">
					<view class="form-label">手机号</view>
					<input 
						class="form-input" 
						v-model="registerForm.phone" 
						placeholder="请输入手机号" 
						placeholder-class="placeholder-style"
					/>
				</view>

				<view class="form-item">
					<view class="form-label">邮箱</view>
					<input 
						class="form-input" 
						v-model="registerForm.email" 
						placeholder="请输入邮箱" 
						placeholder-class="placeholder-style"
					/>
				</view>

				<button 
					class="register-button" 
					@click="handleRegister"
					:loading="loading"
					:disabled="loading"
				>
					注册
				</button>

				<view class="login-link">
					<text>已有账号？</text>
					<text class="login-text" @click="navigateToLogin">立即登录</text>
				</view>
			</view>
		</view>
	</view>
</template>

<script setup>
import { ref } from 'vue'
import { registerApi } from '@/api/index.js'

// 注册表单
const registerForm = ref({
	username: '',
	password: '',
	confirmPassword: '',
	phone: '',
	email: ''
})

const loading = ref(false)

// 注册
const handleRegister = async () => {
	// 表单验证
	if (!registerForm.value.username) {
		uni.showToast({ title: '请输入用户名', icon: 'none' })
		return
	}
	
	if (!registerForm.value.password) {
		uni.showToast({ title: '请输入密码', icon: 'none' })
		return
	}
	
	if (registerForm.value.password !== registerForm.value.confirmPassword) {
		uni.showToast({ title: '两次输入的密码不一致', icon: 'none' })
		return
	}
	
	if (!registerForm.value.phone) {
		uni.showToast({ title: '请输入手机号', icon: 'none' })
		return
	}

	try {
		loading.value = true
		const res = await registerApi({
			...registerForm.value,
			role: 'user' // 默认注册普通用户
		})
		if (res.code === 200) {
			uni.showToast({ title: '注册成功', icon: 'success' })
			// 跳转到登录页面
			uni.navigateTo({ url: '/pages/auth/login' })
		} else {
			uni.showToast({ title: res.message || '注册失败', icon: 'none' })
		}
	} catch (error) {
		console.error('注册错误:', error)
		uni.showToast({ title: '注册失败，请稍后重试', icon: 'none' })
	} finally {
		loading.value = false
	}
}

// 跳转到登录页面
const navigateToLogin = () => {
	uni.navigateTo({ url: '/pages/auth/login' })
}
</script>

<style lang="scss" scoped>
.register-page {
	background-color: #f5f5f5;
	min-height: 100vh;
	padding: 40rpx 30rpx;

	.register-container {
		background-color: #fff;
		border-radius: 20rpx;
		padding: 40rpx 30rpx;
		box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);

		.register-header {
			text-align: center;
			margin-bottom: 40rpx;

			.register-title {
				display: block;
				font-size: 36rpx;
				font-weight: bold;
				color: #4a3f44;
				margin-bottom: 12rpx;
			}

			.register-subtitle {
				display: block;
				font-size: 24rpx;
				color: #b8a9ae;
			}
		}

		.register-form {
			.form-item {
				margin-bottom: 24rpx;

				.form-label {
					font-size: 28rpx;
					color: #4a3f44;
					margin-bottom: 12rpx;
				}

				.form-input {
					width: 100%;
					height: 80rpx;
					border: 1rpx solid #eee;
					border-radius: 10rpx;
					padding: 0 20rpx;
					font-size: 28rpx;
					color: #4a3f44;
				}
			}

			.register-button {
				width: 100%;
				height: 80rpx;
				background-color: #f29c9f;
				color: #fff;
				font-size: 32rpx;
				font-weight: bold;
				border: none;
				border-radius: 10rpx;
				margin-top: 20rpx;
				margin-bottom: 30rpx;
			}

			.login-link {
				text-align: center;
				font-size: 24rpx;
				color: #b8a9ae;

				.login-text {
					color: #f29c9f;
					margin-left: 8rpx;
				}
			}
		}
	}
}
</style>

<style>
.placeholder-style {
	color: #b8a9ae;
}
</style>
