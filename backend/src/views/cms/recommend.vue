<template>
  <div class="container">
    <div class="flex items-center justify-between mb-6">
      <div>
        <h1 class="text-2xl font-bold text-gray-800">🏠 首页推荐管理</h1>
        <p class="text-sm text-gray-500 mt-1">管理热门推荐、新品上架等推荐位配置</p>
      </div>
      <el-button type="primary" @click="openCreateConfig">
        <el-icon><Plus /></el-icon> 新增推荐位
      </el-button>
    </div>

    <el-tabs v-model="activeTab" class="mb-4">
      <el-tab-pane label="推荐位配置" name="configs">
        <el-card v-loading="loadingConfigs">
          <el-empty v-if="!loadingConfigs && configList.length === 0" description="暂无推荐位配置">
            <el-button type="primary" @click="openCreateConfig">立即创建</el-button>
          </el-empty>

          <el-table v-if="configList.length > 0" :data="configList" stripe>
            <el-table-column prop="id" label="ID" width="80" align="center" />
            <el-table-column prop="code" label="编码" width="150">
              <template #default="{ row }">
                <el-tag type="info">{{ row.code }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="name" label="名称" min-width="150" />
            <el-table-column prop="type" label="推荐方式" width="120" align="center">
              <template #default="{ row }">
                <el-tag :type="getTypeTagType(row.type)">{{ getTypeText(row.type) }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column prop="displayCount" label="显示数量" width="100" align="center" />
            <el-table-column prop="isActive" label="状态" width="100" align="center">
              <template #default="{ row }">
                <el-switch v-model="row.isActive" @change="(val) => toggleConfig(row, val)" />
              </template>
            </el-table-column>
            <el-table-column label="操作" width="280" align="center" fixed="right">
              <template #default="{ row }">
                <el-button size="small" type="primary" link @click="openEditConfig(row)">
                  <el-icon><Edit /></el-icon> 编辑
                </el-button>
                <el-button size="small" type="success" link @click="manageProducts(row)">
                  <el-icon><Goods /></el-icon> 商品
                </el-button>
                <el-button size="small" type="danger" link @click="handleDeleteConfig(row)">
                  <el-icon><Delete /></el-icon> 删除
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-card>
      </el-tab-pane>
    </el-tabs>

    <el-dialog v-model="configDialogVisible" :title="isEditConfig ? '编辑推荐位' : '新增推荐位'" width="500px" destroy-on-close @closed="resetConfigForm">
      <el-form ref="configFormRef" :model="configForm" :rules="configRules" label-width="100px">
        <el-form-item label="推荐位编码" prop="code" v-if="!isEditConfig">
          <el-input v-model="configForm.code" placeholder="如: home_hot, home_new" maxlength="50" show-word-limit />
        </el-form-item>
        <el-form-item label="推荐位名称" prop="name">
          <el-input v-model="configForm.name" placeholder="如: 热门推荐" maxlength="100" show-word-limit />
        </el-form-item>
        <el-form-item label="推荐方式" prop="type">
          <el-select v-model="configForm.type" style="width: 100%">
            <el-option label="🖐️ 手动推荐" value="manual" />
            <el-option label="📈 按销量自动" value="auto_sales" />
            <el-option label="🆕 按新品自动" value="auto_new" />
            <el-option label="📂 按分类自动" value="auto_category" />
          </el-select>
        </el-form-item>
        <el-form-item label="显示数量">
          <el-input-number v-model="configForm.displayCount" :min="1" :max="100" controls-position="right" style="width: 100%" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="configForm.description" type="textarea" :rows="2" maxlength="255" show-word-limit />
        </el-form-item>
        <el-form-item label="启用状态">
          <el-switch v-model="configForm.isActive" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="configDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="savingConfig" @click="handleSaveConfig">保存</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="productDialogVisible" :title="`管理推荐商品 - ${currentConfig?.name || ''}`" width="900px" destroy-on-close>
      <div class="mb-4 flex items-center gap-4">
        <el-input v-model="productSearch" placeholder="搜索商品名称或ID" style="width: 250px" clearable @change="searchProducts">
          <template #append>
            <el-button @click="searchProducts"><el-icon><Search /></el-icon></el-button>
          </template>
        </el-input>
        <el-button type="primary" @click="openAddProducts">
          <el-icon><Plus /></el-icon> 添加商品
        </el-button>
      </div>

      <el-table v-loading="loadingProducts" :data="productList" stripe>
        <el-table-column label="商品信息" min-width="250">
          <template #default="{ row }">
            <div class="flex items-center">
              <el-image
                :src="getImageUrl(row.product?.images?.[0]?.url)"
                fit="cover"
                style="width: 60px; height: 60px; border-radius: 8px;"
                :preview-src-list="[getImageUrl(row.product?.images?.[0]?.url)]"
                preview-teleported
              />
              <div class="ml-3">
                <p class="font-medium line-clamp-1">{{ row.product?.name || `ID: ${row.productId}` }}</p>
                <p class="text-sm text-gray-500">¥{{ row.product?.price || '-' }}</p>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="sortOrder" label="排序" width="100" align="center">
          <template #default="{ row }">
            <el-input-number
              v-model="row.sortOrder"
              :min="0"
              :max="9999"
              size="small"
              controls-position="right"
              @change="(val) => updateItemSort(row, val)"
            />
          </template>
        </el-table-column>
        <el-table-column prop="tagName" label="标签" width="150">
          <template #default="{ row }">
            <el-input v-model="row.tagName" size="small" placeholder="标签名称" @blur="updateItemTag(row)" />
          </template>
        </el-table-column>
        <el-table-column prop="isActive" label="显示" width="80" align="center">
          <template #default="{ row }">
            <el-switch v-model="row.isActive" @change="(val) => toggleItem(row, val)" />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100" align="center">
          <template #default="{ row }">
            <el-button size="small" type="danger" link @click="handleDeleteItem(row)">
              <el-icon><Delete /></el-icon> 移除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="mt-4 text-sm text-gray-500">
        💡 提示：拖拽排序可调整商品顺序，标签会在首页商品上显示
      </div>
    </el-dialog>

    <el-dialog v-model="addProductDialogVisible" title="添加推荐商品" width="800px" destroy-on-close>
      <div class="mb-4">
        <el-input v-model="searchKeyword" placeholder="搜索商品名称" style="width: 300px" clearable @input="debounceSearch">
          <template #append>
            <el-button @click="loadAvailableProducts"><el-icon><Search /></el-icon></el-button>
          </template>
        </el-input>
      </div>

      <el-table v-loading="loadingAvailable" :data="availableProducts" stripe @selection-change="handleSelectionChange">
        <el-table-column type="selection" width="50" />
        <el-table-column label="商品信息" min-width="250">
          <template #default="{ row }">
            <div class="flex items-center">
              <el-image
                :src="getImageUrl(row.images?.[0]?.url)"
                fit="cover"
                style="width: 50px; height: 50px; border-radius: 6px;"
              />
              <div class="ml-3">
                <p class="font-medium">{{ row.name }}</p>
                <p class="text-sm text-gray-500">¥{{ row.price }}</p>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="isup" label="状态" width="100" align="center">
          <template #default="{ row }">
            <el-tag :type="row.isup ? 'success' : 'danger'" size="small">
              {{ row.isup ? '上架' : '下架' }}
            </el-tag>
          </template>
        </el-table-column>
      </el-table>

      <template #footer>
        <el-button @click="addProductDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="addingProducts" :disabled="selectedProducts.length === 0" @click="handleAddProducts">
          添加 {{ selectedProducts.length }} 个商品
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Edit, Delete, Search, Goods } from '@element-plus/icons-vue'
import request from '@/utils/request'

const loadingConfigs = ref(false)
const savingConfig = ref(false)
const configDialogVisible = ref(false)
const isEditConfig = ref(false)
const editConfigId = ref(null)
const configList = ref([])
const configFormRef = ref(null)
const activeTab = ref('configs')

const configForm = ref({
  code: '',
  name: '',
  type: 'manual',
  displayCount: 10,
  description: '',
  isActive: true
})

const configRules = {
  code: [{ required: true, message: '请输入推荐位编码', trigger: 'blur' }],
  name: [{ required: true, message: '请输入推荐位名称', trigger: 'blur' }],
  type: [{ required: true, message: '请选择推荐方式', trigger: 'change' }]
}

const productDialogVisible = ref(false)
const addProductDialogVisible = ref(false)
const loadingProducts = ref(false)
const loadingAvailable = ref(false)
const addingProducts = ref(false)
const currentConfig = ref(null)
const productList = ref([])
const productSearch = ref('')
const searchKeyword = ref('')
const availableProducts = ref([])
const selectedProducts = ref([])

const getTypeText = (type) => ({
  manual: '手动',
  auto_sales: '销量',
  auto_new: '新品',
  auto_category: '分类'
}[type] || type)

const getTypeTagType = (type) => ({
  manual: 'warning',
  auto_sales: 'success',
  auto_new: 'info',
  auto_category: ''
}[type] || '')

const getImageUrl = (url) => url ? (url.startsWith('http') ? url : `http://localhost:3000${url}`) : ''

const loadConfigs = async () => {
  loadingConfigs.value = true
  try {
    const res = await request.get('/cms/admin/recommend-configs')
    if (res.code === 200) {
      configList.value = res.data?.list || res.data || []
    }
  } catch (error) {
    ElMessage.error('加载失败')
  } finally {
    loadingConfigs.value = false
  }
}

const openCreateConfig = () => {
  isEditConfig.value = false
  editConfigId.value = null
  resetConfigForm()
  configDialogVisible.value = true
}

const openEditConfig = (config) => {
  isEditConfig.value = true
  editConfigId.value = config.id
  configForm.value = {
    code: config.code,
    name: config.name,
    type: config.type,
    displayCount: config.displayCount,
    description: config.description || '',
    isActive: config.isActive
  }
  configDialogVisible.value = true
}

const resetConfigForm = () => {
  configForm.value = {
    code: '',
    name: '',
    type: 'manual',
    displayCount: 10,
    description: '',
    isActive: true
  }
  if (configFormRef.value) configFormRef.value.resetFields()
}

const handleSaveConfig = async () => {
  const valid = await configFormRef.value.validate().catch(() => false)
  if (!valid) return

  savingConfig.value = true
  try {
    let res
    if (isEditConfig.value) {
      res = await request.put(`/cms/admin/recommend-configs/${editConfigId.value}`, configForm.value)
    } else {
      res = await request.post('/cms/admin/recommend-configs', configForm.value)
    }
    if (res.code === 200) {
      ElMessage.success(isEditConfig.value ? '更新成功' : '创建成功')
      configDialogVisible.value = false
      loadConfigs()
    }
  } catch (error) {
    ElMessage.error('操作失败')
  } finally {
    savingConfig.value = false
  }
}

const handleDeleteConfig = async (config) => {
  await ElMessageBox.confirm(`确定删除推荐位"${config.name}"？相关推荐商品也会被删除`, '确认', { type: 'warning' })
  const res = await request.delete(`/cms/admin/recommend-configs/${config.id}`)
  if (res.code === 200) {
    ElMessage.success('删除成功')
    loadConfigs()
  }
}

const toggleConfig = async (config, val) => {
  try {
    await request.put(`/cms/admin/recommend-configs/${config.id}`, { isActive: val })
    ElMessage.success(val ? '已启用' : '已禁用')
  } catch (error) {
    config.isActive = !val
    ElMessage.error('操作失败')
  }
}

const manageProducts = async (config) => {
  currentConfig.value = config
  productDialogVisible.value = true
  await loadProductItems()
}

const loadProductItems = async () => {
  if (!currentConfig.value) return
  loadingProducts.value = true
  try {
    const res = await request.get('/cms/admin/recommend-items', {
      params: { configId: currentConfig.value.id }
    })
    if (res.code === 200) {
      productList.value = res.data?.list || res.data || []
    }
  } catch (error) {
    ElMessage.error('加载商品失败')
  } finally {
    loadingProducts.value = false
  }
}

const searchProducts = async () => {
  await loadProductItems()
}

const openAddProducts = async () => {
  addProductDialogVisible.value = true
  selectedProducts.value = []
  searchKeyword.value = ''
  await loadAvailableProducts()
}

const loadAvailableProducts = async () => {
  loadingAvailable.value = true
  try {
    let res
    if (searchKeyword.value) {
      res = await request.get('/products/search', { params: { keyword: searchKeyword.value, page: 1, pageSize: 50 } })
    } else {
      res = await request.get('/products/list', { params: { currentPage: 1, pageSize: 50 } })
    }
    if (res.code === 200) {
      availableProducts.value = res.data?.list || res.data || []
    }
  } catch (error) {
    ElMessage.error('加载商品失败')
  } finally {
    loadingAvailable.value = false
  }
}

let searchTimer = null
const debounceSearch = () => {
  if (searchTimer) clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    loadAvailableProducts()
  }, 300)
}

