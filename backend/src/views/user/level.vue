<template>
  <div class="member-level-page">
    <div class="page-header">
      <h2>会员等级管理</h2>
      <el-button type="primary" @click="showCreateDialog">添加等级</el-button>
    </div>

    <el-table :data="levels" stripe border style="width: 100%">
      <el-table-column prop="level" label="等级值" width="100" align="center" />
      <el-table-column prop="name" label="等级名称" width="140" />
      <el-table-column prop="minPoints" label="最低积分" width="120" align="center" />
      <el-table-column prop="maxPoints" label="最高积分" width="120" align="center" />
      <el-table-column prop="discountRate" label="折扣率(%)" width="120" align="center">
        <template #default="{ row }">
          <span v-if="row.discountRate <= 0">-</span>
          <span v-else>{{ row.discountRate }}%</span>
        </template>
      </el-table-column>
      <el-table-column prop="benefits" label="权益说明" min-width="200">
        <template #default="{ row }">
          <span v-if="!row.benefits" class="text-muted">-</span>
          <span v-else>{{ row.benefits }}</span>
        </template>
      </el-table-column>
      <el-table-column prop="icon" label="图标" width="80" align="center">
        <template #default="{ row }">
          <span v-if="row.icon">{{ row.icon }}</span>
          <span v-else class="text-muted">-</span>
        </template>
      </el-table-column>
      <el-table-column label="操作" width="200" align="center" fixed="right">
        <template #default="{ row }">
          <el-button size="small" type="primary" link @click="showEditDialog(row)">编辑</el-button>
          <el-button size="small" type="danger" link @click="handleDelete(row)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="dialogVisible" :title="isEditing ? '编辑会员等级' : '添加会员等级'" width="520px">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="100px">
        <el-form-item label="等级名称" prop="name">
          <el-input v-model="form.name" placeholder="例如：黄金会员" />
        </el-form-item>
        <el-form-item label="等级值" prop="level">
          <el-input-number v-model="form.level" :min="0" :max="10" />
          <span class="form-tip">数字越小等级越低，0为普通会员</span>
        </el-form-item>
        <el-form-item label="最低积分" prop="minPoints">
          <el-input-number v-model="form.minPoints" :min="0" :step="100" />
        </el-form-item>
        <el-form-item label="最高积分" prop="maxPoints">
          <el-input-number v-model="form.maxPoints" :min="0" :step="100" />
        </el-form-item>
        <el-form-item label="折扣率(%)">
          <el-input-number v-model="form.discountRate" :min="0" :max="100" :step="5" />
          <span class="form-tip">设置为0表示无折扣，100表示全价</span>
        </el-form-item>
        <el-form-item label="权益说明">
          <el-input v-model="form.benefits" type="textarea" :rows="3" placeholder="会员权益说明，用逗号分隔" />
        </el-form-item>
        <el-form-item label="图标">
          <el-input v-model="form.icon" placeholder="图标emoji或class名" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSave" :loading="saving">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { getMemberLevelList, createMemberLevel, updateLevelDefinition, deleteMemberLevel } from '@/api/member'
import { ElMessage, ElMessageBox } from 'element-plus'

const levels = ref([])
const dialogVisible = ref(false)
const isEditing = ref(false)
const saving = ref(false)
const formRef = ref(null)
const defaultForm = { name: '', level: 0, minPoints: 0, maxPoints: 0, discountRate: 100, benefits: '', icon: '' }
const form = ref({ ...defaultForm })
const rules = {
  name: [{ required: true, message: '请输入等级名称', trigger: 'blur' }],
  level: [{ required: true, message: '请输入等级值', trigger: 'blur' }]
}

const fetchLevels = async () => {
  try {
    const res = await getMemberLevelList()
    levels.value = res.data || []
  } catch (e) {
    console.error('Failed to fetch levels:', e)
  }
}

const showCreateDialog = () => {
  isEditing.value = false
  form.value = { ...defaultForm }
  dialogVisible.value = true
}

const showEditDialog = (row) => {
  isEditing.value = true
  form.value = { ...row }
  dialogVisible.value = true
}

const handleSave = async () => {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    if (isEditing.value) {
      await updateLevelDefinition(form.value.id, form.value)
      ElMessage.success('更新成功')
    } else {
      await createMemberLevel(form.value)
      ElMessage.success('创建成功')
    }
    dialogVisible.value = false
    await fetchLevels()
  } catch (e) {
    ElMessage.error(e.message || '操作失败')
  } finally {
    saving.value = false
  }
}

const handleDelete = (row) => {
  ElMessageBox.confirm(`确定要删除等级"${row.name}"吗？`, '提示', { type: 'warning' }).then(async () => {
    await deleteMemberLevel(row.id)
    ElMessage.success('删除成功')
    await fetchLevels()
  }).catch(() => {})
}

onMounted(() => {
  fetchLevels()
})
</script>

<style scoped>
.member-level-page {
  padding: 20px;
}
.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
}
.page-header h2 {
  margin: 0;
  font-size: 20px;
}
.form-tip {
  margin-left: 10px;
  font-size: 12px;
  color: #999;
}
.text-muted {
  color: #bbb;
}
</style>