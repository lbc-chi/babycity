<template>
  <div class="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50 p-4">
    <!-- 背景装饰 -->
    <div class="absolute inset-0 overflow-hidden">
      <div class="absolute -top-40 -right-40 w-80 h-80 bg-blue-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob"></div>
      <div class="absolute -bottom-40 -left-40 w-80 h-80 bg-purple-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000"></div>
      <div class="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-pink-300 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-4000"></div>
    </div>

    <!-- 注册卡片 -->
    <div class="relative w-full max-w-md">
      <!-- Logo和标题 -->
      <div class="text-center mb-6">
        <div class="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-r from-green-600 to-blue-600 text-white mb-4 shadow-lg">
          <el-icon :size="32"><UserFilled /></el-icon>
        </div>
        <h2 class="text-2xl font-bold text-gray-900 mb-2">创建账号</h2>
        <p class="text-gray-500 text-sm">注册新账号，开始使用系统</p>
      </div>

      <!-- 注册表单卡片 -->
      <el-card class="border-0 shadow-xl backdrop-blur-sm bg-white/90">
        <el-form
          ref="formRef"
          :model="formData"
          :rules="formRules"
          label-position="top"
          class="p-5"
          @keyup.enter="handleSubmit"
        >
          <!-- 用户名输入 -->
          <el-form-item label="用户名" prop="username">
            <el-input
              v-model="formData.username"
              placeholder="请输入用户名"
              :prefix-icon="User"
              size="default"
              class="custom-input"
            >
              <template #prefix>
                <el-icon class="text-gray-400"><User /></el-icon>
              </template>
            </el-input>
          </el-form-item>

          <!-- 邮箱输入 -->
          <el-form-item label="邮箱" prop="email">
            <el-input
              v-model="formData.email"
              placeholder="请输入邮箱"
              :prefix-icon="Message"
              size="default"
              class="custom-input"
            >
              <template #prefix>
                <el-icon class="text-gray-400"><Message /></el-icon>
              </template>
            </el-input>
          </el-form-item>

          <!-- 手机号输入 -->
          <el-form-item label="手机号" prop="phone">
            <el-input
              v-model="formData.phone"
              placeholder="请输入手机号"
              :prefix-icon="ChatDotRound"
              size="default"
              class="custom-input"
            >
              <template #prefix>
                <el-icon class="text-gray-400"><ChatDotRound /></el-icon>
              </template>
            </el-input>
          </el-form-item>

          <!-- 密码输入 -->
          <el-form-item label="密码" prop="password">
            <el-input
              v-model="formData.password"
              type="password"
              placeholder="请输入密码"
              :prefix-icon="Lock"
              size="default"
              show-password
              class="custom-input"
            >
              <template #prefix>
                <el-icon class="text-gray-400"><Lock /></el-icon>
              </template>
            </el-input>
          </el-form-item>

          <!-- 确认密码输入 -->
          <el-form-item label="确认密码" prop="confirmPassword">
            <el-input
              v-model="formData.confirmPassword"
              type="password"
              placeholder="请再次输入密码"
              :prefix-icon="Lock"
              size="default"
              show-password
              class="custom-input"
            >
              <template #prefix>
                <el-icon class="text-gray-400"><Lock /></el-icon>
              </template>
            </el-input>
          </el-form-item>

          <!-- 注册按钮 -->
          <el-button
            type="success"
            size="default"
            class="w-full !bg-gradient-to-r !from-green-600 !to-blue-600 border-0 hover:shadow-lg hover:scale-[1.02] transition-all duration-300"
            :loading="loading"
            @click="handleSubmit"
          >
            注 册
          </el-button>

          <!-- 登录链接 -->
          <div class="text-center mt-5">
            <span class="text-gray-500 text-sm">已有账号？</span>
            <el-link type="primary" underline="never" class="ml-1" @click="goToLogin">立即登录</el-link>
          </div>
        </el-form>
      </el-card>

      <!-- 底部信息 -->
      <div class="text-center mt-6 text-xs text-gray-400">
        © 2024 公司名称. All rights reserved.
      </div>
    </div>
  </div>
