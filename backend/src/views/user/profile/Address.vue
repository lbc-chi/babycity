<template>
  <el-card class="border-0 shadow-lg backdrop-blur-sm bg-white/90">
    <template #header>
      <div class="flex items-center justify-between">
        <div class="flex items-center">
          <el-icon :size="24" class="mr-3 text-blue-600"><Location /></el-icon>
          <span class="text-xl font-semibold text-gray-900">收货地址</span>
        </div>
        <el-button 
          type="primary" 
          size="large" 
          :icon="Plus" 
          @click="handleAddAddress"
        >
          添加地址
        </el-button>
      </div>
    </template>

    <div v-if="addressList.length === 0" class="text-center py-12">
      <el-icon :size="64" class="text-gray-300 mb-4"><LocationInformation /></el-icon>
      <p class="text-gray-500 mb-6">暂无收货地址，请添加您的收货地址</p>
      <el-button 
        type="primary" 
        size="large" 
        :icon="Plus"
        @click="handleAddAddress"
      >
        添加地址
      </el-button>
    </div>

    <div v-else class="space-y-6">
      <div 
        v-for="address in addressList" 
        :key="address.id"
        class="border rounded-lg p-6 hover:shadow-md transition-shadow"
        :class="{ 'border-blue-500 bg-blue-50': address.isDefault }"
      >
        <div class="flex items-start justify-between">
          <div class="flex-1">
            <div class="flex items-center mb-3">
              <span class="font-semibold text-gray-900 mr-3">{{ address.name }}</span>
              <span class="text-gray-600">{{ address.phone }}</span>
              <el-tag 
                v-if="address.isDefault" 
                type="primary" 
                size="small" 
                class="ml-3"
              >
                默认地址
              </el-tag>
            </div>
            
            <p class="text-gray-700 mb-2">
              {{ address.province }}{{ address.city }}{{ address.district }}{{ address.detail }}
            </p>
            
            <div class="flex items-center text-sm text-gray-500">
              <el-icon class="mr-1"><House /></el-icon>
              <span>{{ address.tag || '无标签' }}</span>
            </div>
          </div>
          
          <div class="flex items-center space-x-3">
            <el-button 
              v-if="!address.isDefault"
              link 
              size="small"
              @click="handleSetDefault(address.id)"
            >
              设为默认
            </el-button>
            <el-button 
              link 
              size="small"
              @click="handleEditAddress(address)"
            >
              编辑
            </el-button>
            <el-button 
              link 
              size="small"
              class="text-red-500"
              @click="handleDeleteAddress(address.id)"
            >
              删除
            </el-button>
          </div>
        </div>
      </div>
    </div>

    <!-- 添加/编辑地址对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="dialogTitle"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="addressFormRef"
        :model="addressForm"
        :rules="addressRules"
        label-width="80px"
        class="space-y-6"
      >
        <el-form-item label="收货人" prop="name">
          <el-input
            v-model="addressForm.name"
            placeholder="请输入收货人姓名"
            size="large"
          />
        </el-form-item>

        <el-form-item label="手机号" prop="phone">
          <el-input
            v-model="addressForm.phone"
            placeholder="请输入手机号"
            size="large"
          />
        </el-form-item>

        <el-form-item label="所在地区" prop="region">
          <el-cascader
            v-model="addressForm.region"
            :options="regionOptions"
            placeholder="请选择省市区"
            size="large"
            class="w-full"
          />
        </el-form-item>

        <el-form-item label="详细地址" prop="detail">
          <el-input
            v-model="addressForm.detail"
            type="textarea"
            :rows="3"
            placeholder="请输入详细地址，如街道、小区、楼栋号、门牌号等"
            size="large"
          />
        </el-form-item>

        <el-form-item label="地址标签" prop="tag">
          <el-select
            v-model="addressForm.tag"
            placeholder="请选择标签"
            size="large"
            class="w-full"
          >
            <el-option label="家" value="家" />
            <el-option label="公司" value="公司" />
            <el-option label="学校" value="学校" />
            <el-option label="其他" value="其他" />
          </el-select>
        </el-form-item>

        <el-form-item label="默认地址" prop="isDefault">
          <el-switch
            v-model="addressForm.isDefault"
            active-text="是"
            inactive-text="否"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <span class="dialog-footer">
          <el-button @click="dialogVisible = false">取消</el-button>
          <el-button type="primary" @click="handleSaveAddress" :loading="saving">
            保存
          </el-button>
        </span>
      </template>
    </el-dialog>
  </el-card>
</template>

<script setup>
import { ref, reactive, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Location,
  Plus,
  House,
  LocationInformation
} from '@element-plus/icons-vue'
import addressAPI from '@/api/address.js'

// 获取当前登录用户ID
const getCurrentUserId = () => {
  try {
    const userStr = sessionStorage.getItem('userInfo') || localStorage.getItem('userInfo')
    if (userStr) {
      const user = JSON.parse(userStr)
      return user.id || user.userId || null
    }
  } catch (e) {
    console.error('获取用户信息失败:', e)
  }
  return null
}

