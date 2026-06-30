const axios = require('axios');
const crypto = require('crypto');

// 物流服务类
class LogisticsService {
  constructor() {
    // 快递鸟配置
    this.kdniaoConfig = {
      appId: process.env.KDNIAO_APP_ID || 'your-kdniao-app-id',
      appKey: process.env.KDNIAO_APP_KEY || 'your-kdniao-app-key',
      requestUrl: 'https://api.kdniao.com/Ebusiness/EbusinessOrderHandle.aspx'
    };
  }
  
  // 生成快递鸟签名
  generateKdniaoSignature(data) {
    const signString = data + this.kdniaoConfig.appKey;
    return crypto.createHash('md5').update(signString).digest('hex').toUpperCase();
  }
  
  // 生成运单号
  async generateWaybill(orderInfo) {
    const { shipperCode, sender, receiver, goods } = orderInfo;
    
    const requestData = {
      ShipperCode: shipperCode,
      OrderCode: orderInfo.orderNo,
      PayType: 1,
      ExpType: 1,
      Cost: orderInfo.shippingFee || 0,
      OtherCost: 0,
      Sender: sender,
      Receiver: receiver,
      Commodity: goods.map(item => ({
        GoodsName: item.name,
        GoodsQuantity: item.quantity,
        GoodsWeight: item.weight || 0.5,
        GoodsCode: item.sku,
        GoodsPrice: item.price
      })),
      Weight: orderInfo.totalWeight || 1,
      Quantity: orderInfo.totalQuantity || 1,
      Volume: 0,
      Remark: orderInfo.remark || ''
    };
    
    const data = JSON.stringify(requestData);
    const signature = this.generateKdniaoSignature(data);
    
    try {
      const response = await axios.post(this.kdniaoConfig.requestUrl, {
        RequestType: '1001',
        EBusinessID: this.kdniaoConfig.appId,
        DataSign: signature,
        DataType: 2,
        Data: data
      }, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      });
      
      if (response.data && response.data.Success) {
        return {
          success: true,
          waybillNo: response.data.Order['WayBillNo']
        };
      } else {
        return {
          success: false,
          message: response.data.Message || '生成运单号失败'
        };
      }
    } catch (error) {
      console.error('生成运单号失败:', error);
      return {
        success: false,
        message: '生成运单号失败'
      };
    }
  }
  
  // 查询物流轨迹
  async getLogisticsTrack(trackingNo, shipperCode) {
    const requestData = {
      OrderCode: '',
      ShipperCode: shipperCode,
      LogisticCode: trackingNo
    };
    
    const data = JSON.stringify(requestData);
    const signature = this.generateKdniaoSignature(data);
    
    try {
      const response = await axios.post(this.kdniaoConfig.requestUrl, {
        RequestType: '1002',
        EBusinessID: this.kdniaoConfig.appId,
        DataSign: signature,
        DataType: 2,
        Data: data
      }, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      });
      
      if (response.data && response.data.Success) {
        return {
          success: true,
          track: response.data.Traces || []
        };
      } else {
        return {
          success: false,
          message: response.data.Message || '查询物流轨迹失败'
        };
      }
    } catch (error) {
      console.error('查询物流轨迹失败:', error);
      return {
        success: false,
        message: '查询物流轨迹失败'
      };
    }
  }
  
  // 批量查询物流轨迹
  async batchGetLogisticsTrack(trackInfos) {
    if (!Array.isArray(trackInfos) || trackInfos.length === 0) {
      return { success: false, message: '轨迹信息不能为空' };
    }
    
    const results = [];
    for (const info of trackInfos) {
      const result = await this.getLogisticsTrack(info.trackingNo, info.shipperCode);
      results.push({
        trackingNo: info.trackingNo,
        shipperCode: info.shipperCode,
        ...result
      });
    }
    
    return {
      success: true,
      data: results
    };
  }
  
  // 获取物流公司列表
  async getShipperList() {
    const requestData = {};
    
    const data = JSON.stringify(requestData);
    const signature = this.generateKdniaoSignature(data);
    
    try {
      const response = await axios.post(this.kdniaoConfig.requestUrl, {
        RequestType: '2001',
        EBusinessID: this.kdniaoConfig.appId,
        DataSign: signature,
        DataType: 2,
        Data: data
      }, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      });
      
      if (response.data && response.data.Success) {
        return {
          success: true,
          shippers: response.data.Shippers || []
        };
      } else {
        return {
          success: false,
          message: response.data.Message || '获取物流公司列表失败'
        };
      }
    } catch (error) {
      console.error('获取物流公司列表失败:', error);
      return {
        success: false,
        message: '获取物流公司列表失败'
      };
    }
  }
  
  // 预估运费
  async calculateShippingFee(params) {
    const { shipperCode, senderProvince, senderCity, receiverProvince, receiverCity, weight, volume } = params;
    
    const requestData = {
      ShipperCode: shipperCode,
      SenderProvince: senderProvince,
      SenderCity: senderCity,
      SenderExpArea: '',
      ReceiverProvince: receiverProvince,
      ReceiverCity: receiverCity,
      ReceiverExpArea: '',
      Weight: weight || 1,
      Volume: volume || 0,
      GoodsValue: 0
    };
    
    const data = JSON.stringify(requestData);
    const signature = this.generateKdniaoSignature(data);
    
    try {
      const response = await axios.post(this.kdniaoConfig.requestUrl, {
        RequestType: '1003',
        EBusinessID: this.kdniaoConfig.appId,
        DataSign: signature,
        DataType: 2,
        Data: data
      }, {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        }
      });
      
      if (response.data && response.data.Success) {
        return {
          success: true,
          fee: response.data.ShippingFee || 0
        };
      } else {
        return {
          success: false,
          message: response.data.Message || '预估运费失败'
        };
      }
    } catch (error) {
      console.error('预估运费失败:', error);
      return {
        success: false,
        message: '预估运费失败'
      };
    }
  }
}

module.exports = new LogisticsService();