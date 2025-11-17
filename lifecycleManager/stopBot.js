// -------------------------- 服务模块 --------------------------
const {
    cleanupAllServices
} = require('../service');
// -------------------------- 服务模块 --------------------------

// -------------------------- 业务模块 --------------------------
const {
    cleanupAllModules
} = require('../modules');
// -------------------------- 业务模块 --------------------------

// 关闭MTProto机器人的函数 // 用于出现错误时，关闭后重启机器人
async function stopBot(tg) {
    try {
        await tg.close(); // MTProto客户端使用close()方法关闭连接
        await cleanupAllModules(); // 清理所有业务模块
        cleanupAllServices(); // 清理所有服务模块
        console.log(`MTProto机器人已经停止`);
    } catch (error) {
        console.error("尝试停止MTProto机器人时发生错误:", error);
    }
}

// 优雅的停止MTProto机器人
async function stopAllBots(tg, signal) {
    try {
      await tg.close(); // MTProto客户端使用close()方法关闭连接
      await cleanupAllModules(); // 清理所有业务模块
      cleanupAllServices(); // 清理所有服务模块
      console.log(`MTProto机器人已经停止，信号：${signal}`);
      process.exit(0); // 确保进程退出
    } catch (error) {
      console.error(`停止MTProto机器人时发生错误: ${error}`);
      process.exit(1); // 错误退出
    }
  }

module.exports = {
    stopBot,
    stopAllBots
}