const handleSelectionChange = (selection) => {
  selectedProducts.value = selection
}

const handleAddProducts = async () => {
  if (selectedProducts.value.length === 0) return
  addingProducts.value = true
  try {
    const productIds = selectedProducts.value.map(p => p.id)
    const res = await request.post('/cms/admin/recommend-items/batch', {
      configId: currentConfig.value.id,
      productIds
    })
    if (res.code === 200) {
      ElMessage.success('添加成功')
      addProductDialogVisible.value = false
      await loadProductItems()
    }
  } catch (error) {
    ElMessage.error('添加失败')
  } finally {
    addingProducts.value = false
  }
}

const updateItemSort = async (item, sortOrder) => {
  try {
    await request.put(`/cms/admin/recommend-items/${item.id}`, { sortOrder })
  } catch (error) {
    ElMessage.error('更新失败')
    loadProductItems()
  }
}

const updateItemTag = async (item) => {
  try {
    await request.put(`/cms/admin/recommend-items/${item.id}`, { tagName: item.tagName })
  } catch (error) {
    ElMessage.error('更新失败')
  }
}

const toggleItem = async (item, val) => {
  try {
    await request.put(`/cms/admin/recommend-items/${item.id}`, { isActive: val })
    ElMessage.success(val ? '已启用' : '已禁用')
  } catch (error) {
    item.isActive = !val
    ElMessage.error('操作失败')
  }
}

const handleDeleteItem = async (item) => {
  await ElMessageBox.confirm('确定移除该推荐商品？', '确认', { type: 'warning' })
  const res = await request.delete(`/cms/admin/recommend-items/${item.id}`)
  if (res.code === 200) {
    ElMessage.success('移除成功')
    loadProductItems()
  }
}

onMounted(() => {
  loadConfigs()
})
</script>

<style scoped>
.line-clamp-1 {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
</style>
