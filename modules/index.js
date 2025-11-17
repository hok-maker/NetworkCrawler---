/**
 * 主体业务模块统一入口
 * 
 * 包含：
 * - 业务逻辑模块的初始化
 * - 后台任务处理器
 * - 消息删除处理系统
 * 
 */

const NetworkCrawler = require('./NetworkCrawler');                   // 网络爬虫

/**
 * 统一初始化所有业务模块
 * @param {Object} client - GramJS客户端实例
 */
async function initAllModules(client) {
    try {
        console.log("🚀 [模块] 开始初始化业务模块...");

        await NetworkCrawler.startNetworkCrawler();  // 启动网络爬虫
        // 2. TODO: 其他后台处理模块可以在这里添加
        // 例如：文件清理处理器、定时任务处理器等
        
        console.log("✅ [模块] 所有业务模块初始化完成");
    } catch (error) {
        console.error("❌ [模块] 初始化业务模块失败:", error);
        throw error;
    }
}

/**
 * 清理所有业务模块
 */
async function cleanupAllModules() {
    try {
        console.log("🧹 [模块] 开始清理业务模块...");
        
        
        // 2. TODO: 其他后台处理模块的清理可以在这里添加
        
        console.log("✅ [模块] 所有业务模块清理完成");
    } catch (error) {
        console.error("❌ [模块] 清理业务模块失败:", error);
    }
}

module.exports = {
    initAllModules,        // 统一初始化所有业务模块
    cleanupAllModules,     // 统一清理所有业务模块
    
    // ⭐ 导出各个模块（供外部直接使用）
    NetworkCrawler,
    PreviewCrawler,
    PreviewCrawlerScheduler,
};