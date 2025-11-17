/**
文件夹模块命名：机器人事件模块

机器人事件的核心文件
提供事件发射和监听功能，用于跨模块通信和控制机器人行为

注意：该文件所有函数 <可以> 导出其他文件夹模块中
注意：随着模块的发展，可能会添加更多的事件。请定期查看此文件以了解最新的可用事件。
*/

// 引入 Node.js 的 events 模块
const EventEmitter = require('events');

/**
 * 自定义机器人事件发射器类
 * 继承自 Node.js 的 EventEmitter 类
 */
class BotEventEmitter extends EventEmitter {}

/**
 * 创建机器人事件发射器实例
 * 用于在不同模块间触发和监听事件
 */
const botEvents = new BotEventEmitter();

// 导出 botEvents 实例
module.exports = botEvents;

/**
* 重点：
1. 该文件可以被任何需要触发或监听机器人事件的模块导入
2. 使用 botEvents.emit('eventName', ...args) 来触发事件
3. 使用 botEvents.on('eventName', handler) 来监听事件

主程序bot.js监听示例：
// 监听重启事件
botEvents.on('restartBot', restartBot);

* 文件使用说明:
以下是使用示例
-------------------------------
// 从 utils/botEvents 导入重启事件
const botEvents = require('../utils/botEvents/botEvents');  // 如果在主程序目录
// 或
const botEvents = require('../botEvents/botEvents');       // 如果在 utils 目录下
----------------------------------
*/