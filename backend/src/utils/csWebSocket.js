class CsWebSocket {
  constructor() {
    this.ws = null
    this.adminId = null
    this.reconnectTimer = null
    this.reconnectAttempts = 0
    this.maxReconnectAttempts = 10
    this.onMessageCallback = null
    this.onNewSessionCallback = null
    this.onSessionUpdateCallback = null
    this.onUserMessageCallback = null
    this.listeners = {}
  }

  connect(adminId) {
    this.adminId = adminId
    this._doConnect()
  }

  _doConnect() {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return
    }

    const protocol = location.protocol === 'https:' ? 'wss:' : 'ws:'
    const host = location.host
    const url = `${protocol}//${host}/ws/cs?adminId=${this.adminId}`

    try {
      this.ws = new WebSocket(url)
    } catch (e) {
      console.error('[CS WS] 创建连接失败:', e)
      this._scheduleReconnect()
      return
    }

    this.ws.onopen = () => {
      this.reconnectAttempts = 0
      this.emit('connected')
    }

    this.ws.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data)
        this._handleMessage(data)
      } catch (e) {
        console.error('[CS WS] 消息解析失败:', e)
      }
    }

    this.ws.onclose = (event) => {
      if (!event.wasClean) {
        this._scheduleReconnect()
      }
    }

    this.ws.onerror = () => {
      this.ws?.close()
    }
  }

  _scheduleReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) return
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer)

    const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000)
    this.reconnectAttempts++
    this.reconnectTimer = setTimeout(() => this._doConnect(), delay)
  }

  _handleMessage(data) {
    switch (data.type) {
      case 'cs_connected':
        break
      case 'cs_message':
        if (this.onMessageCallback) {
          this.onMessageCallback(data.message)
        }
        break
      case 'cs_new_session':
        if (this.onNewSessionCallback) {
          this.onNewSessionCallback(data.session)
        }
        break
      case 'cs_session_update':
        if (this.onSessionUpdateCallback) {
          this.onSessionUpdateCallback(data.session)
        }
        break
    }
  }

  subscribeSession(sessionId) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'subscribe_session', sessionId }))
    }
  }

  unsubscribeSession(sessionId) {
    if (this.ws?.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'unsubscribe_session', sessionId }))
    }
  }

  onMessage(callback) {
    this.onMessageCallback = callback
  }

  onNewSession(callback) {
    this.onNewSessionCallback = callback
  }

  onSessionUpdate(callback) {
    this.onSessionUpdateCallback = callback
  }

  on(event, callback) {
    if (!this.listeners[event]) this.listeners[event] = []
    this.listeners[event].push(callback)
  }

  off(event, callback) {
    if (!this.listeners[event]) return
    this.listeners[event] = this.listeners[event].filter(cb => cb !== callback)
  }

  emit(event, data) {
    if (this.listeners[event]) {
      this.listeners[event].forEach(cb => cb(data))
    }
  }

  disconnect() {
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer)
      this.reconnectTimer = null
    }
    if (this.ws) {
      this.ws.onclose = null
      this.ws.close()
      this.ws = null
    }
    this.listeners = {}
  }
}

const csWebSocket = new CsWebSocket()
export default csWebSocket
