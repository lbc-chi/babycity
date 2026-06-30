const WebSocket = require('ws');
// 客服WebSocket服务器
class CsWebSocketServer {
  constructor() {
    this.wss = null;
    this.adminClients = new Map();
    this.sessionSubscriptions = new Map();
    this._initialized = false;
  }
//初始化客服WebSocket服务器
  init(server) {
    if (this._initialized) return;
    this._initialized = true;

    this.wss = new WebSocket.Server({ noServer: true });

    server.on('upgrade', (request, socket, head) => {
      const urlPath = request.url || '';
      //用于判断一个字符串是否以指定的子字符串开头，返回布尔值 true 或 false。
      if (!urlPath.startsWith('/ws/cs')) return;
     //查找子字符串或数组元素第一次出现位置的方法。它返回找到的索引（从 0 开始），如果没找到则返回 -1。
      const queryStart = urlPath.indexOf('?');
      const queryStr = queryStart >= 0 ? urlPath.substring(queryStart + 1) : '';
      const params = new URLSearchParams(queryStr);
      const adminId = params.get('adminId');
      //判断是否有adminId参数，如果没有则关闭连接
      this.wss.handleUpgrade(request, socket, head, (ws) => {
        if (!adminId) {
          ws.close(4001, 'adminId required');
          return;
        }
        ws.adminId = adminId;
        ws.isAlive = true;

        if (!this.adminClients.has(adminId)) {
          this.adminClients.set(adminId, new Set());
        }
        this.adminClients.get(adminId).add(ws);
        //监听客户端消息
        ws.on('message', (raw) => {
          try {
            const data = JSON.parse(raw);
            this._handleMessage(ws, data);
          } catch (e) {
            console.error('[CS WS] Invalid message:', e);
          }
        });
        //监听客户端心跳响应
        ws.on('pong', () => { ws.isAlive = true; });
        //监听客户端关闭连接
        ws.on('close', () => { this._removeClient(ws); });
        //监听客户端错误
        ws.on('error', () => { this._removeClient(ws); });

        ws.send(JSON.stringify({
          type: 'cs_connected',
          adminId,
          message: '客服WebSocket已连接'
        }));
      });
    });
    //定时发送心跳包，检查客户端是否存活
    this.pingInterval = setInterval(() => {
      this.adminClients.forEach((clients) => {
        clients.forEach(ws => {
          if (ws.isAlive === false) {
            this._removeClient(ws);
            return ws.terminate();
          }
          ws.isAlive = false;
          ws.ping();
        });
      });
    }, 30000);
  }
//处理客服消息
  _handleMessage(ws, data) {
    switch (data.type) {
      case 'subscribe_session':
        this._subscribeSession(ws.adminId, data.sessionId);
        break;
      case 'unsubscribe_session':
        this._unsubscribeSession(ws.adminId, data.sessionId);
        break;
      case 'ping':
        ws.send(JSON.stringify({ type: 'pong' }));
        break;
    }
  }
//订阅客服会话
  _subscribeSession(adminId, sessionId) {
    if (!this.sessionSubscriptions.has(sessionId)) {
      this.sessionSubscriptions.set(sessionId, new Set());
    }
    this.sessionSubscriptions.get(sessionId).add(adminId);
  }
//取消订阅客服会话
  _unsubscribeSession(adminId, sessionId) {
    if (this.sessionSubscriptions.has(sessionId)) {
      this.sessionSubscriptions.get(sessionId).delete(adminId);
    }
  }
//移除客服客户端
  _removeClient(ws) {
    const adminId = ws.adminId;
    if (adminId && this.adminClients.has(adminId)) {
      this.adminClients.get(adminId).delete(ws);
      if (this.adminClients.get(adminId).size === 0) {
        this.adminClients.delete(adminId);
      }
    }
  }
//广播客服消息
  broadcastToAdmins(message, excludeAdminId = null) {
    const json = JSON.stringify(message);
    this.adminClients.forEach((clients, adminId) => {
      if (excludeAdminId && String(adminId) === String(excludeAdminId)) return;
      clients.forEach(ws => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(json);
        }
      });
    });
  }
//发送消息给指定客服
  sendToAdmin(adminId, message) {
    const clients = this.adminClients.get(String(adminId));
    if (!clients) return;
    const json = JSON.stringify(message);
    clients.forEach(ws => {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(json);
      }
    });
  }
//通知新消息
  notifyNewMessage(message) {
    this.broadcastToAdmins({ type: 'cs_message', message });
  }

//通知新会话
  notifyNewSession(session) {
    this.broadcastToAdmins({ type: 'cs_new_session', session });
  }

//通知会话更新
  notifySessionUpdate(session) {
    this.broadcastToAdmins({ type: 'cs_session_update', session });
  }

  stop() {
    if (this.pingInterval) clearInterval(this.pingInterval);
    this.adminClients.clear();
    if (this.wss) this.wss.close();
  }
}

module.exports = new CsWebSocketServer();
