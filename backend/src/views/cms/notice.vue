<template>
  <div class="container">
    <!-- 页面标题 -->
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold text-gray-800">📢 公告通知管理</h1>
        <p class="text-sm text-gray-500 mt-1">发布系统公告、活动通知、重要提醒等</p>
      </div>
      <el-button type="primary" @click="openCreate">
        <el-icon><Plus /></el-icon>
        发布新公告
      </el-button>
    </div>

    <!-- 统计卡片 -->
    <div class="grid grid-cols-4 gap-4 mb-6">
      <el-card shadow="hover" class="stat-card">
        <div class="flex items-center">
          <div class="stat-icon bg-blue-100 text-blue-600"><el-icon :size="24"><Bell /></el-icon></div>
          <div class="ml-4">
            <p class="text-2xl font-bold">{{ noticeList.length }}</p>
            <p class="text-xs text-gray-500">总公告数</p>
          </div>
        </div>
      </el-card>

      <el-card shadow="hover" class="stat-card">
        <div class="flex items-center">
          <div class="stat-icon bg-red-100 text-red-600"><el-icon :size="24"><WarningFilled /></el-icon></div>
          <div class="ml-4">
            <p class="text-2xl font-bold">{{ importantCount }}</p>
            <p class="text-xs text-gray-500">重要公告</p>
          </div>
        </div>
      </el-card>

      <el-card shadow="hover" class="stat-card">
        <div class="flex items-center">
          <div class="stat-icon bg-green-100 text-green-600"><el-icon :size="24"><CircleCheck /></el-icon></div>
          <div class="ml-4">
            <p class="text-2xl font-bold">{{ activeCount }}</p>
            <p class="text-xs text-gray-500">已发布</p>
          </div>
        </div>
      </el-card>

      <el-card shadow="hover" class="stat-card">
        <div class="flex items-center">
          <div class="stat-icon bg-orange-100 text-orange-600"><el-icon :size="24"><Top /></el-icon></div>
          <div class="ml-4">
            <p class="text-2xl font-bold">{{ totalReads }}</p>
            <p class="text-xs text-gray-500">总阅读量</p>
          </div>
        </div>
      </el-card>
    </div>

    <!-- 筛选 -->
    <el-card class="mb-4 filter-card">
      <el-form :inline="true" :model="filters">
        <el-form-item label="类型">
          <el-select v-model="filters.type" placeholder="全部" clearable @change="loadNotices">
            <el-option label="🔴 重要公告" value="important" />
            <el-option label="🆕 新功能" value="new" />
            <el-option label="🎁 优惠活动" value="benefit" />
            <el-option label="🎉 营销活动" value="activity" />
            <el-option label="⚙️ 系统通知" value="system" />
          </el-select>
        </el-form-item>
        
        <el-form-item label="状态">
          <el-select v-model="filters.isActive" placeholder="全部" clearable @change="loadNotices">
            <el-option label="已发布" :value="true" />
            <el-option label="草稿" :value="false" />
          </el-select>
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="loadNotices"><el-icon><Search /></el-icon> 查询</el-button>
          <el-button @click="resetFilters">重置</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 列表 -->
    <el-card v-loading="loading">
      <template #header>
        <span>公告列表（{{ noticeList.length }}条）</span>
      </template>

      <el-empty v-if="!loading && noticeList.length === 0" description="暂无公告">
        <el-button type="primary" @click="openCreate">立即发布</el-button>
      </el-empty>

      <el-table v-if="noticeList.length > 0" :data="noticeList" stripe style="width: 100%">
        <el-table-column prop="title" label="标题" min-width="200">
          <template #default="{ row }">
            <div class="flex items-center">
              <el-tag 
                size="small" 
                :type="getTypeTagType(row.type)" 
                class="mr-2"
              >{{ getTypeName(row.type) }}</el-tag>
              <span>{{ row.title }}</span>
              <el-tag v-if="row.isTop" size="small" type="danger" class="ml-2">置顶</el-tag>
            </div>
          </template>
        </el-table-column>

        <el-table-column prop="content" label="内容摘要" min-width="250">
          <template #default="{ row }">
            <span class="line-clamp-2 text-gray-600">{{ row.content || '-' }}</span>
          </template>
        </el-table-column>

        <el-table-column prop="readCount" label="阅读量" width="100" align="center">
          <template #default="{ row }">
            <span class="font-medium">{{ row.readCount || 0 }}</span>
          </template>
        </el-table-column>

        <el-table-column prop="isActive" label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-switch v-model="row.isActive" @change="(val) => toggleStatus(row, val)" />
          </template>
        </el-table-column>

        <el-table-column prop="createdAt" label="发布时间" width="180" align="center">
          <template #default="{ row }">
            {{ formatDate(row.createdAt) }}
          </template>
        </el-table-column>

        <el-table-column label="操作" width="200" align="center" fixed="right">
          <template #default="{ row }">
            <el-button size="small" type="primary" link @click="openEdit(row)">
              <el-icon><Edit /></el-icon> 编辑
            </el-button>
            <el-button size="small" type="danger" link @click="handleDelete(row)">
              <el-icon><Delete /></el-icon> 删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 弹窗 -->
    <el-dialog v-model="dialogVisible" :title="isEdit ? '编辑公告' : '发布公告'" width="650px" destroy-on-close @closed="resetForm">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="公告标题" prop="title">
          <el-input v-model="form.title" placeholder="请输入公告标题" maxlength="100" show-word-limit />
        </el-form-item>

        <el-form-item label="公告类型" prop="type">
          <el-select v-model="form.type" style="width: 100%">
            <el-option label="🔴 重要公告" value="important" />
            <el-option label="🆕 新功能上线" value="new" />
            <el-option label="🎁 优惠福利" value="benefit" />
            <el-option label="🎉 活动通知" value="activity" />
            <el-option label="⚙️ 系统维护" value="system" />
          </el-select>
        </el-form-item>

        <el-form-item label="公告内容" prop="content">
          <el-input
            v-model="form.content"
            type="textarea"
            :rows="5"
            placeholder="请输入公告详细内容"
            maxlength="1000"
            show-word-limit
          />
        </el-form-item>

        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="跳转链接">
              <el-input v-model="form.linkValue" placeholder="可选，点击公告跳转的地址" />
            </el-form-item>
          </el-col>
          
          <el-col :span="12">
            <el-form-item label="是否置顶">
              <el-switch v-model="form.isTop" active-text="置顶" inactive-text="普通" />
            </el-form-item>
          </el-col>
        </el-row>

        <el-row :gutter="16">
          <el-col :span="12">
            <el-form-item label="排序权重">
              <el-input-number v-model="form.sortOrder" :min="0" :max="9999" controls-position="right" style="width: 100%" />
            </el-form-item>
          </el-col>
          
          <el-col :span="12">
            <el-form-item label="发布状态">
              <el-radio-group v-model="form.isActive">
                <el-radio :value="true">立即发布</el-radio>
                <el-radio :value="false">保存草稿</el-radio>
              </el-radio-group>
            </el-form-item>
          </el-col>
        </el-row>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="handleSubmit">
          {{ isEdit ? '保存修改' : '发布公告' }}
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Edit, Delete, Search, Bell, WarningFilled, CircleCheck, Top } from '@element-plus/icons-vue'
import request from '@/utils/request'

