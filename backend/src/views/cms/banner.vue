<template>
  <div class="container">
    <!-- 页面标题 -->
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold text-gray-800">🖼️ 首页轮播图管理</h1>
        <p class="text-sm text-gray-500 mt-1">管理用户首次进入时看到的顶部轮播展示内容</p>
      </div>
      <el-button type="primary" @click="openCreate">
        <el-icon><Plus /></el-icon>
        新增轮播图
      </el-button>
    </div>

    <!-- 统计卡片 -->
    <div class="grid grid-cols-4 gap-4 mb-6">
      <el-card shadow="hover" class="stat-card">
        <div class="flex items-center">
          <div class="stat-icon bg-blue-100 text-blue-600">
            <el-icon :size="24"><Picture /></el-icon>
          </div>
          <div class="ml-4">
            <p class="text-2xl font-bold">{{ bannerList.length }}</p>
            <p class="text-xs text-gray-500">总数量</p>
          </div>
        </div>
      </el-card>
      
      <el-card shadow="hover" class="stat-card">
        <div class="flex items-center">
          <div class="stat-icon bg-green-100 text-green-600">
            <el-icon :size="24"><CircleCheck /></el-icon>
          </div>
          <div class="ml-4">
            <p class="text-2xl font-bold">{{ activeCount }}</p>
            <p class="text-xs text-gray-500">已启用</p>
          </div>
        </div>
      </el-card>
      
      <el-card shadow="hover" class="stat-card">
        <div class="flex items-center">
          <div class="stat-icon bg-orange-100 text-orange-600">
            <el-icon :size="24"><View /></el-icon>
          </div>
          <div class="ml-4">
            <p class="text-2xl font-bold">{{ totalClicks }}</p>
            <p class="text-xs text-gray-500">总点击量</p>
          </div>
        </div>
      </el-card>
      
      <el-card shadow="hover" class="stat-card">
        <div class="flex items-center">
          <div class="stat-icon bg-purple-100 text-purple-600">
            <el-icon :size="24"><Position /></el-icon>
          </div>
          <div class="ml-4">
            <p class="text-2xl font-bold">{{ position1Count }}</p>
            <p class="text-xs text-gray-500">首页轮播位</p>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 筛选工具栏 -->
    <el-card class="mb-4 filter-card">
      <el-form :inline="true" :model="filters" class="filter-form">
        <el-form-item label="位置">
          <el-select v-model="filters.position" placeholder="全部位置" clearable @change="loadBanners">
            <el-option label="首页轮播" :value="1" />
            <el-option label="分类页" :value="2" />
            <el-option label="活动页" :value="3" />
          </el-select>
        </el-form-item>
        
        <el-form-item label="状态">
          <el-select v-model="filters.isActive" placeholder="全部状态" clearable @change="loadBanners">
            <el-option label="已启用" :value="true" />
            <el-option label="已禁用" :value="false" />
          </el-select>
        </el-form-item>
        
        <el-form-item>
          <el-button type="primary" @click="loadBanners">
            <el-icon><Search /></el-icon>
            查询
          </el-button>
          <el-button @click="resetFilters">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- Banner列表 - 支持拖拽排序 -->
    <el-card v-loading="loading">
      <template #header>
        <div class="flex items-center justify-between">
          <span>轮播图列表（{{ bannerList.length }}条）</span>
          <el-switch
            v-model="dragEnabled"
            active-text="拖拽排序"
            inactive-text="普通模式"
            @change="toggleDragMode"
          />
        </div>
      </template>

      <!-- 空状态 -->
      <el-empty 
        v-if="!loading && bannerList.length === 0"
        description="暂无轮播图数据"
        :image-size="200"
      >
        <el-button type="primary" @click="openCreate">立即添加</el-button>
      </el-empty>

      <!-- 拖拽排序列表 -->
      <div v-if="bannerList.length > 0" class="banner-list">
        <draggable
          v-model="bannerList"
          item-key="id"
          handle=".drag-handle"
          :disabled="!dragEnabled"
          animation="300"
          ghost-class="ghost"
          chosen-class="chosen"
          @end="onDragEnd"
        >
          <template #item="{ element: banner, index }">
            <div class="banner-item" :class="{ 'is-dragging': dragEnabled }">
              <!-- 拖拽手柄 -->
              <div v-if="dragEnabled" class="drag-handle cursor-move mr-3">
                <el-icon :size="20" class="text-gray-400"><Rank /></el-icon>
              </div>

              <!-- 序号 -->
              <div class="banner-index w-8 text-center font-medium text-gray-500">
                {{ index + 1 }}
              </div>

              <!-- 图片预览 -->
              <div class="banner-image-wrapper">
                <el-image
                  :src="getImageUrl(banner.imageUrl)"
                  fit="cover"
                  class="banner-image"
                  :preview-src-list="[getImageUrl(banner.imageUrl)]"
                  :hide-on-click-modal="true"
                  preview-teleported
                >
                  <template #error>
                    <div class="image-error">
                      <el-icon :size="32"><PictureFilled /></el-icon>
                    </div>
                  </template>
                </el-image>
                
                <!-- 位置标签 -->
                <el-tag 
                  size="small" 
                  :type="getPositionTagType(banner.position)"
                  class="position-tag"
                >
                  {{ getPositionName(banner.position) }}
                </el-tag>
              </div>

              <!-- 信息区域 -->
              <div class="banner-info flex-1 ml-4">
                <h3 class="font-semibold text-base mb-1 line-clamp-1">{{ banner.title }}</h3>
                <p class="text-sm text-gray-500 mb-2 line-clamp-2">{{ banner.description || '无描述' }}</p>
                
                <div class="flex items-center gap-4 text-xs text-gray-400">
                  <span class="flex items-center">
                    <el-icon><Link /></el-icon>
                    {{ getLinkTypeName(banner.linkType) }}: {{ truncateText(banner.linkValue, 30) }}
                  </span>
                  
                  <span class="flex items-center">
                    <el-icon><View /></el-icon>
                    点击: {{ banner.clickCount || 0 }}次
                  </span>
                  
                  <span v-if="banner.startTime && banner.endTime" class="flex items-center">
                    <el-icon><Timer /></el-icon>
                    {{ formatDate(banner.startTime) }} ~ {{ formatDate(banner.endTime) }}
                  </span>
                </div>
              </div>

              <!-- 排序值 -->
              <div class="sort-value mx-4">
                <el-tag size="small" type="info">排序: {{ banner.sortOrder }}</el-tag>
              </div>

              <!-- 操作按钮 -->
              <div class="banner-actions flex flex-col gap-2">
                <el-switch
                  v-model="banner.isActive"
                  active-text="启"
                  inactive-text="禁"
                  @change="(val) => toggleStatus(banner, val)"
                />
                
                <div class="action-buttons">
                  <el-button size="small" type="primary" link @click="openEdit(banner)">
                    <el-icon><Edit /></el-icon>
                    编辑
                  </el-button>
                  
                  <el-button size="small" type="danger" link @click="handleDelete(banner)">
                    <el-icon><Delete /></el-icon>
                    删除
                  </el-button>
                </div>
              </div>
            </div>
          </template>
        </draggable>
      </div>
    </el-card>

    <!-- 创建/编辑弹窗 -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑轮播图' : '新增轮播图'"
      width="720px"
      destroy-on-close
      @closed="resetForm"
    >
      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-width="100px"
        label-position="right"
      >
        <el-row :gutter="20">
          <el-col :span="16">
            <el-form-item label="标题" prop="title">
              <el-input 
                v-model="form.title" 
                placeholder="请输入轮播图标题（建议不超过20字）"
                maxlength="50"
                show-word-limit
              />
            </el-form-item>
            
            <el-form-item label="描述" prop="description">
              <el-input
                v-model="form.description"
                type="textarea"
                :rows="2"
                placeholder="请输入描述文字（可选）"
                maxlength="200"
                show-word-limit
              />
            </el-form-item>
            
            <el-form-item label="展示位置" prop="position">
              <el-select v-model="form.position" placeholder="选择位置" style="width: 100%">
                <el-option label="🏠 首页轮播" :value="1" />
                <el-option label="📂 分类页" :value="2" />
                <el-option label="🎉 活动页" :value="3" />
              </el-select>
            </el-form-item>
            
            <el-form-item label="跳转类型" prop="linkType">
              <el-select v-model="form.linkType" placeholder="选择跳转类型" style="width: 100%">
                <el-option label="📄 页面跳转" value="page" />
                <el-option label="📦 商品详情" value="product" />
                <el-option label="🎯 营销活动" value="activity" />
                <el-option label="📁 商品分类" value="category" />
                <el-option label="🔗 外部链接" value="external" />
              </el-select>
            </el-form-item>
            
            <el-form-item label="跳转地址" prop="linkValue">
              <el-input
                v-model="form.linkValue"
                :placeholder="getLinkValuePlaceholder(form.linkType)"
              >
                <template #prefix>
                  <el-icon><Link /></el-icon>
                </template>
              </el-input>
            </el-form-item>
            
            <el-form-item label="排序权重" prop="sortOrder">
              <el-input-number
                v-model="form.sortOrder"
                :min="0"
                :max="9999"
                :step="1"
                controls-position="right"
                style="width: 200px"
              />
              <span class="text-xs text-gray-500 ml-2">数字越小越靠前</span>
            </el-form-item>
            
            <el-form-item label="时间设置">
              <el-date-picker
                v-model="timeRange"
                type="datetimerange"
                range-separator="至"
                start-placeholder="开始时间"
                end-placeholder="结束时间"
                format="YYYY-MM-DD HH:mm:ss"
                value-format="YYYY-MM-DD HH:mm:ss"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
          
          <el-col :span="8">
            <el-form-item label="轮播图片" prop="imageUrl">
              <div class="upload-area">
                <el-upload
                  action="/api/products/upload"
                  list-type="picture-card"
                  :file-list="imageFileList"
                  :on-success="handleImageSuccess"
                  :before-upload="beforeUpload"
                  :on-remove="handleImageRemove"
                  :headers="getUploadHeaders()"
                  :limit="1"
                  :on-exceed="handleExceed"
                  accept="image/*"
                  class="banner-uploader"
                >
                  <div class="upload-content">
                    <el-icon :size="40" color="#409eff"><Plus /></el-icon>
                    <div class="mt-2 text-sm text-gray-500">上传图片</div>
                  </div>
                </el-upload>
                
                <div class="upload-tips mt-3 p-3 bg-blue-50 rounded text-xs text-blue-700 space-y-1">
                  <p>✅ 建议尺寸：750 x 360 px（宽高比约 2.08:1）</p>
                  <p>✅ 支持 JPG、PNG、WebP 格式</p>
                  <p>✅ 文件大小不超过 5MB</p>
                  <p>⚠️ 图片会自动压缩优化</p>
                </div>
                
                <!-- 图片预览 -->
                <div v-if="form.imageUrl && !imageFileList.length" class="preview-container mt-3">
                  <el-image
                    :src="getImageUrl(form.imageUrl)"
                    fit="cover"
                    class="preview-image"
                    :preview-src-list="[getImageUrl(form.imageUrl)]"
                  >
                    <template #error>
                      <div class="image-error small">
                        <el-icon><PictureFilled /></el-icon>
                      </div>
                    </template>
                  </el-image>
                  <el-button 
                    size="small" 
                    type="danger" 
                    link 
                    class="mt-2"
                    @click="removeExistingImage"
                  >
                    移除图片
                  </el-button>
                </div>
              </div>
            </el-form-item>
          </el-col>
        </el-row>
        
        <el-divider content-position="left">
          <span class="text-sm text-gray-500">高级选项</span>
        </el-divider>
        
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="状态">
              <el-radio-group v-model="form.isActive">
                <el-radio :value="true">立即启用</el-radio>
                <el-radio :value="false">保存为草稿</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
          
          <el-col :span="12">
            <el-form-item label="点击统计">
              <el-tag v-if="editId" type="info" size="small">
                当前点击量：{{ editClickCount || 0 }}
              </el-tag>
              <el-tag v-else type="success" size="small">新创建</el-tag>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>
      
      <template #footer>
        <div class="flex justify-end gap-3">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="saving" @click="handleSubmit">
            {{ isEdit ? '保存修改' : '创建轮播图' }}
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getUploadHeaders } from '@/utils/auth'
import { 
  Plus, Edit, Delete, Search, Picture, Link, View, Timer,
  CircleCheck, Position, Rank, PictureFilled,
  Warning, Check, Close
} from '@element-plus/icons-vue'
import draggable from 'vuedraggable'
import request from '@/utils/request'

