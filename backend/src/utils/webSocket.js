class MarketingWebSocket {
  constructor() {
    this.ws = null
    this.url = null
    this.reconnectInterval = 3000
    this.reconnectAttempts = 0
    this.maxReconnectAttempts = 10
    this.isConnected = false
    this.onMessageCallbacks = {}
    this.clientId = null
  }

  connect(baseUrl = 'ws://localhost:3000') {
    if (this.ws && this.isConnected) {
      console.log('WebSocket already connected')
      return
    }

    this.url = `${baseUrl}/ws/marketing`

    try {
      this.ws = new WebSocket(this.url)

      this.ws.onopen = () => {
        console.log('WebSocket connected')
        this.isConnected = true
        this.reconnectAttempts = 0
      }

      this.ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data)
          console.log('Received message:', data)

          if (data.type === 'connected') {
            this.clientId = data.clientId
          }

          const callback = this.onMessageCallbacks[data.type]
          if (callback) {
            callback(data)
          }
        } catch (error) {
          console.error('Parse message error:', error)
        }
      }

      this.ws.onclose = () => {
        console.log('WebSocket closed')
        this.isConnected = false
        this.reconnect()
      }

      this.ws.onerror = (error) => {
        console.error('WebSocket error:', error)
      }
    } catch (error) {
      console.error('Connect error:', error)
      this.reconnect()
    }
  }

  reconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.log('Max reconnect attempts reached')
      return
    }

    this.reconnectAttempts++
    console.log(`Reconnecting (${this.reconnectAttempts}/${this.maxReconnectAttempts})...`)

    setTimeout(() => {
      this.connect()
    }, this.reconnectInterval)
  }

  send(data) {
    if (this.ws && this.isConnected) {
      this.ws.send(JSON.stringify(data))
    } else {
      console.error('WebSocket not connected')
    }
  }

  onMessage(messageType, callback) {
    this.onMessageCallbacks[messageType] = callback
  }

  offMessage(messageType) {
    delete this.onMessageCallbacks[messageType]
  }

  ping() {
    this.send({ type: 'ping' })
  }

  disconnect() {
    if (this.ws) {
      this.ws.close()
      this.ws = null
      this.isConnected = false
      this.onMessageCallbacks = {}
    }
  }
}

const marketingWS = new MarketingWebSocket()

export default marketingWS
