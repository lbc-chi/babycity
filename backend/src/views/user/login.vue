<template>
  <div class="min-h-screen bg-gray-900 flex items-center justify-center p-4 relative overflow-hidden">
    <!-- 背景装饰 -->
    <div class="absolute inset-0 bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900"></div>

    <!-- 台灯UI -->
    <div class="absolute left-10 md:left-20 z-10" :class="{ '台灯开启': lampOn }">
      <div class="台灯容器">
        <!-- 灯光效果（在台灯后面） -->
        <div class="灯光光锥" :class="{ '光锥开启': lampOn }"></div>
        
        <!-- 底座 -->
        <div class="台灯底座"></div>
        
        <!-- 灯杆 -->
        <div class="台灯灯杆"></div>
        
        <!-- 灯罩 -->
        <div class="台灯灯罩" :class="{ '灯罩开启': lampOn }">
          <!-- 笑脸 -->
          <div class="笑脸容器">
            <div class="眼睛 左眼"></div>
            <div class="眼睛 右眼"></div>
            <div class="嘴巴"></div>
          </div>
          <!-- 开关拉绳 -->
          <div class="拉绳容器">
            <div class="拉绳" :style="{ height: (50 + pullDistance) + 'px' }"></div>
            <div class="拉绳珠子" :class="{ '拉绳珠子激活': isPulling }" :style="{ transform: 'translateY(' + pullDistance + 'px)' }" @mousedown="startPull" @touchstart="startPull" @click="toggleLamp"></div>
          </div>
        </div>
        
        <!-- 灯泡 -->
        <div class="台灯灯泡" :class="{ '灯泡开启': lampOn }"></div>
      </div>
    </div>

    <!-- 登录卡片 -->
    <div class="relative w-full max-w-md ml-20 md:ml-40" :class="{ '登录表单隐藏': !lampOn }">
      <!-- 登录表单卡片 -->
      <div class="border-2 border-yellow-500 rounded-lg p-1">
        <div class="bg-gray-800 rounded-md p-8 relative overflow-hidden">
          <!-- 金色边框发光效果 -->
          <div class="absolute inset-0 border border-yellow-500/30 rounded-md"></div>
          <div class="absolute inset-0 blur-sm bg-gradient-to-r from-yellow-500/20 via-transparent to-yellow-500/20 rounded-md"></div>
          
          <!-- 标题 -->
          <div class="text-center mb-8 relative z-10">
            <h2 class="text-2xl font-bold text-white mb-2">欢迎回来</h2>
          </div>

          <el-form
            ref="formRef"
            :model="formData"
            :rules="formRules"
            label-position="top"
            class="relative z-10"
            @keyup.enter="handleSubmit"
          >
            <!-- 账号输入 -->
            <el-form-item label="账号" prop="username" class="!mb-4">
              <el-input
                v-model="formData.username"
                placeholder="请输入账号"
                :prefix-icon="User"
                size="large"
                class="custom-input bg-gray-700 border-gray-600 text-white"
              >
                <template #prefix>
                  <el-icon class="text-gray-400"><User /></el-icon>
                </template>
              </el-input>
            </el-form-item>

            <!-- 密码输入 -->
            <el-form-item label="密码" prop="password" class="!mb-6">
              <el-input
                v-model="formData.password"
                type="password"
                placeholder="请输入密码"
                :prefix-icon="Lock"
                size="large"
                show-password
                class="custom-input bg-gray-700 border-gray-600 text-white"
              >
                <template #prefix>
                  <el-icon class="text-gray-400"><Lock /></el-icon>
                </template>
              </el-input>
            </el-form-item>

            <!-- 登录按钮 -->
            <el-button
              type="primary"
              size="large"
              class="w-full !bg-gradient-to-r !from-yellow-600 !to-yellow-500 border-0 hover:shadow-lg hover:scale-[1.02] transition-all duration-300 !text-gray-900 !font-bold"
              :loading="loading"
              @click="handleSubmit"
            >
              登录
            </el-button>

            <!-- 忘记密码链接 -->
            <div class="text-center mt-4 relative z-10">
              <el-link type="info" underline="never" class="text-sm text-yellow-400">忘记密码？</el-link>
            </div>

            <!-- 注册链接 -->
            <div class="text-center mt-6 relative z-10">
              <span class="text-gray-400 text-sm">还没有账号？</span>
              <el-link type="info" underline="never" class="ml-1 text-yellow-400" @click="goToRegister">立即注册</el-link>
            </div>
          </el-form>
        </div>
      </div>

      <!-- 底部信息 -->
      <div class="text-center mt-8 text-sm text-gray-500 relative z-10">
        © 2026 BabyCity. All rights reserved.
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { User, Lock } from '@element-plus/icons-vue'
import UserAPI from '@/api/user'

