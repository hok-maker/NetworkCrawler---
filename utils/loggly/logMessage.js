/**
文件夹模块命名：loggly的日志模块

utils/loggly/
├── core.js         # loggly核心功能
├── logMessage.js   # loggly消息功能
└── index.js        # loggly模块的统一接口

loggly的信息文件
提供性能日志和错误日志的格式化和发送功能

注意：该文件所有函数 <禁止> 导出其他文件夹模块中
注意：随着模块的发展，可能会添加更多的函数。请定期查看此文件以了解最新的可用函数。
*/

// ----------------------  导入模块  ----------------------
// 从 core.js 导入核心功能
const { 
  sendLogToLoggly              // 通用loggly日志发送函数
} = require('./core');

// 从 utils/timeUtils 导入时间工具功能
const { 
  formatTimeToHKHour,   // 格式化时间为：14:30
  formatDateToHK,       // 格式化日期为：2023-05-20
  formatTimeToHKSimple, // 格式化时间为：3月18日
  formatTimeToHKCustom, // 格式化时间为：2024-02-01 00:05
  formatTimeToHKYMD,    // 格式化时间为: 2024年1月11日 12点39分
  formatTimeToHK        // 转换时间为完: 2024年1月11日 12:39
} = require('../timeUtils'); 
// ----------------------  导入模块  ----------------------

// Loggly的性能日志
async function logResponseTimeToLoggly(command, startTime) {
try {
  // 计算命令响应时间
  const endTime = new Date();
  const responseTime = endTime - startTime; // 响应时间，单位为毫秒

  // 构建响应时间的日志消息
  const logMessage = {
    命令: command,
    响应时间: responseTime,
    当前时间: formatTimeToHK(endTime),
    标签: `#性能检测 #${process.env.region} #${formatDateToHK(endTime)}`
  };

  // 发送日志消息到 Loggly
  await sendLogToLoggly(logMessage);
} catch (error) {
  console.error("记录响应时间到 Loggly 时发生错误:", error);
}
}

// Loggly的错误日志
async function logError(message, error, level = 'info') {
const currentTime = new Date();
const logMessage = {
  错误类型: error ? error.name : 'Unknown',
  错误等级: level,
  日志信息: message,
  日志标签: `#错误处理 #${process.env.REGION || 'unknown'} #${formatDateToHK(currentTime)}`,
  时间: formatTimeToHK(currentTime),
  错误详细信息: error ? {
    错误消息: error.message,
    堆栈信息: error.stack
  } : null
};

// 如果错误对象有自定义属性，也将其包含在日志中
if (error && typeof error === 'object') {
  const { name, message, stack, ...additionalInfo } = error;
  if (Object.keys(additionalInfo).length > 0) {
    logMessage.附加信息 = additionalInfo;
  }
}

await sendLogToLoggly(logMessage);
}

module.exports = {
  logResponseTimeToLoggly, // Loggly的性能日志
  logError                 // Loggly的错误日志 
};

/**
* 重点：
1. 该文件所有函数只能导入对应文件模块的文件中
2. 所有该文件的函数，都需要导入 utils/loggly/index.js 文件中
3. 所有 utils/loggly 目录的函数，导入其他模块时，都必须通过 index.js 文件

* 文件使用说明:
以下示例只能导入 utils/loggly/index.js 文件中
-------------------------------
// 从 logMessage.js 导入日志消息功能
const { 
  logResponseTimeToLoggly, // Loggly的性能日志
  logError                 // Loggly的错误日志 
} = require('./logMessage');
----------------------------------
*/