// =============================================
// 状态管理
// =============================================

const loading = ref(false)
const saving = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)
const editId = ref(null)
const editClickCount = ref(0)
const dragEnabled = ref(false)

const bannerList = ref([])
const imageFileList = ref([])
const timeRange = ref(null)

const formRef = ref(null)

// 表单数据
const form = ref({
  title: '',
  description: '',
  imageUrl: '',
  linkType: 'page',
  linkValue: '',
  position: 1,
  sortOrder: 0,
  isActive: true,
  startTime: null,
  endTime: null
})

// 筛选条件
const filters = ref({
  position: '',
  isActive: ''
})

// 表单验证规则
const rules = {
  title: [
    { required: true, message: '请输入标题', trigger: 'blur' },
    { min: 2, max: 50, message: '标题长度在 2 到 50 个字符', trigger: 'blur' }
  ],
  imageUrl: [
    { required: true, message: '请上传轮播图', trigger: 'change' }
  ],
  position: [
    { required: true, message: '请选择展示位置', trigger: 'change' }
  ],
  linkType: [
    { required: true, message: '请选择跳转类型', trigger: 'change' }
  ]
}

// =============================================
// 计算属性
// =============================================

const activeCount = computed(() => {
  return bannerList.value.filter(item => item.isActive).length
})

