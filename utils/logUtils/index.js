/**
 * 日志工具模块（后台删除程序专用版）
 * 
 * 该模块为后台删除程序提供日志功能：
 * - saveLogToLogMessage: 保存系统日志到数据库
 * 
 * 使用示例：
 * ```javascript
 * const { saveLogToLogMessage } = require('./utils/logUtils');
 * 
 * // 记录后台删除操作日志
 * await saveLogToLogMessage(null, "删除了消息ID: 12345", "系统日志", "3");
 * 
 * // 记录后台程序状态
 * await saveLogToLogMessage(null, "后台删除程序启动", "系统日志", "2");
 * ```
 * 
 * 注意事项：
 * 1. 适用于后台程序的系统日志记录
 * 2. 不需要用户交互上下文
 * 3. 支持多种日志类型和优先级
 * 4. 日志自动保存到数据库供其他程序处理
 * 
 * @module logUtils
 */

// ----------------------  导入模块  ----------------------

const { 
    saveLogToLogMessage 
} = require('./logsave');

// ----------------------  导出接口  ----------------------
module.exports = {
    
    // 日志保存函数
    saveLogToLogMessage,   // 保存日志到数据库
};