// 模拟用户ID（实际从登录状态获取）
const currentUserId = ref(getCurrentUserId())

const addressList = ref([])

const dialogVisible = ref(false)
const dialogTitle = ref('添加地址')
const saving = ref(false)
const addressFormRef = ref()
const editingAddressId = ref(null)

// 地址表单数据
const addressForm = reactive({
  name: '',
  phone: '',
  region: [],
  detail: '',
  tag: '',
  isDefault: false
})

// 地区选项（省市区三级联动）
const regionOptions = ref([
  {
    value: '110000',
    label: '北京市',
    children: [
      { value: '110100', label: '市辖区', children: [
        { value: '110101', label: '东城区' },
        { value: '110102', label: '西城区' },
        { value: '110105', label: '朝阳区' },
        { value: '110106', label: '丰台区' },
        { value: '110107', label: '石景山区' },
        { value: '110108', label: '海淀区' },
        { value: '110109', label: '门头沟区' },
        { value: '110111', label: '房山区' },
        { value: '110112', label: '通州区' },
        { value: '110113', label: '顺义区' },
        { value: '110114', label: '昌平区' },
        { value: '110115', label: '大兴区' },
        { value: '110116', label: '怀柔区' },
        { value: '110117', label: '平谷区' },
        { value: '110118', label: '密云区' },
        { value: '110119', label: '延庆区' }
      ]}
    ]
  },
  {
    value: '310000',
    label: '上海市',
    children: [
      { value: '310100', label: '市辖区', children: [
        { value: '310101', label: '黄浦区' },
        { value: '310104', label: '徐汇区' },
        { value: '310105', label: '长宁区' },
        { value: '310106', label: '静安区' },
        { value: '310107', label: '普陀区' },
        { value: '310109', label: '虹口区' },
        { value: '310110', label: '杨浦区' },
        { value: '310112', label: '闵行区' },
        { value: '310113', label: '宝山区' },
        { value: '310114', label: '嘉定区' },
        { value: '310115', label: '浦东新区' },
        { value: '310116', label: '金山区' },
        { value: '310117', label: '松江区' },
        { value: '310118', label: '青浦区' },
        { value: '310120', label: '奉贤区' },
        { value: '310151', label: '崇明区' }
      ]}
    ]
  },
  {
    value: '440000',
    label: '广东省',
    children: [
      { value: '440100', label: '广州市', children: [
        { value: '440103', label: '荔湾区' },
        { value: '440104', label: '越秀区' },
        { value: '440105', label: '海珠区' },
        { value: '440106', label: '天河区' },
        { value: '440111', label: '白云区' },
        { value: '440112', label: '黄埔区' },
        { value: '440113', label: '番禺区' },
        { value: '440114', label: '花都区' },
        { value: '440115', label: '南沙区' },
        { value: '440117', label: '从化区' },
        { value: '440118', label: '增城区' }
      ]},
      { value: '440300', label: '深圳市', children: [
        { value: '440303', label: '罗湖区' },
        { value: '440304', label: '福田区' },
        { value: '440305', label: '南山区' },
        { value: '440306', label: '宝安区' },
        { value: '440307', label: '龙岗区' },
        { value: '440308', label: '盐田区' },
        { value: '440309', label: '龙华区' },
        { value: '440310', label: '坪山区' },
        { value: '440311', label: '光明区' }
      ]}
    ]
  },
  {
    value: '330000',
    label: '浙江省',
    children: [
      { value: '330100', label: '杭州市', children: [
        { value: '330102', label: '上城区' },
        { value: '330105', label: '拱墅区' },
        { value: '330106', label: '西湖区' },
        { value: '330108', label: '滨江区' },
        { value: '330109', label: '萧山区' },
        { value: '330110', label: '余杭区' },
        { value: '330111', label: '富阳区' },
        { value: '330112', label: '临安区' },
        { value: '330113', label: '临平区' },
        { value: '330122', label: '桐庐县' },
        { value: '330127', label: '淳安县' }
      ]},
      { value: '330200', label: '宁波市', children: [
        { value: '330203', label: '海曙区' },
        { value: '330205', label: '江北区' },
        { value: '330206', label: '北仑区' },
        { value: '330211', label: '镇海区' },
        { value: '330212', label: '鄞州区' },
        { value: '330225', label: '象山县' },
        { value: '330226', label: '宁海县' },
        { value: '330281', label: '余姚市' },
        { value: '330282', label: '慈溪市' },
        { value: '330283', label: '奉化区' }
      ]}
    ]
  },
  {
    value: '320000',
    label: '江苏省',
    children: [
      { value: '320100', label: '南京市', children: [
        { value: '320102', label: '玄武区' },
        { value: '320104', label: '秦淮区' },
        { value: '320105', label: '建邺区' },
        { value: '320106', label: '鼓楼区' },
        { value: '320111', label: '浦口区' },
        { value: '320113', label: '栖霞区' },
        { value: '320114', label: '雨花台区' },
        { value: '320115', label: '江宁区' },
        { value: '320116', label: '六合区' },
        { value: '320117', label: '溧水区' },
        { value: '320118', label: '高淳区' }
      ]},
      { value: '320500', label: '苏州市', children: [
        { value: '320505', label: '虎丘区' },
        { value: '320506', label: '吴中区' },
        { value: '320507', label: '相城区' },
        { value: '320508', label: '姑苏区' },
        { value: '320509', label: '吴江区' },
        { value: '320555', label: '太仓市' },
        { value: '320581', label: '常熟市' },
        { value: '320582', label: '张家港市' },
        { value: '320583', label: '昆山市' }
      ]}
    ]
  }
])