const totalClicks = computed(() => {
  return bannerList.value.reduce((sum, item) => sum + (item.clickCount || 0), 0)
})

const position1Count = computed(() => {
  return bannerList.value.filter(item => item.position === 1).length
})

// =============================================
// 方法实现
// =============================================

/** 加载Banner列表 */
const loadBanners = async () => {
  loading.value = true
  try {
    const params = {}
    if (filters.value.position) params.position = filters.value.position
    if (filters.value.isActive !== '') params.isActive = filters.value.isActive

    const res = await request.get('/cms/banners', { params })

    if (res.code === 200) {
      bannerList.value = res.data?.list || res.data || []
    } else {
      ElMessage.error(res.message || '获取列表失败')
    }
  } catch (error) {
    console.error('加载Banner失败:', error)
    ElMessage.error('网络错误，请稍后重试')
  } finally {
    loading.value = false
  }
}

/** 打开创建弹窗 */
const openCreate = () => {
  isEdit.value = false
  editId.value = null
  editClickCount.value = 0
  resetForm()
  dialogVisible.value = true
}

/** 打开编辑弹窗 */
const openEdit = (banner) => {
  isEdit.value = true
  editId.value = banner.id
  editClickCount.value = banner.clickCount || 0
  
  // 填充表单
  form.value = {
    title: banner.title || '',
    description: banner.description || '',
    imageUrl: banner.imageUrl || '',
    linkType: banner.linkType || 'page',
    linkValue: banner.linkValue || '',
    position: banner.position || 1,
    sortOrder: banner.sortOrder || 0,
    isActive: banner.isActive !== false,
    startTime: banner.startTime || null,
    endTime: banner.endTime || null
  }
  
  // 时间范围
  if (banner.startTime && banner.endTime) {
    timeRange.value = [banner.startTime, banner.endTime]
  } else {
    timeRange.value = null
  }
  
  // 已有图片显示
  imageFileList.value = []
  
  dialogVisible.value = true
}

