<template>
  <div class="baby-management">
    <!-- 面包屑导航 -->
    <el-breadcrumb separator="/" class="mb-6">
      <el-breadcrumb-item :to="{ path: '/main/dashboard' }">首页</el-breadcrumb-item>
      <el-breadcrumb-item>用户管理</el-breadcrumb-item>
      <el-breadcrumb-item>宝宝信息管理</el-breadcrumb-item>
    </el-breadcrumb>

    <!-- 统计卡片区域 -->
    <el-row :gutter="20" class="stat-cards mb-6">
      <el-col :span="6">
        <div class="stat-card stat-total">
          <div class="stat-icon">👶</div>
          <div class="stat-content">
            <div class="stat-value">{{ statistics.total }}</div>
            <div class="stat-label">宝宝总数</div>
          </div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-card stat-male">
          <div class="stat-icon">👦</div>
          <div class="stat-content">
            <div class="stat-value">{{ statistics.maleCount }}</div>
            <div class="stat-label">男宝宝</div>
          </div>
          <div class="stat-percent">{{ statistics.total > 0 ? Math.round(statistics.maleCount / statistics.total * 100) : 0 }}%</div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-card stat-female">
          <div class="stat-icon">👧</div>
          <div class="stat-content">
            <div class="stat-value">{{ statistics.femaleCount }}</div>
            <div class="stat-label">女宝宝</div>
          </div>
          <div class="stat-percent">{{ statistics.total > 0 ? Math.round(statistics.femaleCount / statistics.total * 100) : 0 }}%</div>
        </div>
      </el-col>
      <el-col :span="6">
        <div class="stat-card stat-default">
          <div class="stat-icon">⭐</div>
          <div class="stat-content">
            <div class="stat-value">{{ statistics.defaultCount }}</div>
            <div class="stat-label">默认宝宝</div>
          </div>
        </div>
      </el-col>
    </el-row>

    <!-- 操作栏 -->
    <div class="action-bar mb-6">
      <div class="left-actions">
        <el-button type="primary" @click="openCreateDialog" :loading="submitting">
          <el-icon><Plus /></el-icon> 添加宝宝
        </el-button>
        <el-button @click="handleBatchDelete" :disabled="selectedRows.length === 0" type="danger" plain>
          <el-icon><Delete /></el-icon> 批量删除 ({{ selectedRows.length }})
        </el-button>
      </div>
      <div class="right-actions">
        <el-tag type="info" size="large">共 {{ total }} 条记录</el-tag>
        <el-button circle title="刷新数据" @click="refreshData" :loading="loading">
          <el-icon><Refresh /></el-icon>
        </el-button>
      </div>
    </div>

    <!-- 筛选区域 -->
    <el-card class="filter-card mb-6">
      <el-form :model="filterForm" inline class="filter-form">
        <el-form-item label="关键词">
          <el-input
            v-model="filterForm.keyword"
            placeholder="姓名/备注搜索"
            clearable
            style="width: 180px"
            @keyup.enter="loadBabies(1)"
            @clear="loadBabies(1)"
          >
            <template #prefix><el-icon><Search /></el-icon></template>
          </el-input>
        </el-form-item>
        <el-form-item label="性别">
          <el-select v-model="filterForm.gender" placeholder="全部" clearable style="width: 120px">
            <el-option label="全部" value="" />
            <el-option label="男宝" value="男" />
            <el-option label="女宝" value="女" />
            <el-option label="未知" value="未知" />
          </el-select>
        </el-form-item>
        <el-form-item label="所属用户">
          <el-select v-model="filterForm.userId" placeholder="全部用户" clearable filterable style="width: 200px">
            <el-option v-for="u in userList" :key="u.id" :label="`${u.username} (${u.phone || '无'})`" :value="u.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="添加日期">
          <el-date-picker
            v-model="filterForm.dateRange"
            type="daterange"
            range-separator="至"
            start-placeholder="开始日期"
            end-placeholder="结束日期"
            value-format="YYYY-MM-DD"
            style="width: 260px"
            @change="loadBabies(1)"
          />
        </el-form-item>
        <el-form-item label="排序">
          <el-select v-model="filterForm.sortBy" style="width: 140px" @change="loadBabies(1)">
            <el-option label="按添加时间" value="createdAt" />
            <el-option label="按宝宝月龄" value="age" />
            <el-option label="按姓名" value="name" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="loadBabies(1)">
            <el-icon><Search /></el-icon> 搜索
          </el-button>
          <el-button @click="resetFilter">
            <el-icon><RefreshLeft /></el-icon> 重置
          </el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <!-- 数据表格 -->
    <el-card v-loading="loading">
      <el-table
        :data="babyList"
        stripe
        border
        style="width: 100%"
        @selection-change="handleSelectionChange"
        :row-class-name="tableRowClassName"
      >
        <el-table-column type="selection" width="50" />
        <el-table-column prop="id" label="ID" width="70" sortable />
        <el-table-column label="宝宝信息" min-width="180">
          <template #default="{ row }">
            <div class="baby-info-cell">
              <div class="baby-avatar" :class="'gender-' + row.gender">
                {{ getGenderEmoji(row.gender) }}
              </div>
              <div class="baby-details">
                <div class="baby-name">
                  {{ row.name }}
                  <el-tag v-if="row.isDefault" type="success" size="small" class="ml-2">默认</el-tag>
                </div>
                <div class="baby-meta">
                  <span class="gender-tag" :class="row.gender">{{ row.gender || '未知' }}</span>
                  <span class="birthday">{{ formatDate(row.birthday) }}</span>
                </div>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="成长指标" width="200">
          <template #default="{ row }">
            <div class="growth-indicators">
              <div class="indicator-item">
                <span class="indicator-label">月龄</span>
                <el-tag type="warning" size="small">{{ row.ageText || '--' }}</el-tag>
              </div>
              <div class="indicator-item" v-if="row.birthWeight">
                <span class="indicator-label">体重</span>
                <span class="indicator-value">{{ row.birthWeight }} kg</span>
              </div>
              <div class="indicator-item" v-if="row.birthHeight">
                <span class="indicator-label">身高</span>
                <span class="indicator-value">{{ row.birthHeight }} cm</span>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="所属用户" min-width="140">
          <template #default="{ row }">
            <div v-if="row.user" class="user-cell">
              <el-icon><User /></el-icon>
              <span>{{ row.user.username }}</span>
              <span class="user-phone">{{ row.user.phone || '' }}</span>
            </div>
            <el-tag v-else type="danger" size="small">用户ID: {{ row.userId }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="remark" label="备注" min-width="120" show-overflow-tooltip />
        <el-table-column prop="createdAt" label="添加时间" width="160" sortable />
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <div class="action-buttons">
              <el-button type="primary" link size="small" @click="openEditDialog(row)">
                <el-icon><Edit /></el-icon> 编辑
              </el-button>
              <el-dropdown trigger="click">
                <el-button type="primary" link size="small">
                  更多 <el-icon class="el-icon--right"><ArrowDown /></el-icon>
                </el-button>
                <template #dropdown>
                  <el-dropdown-menu>
                    <el-dropdown-item v-if="!row.isDefault" @click="handleSetDefault(row)">
                      <el-icon><Star /></el-icon> 设为默认
                    </el-dropdown-item>
                    <el-dropdown-item divided @click="handleCopyInfo(row)">
                      <el-icon><DocumentCopy /></el-icon> 复制信息
                    </el-dropdown-item>
                    <el-dropdown-item @click="handleDelete(row)" style="color: #ff4d4f">
                      <el-icon><Delete /></el-icon> 删除
                    </el-dropdown-item>
                  </el-dropdown-menu>
                </template>
              </el-dropdown>
            </div>
          </template>
        </el-table-column>
      </el-table>

      <!-- 分页 -->
      <div class="pagination-container">
        <el-pagination
          v-model:current-page="currentPage"
          v-model:page-size="pageSize"
          :page-sizes="[10, 20, 50, 100]"
          :total="total"
          layout="total, sizes, prev, pager, next, jumper"
          @size-change="handleSizeChange"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>

    <!-- 添加/编辑弹窗 -->
    <el-dialog
      v-model="dialogVisible"
      :title="editingBaby ? '编辑宝宝信息' : '添加宝宝'"
      width="600px"
      destroy-on-close
      :close-on-click-modal="false"
    >
      <el-form ref="formRef" :model="form" :rules="formRules" label-width="100px" class="baby-form">
        <div class="form-section" v-if="!editingBaby">
          <div class="section-title">基本信息</div>
          <el-form-item label="所属用户" prop="userId">
            <el-select v-model="form.userId" placeholder="请选择用户" filterable style="width: 100%">
              <el-option
                v-for="u in userList"
                :key="u.id"
                :label="`${u.username} (${u.phone || '无手机号'})`"
                :value="u.id"
              >
                <span style="float: left">{{ u.username }}</span>
                <span style="float: right; color: #8492a6; font-size: 13px">{{ u.phone || '无' }}</span>
              </el-option>
            </el-select>
          </el-form-item>
        </div>

        <div class="form-section">
          <div class="section-title">宝宝信息</div>
          <el-form-item label="宝宝昵称" prop="name">
            <el-input v-model="form.name" placeholder="请输入宝宝昵称" maxlength="20" show-word-limit />
          </el-form-item>

          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="性别" prop="gender">
                <el-radio-group v-model="form.gender" class="gender-radio">
                  <el-radio-button label="男">👦 男宝</el-radio-button>
                  <el-radio-button label="女">👧 女宝</el-radio-button>
                  <el-radio-button label="未知">🤔 保密</el-radio-button>
                </el-radio-group>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="出生日期" prop="birthday">
                <el-date-picker
                  v-model="form.birthday"
                  type="date"
                  placeholder="选择日期"
                  value-format="YYYY-MM-DD"
                  :disabled-date="disabledFutureDate"
                  style="width: 100%"
                />
              </el-form-item>
            </el-col>
          </el-row>

          <!-- 年龄预览 -->
          <div class="age-preview" v-if="form.birthday">
            <el-icon><Calendar /></el-icon>
            宝宝当前约 {{ calculateAgePreview(form.birthday) }}
          </div>
        </div>

        <div class="form-section">
          <div class="section-title">成长信息<span class="optional-tag">（选填）</span></div>
          <el-row :gutter="20">
            <el-col :span="12">
              <el-form-item label="出生体重(kg)">
                <el-input-number
                  v-model="form.birthWeight"
                  :min="0.1"
                  :max="20"
                  :step="0.1"
                  :precision="2"
                  controls-position="right"
                  placeholder="如: 3.5"
                  style="width: 100%"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="出生身高(cm)">
                <el-input-number
                  v-model="form.birthHeight"
                  :min="20"
                  :max="100"
                  :precision="1"
                  controls-position="right"
                  placeholder="如: 50"
                  style="width: 100%"
                />
              </el-form-item>
            </el-col>
          </el-row>
        </div>

        <div class="form-section">
          <div class="section-title">其他设置</div>
          <el-form-item label="设为默认">
            <el-switch v-model="form.isDefault" active-text="是" inactive-text="否" />
            <span class="form-tip">默认宝宝将在客户端优先展示</span>
          </el-form-item>
          <el-form-item label="备注">
            <el-input
              v-model="form.remark"
              type="textarea"
              :rows="3"
              placeholder="选填，可记录宝宝的特殊信息、过敏源、健康状况等"
              maxlength="200"
              show-word-limit
            />
          </el-form-item>
        </div>
      </el-form>

      <template #footer>
        <div class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" :loading="submitting" @click="handleSubmit">
            {{ editingBaby ? '保存修改' : '确认添加' }}
          </el-button>
        </div>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  getBabyList,
  getUserList,
  updateBaby,
  deleteBaby,
  createBaby
} from '@/api/baby.js'

