const refundConfig = require('../config/refundConfig');

class RefundLogger {
  constructor() {
    this.PREFIX = '[Refund]';
    this.LEVELS = {
      INFO: 'ℹ️',
      SUCCESS: '✅',
      WARN: '⚠️',
      ERROR: '❌',
      DEBUG: '🔍'
    };
  }

  formatTimestamp() {
    return new Date().toLocaleString('zh-CN', {
      hour12: false,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      fractionalSecondDigits: 3
    });
  }

  log(level, action, step, message, data = {}) {
    const timestamp = this.formatTimestamp();
    const icon = this.LEVELS[level] || '';
    const prefix = `${this.PREFIX} ${action}`;
    
    let logMessage = `${timestamp} ${icon} ${prefix}`;
    
    if (step) {
      logMessage += ` | Step ${step}: ${message}`;
    } else {
      logMessage += ` | ${message}`;
    }
    
    if (Object.keys(data).length > 0) {
      logMessage += `\n   📊 数据: ${JSON.stringify(data, null, 2)}`;
    }
    
    switch (level) {
      case 'ERROR':
        console.error(logMessage);
        break;
      case 'WARN':
        console.warn(logMessage);
        break;
      default:
        console.log(logMessage);
    }
    
    return logMessage;
  }

  start(action, req) {
    this.log('INFO', action, null, '开始处理请求', {
      url: req.originalUrl || req.url,
      method: req.method,
      userId: req.user?.id,
      userType: req.user?.type,
      params: req.params,
      timestamp: new Date().toISOString()
    });
  }

  success(action, summary) {
    this.log('SUCCESS', action, null, '操作成功完成', {
      ...summary,
      completedAt: new Date().toISOString()
    });
  }

  stepPass(action, stepNum, description, details = {}) {
    this.log('SUCCESS', action, stepNum, description, details);
  }

  stepFail(action, stepNum, description, errorDetails = {}) {
    this.log('ERROR', action, stepNum, `失败 - ${description}`, errorDetails);
  }

  warn(action, message, data = {}) {
    this.log('WARN', action, null, message, data);
  }

  error(action, stepNum, error, additionalInfo = {}) {
    const errorData = {
      errorMessage: error.message,
      errorStack: error.stack ? error.stack.split('\n').slice(0, 5).join('\n') : undefined,
      ...additionalInfo
    };
    
    this.log('ERROR', action, stepNum, `异常捕获`, errorData);
  }

  debug(action, message, data = {}) {
    this.log('DEBUG', action, null, message, data);
  }

  info(action, message, data = {}) {
    this.log('INFO', action, null, message, data);
  }

  transactionStatus(action, isCommitted, hasError = false) {
    if (isCommitted && !hasError) {
      this.log('SUCCESS', action, 'TX', '事务已提交');
    } else if (!isCommitted && hasError) {
      this.log('ERROR', action, 'TX', '事务已回滚');
    } else if (isCommitted && hasError) {
      this.log('WARN', action, 'TX', '事务已提交但后续操作出错');
    }
  }

  generateErrorReport(action, steps) {
    console.log(`\n${'='.repeat(80)}`);
    console.log(`${this.PREFIX} ${action} - 错误报告`);
    console.log(`${'='.repeat(80)}`);
    
    steps.forEach((step, index) => {
      const status = step.success ? '✅ PASS' : '❌ FAIL';
      console.log(`[Step ${index + 1}] ${status} - ${step.description}`);
      
      if (!step.success && step.error) {
        console.log(`   原因: ${step.error}`);
        if (step.details) {
          console.log(`   详情: ${JSON.stringify(step.details)}`);
        }
      }
    });
    
    console.log(`${'='.repeat(80)}\n`);
  }
}

module.exports = new RefundLogger();