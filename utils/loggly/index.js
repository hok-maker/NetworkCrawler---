/**
文件夹模块命名：loggly的日志模块

utils/loggly/
├── core.js         # loggly核心功能
├── logMessage.js   # loggly消息功能
└── index.js        # loggly模块的统一接口

loggly的统一导出接口
说明：该接口负责导出 utils/loggly 目录下的所有公共函数

注意：该文件所有函数 <允许> 导出到其他模块中
注意：导入 loggly 的日志模块功能时，请使用 utils/loggly
注意：随着模块的发展，可能会添加更多的函数。请定期查看此文件以了解最新的可用函数。
*/

// ----------------------  导入模块  ----------------------
// 从 core.js 导入核心功能
const { 
    sendLogToLoggly              // 通用loggly日志发送函数
} = require('./core');

// 从 logMessage.js 导入日志消息功能
const { 
    logResponseTimeToLoggly, // Loggly的性能日志
    logError                 // Loggly的错误日志 
} = require('./logMessage');
// ----------------------  导入模块  ----------------------

// 明确导出我们想要公开的函数
module.exports = {
    sendLogToLoggly,            // 通用loggly日志发送函数
    logResponseTimeToLoggly,    // Loggly的性能日志
    logError                    // Loggly的错误日志 
};

/**
* 快捷的导入注释
1. 保持一致性：在整个项目中使用统一的命名和导入方式
2. 使用明确的路径：建议使用完整路径以避免潜在的命名冲突
3. 请保持导入的函数与 module.exports 导出的函数及其注释标签保持一致

* 文件使用说明:
以下是不同位置导入的示例
-------------------------------
// 从主程序目录导入
const { 
    sendLogToLoggly,            // 通用loggly日志发送函数
    logResponseTimeToLoggly,    // Loggly的性能日志
    logError                    // Loggly的错误日志 
} = require('./utils/loggly');

// 从 utils 目录下的其他模块导入
const { 
    sendLogToLoggly,            // 通用loggly日志发送函数
    logResponseTimeToLoggly,    // Loggly的性能日志
    logError                    // Loggly的错误日志 
} = require('../loggly');

// 从其他目录导入
const { 
    sendLogToLoggly,            // 通用loggly日志发送函数
    logResponseTimeToLoggly,    // Loggly的性能日志
    logError                    // Loggly的错误日志 
} = require('../utils/loggly');
----------------------------------
*/