/** 重置表单 */
const resetForm = () => {
  form.value = {
    title: '',
    description: '',
    imageUrl: '',
    linkType: 'page',
    linkValue: '',
    position: 1,
    sortOrder: 0,
    isActive: true,
    startTime: null,
    endTime: null
  }
  timeRange.value = null
  imageFileList.value = []
  if (formRef.value) {
    formRef.value.resetFields()
  }
}

/** 提交表单 */
const handleSubmit = async () => {
  try {
    const valid = await formRef.value.validate()
    if (!valid) return
    
    saving.value = true
    
    // 处理时间范围
    let startTime = null
    let endTime = null
    if (timeRange.value && timeRange.value[0] && timeRange.value[1]) {
      startTime = timeRange.value[0]
      endTime = timeRange.value[1]
    }
    
    const submitData = {
      ...form.value,
      startTime,
      endTime
    }
    
    let res
    if (isEdit.value) {
      res = await request.put(`/cms/admin/banners/${editId.value}`, submitData)
    } else {
      res = await request.post('/cms/admin/banners', submitData)
    }
    
    if (res.code === 200) {
      ElMessage.success(isEdit.value ? '更新成功！' : '创建成功！')
      dialogVisible.value = false
      loadBanners() // 刷新列表
    } else {
      ElMessage.error(res.message || '操作失败')
    }
  } catch (error) {
    console.error('提交失败:', error)
    ElMessage.error('网络错误，请检查后重试')
  } finally {
    saving.value = false
  }
}

