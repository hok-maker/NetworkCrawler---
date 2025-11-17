/**
 * 工具模块统一接口文件
 * 集中导出所有工具模块的功能
 */

// ---------------------- 导入模块 ----------------------
const {
    botEvents,           // 机器人事件发射器
    setBotStartTime,     // 设置机器人启动时间
    getBotStartTime      // 获取机器人启动时间
} = require('./botEvents');

const {
    errorHandler,                  // errorHandler函数
    handleMongoConnectionError,    // 处理 MongoDB 连接错误
    handleTimeoutError,            // 处理 TimeoutError 的函数
    handleQueryTooOldError,        // query is too old 错误
    handleDatabaseConnectionError, // 数据库连接错误
    handleUserBlockedBotError,     // 用户阻止机器人
    handleUnmodifiedMessageError,  // 消息未修改
    handleHtmlParseError,          // 处理HTML解析错误
    handleUndefinedErrors          // 处理未定义的所有其他错误
} = require('./errorUtils');

const {
    saveLogToLogMessage     // 保存日志到数据库
} = require('./logUtils');

const {
    deleteMessage,      // 删除消息
    sendMessage,        // 发送消息
} = require('./messageUtils/ctxHandlers');
    

// ---------------------- 导出模块 ----------------------
module.exports = {
    // Bot 事件相关工具
    botEvents,           // 机器人事件发射器
    setBotStartTime,     // 设置机器人启动时间
    getBotStartTime,     // 获取机器人启动时间

    // 错误处理工具
    errorHandler,                  // errorHandler函数
    handleMongoConnectionError,    // 处理 MongoDB 连接错误
    handleTimeoutError,            // 处理 TimeoutError 的函数
    handleQueryTooOldError,        // query is too old 错误
    handleDatabaseConnectionError, // 数据库连接错误
    handleUserBlockedBotError,     // 用户阻止机器人
    handleUnmodifiedMessageError,  // 消息未修改
    handleHtmlParseError,          // 处理HTML解析错误
    handleUndefinedErrors,         // 处理未定义的所有其他错误

    // 日志工具
    saveLogToLogMessage,    // 保存日志到数据库

    // CTX 消息处理工具
    deleteMessage,      // 删除消息
    sendMessage,        // 发送消息

};

/**
 * 使用示例（后台删除程序）：
 * 
 * const { 
 *   // Bot事件相关
 *   botEvents,           // 事件发射器
 *   setBotStartTime,     // 设置启动时间
 *   getBotStartTime,     // 获取启动时间
 *   
 *   // 错误处理相关
 *   errorHandler,        // 错误处理函数
 *   
 *   // 日志工具
 *   saveLogToLogMessage, // 保存日志到数据库
 *   
 *   // 消息处理
 *   deleteMessage,       // 删除消息
 *   sendMessage,         // 发送消息
 * } = require('../utils');
 * 
 * // 使用示例：
 * await deleteMessage(chatId, messageId);
 * await saveLogToLogMessage(null, "删除消息完成", "系统日志", "3");
 * 
 * 注意：只导入实际需要的函数
 */