/**
 * 机器人启动时间管理模块
 * 用于记录和获取机器人的启动时间
 */

let botStartTime = null;

/**
 * 设置机器人启动时间
 * @param {Date} [time] - 可选的指定时间，默认为当前时间加1秒
 * @returns {Date} 设置的启动时间
 */
function setBotStartTime(time = new Date(new Date().getTime() + 1000)) {
  botStartTime = time;
  console.log("机器人启动时间已记录:", botStartTime.toISOString());
  return botStartTime;
}

/**
 * 获取机器人启动时间
 * @returns {Date|null} 机器人启动时间，如果未设置则返回 null
 */
function getBotStartTime() {
  return botStartTime;
}

module.exports = {
  setBotStartTime,
  getBotStartTime
};

/**
使用示例：

1. 在 bot.js 中设置启动时间：
const { setBotStartTime } = require('./utils/botEvents/setBotStartTime');

// 在机器人启动时记录时间
global.bot.launch();
setBotStartTime();

2. 在其他模块中获取启动时间：
const { getBotStartTime } = require('./utils/botEvents/setBotStartTime');

const botStartTime = getBotStartTime();
if (botStartTime) {
  // 使用启动时间
}
*/