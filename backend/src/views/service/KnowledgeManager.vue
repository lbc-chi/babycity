<template>
  <div class="knowledge-manager">
    <div class="km-toolbar">
      <el-input v-model="searchText" placeholder="搜索知识库..." size="small" clearable style="width:200px" @input="debounceSearch" />
      <el-select v-model="categoryFilter" placeholder="分类" size="small" clearable style="width:140px" @change="fetchList">
        <el-option v-for="c in categories" :key="c" :label="c" :value="c" />
      </el-select>
      <el-button size="small" type="primary" @click="showForm = true; editItem = null; resetForm()">新建知识</el-button>
    </div>
    <el-table :data="list" v-loading="loading" size="small" max-height="400" style="width:100%">
      <el-table-column prop="category" label="分类" width="100" />
      <el-table-column prop="question" label="问题" min-width="180" show-overflow-tooltip />
      <el-table-column prop="answer" label="答案" min-width="250" show-overflow-tooltip />
      <el-table-column prop="clickCount" label="点击量" width="70" align="center" />
      <el-table-column prop="effectiveRate" label="有效率" width="80" align="center">
        <template #default="{ row }">{{ row.effectiveRate ? (row.effectiveRate * 100).toFixed(0) + '%' : '-' }}</template>
      </el-table-column>
      <el-table-column label="操作" width="140" fixed="right">
        <template #default="{ row }">
          <el-button text size="small" @click="useItem(row)">使用</el-button>
          <el-button text size="small" @click="editItemHandler(row)">编辑</el-button>
          <el-popconfirm title="确定删除？" @confirm="deleteItem(row.id)">
            <template #reference>
              <el-button text size="small" type="danger">删除</el-button>
            </template>
          </el-popconfirm>
        </template>
      </el-table-column>
    </el-table>
    <el-empty v-if="!loading && list.length === 0" description="暂无数据" :image-size="60" />

    <el-dialog v-model="showForm" :title="editItem ? '编辑知识' : '新建知识'" width="600px" append-to-body>
      <el-form :model="form" label-width="80px" size="small">
        <el-form-item label="分类">
          <el-select v-model="form.category" placeholder="选择分类">
            <el-option label="售后" value="售后" />
            <el-option label="物流" value="物流" />
            <el-option label="退款" value="退款" />
            <el-option label="商品" value="商品" />
            <el-option label="账户" value="账户" />
            <el-option label="优惠券" value="优惠券" />
            <el-option label="其他" value="其他" />
          </el-select>
        </el-form-item>
        <el-form-item label="问题">
          <el-input v-model="form.question" placeholder="常见问题" />
        </el-form-item>
        <el-form-item label="关键词">
          <el-input v-model="form.keywords" placeholder="逗号分隔的关键词" />
        </el-form-item>
        <el-form-item label="答案">
          <el-input v-model="form.answer" type="textarea" :rows="6" placeholder="详细答案" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button size="small" @click="showForm = false">取消</el-button>
        <el-button size="small" type="primary" @click="saveItem" :loading="saving">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import * as csApi from '@/api/service-v2'

const emit = defineEmits(['select'])

const list = ref([])
const loading = ref(false)
const showForm = ref(false)
const saving = ref(false)
const editItem = ref(null)
const searchText = ref('')
const categoryFilter = ref('')
const categories = ref([])
const form = ref({ category: '', question: '', answer: '', keywords: '' })

let searchTimer = null
const debounceSearch = () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(fetchList, 300)
}

const resetForm = () => {
  form.value = { category: '', question: '', answer: '', keywords: '' }
}

const fetchList = async () => {
  loading.value = true
  try {
    const params = { pageSize: 50 }
    if (searchText.value) params.keyword = searchText.value
    if (categoryFilter.value) params.category = categoryFilter.value
    const res = await csApi.searchKnowledge(params)
    if (res.code === 200) {
      list.value = Array.isArray(res.data) ? res.data : (res.data?.list || res.data?.rows || [])
    }
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

const fetchCategories = async () => {
  try {
    const res = await csApi.getKnowledgeCategories()
    if (res.code === 200) {
      categories.value = Array.isArray(res.data) ? res.data : []
    }
  } catch (e) {}
}

const useItem = (row) => {
  emit('select', row)
}

const editItemHandler = (row) => {
  editItem.value = row
  form.value = {
    category: row.category || '',
    question: row.question || '',
    answer: row.answer || '',
    keywords: Array.isArray(row.keywords) ? row.keywords.join(', ') : (row.keywords || '')
  }
  showForm.value = true
}

const saveItem = async () => {
  if (!form.value.question || !form.value.answer) { ElMessage.warning('请填写问题和答案'); return }
  saving.value = true
  try {
    const data = {
      ...form.value,
      keywords: form.value.keywords ? form.value.keywords.split(/[,，]/).map(s => s.trim()).filter(Boolean) : []
    }
    let res
    if (editItem.value) {
      res = await csApi.updateKnowledge(editItem.value.id, data)
    } else {
      res = await csApi.createKnowledge(data)
    }
    if (res.code === 200) {
      ElMessage.success(editItem.value ? '更新成功' : '创建成功')
      showForm.value = false
      fetchList()
    }
  } catch (e) {
    ElMessage.error('操作失败')
  } finally {
    saving.value = false
  }
}

const deleteItem = async (id) => {
  try {
    const res = await csApi.deleteKnowledge(id)
    if (res.code === 200) {
      ElMessage.success('删除成功')
      fetchList()
    }
  } catch (e) {
    ElMessage.error('删除失败')
  }
}

onMounted(() => {
  fetchList()
  fetchCategories()
})
</script>
