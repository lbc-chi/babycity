import { defineStore } from 'pinia'
import { ref, reactive } from 'vue'
import OrderAPI from '@/api/order'

export const useOrderStore = defineStore('order', () => {
  // 订单列表数据
  const orderList = ref([])
  
  // 分页信息
  const pagination = reactive({
    currentPage: 1,
    pageSize: 10,
    total: 0,
    totalPages: 0
  })
  
  // 筛选条件
  const filterParams = reactive({
    status: '',
    keyword: '',
    startDate: '',
    endDate: ''
  })
  
  // 加载状态
  const loading = ref(false)
  
  // 选中的订单ID
  const selectedOrderIds = ref([])
  
  // 当前查看的订单详情
  const currentOrderDetail = ref(null)
  
  // 获取订单列表
  const fetchOrders = async (params = {}) => {
    loading.value = true
    try {
      const queryParams = {
        currentPage: params.currentPage || pagination.currentPage,
        pageSize: params.pageSize || pagination.pageSize,
        ...filterParams,
        ...params
      }
      
      const res = await OrderAPI.getList(queryParams)
      if (res.code === 200) {
        orderList.value = res.data.list || []
        pagination.total = res.data.pagination?.total || 0
        pagination.totalPages = Math.ceil(pagination.total / pagination.pageSize)
        
        // 更新分页信息
        if (params.currentPage) pagination.currentPage = params.currentPage
        if (params.pageSize) pagination.pageSize = params.pageSize
      }
      return res
    } catch (error) {
      console.error('获取订单列表失败:', error)
      throw error
    } finally {
      loading.value = false
    }
  }
  
  // 获取订单详情
  const fetchOrderDetail = async (id) => {
    try {
      const res = await OrderAPI.getDetail(id)
      if (res.code === 200) {
        currentOrderDetail.value = res.data
      }
      return res
    } catch (error) {
      console.error('获取订单详情失败:', error)
      throw error
    }
  }
  
  // 更新订单状态
  const updateOrderStatus = async (id, status) => {
    try {
      const res = await OrderAPI.updateStatus(id, status)
      if (res.code === 200) {
        // 更新本地列表中的订单状态
        const index = orderList.value.findIndex(order => order.id === id)
        if (index !== -1) {
          orderList.value[index] = { ...orderList.value[index], ...res.data }
        }
        
        // 如果当前查看的订单详情是同一个订单，也更新详情
        if (currentOrderDetail.value && currentOrderDetail.value.id === id) {
          currentOrderDetail.value = { ...currentOrderDetail.value, ...res.data }
        }
      }
      return res
    } catch (error) {
      console.error('更新订单状态失败:', error)
      throw error
    }
  }
  
  // 发货操作
  const shipOrder = async (id, trackingNo, carrier) => {
    try {
      const res = await OrderAPI.shipOrder(id, trackingNo, carrier)
      if (res.code === 200) {
        // 更新本地列表中的订单状态
        const index = orderList.value.findIndex(order => order.id === id)
        if (index !== -1) {
          orderList.value[index] = { ...orderList.value[index], ...res.data }
        }
        
        // 如果当前查看的订单详情是同一个订单，也更新详情
        if (currentOrderDetail.value && currentOrderDetail.value.id === id) {
          currentOrderDetail.value = { ...currentOrderDetail.value, ...res.data }
        }
      }
      return res
    } catch (error) {
      console.error('发货失败:', error)
      throw error
    }
  }
  
  // 批量操作
  const batchOperation = async (action, orderIds) => {
    try {
      const res = await OrderAPI.batchOperation(action, orderIds)
      if (res.code === 200) {
        // 如果是取消操作，需要更新本地列表
        if (action === 'cancel') {
          await fetchOrders({ currentPage: pagination.currentPage })
        }
      }
      return res
    } catch (error) {
      console.error('批量操作失败:', error)
      throw error
    }
  }
  
  // 更新筛选条件
  const updateFilterParams = (params) => {
    Object.assign(filterParams, params)
  }
  
  // 重置筛选条件
  const resetFilterParams = () => {
    filterParams.status = ''
    filterParams.keyword = ''
    filterParams.startDate = ''
    filterParams.endDate = ''
  }
  
  // 切换订单选择
  const toggleOrderSelection = (id) => {
    const index = selectedOrderIds.value.indexOf(id)
    if (index === -1) {
      selectedOrderIds.value.push(id)
    } else {
      selectedOrderIds.value.splice(index, 1)
    }
  }
  
  // 全选/取消全选
  const toggleSelectAll = () => {
    if (selectedOrderIds.value.length === orderList.value.length) {
      selectedOrderIds.value = []
    } else {
      selectedOrderIds.value = orderList.value.map(order => order.id)
    }
  }
  
  // 清空选择
  const clearSelection = () => {
    selectedOrderIds.value = []
  }
  
  // 清空订单详情
  const clearOrderDetail = () => {
    currentOrderDetail.value = null
  }
  
  return {
    // 状态
    orderList,
    pagination,
    filterParams,
    loading,
    selectedOrderIds,
    currentOrderDetail,
    
    // 方法
    fetchOrders,
    fetchOrderDetail,
    updateOrderStatus,
    shipOrder,
    batchOperation,
    updateFilterParams,
    resetFilterParams,
    toggleOrderSelection,
    toggleSelectAll,
    clearSelection,
    clearOrderDetail
  }
}, {
  // 持久化配置
  persist: {
    key: 'order-store',
    storage: localStorage,
    paths: ['filterParams', 'pagination.currentPage', 'pagination.pageSize']
  }
})