</template>

<script setup>
import { useRouter } from 'vue-router'
import { ref, reactive } from 'vue'
import { ElMessage } from 'element-plus'
import { User, Lock, Message, UserFilled, ChatDotRound } from '@element-plus/icons-vue'
import UserAPI from '@/api/user'

// 路由实例
const router = useRouter()

// 表单数据
const formData = reactive({
  username: '',
  email: '',
  phone: '',
  password: '',
  confirmPassword: ''
})

// 表单引用
const formRef = ref(null)
const loading = ref(false)

// 表单验证规则
const validatePassword = (rule, value, callback) => {
  if (value === '') {
    callback(new Error('请输入密码'))
  } else if (value.length < 6) {
    callback(new Error('密码长度不能少于6位'))
  } else {
    if (formData.confirmPassword !== '') {
      formRef.value.validateField('confirmPassword')
    }
    callback()
  }
}

const validateConfirmPassword = (rule, value, callback) => {
  if (value === '') {
    callback(new Error('请再次输入密码'))
  } else if (value !== formData.password) {
    callback(new Error('两次输入密码不一致'))
  } else {
    callback()
  }
}

// 手机号验证函数
const validatePhone = (rule, value, callback) => {
  if (!value) {
    callback(new Error('请输入手机号'))
  } else if (!/^1[3-9]\d{9}$/.test(value)) {
    callback(new Error('请输入正确的手机号格式'))
  } else {
    callback()
  }
}

const formRules = {
  username: [
    { required: true, message: '请输入用户名', trigger: 'blur' },
    { min: 3, max: 20, message: '用户名长度在 3 到 20 个字符', trigger: 'blur' }
  ],
  email: [
    { required: true, message: '请输入邮箱', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱地址', trigger: 'blur' }
  ],
  phone: [
    { required: true, validator: validatePhone, trigger: 'blur' }
  ],
  password: [
    { required: true, validator: validatePassword, trigger: 'blur' }
  ],
  confirmPassword: [
    { required: true, validator: validateConfirmPassword, trigger: 'blur' }
  ]
}

// 处理注册
const handleSubmit = async () => {
  if (!formRef.value) return
  
  try {
    await formRef.value.validate()
    loading.value = true
    
    // 调用注册接口
    const registerData = {
      username: formData.username,
      password: formData.password,
      email: formData.email,
      phone: formData.phone
    }
    
    const res = await UserAPI.register(registerData)
    console.log('注册响应:', res)
    
    if (res.code === 200) {
      ElMessage.success('注册成功！')
      // 注册成功后跳转到登录页面
      setTimeout(() => {
        router.push('/login')
      }, 1500)
    } else {
      ElMessage.error(res.message || '注册失败')
    }
    
  } catch (error) {
    console.error('注册错误:', error)
    if (error.message) {
      ElMessage.error('注册失败：' + error.message)
    }
  } finally {
    loading.value = false
  }
}

// 跳转到登录页面
const goToLogin = () => {
  router.push('/login')
}
</script>

<style scoped>
@keyframes blob {
  0% {
    transform: translate(0px, 0px) scale(1);
  }
  33% {
    transform: translate(30px, -50px) scale(1.1);
  }
  66% {
    transform: translate(-20px, 20px) scale(0.9);
  }
  100% {
    transform: translate(0px, 0px) scale(1);
  }
}

.animate-blob {
  animation: blob 7s infinite;
}

.animation-delay-2000 {
  animation-delay: 2s;
}

.animation-delay-4000 {
  animation-delay: 4s;
}

:deep(.custom-input .el-input__wrapper) {
  @apply shadow-sm hover:shadow-md transition-shadow;
}

:deep(.el-button--success) {
  @apply h-10 font-medium;
}

@media (max-width: 640px) {
  :deep(.el-form-item) {
    @apply mb-4;
  }
}
</style>
