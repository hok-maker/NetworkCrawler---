/**
文件夹模块命名：错误处理工具模块

utils/errorUtils/
├── core.js         # 错误处理核心功能
├── errorFormat.js  # 错误格式化功能
└── index.js        # 错误处理模块的统一接口

错误处理格式化文件
提供各种特定错误的处理函数

注意：该文件所有函数 <禁止> 导出其他文件夹模块中
注意：随着模块的发展，可能会添加更多的函数。请定期查看此文件以了解最新的可用函数。
*/

// 从 utils/loggly 导入日志消息功能
const { 
  sendLogToLoggly,            // 通用loggly日志发送函数
  logResponseTimeToLoggly,    // Loggly的性能日志
  logError                    // Loggly的错误日志 
} = require('../loggly');

// 从 utils/botEvents 导入重启事件
const { botEvents } = require('../botEvents');

// 从 db.js 导入数据库功能
const { 
  connectDB,            // 课表数据库的连接函数
  connectDB2,           // 积分数据库的连接函数
  connectDB3,           // 联盟设置数据库的连接函数
} = require('../../db');

// 处理 MongoDB 连接错误
async function handleMongoConnectionError(error) {
try {
  const message = `检测到 MongoDB 连接问题：${error.message}`;
  logError(message, error, 'error');
  
  console.log("尝试重新连接所有数据库...");
  
  try {
    await Promise.all([connectDB(), connectDB2(), connectDB3()]);
    console.log("所有数据库重新连接成功。");
    return;
  } catch (reconnectError) {
    console.error("重新连接数据库失败:", reconnectError);
    logError("重新连接数据库失败", reconnectError, 'error');
  }
  
  console.log("数据库重连失败，准备重启机器人...");
  botEvents.emit('restartBot');
} catch (error) {
  logError("处理 MongoDB 连接错误时发生错误:", error, 'fatal');
}
}

// 处理 TimeoutError 的函数
async function handleTimeoutError(error) {
try {
  const message = `检测到 TimeoutError 错误，跳过处理。`;
  console.warn(message);
  logError(message, error, 'warn');
} catch (error) {
  logError("处理 TimeoutError 时发生错误:", error, 'error');
}
}

// query is too old 错误
async function handleQueryTooOldError(error) {
try {
  const message = `检测到 query is too old 错误，即将停止并尝试重新启动机器人。`;
  logError(message, error, 'error');
  botEvents.emit('restartBot');
} catch (error) {
  logError("处理 query is too old 错误时发生错误:", error, 'fatal');
}
}

// 数据库连接错误
async function handleDatabaseConnectionError(error) {
try {
  const message = `检测到可能的数据库连接问题，即将停止并尝试重新启动机器人。`;
  logError(message, error, 'error');
  botEvents.emit('restartBot');
} catch (error) {
  logError("处理数据库连接错误时发生错误:", error, 'fatal');
}
}

// 用户阻止机器人
function handleUserBlockedBotError() {
try {
  const message = `用户已拉黑机器人，停止发送消息。`;
  logError(message, null, 'warn');
} catch (error) {
  logError("处理用户阻止机器人错误时发生错误:", error, 'fatal');
}
}

// 消息未修改
function handleUnmodifiedMessageError() {
try {
  console.warn("忽略的错误：消息未修改");
} catch (error) {
  console.warn("处理消息未修改错误时发生错误:", error);
}
}

// 处理HTML解析错误
function handleHtmlParseError(error) {
try {
  const message = `检测到HTML解析错误：${error.response.description}`;
  console.warn(message);
  logError(message, error, 'warn');
} catch (error) {
  logError("处理HTML解析错误时发生错误:", error, 'error');
}
}

function handleUndefinedErrors(error) {
try {
  const detailedErrorMessage = `未解决错误：\n错误名：${error.name}\n位置：${error.location || '未知'}\n错误消息：${error.message}\n堆栈跟踪：${error.stack}`;
  logError(detailedErrorMessage, error, 'error');
} catch (error) {
  logError("处理未定义错误时发生错误:", error, 'fatal');
}
}

module.exports = {
handleMongoConnectionError,    // 处理 MongoDB 连接错误
handleTimeoutError,            // 处理 TimeoutError 的函数
handleQueryTooOldError,        // query is too old 错误
handleDatabaseConnectionError, // 数据库连接错误
handleUserBlockedBotError,     // 用户阻止机器人
handleUnmodifiedMessageError,  // 消息未修改
handleHtmlParseError,          // 处理HTML解析错误
handleUndefinedErrors          // 处理未定义的所有其他错误
};

/**
* 文件使用说明:
以下示例只能导入 utils/errorUtils/errorFormat.js 文件中
-------------------------------
// 从 errorFormat.js 导入错误处理功能
const { 
  handleMongoConnectionError,    // 处理 MongoDB 连接错误
  handleTimeoutError,            // 处理 TimeoutError 的函数
  handleQueryTooOldError,        // query is too old 错误
  handleDatabaseConnectionError, // 数据库连接错误
  handleUserBlockedBotError,     // 用户阻止机器人
  handleUnmodifiedMessageError,  // 消息未修改
  handleHtmlParseError,          // 处理HTML解析错误
  handleUndefinedErrors          // 处理未定义的所有其他错误
} = require('./errorFormat');
----------------------------------
*/