// 路由实例
const router = useRouter()

// 表单数据
const formData = reactive({
  username: '',
  password: ''  
})

// 表单引用
const formRef = ref(null)
const loading = ref(false)

// 台灯状态
const lampOn = ref(false)
const isPulling = ref(false)
const pullDistance = ref(0)
const startY = ref(0)

// 开始拖拽
const startPull = (e) => {
  isPulling.value = true
  startY.value = e.clientY || e.touches[0].clientY
  document.addEventListener('mousemove', onPull)
  document.addEventListener('mouseup', stopPull)
  document.addEventListener('touchmove', onPull)
  document.addEventListener('touchend', stopPull)
}

// 拖拽中
const onPull = (e) => {
  if (!isPulling.value) return
  
  const currentY = e.clientY || e.touches[0].clientY
  const distance = currentY - startY.value
  
  // 限制拖拽距离在0-30px之间
  pullDistance.value = Math.max(0, Math.min(distance, 30))
}

// 停止拖拽
const stopPull = () => {
  if (pullDistance.value > 15) {
    // 拖拽距离超过15px时切换灯光状态
    lampOn.value = !lampOn.value
  }
  
  // 重置状态
  isPulling.value = false
  pullDistance.value = 0
  document.removeEventListener('mousemove', onPull)
  document.removeEventListener('mouseup', stopPull)
  document.removeEventListener('touchmove', onPull)
  document.removeEventListener('touchend', stopPull)
}

// 切换台灯开关
const toggleLamp = () => {
  lampOn.value = !lampOn.value
}

// 表单验证规则
const formRules = {
  username: [
    { required: true, message: '请输入账号', trigger: 'blur' },
    { min: 3, max: 20, message: '长度在 3 到 20 个字符', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '请输入密码', trigger: 'blur' },
    { min: 6, max: 20, message: '长度在 6 到 20 个字符', trigger: 'blur' }
  ]
}

// 处理登录
const handleSubmit = async () => {
  if (!formRef.value) return
  
  try {
    await formRef.value.validate()
    loading.value = true
    console.log('test',formData)
    let rtn= await UserAPI.login(formData)
    console.log('rtn',rtn)
    if (rtn.code==200){
       ElMessage.success('登录成功！')
       router.push('/main')
    } 
    
  } catch (error) {
    if (error.message) {
      ElMessage.error('登录失败：' + error.message)
    }
  } finally {
    loading.value = false
  }
}

// 跳转到注册页面
const goToRegister = () => {
  router.push('/register')
}

</script>

<style scoped>
/* 台灯容器 */
.台灯容器 {
  width: 200px;
  height: 320px;
  position: relative;
  z-index: 10;
}

/* 灯光光锥效果 */
.灯光光锥 {
  position: absolute;
  bottom: 60px;
  left: 50%;
  transform: translateX(-50%);
  width: 0;
  height: 0;
  opacity: 0;
  transition: all 0.5s ease;
  pointer-events: none;
  z-index: 1;
}