// 表单验证规则
const addressRules = {
  name: [
    { required: true, message: '请输入收货人姓名', trigger: 'blur' },
    { min: 2, max: 20, message: '姓名长度在 2 到 20 个字符', trigger: 'blur' }
  ],
  phone: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '请输入正确的手机号', trigger: 'blur' }
  ],
  region: [
    { required: true, message: '请选择所在地区', trigger: 'change' }
  ],
  detail: [
    { required: true, message: '请输入详细地址', trigger: 'blur' },
    { min: 5, max: 200, message: '详细地址长度在 5 到 200 个字符', trigger: 'blur' }
  ]
}

// 添加地址
const handleAddAddress = () => {
  dialogTitle.value = '添加地址'
  editingAddressId.value = null
  resetAddressForm()
  dialogVisible.value = true
}

// 编辑地址
const handleEditAddress = (address) => {
  dialogTitle.value = '编辑地址'
  editingAddressId.value = address.id
  
  // 填充表单数据
  addressForm.name = address.name
  addressForm.phone = address.phone
  addressForm.region = [address.province, address.city, address.district]
  addressForm.detail = address.detail
  addressForm.tag = address.tag
  addressForm.isDefault = address.isDefault
  
  dialogVisible.value = true
}

// 删除地址
const handleDeleteAddress = async (id) => {
  try {
    await ElMessageBox.confirm(
      '确定要删除这个地址吗？',
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    await addressAPI.delete(id)
    addressList.value = addressList.value.filter(address => address.id !== id)
  } catch (error) {
    if (error !== 'cancel') {
      console.error('删除地址失败:', error)
    }
  }
}

// 设置默认地址
const handleSetDefault = async (id) => {
  try {
    await addressAPI.setDefaultAddress(currentUserId.value, id)
    addressList.value = addressList.value.map(address => ({
      ...address,
      isDefault: address.id === id
    }))
  } catch (error) {
    console.error('设置默认地址失败:', error)
  }
}

// 保存地址
const handleSaveAddress = async () => {
  try {
    await addressFormRef.value.validate()

    saving.value = true

    // 准备地址数据
    const addressData = {
      userId: currentUserId.value,
      name: addressForm.name,
      phone: addressForm.phone,
      province: addressForm.region[0] || '',
      city: addressForm.region[1] || '',
      district: addressForm.region[2] || '',
      detail: addressForm.detail,
      tag: addressForm.tag,
      isDefault: addressForm.isDefault
    }

    if (editingAddressId.value) {
      // 更新地址
      await addressAPI.updateAddress(editingAddressId.value, addressData)
      const index = addressList.value.findIndex(addr => addr.id === editingAddressId.value)
      if (index !== -1) {
        addressList.value[index] = {
          ...addressList.value[index],
          ...addressData
        }
      }
    } else {
      // 添加新地址
      const res = await addressAPI.addAddress(addressData)
      if (res.code === 200 && res.data) {
        // 如果设置为默认地址，取消其他地址的默认状态
        if (addressForm.isDefault) {
          addressList.value = addressList.value.map(addr => ({
            ...addr,
            isDefault: false
          }))
        }
        addressList.value.push(res.data)
      }
    }

    dialogVisible.value = false
    resetAddressForm()

  } catch (error) {
    console.error('保存地址失败:', error)
  } finally {
    saving.value = false
  }
}

// 加载地址列表
const loadAddresses = async () => {
  // 检查用户是否登录
  if (!currentUserId.value) {
    console.warn('[Address] 用户未登录，无法加载地址')
    addressList.value = []
    return
  }

  try {
    const res = await addressAPI.getAddresses(currentUserId.value)
    if (res.code === 200 && res.data) {
      addressList.value = res.data
    }
  } catch (error) {
    console.error('加载地址列表失败:', error)
    addressList.value = []
  }
}

// 重置地址表单
const resetAddressForm = () => {
  addressForm.name = ''
  addressForm.phone = ''
  addressForm.region = []
  addressForm.detail = ''
  addressForm.tag = ''
  addressForm.isDefault = false

  if (addressFormRef.value) {
    addressFormRef.value.clearValidate()
  }
}

// 组件挂载时加载地址数据
onMounted(() => {
  loadAddresses()
})
</script>

<style scoped>
:deep(.el-card) {
  @apply backdrop-blur-sm bg-white/90 border-0;
}

:deep(.el-dialog) {
  border-radius: 12px;
}

:deep(.el-dialog__header) {
  @apply border-b pb-4 mb-4;
}

:deep(.el-form-item__label) {
  @apply font-medium;
}
</style>