/** 删除Banner */
const handleDelete = async (banner) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除轮播图"${banner.title}"吗？`,
      '确认删除',
      {
        confirmButtonText: '确定删除',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    
    const res = await request.delete(`/cms/admin/banners/${banner.id}`)
    
    if (res.code === 200) {
      ElMessage.success('删除成功')
      loadBanners()
    } else {
      ElMessage.error(res.message || '删除失败')
    }
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除失败:', error)
      ElMessage.error('删除失败，请重试')
    }
  }
}

/** 切换启用/禁用状态 */
const toggleStatus = async (banner, newStatus) => {
  try {
    const res = await request.put(`/cms/admin/banners/${banner.id}`, {
      ...banner,
      isActive: newStatus
    })
    
    if (res.code === 200) {
      ElMessage.success(newStatus ? '已启用' : '已禁用')
    } else {
      // 回滚状态
      banner.isActive = !newStatus
      ElMessage.error(res.message || '操作失败')
    }
  } catch (error) {
    // 回滚状态
    banner.isActive = !newStatus
    console.error('切换状态失败:', error)
    ElMessage.error('操作失败，请重试')
  }
}

/** 拖拽排序结束 */
const onDragEnd = async () => {
  try {
    // 更新所有排序值
    const updateData = bannerList.value.map((item, index) => ({
      id: item.id,
      sortOrder: index * 10
    }))
    
    // 批量更新排序
    for (const data of updateData) {
      await request.put(`/cms/admin/banners/${data.id}`, {
        ...bannerList.value.find(b => b.id === data.id),
        sortOrder: data.sortOrder
      })
    }
    
    ElMessage.success('排序已保存')
  } catch (error) {
    console.error('保存排序失败:', error)
    ElMessage.error('保存排序失败，请重试')
    loadBanners() // 重新加载以恢复原始顺序
  }
}

/** 切换拖拽模式 */
const toggleDragMode = (enabled) => {
  dragEnabled.value = enabled
  if (enabled) {
    ElMessage.info('拖拽模式已开启，可拖动调整顺序')
  }
}

// =============================================
// 图片处理方法
// =============================================

/** 图片上传成功回调 */
const handleImageSuccess = (response, file) => {
  if (response.code === 200) {
    form.value.imageUrl = response.data.url || `/uploads/${file.name}`
    ElMessage.success('图片上传成功')
  } else {
    ElMessage.error(response.message || '图片上传失败')
  }
}

/** 上传前校验 */
const beforeUpload = (file) => {
  const isValidType = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'].includes(file.type)
  const isLt5M = file.size / 1024 / 1024 < 5
  
  if (!isValidType) {
    ElMessage.error('只能上传 JPG/PNG/WebP 格式图片!')
    return false
  }
  if (!isLt5M) {
    ElMessage.error('图片大小不能超过 5MB!')
    return false
  }
  return true
}

/** 移除上传的图片 */
const handleImageRemove = () => {
  form.value.imageUrl = ''
}

/** 移除已有图片 */
const removeExistingImage = () => {
  form.value.imageUrl = ''
}

/** 超出限制提示 */
const handleExceed = () => {
  ElMessage.warning('最多只能上传1张图片')
}

// =============================================
// 工具方法
// =============================================

/** 获取图片完整URL */
const getImageUrl = (url) => {
  if (!url) return ''
  if (url.startsWith('http')) return url
  return `http://localhost:3000${url}`
}

