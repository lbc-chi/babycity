<template>
  <div class="qr-manager">
    <div class="qr-toolbar">
      <el-input v-model="searchText" placeholder="搜索快捷回复..." size="small" clearable style="width:200px" />
      <el-button size="small" type="primary" @click="showForm = true; editItem = null; form = { name: '', content: '', shortcutKey: '', category: 'common' }">
        新建回复
      </el-button>
    </div>
    <el-table :data="list" v-loading="loading" size="small" max-height="400" style="width:100%">
      <el-table-column prop="shortcutKey" label="快捷指令" width="120">
        <template #default="{ row }">
          <el-tag size="small" type="info">{{ row.shortcutKey || '-' }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="name" label="名称" width="120" />
      <el-table-column prop="content" label="内容" min-width="200" show-overflow-tooltip />
      <el-table-column prop="usageCount" label="使用次数" width="80" align="center" />
      <el-table-column label="操作" width="140" fixed="right">
        <template #default="{ row }">
          <el-button text size="small" @click="useReply(row)">使用</el-button>
          <el-button text size="small" @click="editItemHandler(row)">编辑</el-button>
          <el-popconfirm title="确定删除？" @confirm="deleteItem(row.id)">
            <template #reference>
              <el-button text size="small" type="danger">删除</el-button>
            </template>
          </el-popconfirm>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="showForm" :title="editItem ? '编辑快捷回复' : '新建快捷回复'" width="500px" append-to-body>
      <el-form :model="form" label-width="80px" size="small">
        <el-form-item label="名称">
          <el-input v-model="form.name" placeholder="回复名称" />
        </el-form-item>
        <el-form-item label="快捷指令">
          <el-input v-model="form.shortcutKey" placeholder="/refund, /shipping等" />
        </el-form-item>
        <el-form-item label="分类">
          <el-select v-model="form.category">
            <el-option label="通用" value="common" />
            <el-option label="售后" value="after_sale" />
            <el-option label="物流" value="shipping" />
            <el-option label="退款" value="refund" />
            <el-option label="商品" value="product" />
          </el-select>
        </el-form-item>
        <el-form-item label="内容">
          <el-input v-model="form.content" type="textarea" :rows="4" placeholder="回复内容" />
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

const emit = defineEmits(['use'])

const list = ref([])
const loading = ref(false)
const showForm = ref(false)
const saving = ref(false)
const editItem = ref(null)
const searchText = ref('')
const form = ref({ name: '', content: '', shortcutKey: '', category: 'common' })

const fetchList = async () => {
  loading.value = true
  try {
    const params = { pageSize: 50 }
    if (searchText.value) params.keyword = searchText.value
    const res = await csApi.getQuickReplyList(params)
    if (res.code === 200) {
      list.value = res.data?.list || res.data?.rows || []
    }
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

const useReply = (row) => {
  emit('use', row.content)
}

const editItemHandler = (row) => {
  editItem.value = row
  form.value = { name: row.name, content: row.content, shortcutKey: row.shortcutKey || '', category: row.category || 'common' }
  showForm.value = true
}

const saveItem = async () => {
  if (!form.value.content) { ElMessage.warning('请输入内容'); return }
  saving.value = true
  try {
    let res
    if (editItem.value) {
      res = await csApi.updateQuickReply(editItem.value.id, form.value)
    } else {
      res = await csApi.createQuickReply(form.value)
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
    const res = await csApi.deleteQuickReply(id)
    if (res.code === 200) {
      ElMessage.success('删除成功')
      fetchList()
    }
  } catch (e) {
    ElMessage.error('删除失败')
  }
}

onMounted(fetchList)
</script>
