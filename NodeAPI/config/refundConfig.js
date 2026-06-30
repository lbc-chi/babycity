const refundConfig = {
  reasons: [
    { key: 'not_want', label: '不想要了/拍错了', type: 'user' },
    { key: 'quality_issue', label: '商品质量问题', type: 'quality' },
    { key: 'damaged', label: '商品破损/污渍', type: 'quality' },
    { key: 'wrong_item', label: '发错货/少发', type: 'logistics' },
    { key: 'late_delivery', label: '物流太慢/未收到', type: 'logistics' },
    { key: 'fake_description', label: '商品描述不符', type: 'description' },
    { key: 'price_diff', label: '价格问题', type: 'price' },
    { key: 'other', label: '其他原因', type: 'other' }
  ],
  
  allowedOrderStatusesForRefund: ['payment_confirmed', 'pending_shipment', 'shipped', 'delivered', 'completed'],
  
  defaultRefundType: 'full',
  
  refundStatuses: {
    pending: '待审核',
    approved: '已处理',
    rejected: '已拒绝',
    cancelled: '已撤销'
  },
  
  reviewRemarks: {
    approve: '管理员审核通过',
    reject: '管理员拒绝退款',
    adminCancel: '管理员撤销',
    userCancel: '用户自行撤销'
  },
  
  timelineActionTexts: {
    refund_request: '申请退款',
    refund_approve: '审核通过',
    refund_reject: '审核拒绝',
    refund_cancel: '撤销退款'
  },
  
  refundNoPrefix: 'RF',
  
  defaultRollbackStatus: null
};

module.exports = refundConfig;