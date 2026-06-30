<template>
  <el-card class="border-0 shadow-lg backdrop-blur-sm bg-white/90">
    <template #header>
      <div class="flex items-center">
        <el-icon :size="24" class="mr-3 text-blue-600"><Lock /></el-icon>
        <span class="text-xl font-semibold text-gray-900">安全设置</span>
      </div>
    </template>

    <div class="max-w-2xl">
      <div class="mb-8">
        <h3 class="text-lg font-semibold text-gray-900 mb-2">修改密码</h3>
        <p class="text-gray-500 text-sm">定期修改密码可以提高账户安全性</p>
      </div>

      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="100px"
        class="space-y-6"
      >
        <el-form-item label="旧密码" prop="oldPassword">
          <el-input
            v-model="form.oldPassword"
            type="password"
            placeholder="请输入当前密码"
            size="large"
            class="max-w-md"
            show-password
          />
        </el-form-item>

        <el-form-item label="新密码" prop="newPassword">
          <el-input
            v-model="form.newPassword"
            type="password"
            placeholder="请输入新密码"
            size="large"
            class="max-w-md"
            show-password
          />
          <div class="text-gray-500 text-xs mt-1">
            密码长度至少8位，包含字母和数字
          </div>
        </el-form-item>

        <el-form-item label="确认新密码" prop="confirmPassword">
          <el-input
            v-model="form.confirmPassword"
            type="password"
            placeholder="请再次输入新密码"
            size="large"
            class="max-w-md"
            show-password
          />
        </el-form-item>

        <el-form-item>
          <el-button 
            type="primary" 
            size="large" 
            :loading="loading"
            @click="handleSubmit"
          >
            修改密码
          </el-button>
          <el-button 
            size="large" 
            @click="handleReset"
          >
            重置
          </el-button>
        </el-form-item>
      </el-form>

      <el-divider class="my-8" />

      <div class="mt-8">
        <h3 class="text-lg font-semibold text-gray-900 mb-4">安全提示</h3>
        <ul class="space-y-3 text-gray-600">
          <li class="flex items-start">
            <el-icon class="text-green-500 mr-2 mt-0.5"><Check /></el-icon>
            <span>建议使用包含字母、数字和特殊字符的复杂密码</span>
          </li>
          <li class="flex items-start">
            <el-icon class="text-green-500 mr-2 mt-0.5"><Check /></el-icon>
            <span>定期更换密码，建议每3个月更换一次</span>
          </li>
          <li class="flex items-start">
            <el-icon class="text-green-500 mr-2 mt-0.5"><Check /></el-icon>
            <span>不要在多个网站使用相同的密码</span>
          </li>
          <li class="flex items-start">
            <el-icon class="text-green-500 mr-2 mt-0.5"><Check /></el-icon>
            <span>不要将密码告诉他人或记录在易被发现的地方</span>
          </li>
        </ul>
      </div>
    </div>
  </el-card>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Lock, Check } from '@element-plus/icons-vue'
import userAPI from '@/api/user'

const formRef = ref()
const loading = ref(false)

// 表单数据
const form = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: ''
})

// 表单验证规则
const validateOldPassword = (rule, value, callback) => {
  if (!value) {
    callback(new Error('请输入旧密码'))
  } else if (value.length < 6) {
    callback(new Error('密码长度至少6位'))
  } else {
    callback()
  }
}

const validateNewPassword = (rule, value, callback) => {
  if (!value) {
    callback(new Error('请输入新密码'))
  } else if (value.length < 8) {
    callback(new Error('密码长度至少8位'))
  } else if (!/(?=.*[a-zA-Z])(?=.*\d)/.test(value)) {
    callback(new Error('密码必须包含字母和数字'))
  } else {
    callback()
  }
}

const validateConfirmPassword = (rule, value, callback) => {
  if (!value) {
    callback(new Error('请再次输入新密码'))
  } else if (value !== form.newPassword) {
    callback(new Error('两次输入的密码不一致'))
  } else {
    callback()
  }
}

const rules = {
  oldPassword: [
    { validator: validateOldPassword, trigger: 'blur' }
  ],
  newPassword: [
    { validator: validateNewPassword, trigger: 'blur' }
  ],
  confirmPassword: [
    { validator: validateConfirmPassword, trigger: 'blur' }
  ]
}

// 提交表单
const handleSubmit = async () => {
  try {
    await formRef.value.validate()
    
    loading.value = true
    
    // 调用修改密码API
    try {
      const res = await userAPI.changePassword({
        oldpwd: form.oldPassword,
        newpwd: form.newPassword
      })
      
      if (res.code === 200) {
        ElMessage.success('密码修改成功')
        handleReset()
      } else {
        ElMessage.error(res.message || '密码修改失败')
      }
    } catch (error) {
      ElMessage.error(error.message || '密码修改失败')
    }
    
  } catch (error) {
    console.error('表单验证失败:', error)
  } finally {
    loading.value = false
  }
}

// 重置表单
const handleReset = () => {
  form.oldPassword = ''
  form.newPassword = ''
  form.confirmPassword = ''
  if (formRef.value) {
    formRef.value.clearValidate()
  }
}
</script>

<style scoped>
:deep(.el-card) {
  @apply backdrop-blur-sm bg-white/90 border-0;
}

:deep(.el-form-item__label) {
  @apply font-medium;
}
</style>