/** 获取位置名称 */
const getPositionName = (position) => {
  const map = { 1: '首页', 2: '分类页', 3: '活动页' }
  return map[position] || '未知'
}

/** 获取位置标签类型 */
const getPositionTagType = (position) => {
  const map = { 1: '', 2: 'warning', 3: 'success' }
  return map[position] || 'info'
}

/** 获取跳转类型名称 */
const getLinkTypeName = (type) => {
  const map = { page: '页面', product: '商品', activity: '活动', category: '分类', external: '外部' }
  return map[type] || type
}

/** 获取链接输入框占位符 */
const getLinkValuePlaceholder = (type) => {
  const map = {
    page: '/pages/...',
    product: '商品ID',
    activity: '/pages/activity/...',
    category: '分类ID',
    external: 'https://...'
  }
  return map[type] || '请输入...'
}

/** 截断文本 */
const truncateText = (text, length) => {
  if (!text) return ''
  return text.length > length ? text.substring(0, length) + '...' : text
}

/** 格式化日期 */
const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return `${date.getMonth() + 1}/${date.getDate()}`
}

/** 重置筛选条件 */
const resetFilters = () => {
  filters.value = {
    position: '',
    isActive: ''
  }
  loadBanners()
}

// =============================================
// 生命周期
// =============================================

onMounted(() => {
  loadBanners()
})
</script>

<style scoped>
/* 统计卡片样式 */
.stat-card {
  transition: all 0.3s ease;
}
.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}
.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

/* 筛选表单 */
.filter-card {
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
}
.filter-form .el-form-item {
  margin-bottom: 0;
}

/* Banner列表项 */
.banner-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.banner-item {
  display: flex;
  align-items: center;
  padding: 16px;
  border: 1px solid #e4e7ed;
  border-radius: 10px;
  background: white;
  transition: all 0.3s ease;
}
.banner-item:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
  border-color: #409eff;
}
.banner-item.is-dragging {
  opacity: 0.7;
  border: 2px dashed #409eff;
  background: #f0f7ff;
}

/* 图片预览区 */
.banner-image-wrapper {
  position: relative;
  width: 160px;
  height: 80px;
  flex-shrink: 0;
}
.banner-image {
  width: 100%;
  height: 100%;
  border-radius: 8px;
  overflow: hidden;
}
.position-tag {
  position: absolute;
  top: 4px;
  left: 4px;
  z-index: 1;
}
.image-error {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f7fa;
  color: #c0c4cc;
}

/* 信息区 */
.banner-info {
  min-width: 0;
}
.line-clamp-1 {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.line-clamp-2 {
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}

/* 操作按钮 */
.action-buttons {
  display: flex;
  gap: 4px;
}

/* 上传区域 */
.upload-area {
  width: 100%;
}
.banner-uploader {
  width: 100%;
}
.banner-uploader :deep(.el-upload--picture-card) {
  width: 100%;
  height: 180px;
  border: 2px dashed #dcdfe6;
  border-radius: 8px;
}
.upload-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  color: #8c939d;
}
.preview-container {
  position: relative;
}
.preview-image {
  width: 100%;
  height: 150px;
  border-radius: 8px;
  border: 1px solid #e4e7ed;
}
.image-error.small {
  width: 60px;
  height: 60px;
  font-size: 24px;
}

/* 拖拽相关样式 */
.ghost {
  opacity: 0.5;
  background: #f0f7ff;
  border: 2px dashed #409eff;
}
.chosen {
  transform: scale(1.02);
  box-shadow: 0 8px 24px rgba(64, 158, 255, 0.25);
}

/* 响应式布局 */
@media (max-width: 1200px) {
  .banner-item {
    flex-wrap: wrap;
  }
  .banner-image-wrapper {
    width: 140px;
    height: 70px;
  }
  .banner-info {
    margin-left: 12px;
    margin-top: 8px;
    width: calc(100% - 170px);
  }
}
</style>
