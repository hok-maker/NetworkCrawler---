/**
文件夹模块命名：loggly的日志模块

utils/loggly/
├── core.js         # loggly核心功能
├── logMessage.js   # loggly消息功能
└── index.js        # loggly模块的统一接口

loggly的核心文件
负责配置Winston Loggly并提供基本的日志发送功能

注意：该文件所有函数 <禁止> 导出其他文件夹模块中
注意：随着模块的发展，可能会添加更多的函数。请定期查看此文件以了解最新的可用函数。
*/

// loggly日志库
const winston = require('winston');
const { Loggly } = require('winston-loggly-bulk');

// 配置 Winston Loggly
winston.add(new Loggly({
  token: process.env.LOGGLY_TOKEN,
  subdomain: process.env.LOGGLY_SUBDOMAIN,
  tags: ["Winston-NodeJS"],
  json: true
}));

/**
 * 通用loggly日志发送函数
 * @param {Object} logMessage - 要发送的日志消息对象
 * @returns {Promise<void>}
 */
async function sendLogToLoggly(logMessage) {
  try {
    winston.log('info', logMessage);
  } catch (error) {
    console.error("发送日志到 Loggly 时发生错误:", error);
  }
}

module.exports = {
  sendLogToLoggly     // 通用loggly日志发送函数
};

/**
* 重点：
1. 该文件所有函数只能导入对应文件模块的文件中
2. 所有该文件的函数，都需要导入 utils/loggly/index.js 文件中
3. 所有 utils/loggly 目录的函数，导入其他模块时，都必须通过 index.js 文件

* 文件使用说明:
以下示例只能导入 utils/loggly/index.js 文件中
-------------------------------
// 从 core.js 导入核心功能
const { 
    sendLogToLoggly              // 通用loggly日志发送函数
} = require('./core');
----------------------------------
*/