// 状态
const loading = ref(false)
const submitting = ref(false)
const babyList = ref([])
const userList = ref([])
const total = ref(0)
const currentPage = ref(1)
const pageSize = ref(10)
const dialogVisible = ref(false)
const editingBaby = ref(null)
const formRef = ref(null)
const selectedRows = ref([])

// 统计信息
const statistics = computed(() => {
  const list = babyList.value
  return {
    total: total.value,
    maleCount: list.filter(b => b.gender === '男').length,
    femaleCount: list.filter(b => b.gender === '女').length,
    defaultCount: list.filter(b => b.isDefault).length
  }
})

// 筛选表单
const filterForm = ref({
  keyword: '',
  gender: '',
  userId: '',
  dateRange: null,
  sortBy: 'createdAt',
  sortOrder: 'desc'
})

// 表单数据
const form = ref({
  userId: null,
  name: '',
  gender: '男',
  birthday: '',
  birthWeight: null,
  birthHeight: null,
  isDefault: true,
  remark: ''
})

// 表单验证规则
const formRules = {
  userId: [{ required: true, message: '请选择用户', trigger: 'change' }],
  name: [
    { required: true, message: '请输入昵称', trigger: 'blur' },
    { min: 1, max: 20, message: '昵称长度在 1 到 20 个字符', trigger: 'blur' }
  ],
  birthday: [
    { required: true, message: '请选择出生日期', trigger: 'change' }
  ],
  gender: [{ required: true, message: '请选择性别', trigger: 'change' }]
}

