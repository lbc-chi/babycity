const WebSocket = require('ws');

class WebSocketService {
  constructor() {
    this.wss = null;
    this.clients = new Map();
    this.isInitialized = false;
  }

  initialize(server) {
    if (this.isInitialized) return;

    this.wss = new WebSocket.Server({ server, path: '/ws/marketing' });

    this.wss.on('connection', (ws, req) => {
      const clientId = this.generateClientId();
      ws.clientId = clientId;
      ws.isAlive = true;

      this.clients.set(clientId, ws);

      console.log(`WebSocket client connected: ${clientId}`);

      ws.on('message', (message) => {
        this.handleMessage(ws, message);
      });

      ws.on('close', () => {
        this.clients.delete(clientId);
        console.log(`WebSocket client disconnected: ${clientId}`);
      });

      ws.on('pong', () => {
        ws.isAlive = true;
      });

      this.sendToClient(ws, {
        type: 'connected',
        clientId: clientId,
        message: 'Connected to marketing WebSocket service'
      });
    });

    this.setupHeartbeat();
    this.isInitialized = true;
    console.log('WebSocket service initialized');
  }

  generateClientId() {
    return `client_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  handleMessage(ws, message) {
    try {
      const data = JSON.parse(message);

      switch (data.type) {
        case 'ping':
          this.sendToClient(ws, { type: 'pong', timestamp: Date.now() });
          break;
        default:
          break;
      }
    } catch (error) {
      console.error('WebSocket message handling error:', error);
    }
  }

  sendToClient(ws, data) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(data));
    }
  }

  broadcastToAll(data) {
    const message = JSON.stringify(data);
    const deadClients = [];

    for (const [clientId, ws] of this.clients.entries()) {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(message);
      } else {
        deadClients.push(clientId);
      }
    }

    deadClients.forEach(clientId => {
      this.clients.delete(clientId);
    });
  }

  setupHeartbeat() {
    const interval = setInterval(() => {
      if (!this.wss) return;

      this.wss.clients.forEach(ws => {
        if (ws.isAlive === false) {
          ws.terminate();
          return;
        }
        ws.isAlive = false;
        ws.ping();
      });
    }, 30000);

    this.wss.on('close', () => {
      clearInterval(interval);
    });
  }

  getStats() {
    return {
      totalClients: this.clients.size
    };
  }
}

module.exports = new WebSocketService();
