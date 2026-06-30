<template>
  <div>
    <div class="flex items-center justify-between mb-4">
      <h1 class="text-2xl font-bold">商品分类</h1>
      <el-button type="primary" @click="openCreate">
        <el-icon><Plus /></el-icon>
        新增分类
      </el-button>
    </div>

    <el-card>
      <el-table v-loading="loading" :data="categoryList" stripe style="width: 100%">
        <el-table-column prop="index" label="序号" width="80" />
        <el-table-column prop="name" label="分类名称" />
        
        <el-table-column prop="sort" label="排序" width="100" />
        <el-table-column prop="productCount" label="商品数量" width="120" />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag
              class="cursor-pointer select-none"
              :type="row.status === '启用' ? 'success' : 'info'"
              @click="toggleStatus(row)"
            >
              {{ row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200">
          <template #default="{ row }">
            <el-button size="small" type="primary" link @click="openEdit(row)">编辑</el-button>
            <el-button size="small" type="danger" link @click="onDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="flex justify-end mt-4">
        <el-pagination
          background
          layout="prev, pager, next, jumper"
          :page-size="pageSize"
          :current-page="currentPage"
          :total="total"
          @current-change="onPageChange"
        />
      </div>
    </el-card>

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="520px">
      <el-form :model="form" label-width="90px">
        <el-form-item label="分类名称">
          <el-input v-model="form.name" placeholder="请输入分类名称" />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort" :min="1" :step="1" style="width: 100%" />
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="form.status" style="width: 100%">
            <el-option label="启用" value="启用" />
            <el-option label="停用" value="停用" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="onSave">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { Plus } from '@element-plus/icons-vue'
import { ElMessageBox } from 'element-plus'
import categoryApi from '@/api/category'
import ProductAPI from '@/api/product'

const categoryList = ref([])
const loading = ref(false)
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

const dialogVisible = ref(false)
const saving = ref(false)
const editingId = ref(null)
const form = ref({
  name: '',
  sort: 1,
  status: '启用',
})

const dialogTitle = computed(() => (editingId.value ? '编辑分类' : '新增分类'))

async function fetchList() {
  loading.value = true
  // 清空列表，避免显示旧数据
  categoryList.value = []
  try {
    const res = await categoryApi.list({ page: currentPage.value, limit: pageSize.value })
    const list = res.data?.list ?? []
    
    // 为每个分类获取商品列表并计算总库存量
    const categoriesWithStockTotal = await Promise.all(list.map(async (category) => {
      try {
        // 验证分类ID是否为有效数字
        const categoryId = Number(category.id)
        if (isNaN(categoryId) || categoryId <= 0) {
          console.warn(`Invalid category ID: ${category.id}, skipping`)
          return {
            ...category,
            productCount: 0
          }
        }
        
        // 获取该分类的所有商品（设置较大的pageSize以获取所有商品）
        const productRes = await ProductAPI.getList({
          protype_id: categoryId,  // 使用转换后的数字
          currentPage: 1,
          pageSize: 1000  // 假设商品数量不超过1000
        })
        
        const productList = productRes.data?.list ?? []
        // 计算该分类下所有商品的总库存
        // 前端再次过滤，确保只计算属于当前分类的商品
        const totalStock = productList.reduce((sum, product) => {
          // 检查商品是否属于当前分类
          const productCategoryId = product.protype_id || product.typeId
          if (productCategoryId === categoryId) {
            return sum + (Number(product.stock) || 0)
          }
          return sum
        }, 0)
        
        return {
          ...category,
          productCount: totalStock  // 使用总库存量
        }
      } catch (error) {
        console.error(`Failed to get products for category ${category.id}:`, error)
        return {
          ...category,
          productCount: 0
        }
      }
    }))
    
    // 为每个项添加序号，考虑分页
    categoryList.value = categoriesWithStockTotal.map((item, index) => ({
      ...item,
      index: (currentPage.value - 1) * pageSize.value + index + 1
    }))
    total.value = res.data?.pagination?.total ?? 0
  } finally {
    loading.value = false
  }
}

async function onPageChange(page) {
  currentPage.value = page
  await fetchList()
}

function resetForm() {
  form.value = { name: '', sort: 1, status: '启用' }
}

function openCreate() {
  editingId.value = null
  resetForm()
  dialogVisible.value = true
}

function openEdit(row) {
  editingId.value = row.id
  form.value = {
    name: row.name ?? '',
    sort: Number(row.sort ?? 1),
    status: row.status ?? '启用',
  }
  dialogVisible.value = true
}

async function onSave() {
  if (!form.value.name) return
  saving.value = true
  try {
    if (editingId.value) {
      await categoryApi.update(editingId.value, form.value)
    } else {
      await categoryApi.create(form.value)
    }
    dialogVisible.value = false
    await fetchList()
  } finally {
    saving.value = false
  }
}

async function onDelete(row) {
  await ElMessageBox.confirm(`确定删除分类「${row.name}」吗？`, '提示', {
    type: 'warning',
    confirmButtonText: '删除',
    cancelButtonText: '取消',
  })
  await categoryApi.remove(row.id)
  await fetchList()
}

async function toggleStatus(row) {
  const nextStatus = row.status === '启用' ? '停用' : '启用'
  await categoryApi.update(row.id, { status: nextStatus })
  await fetchList()
}

onMounted(fetchList)
</script>