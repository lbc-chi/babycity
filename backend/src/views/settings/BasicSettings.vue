<template>
  <div class="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 py-8 px-4">
    <div class="max-w-4xl mx-auto">
      <!-- 面包屑导航 -->
      <el-breadcrumb separator="/" class="mb-6">
        <el-breadcrumb-item :to="{ path: '/main/dashboard' }">首页</el-breadcrumb-item>
        <el-breadcrumb-item :to="{ path: '/main/settings' }">系统设置</el-breadcrumb-item>
        <el-breadcrumb-item>基本设置</el-breadcrumb-item>
      </el-breadcrumb>

      <!-- 页面标题 -->
      <div class="mb-8 text-center">
        <h1 class="text-3xl font-bold text-gray-900 mb-2">基本设置</h1>
        <p class="text-gray-600">管理系统的基本配置信息</p>
      </div>

      <!-- 系统信息设置 -->
      <el-card class="mb-8 overflow-hidden border-0 shadow-lg transition-all duration-300 hover:shadow-xl">
        <template #header>
          <div class="flex items-center justify-between">
            <div class="flex items-center">
              <el-icon :size="20" class="mr-2 text-blue-600"><Monitor /></el-icon>
              <span class="text-lg font-semibold text-gray-900">系统信息设置</span>
            </div>
          </div>
        </template>
        
        <div class="p-6">
          <el-form :model="systemSettings" class="space-y-6">
            <!-- 系统名称 -->
            <el-form-item label="系统名称" class="mb-6">
              <el-input v-model="systemSettings.systemName" placeholder="请输入系统名称" size="large" />
            </el-form-item>
            
            <!-- 系统Logo -->
            <el-form-item label="系统Logo" class="mb-6">
              <div class="flex items-center space-x-4">
                <el-upload
                  class="avatar-uploader"
                  action="/api/products/upload"
                  name="file"
                  :show-file-list="false"
                  :on-success="handleLogoUpload"
                  :before-upload="beforeLogoUpload"
                  :headers="getUploadHeaders()"
                >
                  <div class="w-24 h-24 rounded-lg border-2 border-dashed border-gray-300 flex items-center justify-center hover:border-blue-500 transition-colors duration-300">
                    <img v-if="systemSettings.logo" :src="systemSettings.logo" alt="系统Logo" class="w-full h-full object-contain" />
                    <div v-else class="flex flex-col items-center">
                      <el-icon :size="32" class="text-gray-400"><Picture /></el-icon>
                      <span class="text-gray-500 mt-2 text-sm">上传Logo</span>
                    </div>
                  </div>
                </el-upload>
                <div class="flex-1">
                  <p class="text-sm text-gray-500">建议尺寸：200x80px</p>
                  <p class="text-sm text-gray-500">支持格式：PNG、JPG、SVG</p>
                </div>
              </div>
            </el-form-item>
            
            <!-- 系统描述 -->
            <el-form-item label="系统描述" class="mb-6">
              <el-input
                v-model="systemSettings.systemDescription"
                type="textarea"
                :rows="3"
                placeholder="请输入系统描述"
                size="large"
              />
            </el-form-item>
          </el-form>
        </div>
      </el-card>

      <!-- 语言和时区设置 -->
      <el-card class="mb-8 overflow-hidden border-0 shadow-lg transition-all duration-300 hover:shadow-xl">
        <template #header>
          <div class="flex items-center justify-between">
            <div class="flex items-center">
              <el-icon :size="20" class="mr-2 text-blue-600"><Reading /></el-icon>
              <span class="text-lg font-semibold text-gray-900">语言和时区设置</span>
            </div>
          </div>
        </template>
        
        <div class="p-6">
          <el-form :model="languageSettings" class="space-y-6">
            <!-- 系统语言 -->
            <el-form-item label="系统语言" class="mb-6">
              <el-select v-model="languageSettings.language" class="w-full" size="large" placeholder="选择系统语言">
                <el-option label="简体中文" value="zh-CN" />
                <el-option label="English" value="en-US" />
              </el-select>
            </el-form-item>
            
            <!-- 时区设置 -->
            <el-form-item label="时区设置" class="mb-6">
              <el-select v-model="languageSettings.timezone" class="w-full" size="large" placeholder="选择时区">
                <el-option label="UTC+8 (中国标准时间)" value="Asia/Shanghai" />
                <el-option label="UTC+0 (格林威治标准时间)" value="UTC" />
                <el-option label="UTC-5 (美国东部时间)" value="America/New_York" />
                <el-option label="UTC+9 (日本标准时间)" value="Asia/Tokyo" />
              </el-select>
            </el-form-item>
            
            <!-- 日期格式 -->
            <el-form-item label="日期格式" class="mb-6">
              <el-select v-model="languageSettings.dateFormat" class="w-full" size="large" placeholder="选择日期格式">
                <el-option label="YYYY-MM-DD" value="YYYY-MM-DD" />
                <el-option label="DD/MM/YYYY" value="DD/MM/YYYY" />
                <el-option label="MM/DD/YYYY" value="MM/DD/YYYY" />
              </el-select>
            </el-form-item>
            
            <!-- 时间格式 -->
            <el-form-item label="时间格式" class="mb-6">
              <el-select v-model="languageSettings.timeFormat" class="w-full" size="large" placeholder="选择时间格式">
                <el-option label="24小时制 (HH:MM:SS)" value="24h" />
                <el-option label="12小时制 (hh:MM:SS AM/PM)" value="12h" />
              </el-select>
            </el-form-item>
          </el-form>
        </div>
      </el-card>



      <!-- 保存按钮 -->
      <div class="flex space-x-4 justify-center mt-8">
        <el-button type="primary" size="large" @click="saveSettings" class="w-48 transition-all duration-300 hover:shadow-lg">
          <el-icon class="mr-2"><Check /></el-icon>
          保存设置
        </el-button>
        <el-button size="large" @click="resetSettings" class="w-48 transition-all duration-300 hover:shadow-lg">
          <el-icon class="mr-2"><Refresh /></el-icon>
          恢复默认
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { Monitor, Reading, Picture, Check, Refresh } from '@element-plus/icons-vue'
import { ElMessage } from 'element-plus'
import { getUploadHeaders } from '@/utils/auth'

