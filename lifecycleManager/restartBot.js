const { startBot } = require('./startBot');

/**
 * 重启GramJS机器人
 * @param {Object} client - GramJS客户端实例
 */
async function restartBot(client) {
    try {
        console.log("🔄 重启GramJS后台程序...");
        
        // 断开当前连接
        if (global.mtproto) {
            await global.mtproto.disconnect();
        }
        
        // 重新启动
        await startBot(client);
        
        console.log("✅ GramJS后台程序重启完成");
    } catch (error) {
        console.error("❌ 重启GramJS后台程序失败:", error);
    }
}

module.exports = {
    restartBot
};