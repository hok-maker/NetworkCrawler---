/**
文件夹模块命名：错误处理工具模块

utils/errorUtils/
├── core.js         # 错误处理核心功能
├── errorFormat.js  # 错误格式化功能
└── index.js        # 错误处理模块的统一接口

错误处理工具的导出文件
统一导出错误处理相关的所有函数

注意：该文件是错误处理模块的唯一导出文件
注意：其他模块应该只从这个文件导入错误处理相关的函数
*/

// 从 core.js 导入错误处理功能
const { 
  errorHandler           // errorHandler函数
} = require('./core');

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

module.exports = {
  errorHandler,                  // errorHandler函数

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
* 重点：
1. 该文件是错误处理模块的唯一导出文件
2. 其他模块应该只从这个文件导入错误处理相关的函数

* 文件使用说明:
以下是使用示例
-------------------------------
// 从主程序目录导入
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
} = require('./utils/errorUtils');

// 从其他 utils 目录导入
const { errorHandler } = require('../errorUtils');

// 在 GramJS 中使用
global.bot.addEventHandler(async (update) => {
  try {
    // 业务逻辑处理
  } catch (error) {
    await errorHandler(error);
  }
});
----------------------------------
*/