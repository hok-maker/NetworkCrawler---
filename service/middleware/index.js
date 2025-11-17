/**
 * 中间件模块统一入口
 * 
 * 包含：
 * - 性能监控中间件（用于后台任务性能监控）
 * - 防抖/限流中间件（用于API调用限流）
 * 
 */

/**
 * 统一初始化所有中间件模块
 * @param {Object} client - GramJS客户端实例
 */
function initAllMiddleware(client) {
    try {
        // 初始化防抖/限流中间件
        const { setupRateLimitMiddleware } = require('./rateLimitMiddleware/setupRateLimitMiddleware');
        setupRateLimitMiddleware();

        // 初始化性能监控中间件
        const { setupPerformanceMiddleware } = require('./performanceMiddleware/setupPerformanceMiddleware');
        setupPerformanceMiddleware();

        console.log("✅ [中间件] 后台处理中间件初始化完成");
    } catch (error) {
        console.error("❌ [中间件] 初始化中间件失败:", error);
        throw error;
    }
}

/**
 * 清理所有中间件模块
 */
function cleanupAllMiddleware() {
    try {
        // TODO: 清理中间件相关资源
        
    } catch (error) {
        console.error("❌ [中间件] 清理中间件失败:", error);
    }
}

module.exports = {
    initAllMiddleware,        // 统一初始化所有中间件模块
    cleanupAllMiddleware,     // 统一清理所有中间件模块
};