const loading = ref(false)
const saving = ref(false)
const dialogVisible = ref(false)
const isEdit = ref(false)
const editId = ref(null)
const noticeList = ref([])
const formRef = ref(null)

const form = ref({
  title: '',
  content: '',
  type: 'important',
  linkValue: '',
  linkType: 'page',
  isTop: false,
  sortOrder: 0,
  isActive: true
})

const filters = ref({ type: '', isActive: '' })

const rules = {
  title: [{ required: true, message: '请输入标题', trigger: 'blur' }],
  type: [{ required: true, message: '请选择类型', trigger: 'change' }]
}

const importantCount = computed(() => noticeList.value.filter(n => n.type === 'important').length)
const activeCount = computed(() => noticeList.value.filter(n => n.isActive).length)
const totalReads = computed(() => noticeList.value.reduce((sum, n) => sum + (n.readCount || 0), 0))

const loadNotices = async () => {
  loading.value = true
  try {
    const res = await request.get('/cms/notices', { params: filters.value })
    if (res.code === 200) noticeList.value = res.data?.list || res.data || []
  } catch (error) {
    ElMessage.error('加载失败')
  } finally {
    loading.value = false
  }
}

const openCreate = () => { isEdit.value = false; editId.value = null; resetForm(); dialogVisible.value = true }
const openEdit = (notice) => { isEdit.value = true; editId.value = notice.id; form.value = { ...notice }; dialogVisible.value = true }

const resetForm = () => {
  form.value = { title: '', content: '', type: 'important', linkValue: '', linkType: 'page', isTop: false, sortOrder: 0, isActive: true }
  if (formRef.value) formRef.value.resetFields()
}

const handleSubmit = async () => {
  const valid = await formRef.value.validate()
  if (!valid) return
  
  saving.value = true
  try {
    let res = isEdit.value 
      ? await request.put(`/cms/admin/notices/${editId.value}`, form.value)
      : await request.post('/cms/admin/notices', form.value)
    
    if (res.code === 200) {
      ElMessage.success(isEdit.value ? '更新成功' : '发布成功')
      dialogVisible.value = false
      loadNotices()
    }
  } catch (error) {
    ElMessage.error('操作失败')
  } finally {
    saving.value = false
  }
}

const handleDelete = async (notice) => {
  await ElMessageBox.confirm(`确定删除"${notice.title}"?`, '确认', { type: 'warning' })
  const res = await request.delete(`/cms/admin/notices/${notice.id}`)
  if (res.code === 200) { ElMessage.success('删除成功'); loadNotices() }
}

const toggleStatus = async (notice, val) => {
  try {
    await request.put(`/cms/admin/notices/${notice.id}`, { ...notice, isActive: val })
    ElMessage.success(val ? '已发布' : '已撤回')
  } catch (error) { notice.isActive = !val }
}

const getTypeName = (type) => ({ important: '重要', new: '新功能', benefit: '优惠', activity: '活动', system: '系统' }[type] || type)
const getTypeTagType = (type) => ({ important: 'danger', new: 'success', benefit: 'warning', activity: '', system: 'info' }[type] || '')
const formatDate = (dateStr) => dateStr ? new Date(dateStr).toLocaleString('zh-CN') : '-'

const resetFilters = () => { filters.value = { type: '', isActive: '' }; loadNotices() }

onMounted(() => { loadNotices() })
</script>

<style scoped>
.stat-card { transition: all 0.3s; }
.stat-card:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.15); }
.stat-icon { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; }
.filter-card { background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%); }
.line-clamp-2 { overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; }
</style>
