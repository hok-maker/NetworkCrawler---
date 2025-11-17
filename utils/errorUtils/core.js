/**
文件夹模块命名：错误处理工具模块

utils/errorUtils/
├── core.js         # 错误处理核心功能
├── errorFormat.js  # 错误格式化功能
└── index.js        # 错误处理模块的统一接口

错误处理的核心文件
提供主要的错误处理逻辑

注意：该文件所有函数 <禁止> 导出其他文件夹模块中
注意：随着模块的发展，可能会添加更多的函数。请定期查看此文件以了解最新的可用函数。
*/

// 从 utils/loggly 导入日志消息功能
const { 
  sendLogToLoggly,            // 通用loggly日志发送函数
  logResponseTimeToLoggly,    // Loggly的性能日志
  logError                    // Loggly的错误日志 
} = require('../loggly');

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

// errorHandler函数
async function errorHandler(err) {
try {
  logError("errorHandler 被调用", null, 'info');

  if (!err) {
    logError("错误对象为空", null, 'warn');
    return;
  }
  logError(`发生系统错误: ${err}`, err, 'error');

  switch (true) {
    case err.toString().includes("message is not modified"):
      handleUnmodifiedMessageError();
      break;
    case err instanceof TypeError && (err.message.includes("Cannot read properties of undefined") || err.message.includes("Cannot read property of undefined")):
      await handleDatabaseConnectionError(err);
      break;
    case err.response && err.response.error_code === 403 && err.response.description.includes("bot was blocked by the user"):
      handleUserBlockedBotError();
      break;
    case err.response && err.response.error_code === 400 && err.response.description.includes("query is too old"):
      await handleQueryTooOldError(err);
      break;
    case err.name === 'TimeoutError':
      await handleTimeoutError(err);
      break;
    case err.response && err.response.error_code === 400 && err.response.description.includes("can't parse entities"):
      handleHtmlParseError(err);
      break;
    case err.name === 'MongoServerSelectionError' || err.message.includes('MongoServerSelectionError'):
      await handleMongoConnectionError(err);
      break;
    default:
      handleUndefinedErrors(err);
      break;
  }
} catch (error) {
  logError("在 errorHandler 中发生未捕获的错误:", error, 'fatal');
}
}

module.exports = {
errorHandler           // errorHandler函数
};

/**
* 文件使用说明:
以下示例只能导入 utils/errorUtils/core.js 文件中
-------------------------------
// 从 core.js 导入错误处理功能
const { 
  errorHandler           // errorHandler函数
} = require('./core');
----------------------------------
*/