.光锥开启 {
  width: 280px;
  height: 400px;
  opacity: 1;
  background: linear-gradient(to bottom, 
    rgba(255, 248, 220, 0.4) 0%, 
    rgba(255, 248, 220, 0.2) 40%,
    rgba(255, 248, 220, 0.05) 70%,
    transparent 100%);
  clip-path: polygon(20% 0%, 80% 0%, 100% 100%, 0% 100%);
  filter: blur(8px);
  animation: 光锥闪烁 4s infinite alternate;
}

@keyframes 光锥闪烁 {
  0% {
    opacity: 0.7;
    filter: blur(8px);
  }
  100% {
    opacity: 1;
    filter: blur(12px);
  }
}

/* 底座 - 扁平椭圆形 */
.台灯底座 {
  width: 100px;
  height: 24px;
  background: linear-gradient(to bottom, #f5f5f5 0%, #e8e8e8 50%, #d0d0d0 100%);
  border-radius: 50%;
  position: absolute;
  bottom: 0;
  left: 50px;
  box-shadow: 
    0 4px 8px rgba(0, 0, 0, 0.3),
    inset 0 2px 4px rgba(255, 255, 255, 0.8),
    inset 0 -2px 4px rgba(0, 0, 0, 0.1);
  z-index: 10;
}

.台灯底座::before {
  content: '';
  position: absolute;
  top: 4px;
  left: 50%;
  transform: translateX(-50%);
  width: 20px;
  height: 8px;
  background: linear-gradient(to bottom, #ddd 0%, #bbb 100%);
  border-radius: 4px;
}

/* 灯杆 - 细长圆柱 */
.台灯灯杆 {
  width: 10px;
  height: 160px;
  background: linear-gradient(to right, #e0e0e0 0%, #f5f5f5 30%, #ffffff 50%, #f5f5f5 70%, #e0e0e0 100%);
  position: absolute;
  bottom: 20px;
  left: 95px;
  border-radius: 5px;
  box-shadow: 
    0 2px 6px rgba(0, 0, 0, 0.2),
    inset 0 0 4px rgba(255, 255, 255, 0.5);
  z-index: 8;
}

/* 灯罩 - 锥形/梯形 */
.台灯灯罩 {
  width: 140px;
  height: 100px;
  position: absolute;
  bottom: 170px;
  left: 30px;
  z-index: 9;
  transition: all 0.3s ease;
}

.台灯灯罩::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(to bottom, 
    #e8ddd4 0%, 
    #f0e6dc 30%,
    #f5ebe3 60%,
    #faf6f2 100%);
  clip-path: polygon(25% 0%, 75% 0%, 100% 100%, 0% 100%);
  border-radius: 4px 4px 0 0;
  box-shadow: 
    0 4px 12px rgba(0, 0, 0, 0.25),
    inset 0 2px 6px rgba(255, 255, 255, 0.6),
    inset 0 -2px 6px rgba(0, 0, 0, 0.05);
}

.灯罩开启::before {
  background: linear-gradient(to bottom, 
    #f0e6dc 0%, 
    #f5ebe3 30%,
    #faf6f2 60%,
    #fffefc 100%);
  box-shadow: 
    0 4px 12px rgba(0, 0, 0, 0.25),
    0 0 40px rgba(255, 248, 220, 0.6),
    inset 0 2px 6px rgba(255, 255, 255, 0.8),
    inset 0 -2px 6px rgba(0, 0, 0, 0.05);
}

/* 灯罩内阴影 */
.台灯灯罩::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 20px;
  background: linear-gradient(to bottom, transparent, rgba(0,0,0,0.1));
  clip-path: polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%);
}

/* 笑脸容器 */
.笑脸容器 {
  position: absolute;
  top: 35px;
  left: 50%;
  transform: translateX(-50%);
  width: 60px;
  height: 40px;
  z-index: 10;
}

/* 眼睛 */
.眼睛 {
  position: absolute;
  width: 10px;
  height: 10px;
  background: #5a4a3a;
  border-radius: 50%;
  top: 5px;
}

.眼睛::after {
  content: '';
  position: absolute;
  width: 3px;
  height: 3px;
  background: white;
  border-radius: 50%;
  top: 2px;
  right: 2px;
}

.左眼 {
  left: 10px;
}

.右眼 {
  right: 10px;
}

/* 嘴巴 */
.嘴巴 {
  position: absolute;
  bottom: 8px;
  left: 50%;
  transform: translateX(-50%);
  width: 20px;
  height: 10px;
  background: #5a4a3a;
  border-radius: 0 0 20px 20px;
}

.嘴巴::after {
  content: '';
  position: absolute;
  bottom: 2px;
  left: 50%;
  transform: translateX(-50%);
  width: 8px;
  height: 4px;
  background: #ff6b6b;
  border-radius: 0 0 8px 8px;
}

/* 拉绳 */
.拉绳容器 {
  position: absolute;
  right: 15px;
  top: 60px;
  z-index: 11;
}

.拉绳 {
  width: 2px;
  height: 50px;
  background: linear-gradient(to right, #ccc, #eee, #ccc);
  margin: 0 auto;
  transition: height 0.1s ease;
}

.拉绳珠子 {
  width: 12px;
  height: 16px;
  background: linear-gradient(to bottom, #e8ddd4, #d4c4b8);
  border-radius: 6px;
  margin: 0 auto;
  cursor: pointer;
  box-shadow: 0 2px 4px rgba(0,0,0,0.2);
  transition: transform 0.1s ease, box-shadow 0.2s ease;
}

.拉绳珠子:hover {
  transform: scale(1.1);
}

.拉绳珠子:active {
  transform: translateY(5px);
}

.拉绳珠子激活 {
  cursor: grabbing;
  transform: scale(1.1) !important;
  box-shadow: 0 4px 8px rgba(0,0,0,0.3);
}

/* 灯泡 */
.台灯灯泡 {
  width: 30px;
  height: 30px;
  background: #e0e0e0;
  border-radius: 50%;
  position: absolute;
  bottom: 145px;
  left: 85px;
  transition: all 0.3s ease;
  z-index: 7;
  box-shadow: inset 0 2px 6px rgba(0,0,0,0.1);
}

.灯泡开启 {
  background: radial-gradient(circle at 30% 30%, #fffef0 0%, #fff8dc 40%, #ffe4b5 100%);
  box-shadow: 
    0 0 30px rgba(255, 248, 220, 0.9),
    0 0 60px rgba(255, 248, 220, 0.6),
    0 0 90px rgba(255, 248, 220, 0.3);
  animation: 灯泡闪烁 3s infinite alternate;
}

@keyframes 灯泡闪烁 {
  0% {
    box-shadow: 
      0 0 30px rgba(255, 248, 220, 0.9),
      0 0 60px rgba(255, 248, 220, 0.6),
      0 0 90px rgba(255, 248, 220, 0.3);
  }
  100% {
    box-shadow: 
      0 0 40px rgba(255, 248, 220, 1),
      0 0 80px rgba(255, 248, 220, 0.8),
      0 0 120px rgba(255, 248, 220, 0.5);
  }
}

/* 登录表单动画 */
.登录表单隐藏 {
  opacity: 0;
  transform: scale(0.9);
  transition: all 0.5s ease;
  pointer-events: none;
}

/* 自定义输入框样式 */
:deep(.custom-input .el-input__wrapper) {
  background-color: #374151 !important;
  border-color: #4b5563 !important;
  box-shadow: none !important;
}

:deep(.custom-input .el-input__inner) {
  color: white !important;
  height: 48px !important;
  font-size: 16px !important;
}

:deep(.custom-input .el-input__prefix-inner) {
  color: #9ca3af !important;
}

:deep(.custom-input .el-input__suffix-inner) {
  color: #9ca3af !important;
}

:deep(.el-form-item__label) {
  color: #e5e7eb !important;
  font-size: 14px !important;
  font-weight: 500 !important;
}

:deep(.el-form-item.is-error .el-input__wrapper) {
  border-color: #ef4444 !important;
}

:deep(.el-form-item__error) {
  color: #ef4444 !important;
  font-size: 12px !important;
}

:deep(.el-checkbox__label) {
  color: #e5e7eb !important;
}

:deep(.el-checkbox__input.is-checked .el-checkbox__inner) {
  background-color: #ffc107 !important;
  border-color: #ffc107 !important;
}

:deep(.el-checkbox__input.is-checked .el-checkbox__inner::after) {
  border-color: #111827 !important;
}

:deep(.el-link) {
  color: #ffc107 !important;
}

:deep(.el-link:hover) {
  color: #fbbf24 !important;
}

:deep(.el-button--primary) {
  height: 48px !important;
  font-size: 16px !important;
  font-weight: 600 !important;
}

/* 响应式调整 */
@media (max-width: 768px) {
  .台灯容器 {
    width: 160px;
    height: 260px;
  }
  
  .灯光光锥 {
    bottom: 48px;
  }
  
  .光锥开启 {
    width: 220px;
    height: 320px;
  }
  
  /* 底座 */
  .台灯底座 {
    width: 80px;
    height: 20px;
    left: 40px;
  }
  
  /* 灯杆 */
  .台灯灯杆 {
    width: 8px;
    height: 130px;
    bottom: 16px;
    left: 76px;
  }
  
  /* 灯罩 */
  .台灯灯罩 {
    width: 112px;
    height: 80px;
    bottom: 136px;
    left: 24px;
  }
  
  .笑脸容器 {
    top: 28px;
    width: 48px;
    height: 32px;
  }
  
  .眼睛 {
    width: 8px;
    height: 8px;
  }
  
  .左眼 {
    left: 8px;
  }
  
  .右眼 {
    right: 8px;
  }
  
  .嘴巴 {
    width: 16px;
    height: 8px;
  }
  
  .拉绳容器 {
    right: 12px;
    top: 48px;
  }
  
  .拉绳 {
    height: 40px;
  }
  
  .拉绳珠子 {
    width: 10px;
    height: 13px;
  }
  
  /* 灯泡 */
  .台灯灯泡 {
    width: 24px;
    height: 24px;
    bottom: 116px;
    left: 68px;
  }
}

@media (max-width: 480px) {
  .台灯容器 {
    width: 120px;
    height: 200px;
  }
  
  .灯光光锥 {
    bottom: 36px;
  }
  
  .光锥开启 {
    width: 160px;
    height: 240px;
  }
  
  /* 底座 */
  .台灯底座 {
    width: 60px;
    height: 15px;
    left: 30px;
  }
  
  /* 灯杆 */
  .台灯灯杆 {
    width: 6px;
    height: 100px;
    bottom: 12px;
    left: 57px;
  }
  
  /* 灯罩 */
  .台灯灯罩 {
    width: 84px;
    height: 60px;
    bottom: 105px;
    left: 18px;
  }
  
  .笑脸容器 {
    top: 20px;
    width: 36px;
    height: 24px;
  }
  
  .眼睛 {
    width: 6px;
    height: 6px;
    top: 3px;
  }
  
  .眼睛::after {
    width: 2px;
    height: 2px;
    top: 1px;
    right: 1px;
  }
  
  .左眼 {
    left: 6px;
  }
  
  .右眼 {
    right: 6px;
  }
  
  .嘴巴 {
    width: 12px;
    height: 6px;
    bottom: 5px;
  }
  
  .嘴巴::after {
    width: 5px;
    height: 2px;
    bottom: 1px;
  }
  
  .拉绳容器 {
    right: 8px;
    top: 36px;
  }
  
  .拉绳 {
    height: 30px;
  }
  
  .拉绳珠子 {
    width: 8px;
    height: 10px;
  }
  
  /* 灯泡 */
  .台灯灯泡 {
    width: 18px;
    height: 18px;
    bottom: 90px;
    left: 51px;
  }
}
</style>