// 工具函数
const getGenderEmoji = (gender) => {
  const map = { '男': '👦', '女': '👧', '未知': '🤔' }
  return map[gender] || '🤔'
}

const formatDate = (dateStr) => {
  if (!dateStr) return '--'
  const d = new Date(dateStr)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const disabledFutureDate = (date) => {
  return date.getTime() > Date.now()
}

const calculateAgePreview = (birthday) => {
  if (!birthday) return ''
  const now = new Date()
  const birth = new Date(birthday)
  let months = (now.getFullYear() - birth.getFullYear()) * 12
  months += now.getMonth() - birth.getMonth()
  if (now.getDate() < birth.getDate()) months -= 1
  if (months < 0) return '未出生'
  if (months === 0) return `${Math.floor((now - birth) / (1000 * 60 * 60 * 24))} 天`
  if (months < 12) return `${months} 个月`
  const years = Math.floor(months / 12)
  const remainMonths = months % 12
  return remainMonths > 0 ? `${years} 岁 ${remainMonths} 个月` : `${years} 岁`
}

// 数据加载
const loadBabies = async (page) => {
  if (page) currentPage.value = page
  loading.value = true
  try {
    const params = {
      page: currentPage.value,
      pageSize: pageSize.value,
      keyword: filterForm.value.keyword || undefined,
      gender: filterForm.value.gender || undefined,
      userId: filterForm.value.userId || undefined,
      sortBy: filterForm.value.sortBy || 'createdAt',
      sortOrder: filterForm.value.sortOrder || 'desc'
    }
    if (filterForm.value.dateRange && filterForm.value.dateRange.length === 2) {
      params.startDate = filterForm.value.dateRange[0]
      params.endDate = filterForm.value.dateRange[1]
    }
    const res = await getBabyList(params)
    if (res.code === 200) {
      babyList.value = res.data.list || []
      total.value = res.data.total || 0
    }
  } catch (e) {
    console.error('获取宝宝列表失败:', e)
    ElMessage.error('加载数据失败')
  }
  loading.value = false
}

const loadUsers = async () => {
  try {
    const res = await getUserList()
    if (res.code === 200) {
      userList.value = res.data || []
    }
  } catch (e) {
    console.error('获取用户列表失败:', e)
  }
}

const refreshData = () => {
  loadBabies(currentPage.value)
}

const resetFilter = () => {
  filterForm.value = {
    keyword: '',
    gender: '',
    userId: '',
    dateRange: null,
    sortBy: 'createdAt',
    sortOrder: 'desc'
  }
  loadBabies(1)
}

// 表格操作
const handleSelectionChange = (rows) => {
  selectedRows.value = rows
}

const tableRowClassName = ({ row }) => {
  if (row.isDefault) return 'default-row'
  return ''
}

const handleSizeChange = (size) => {
  pageSize.value = size
  loadBabies(1)
}

const handlePageChange = (page) => {
  loadBabies(page)
}

// 表单操作
const openCreateDialog = () => {
  editingBaby.value = null
  form.value = {
    userId: null,
    name: '',
    gender: '男',
    birthday: '',
    birthWeight: null,
    birthHeight: null,
    isDefault: true,
    remark: ''
  }
  dialogVisible.value = true
}

const openEditDialog = (baby) => {
  editingBaby.value = baby
  form.value = {
    name: baby.name,
    gender: baby.gender || '男',
    birthday: baby.birthday ? String(baby.birthday).split('T')[0] : '',
    birthWeight: baby.birthWeight ? parseFloat(baby.birthWeight) : null,
    birthHeight: baby.birthHeight ? parseFloat(baby.birthHeight) : null,
    isDefault: !!baby.isDefault,
    remark: baby.remark || ''
  }
  dialogVisible.value = true
}

const handleSubmit = async () => {
  try {
    await formRef.value.validate()
  } catch (e) {
    return
  }

  submitting.value = true
  try {
    const data = { ...form.value }
    let res
    if (editingBaby.value) {
      delete data.userId
      res = await updateBaby(editingBaby.value.id, data)
      if (res.code === 200) {
        ElMessage.success('更新成功')
        dialogVisible.value = false
        loadBabies()
      } else {
        ElMessage.error(res.message || '更新失败')
      }
    } else {
      res = await createBaby(data)
      if (res.code === 200) {
        ElMessage.success('添加成功')
        dialogVisible.value = false
        loadBabies()
      } else {
        ElMessage.error(res.message || '添加失败')
      }
    }
  } catch (e) {
    ElMessage.error('操作失败')
  }
  submitting.value = false
}

const handleSetDefault = async (row) => {
  try {
    const res = await updateBaby(row.id, { isDefault: true })
    if (res.code === 200) {
      ElMessage.success('已设为默认')
      loadBabies()
    } else {
      ElMessage.error(res.message || '设置失败')
    }
  } catch (e) {
    ElMessage.error('设置失败')
  }
}

const handleCopyInfo = (row) => {
  const info = `姓名: ${row.name}\n性别: ${row.gender}\n生日: ${formatDate(row.birthday)}\n月龄: ${row.ageText}\n体重: ${row.birthWeight || '--'}kg\n身高: ${row.birthHeight || '--'}cm`
  navigator.clipboard.writeText(info).then(() => {
    ElMessage.success('已复制到剪贴板')
  }).catch(() => {
    ElMessage.error('复制失败')
  })
}

const handleDelete = async (row) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除"${row.name}"的宝宝信息吗？${row.isDefault ? '\n⚠️ 这是默认宝宝，删除后将影响客户端展示。' : ''}`,
      '确认删除',
      { confirmButtonText: '确定删除', cancelButtonText: '取消', type: 'warning' }
    )
    const res = await deleteBaby(row.id)
    if (res.code === 200) {
      ElMessage.success('删除成功')
      loadBabies()
    } else {
      ElMessage.error(res.message || '删除失败')
    }
  } catch (e) {
    if (e !== 'cancel') ElMessage.error('删除失败')
  }
}

const handleBatchDelete = async () => {
  if (selectedRows.value.length === 0) return
  try {
    await ElMessageBox.confirm(
      `确定要删除选中的 ${selectedRows.value.length} 条宝宝信息吗？`,
      '确认批量删除',
      { confirmButtonText: '确定删除', cancelButtonText: '取消', type: 'warning' }
    )
    let successCount = 0
    let failCount = 0
    for (const row of selectedRows.value) {
      try {
        const res = await deleteBaby(row.id)
        if (res.code === 200) successCount++
        else failCount++
      } catch (e) {
        failCount++
      }
    }
    ElMessageBox.alert(`删除完成: 成功 ${successCount} 条${failCount > 0 ? `，失败 ${failCount} 条` : ''}`, '批量删除结果')
    selectedRows.value = []
    loadBabies()
  } catch (e) {
    if (e !== 'cancel') ElMessage.error('批量删除失败')
  }
}

// 生命周期
onMounted(() => {
  loadBabies()
  loadUsers()
})
</script>

<style scoped>
.baby-management {
  padding: 20px;
}

/* 统计卡片 */
.stat-cards .el-col {
  margin-bottom: 16px;
}

.stat-card {
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border-radius: 12px;
  padding: 20px;
  display: flex;
  align-items: center;
  color: #fff;
  position: relative;
  overflow: hidden;
}

.stat-card::before {
  content: '';
  position: absolute;
  top: -50%;
  right: -50%;
  width: 100%;
  height: 200%;
  background: rgba(255, 255, 255, 0.1);
  transform: rotate(30deg);
}

.stat-card.stat-total { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); }
.stat-card.stat-male { background: linear-gradient(135deg, #4facfe 0%, #00f2fe 100%); }
.stat-card.stat-female { background: linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%); color: #333; }
.stat-card.stat-default { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); }

.stat-icon {
  font-size: 36px;
  margin-right: 16px;
}

.stat-content {
  flex: 1;
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  line-height: 1.2;
}

.stat-label {
  font-size: 14px;
  opacity: 0.9;
}

.stat-percent {
  position: absolute;
  top: 16px;
  right: 16px;
  background: rgba(255, 255, 255, 0.2);
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 12px;
}

/* 操作栏 */
.action-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.right-actions {
  display: flex;
  align-items: center;
  gap: 12px;
}

/* 筛选卡片 */
.filter-card :deep(.el-card__body) {
  padding: 16px 20px;
}

.filter-form {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.filter-form .el-form-item {
  margin-bottom: 0;
}

/* 表格样式 */
.baby-info-cell {
  display: flex;
  align-items: center;
  gap: 12px;
}

.baby-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  background: #f0f2f5;
}

.baby-avatar.gender-男 { background: linear-gradient(135deg, #e8f4fd, #d4e9fc); }
.baby-avatar.gender-女 { background: linear-gradient(135deg, #fce4ec, #f8d7da); }
.baby-avatar.gender-未知 { background: #f5f5f5; }

.baby-details {
  flex: 1;
}

.baby-name {
  font-weight: 600;
  font-size: 15px;
  color: #303133;
  display: flex;
  align-items: center;
}

.baby-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 4px;
}

.gender-tag {
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
  background: #f0f2f5;
  color: #606266;
}

.gender-tag.男 { background: #e8f4fd; color: #1890ff; }
.gender-tag.女 { background: #fce4ec; color: #f56c6c; }

.birthday {
  font-size: 12px;
  color: #909399;
}

.growth-indicators {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.indicator-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 13px;
}

.indicator-label {
  color: #909399;
}

.indicator-value {
  color: #606266;
  font-weight: 500;
}

.user-cell {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #606266;
  font-size: 13px;
}

.user-phone {
  color: #909399;
  font-size: 12px;
}

.action-buttons {
  display: flex;
  gap: 4px;
}

:deep(.default-row) {
  background-color: #f0f9eb;
}

:deep(.el-table .default-row:hover > td) {
  background-color: #e8f5d3 !important;
}

/* 分页 */
.pagination-container {
  display: flex;
  justify-content: flex-end;
  margin-top: 16px;
}

/* 表单样式 */
.baby-form {
  max-height: 60vh;
  overflow-y: auto;
  padding-right: 8px;
}

.form-section {
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px dashed #ebeef5;
}

.form-section:last-child {
  border-bottom: none;
  margin-bottom: 0;
}

.section-title {
  font-weight: 600;
  font-size: 14px;
  color: #303133;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
}

.optional-tag {
  font-weight: normal;
  font-size: 12px;
  color: #909399;
  margin-left: 8px;
}

.gender-radio {
  display: flex;
  width: 100%;
}

.gender-radio .el-radio-button {
  flex: 1;
}

.gender-radio .el-radio-button__inner {
  width: 100%;
  border-radius: 0;
  border-left: 1px solid #dcdfe6;
}

.gender-radio .el-radio-button:first-child .el-radio-button__inner {
  border-radius: 4px 0 0 4px;
}

.gender-radio .el-radio-button:last-child .el-radio-button__inner {
  border-radius: 0 4px 4px 0;
}

.age-preview {
  background: linear-gradient(135deg, #f0f9eb, #e8f5d3);
  padding: 8px 16px;
  border-radius: 6px;
  font-size: 13px;
  color: #67c23a;
  margin: -8px 0 16px 100px;
  display: flex;
  align-items: center;
  gap: 6px;
}

.form-tip {
  margin-left: 12px;
  font-size: 12px;
  color: #909399;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
</style>
