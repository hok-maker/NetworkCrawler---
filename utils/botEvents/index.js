/**
 * 机器人事件模块统一接口
 * 导出所有机器人事件相关的功能
 */

// 导入机器人事件发射器
const botEvents = require('./botEvents');

// 导入机器人启动时间管理
const { setBotStartTime, getBotStartTime } = require('./setBotStartTime');

// 统一导出所有功能
module.exports = {
  // 事件发射器实例
  botEvents,
  
  // 启动时间管理
  setBotStartTime,
  getBotStartTime
};

/**
使用示例：

1. 在主程序中使用：
const { 
  botEvents,           // 事件发射器
  setBotStartTime      // 设置启动时间
} = require('./utils/botEvents');

// 设置启动时间
global.bot.launch();
setBotStartTime();

// 监听事件
botEvents.on('restartBot', restartBot);

2. 在其他模块中使用：
const { 
  botEvents,           // 事件发射器
  getBotStartTime      // 获取启动时间
} = require('../utils/botEvents');

// 获取启动时间
const startTime = getBotStartTime();

// 触发事件
botEvents.emit('someEvent', data);
*/