// 系统信息设置
const systemSettings = reactive({
  systemName: 'BabyCity 母婴管理系统',
  logo: '',
  systemDescription: '专业的母婴电商后台管理系统'
})

// 语言和时区设置
const languageSettings = reactive({
  language: 'zh-CN',
  timezone: 'Asia/Shanghai',
  dateFormat: 'YYYY-MM-DD',
  timeFormat: '24h'
})

// 加载设置
const loadSettings = () => {
  try {
    // 加载系统设置
    const systemSettingsStr = localStorage.getItem('systemSettings')
    if (systemSettingsStr) {
      const savedSettings = JSON.parse(systemSettingsStr)
      Object.assign(systemSettings, savedSettings)
    }

    // 加载语言设置
    const languageSettingsStr = localStorage.getItem('languageSettings')
    if (languageSettingsStr) {
      const savedSettings = JSON.parse(languageSettingsStr)
      Object.assign(languageSettings, savedSettings)
    }
  } catch (error) {
    console.error('加载设置失败:', error)
  }
}

// 保存设置
const saveSettings = () => {
  try {
    // 保存系统设置
    localStorage.setItem('systemSettings', JSON.stringify(systemSettings))
    
    // 保存语言设置
    localStorage.setItem('languageSettings', JSON.stringify(languageSettings))
    
    ElMessage.success('设置保存成功')
    
    // 触发设置更新事件
    window.dispatchEvent(new Event('settingsUpdated'))
  } catch (error) {
    console.error('保存设置失败:', error)
    ElMessage.error('设置保存失败')
  }
}

// 恢复默认设置
const resetSettings = () => {
  // 重置系统设置
  Object.assign(systemSettings, {
    systemName: 'BabyCity 母婴管理系统',
    logo: '',
    systemDescription: '专业的母婴电商后台管理系统'
  })
  
  // 重置语言设置
  Object.assign(languageSettings, {
    language: 'zh-CN',
    timezone: 'Asia/Shanghai',
    dateFormat: 'YYYY-MM-DD',
    timeFormat: '24h'
  })
  
  saveSettings()
  ElMessage.success('已恢复默认设置')
}

// Logo上传前验证
const beforeLogoUpload = (file) => {
  const isImage = file.type.startsWith('image/')
  const isLt2M = file.size / 1024 / 1024 < 2
  
  if (!isImage) {
    ElMessage.error('只能上传图片文件!')
    return false
  }
  if (!isLt2M) {
    ElMessage.error('图片大小不能超过 2MB!')
    return false
  }
  return true
}

// Logo上传成功处理
const handleLogoUpload = (response, file, fileList) => {
  if (response && response.code === 200) {
    if (response.data && response.data.url) {
      let imageUrl = response.data.url
      if (imageUrl.startsWith('/api')) {
        imageUrl = imageUrl.substring(4)
      }
      systemSettings.logo = imageUrl
      ElMessage.success('Logo上传成功')
    } else if (response.url) {
      let imageUrl = response.url
      if (imageUrl.startsWith('/api')) {
        imageUrl = imageUrl.substring(4)
      }
      systemSettings.logo = imageUrl
      ElMessage.success('Logo上传成功')
    } else {
      ElMessage.error('Logo上传失败：返回数据格式错误')
    }
  } else {
    ElMessage.error('Logo上传失败：' + (response?.message || '未知错误'))
  }
}



// 组件挂载时加载设置
onMounted(() => {
  loadSettings()
})
</script>

<style scoped>
/* 自定义样式 */

/* 卡片悬停效果 */
.shadow-lg:hover {
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
  transition: box-shadow 0.3s ease;
}

/* 表单样式 */
.space-y-6 :deep(.el-form-item) {
  margin-bottom: 1.5rem;
}

/* 按钮样式 */
:deep(.el-button) {
  transition: all 0.3s ease;
}

:deep(.el-button:hover) {
  transform: translateY(-1px);
}

/* 上传组件样式 */
:deep(.el-upload) {
  transition: all 0.3s ease;
}

:deep(.el-upload:hover) {
  transform: translateY(-1px);
}

/* 选择器样式 */
:deep(.el-select) {
  transition: all 0.3s ease;
}

:deep(.el-select:hover) {
  box-shadow: 0 0 0 2px rgba(99, 102, 241, 0.1);
}

/* 单选按钮样式 */
:deep(.el-radio-button) {
  transition: all 0.3s ease;
}

:deep(.el-radio-button:hover) {
  transform: translateY(-1px);
}

/* 响应式调整 */
@media (max-width: 768px) {
  .flex-wrap {
    justify-content: center;
  }
}
</style>