<template>
  <div class="ui-copywriting">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>UI 文案管理</span>
          <div class="header-actions">
            <el-select v-model="filterPage" placeholder="筛选页面" clearable style="width: 180px" @change="loadData">
              <el-option v-for="page in pageOptions" :key="page.value" :label="page.label" :value="page.value" />
            </el-select>
            <el-button type="primary" @click="handleAdd">新增文案</el-button>
            <el-button type="success" @click="handleBatchSave" :loading="saving">批量保存</el-button>
          </div>
        </div>
      </template>

      <el-table :data="tableData" border stripe v-loading="loading" row-key="id">
        <el-table-column prop="pageKey" label="页面" width="150">
          <template #default="{ row }">
            <el-tag size="small">{{ getPageLabel(row.pageKey) }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="elementKey" label="元素标识" width="180" />
        <el-table-column label="文案内容" min-width="250">
          <template #default="{ row }">
            <el-input
              v-model="row.textContent"
              placeholder="请输入文案内容"
              @change="markChanged(row)"
            />
          </template>
        </el-table-column>
        <el-table-column prop="language" label="语言" width="80">
          <template #default="{ row }">
            <el-select v-model="row.language" size="small" style="width: 70px" @change="markChanged(row)">
              <el-option label="中文" value="zh" />
              <el-option label="英文" value="en" />
            </el-select>
          </template>
        </el-table-column>
        <el-table-column label="文字颜色" width="120">
          <template #default="{ row }">
            <el-color-picker v-model="row.textColor" size="small" show-alpha @change="markChanged(row)" />
          </template>
        </el-table-column>
        <el-table-column label="字号" width="100">
          <template #default="{ row }">
            <el-input-number v-model="row.fontSize" :min="10" :max="72" size="small" controls-position="right" @change="markChanged(row)" />
          </template>
        </el-table-column>
        <el-table-column label="字重" width="100">
          <template #default="{ row }">
            <el-select v-model="row.fontWeight" size="small" style="width: 90px" @change="markChanged(row)">
              <el-option label="正常" value="normal" />
              <el-option label="加粗" value="bold" />
            </el-select>
          </template>
        </el-table-column>
        <el-table-column prop="isActive" label="状态" width="80">
          <template #default="{ row }">
            <el-switch v-model="row.isActive" @change="markChanged(row)" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button type="danger" link size="small" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrapper">
        <el-pagination
          v-model:current-page="queryParams.page"
          v-model:page-size="queryParams.pageSize"
          :total="total"
          :page-sizes="[20, 50, 100]"
          layout="total, sizes, prev, pager, next"
          @size-change="loadData"
          @current-change="loadData"
        />
      </div>
    </el-card>

    <!-- 新增/编辑弹窗 -->
    <el-dialog v-model="dialogVisible" :title="editingId ? '编辑文案' : '新增文案'" width="500px">
      <el-form ref="formRef" :model="formData" :rules="formRules" label-width="90px">
        <el-form-item label="页面" prop="pageKey">
          <el-select v-model="formData.pageKey" placeholder="选择页面" filterable allow-create>
            <el-option v-for="page in pageOptions" :key="page.value" :label="page.label" :value="page.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="元素标识" prop="elementKey">
          <el-input v-model="formData.elementKey" placeholder="如：searchPlaceholder、submitBtn" />
        </el-form-item>
        <el-form-item label="文案内容" prop="textContent">
          <el-input v-model="formData.textContent" type="textarea" :rows="3" placeholder="请输入文案内容" />
        </el-form-item>
        <el-form-item label="文字颜色">
          <el-color-picker v-model="formData.textColor" show-alpha />
        </el-form-item>
        <el-form-item label="背景颜色">
          <el-color-picker v-model="formData.backgroundColor" show-alpha />
        </el-form-item>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="字号">
              <el-input-number v-model="formData.fontSize" :min="10" :max="72" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="字重">
              <el-select v-model="formData.fontWeight">
                <el-option label="正常" value="normal" />
                <el-option label="加粗" value="bold" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="语言">
              <el-select v-model="formData.language">
                <el-option label="中文" value="zh" />
                <el-option label="英文" value="en" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="平台">
              <el-select v-model="formData.platform">
                <el-option label="小程序" value="mini" />
                <el-option label="H5" value="h5" />
                <el-option label="APP" value="app" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="启用状态">
          <el-switch v-model="formData.isActive" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { getUiCopywritingList, createUiCopywriting, updateUiCopywriting, deleteUiCopywriting, batchSaveUiCopywriting } from '@/api/uiCopywriting'

const loading = ref(false)
const saving = ref(false)
const tableData = ref([])
const total = ref(0)
const filterPage = ref('')
const dialogVisible = ref(false)
const editingId = ref(null)
const formRef = ref(null)

const queryParams = reactive({
  page: 1,
  pageSize: 50
})

const formData = reactive({
  pageKey: '',
  elementKey: '',
  textContent: '',
  textColor: '',
  backgroundColor: '',
  fontSize: null,
  fontWeight: 'normal',
  language: 'zh',
  platform: 'mini',
  isActive: true
})

const formRules = {
  pageKey: [{ required: true, message: '请输入页面', trigger: 'blur' }],
  elementKey: [{ required: true, message: '请输入元素标识', trigger: 'blur' }],
  textContent: [{ required: true, message: '请输入文案内容', trigger: 'blur' }]
}

const changedIds = new Set()

const pageOptions = [
  { value: 'home', label: '首页' },
  { value: 'login', label: '登录注册' },
  { value: 'orderConfirm', label: '订单确认' },
  { value: 'my', label: '我的' },
  { value: 'cart', label: '购物车' },
  { value: 'productDetail', label: '商品详情' },
  { value: 'review', label: '评价' },
  { value: 'coupon', label: '优惠券' },
  { value: 'customerService', label: '客服中心' }
]

function getPageLabel(key) {
  const found = pageOptions.find(p => p.value === key)
  return found ? found.label : key
}

async function loadData() {
  loading.value = true
  try {
    const params = { ...queryParams }
    if (filterPage.value) params.pageKey = filterPage.value
    const res = await getUiCopywritingList(params)
    tableData.value = (res.data.list || []).map(item => ({ ...item }))
    total.value = res.data.total || 0
    changedIds.clear()
  } finally {
    loading.value = false
  }
}

function markChanged(row) {
  if (row.id) changedIds.add(row.id)
}

function handleAdd() {
  editingId.value = null
  Object.assign(formData, {
    pageKey: '',
    elementKey: '',
    textContent: '',
    textColor: '',
    backgroundColor: '',
    fontSize: null,
    fontWeight: 'normal',
    language: 'zh',
    platform: 'mini',
    isActive: true
  })
  dialogVisible.value = true
}

async function handleSubmit() {
  await formRef.value.validate()
  if (editingId.value) {
    await updateUiCopywriting(editingId.value, { ...formData })
    ElMessage.success('更新成功')
  } else {
    await createUiCopywriting({ ...formData })
    ElMessage.success('创建成功')
  }
  dialogVisible.value = false
  loadData()
}

async function handleDelete(row) {
  await ElMessageBox.confirm('确定删除该文案吗？', '提示', { type: 'warning' })
  await deleteUiCopywriting(row.id)
  ElMessage.success('删除成功')
  loadData()
}

async function handleBatchSave() {
  if (changedIds.size === 0) {
    ElMessage.info('没有需要保存的修改')
    return
  }
  saving.value = true
  try {
    const items = tableData.value.filter(row => changedIds.has(row.id))
    await batchSaveUiCopywriting({ items })
    ElMessage.success(`成功保存 ${items.length} 条记录`)
    changedIds.clear()
    loadData()
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  loadData()
})
</script>

<style scoped>
.ui-copywriting {
  padding: 20px;
}
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.header-actions {
  display: flex;
  gap: 10px;
}
.pagination-wrapper {
  margin-top: 20px;
  display: flex;
  justify-content: flex-end;
}
</style>