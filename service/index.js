/**
 * 服务模块统一入口
 * 
 * 包含：
 * - 中间件服务（性能监控、防抖限流）
 * - 监控服务（Sentry错误监控）
 * - 后台服务处理
 * 
 */

const {
    initAllMiddleware,        // 统一初始化所有中间件
    cleanupAllMiddleware,     // 统一清理所有中间件
} = require('./middleware');

const {
    initAllMonitoring,        // 统一初始化所有监控模块
    cleanupAllMonitoring,     // 统一清理所有监控模块
} = require('./monitoring');

/**
 * 统一初始化所有服务模块
 * 
 * 监控模块需要最先初始化，以便捕获整个应用生命周期中的错误
 * 中间件模块用于后台任务的性能监控
 * 
 * @param {Object} client - GramJS客户端实例
 */
function initAllServices(client) {
    try {
        initAllMonitoring();          // 初始化监控模块（需要最先初始化）
        initAllMiddleware(client);    // 初始化中间件服务

        console.log("✅ [服务] 所有后台服务模块初始化完成");
    } catch (error) {
        console.error("❌ [服务] 初始化服务模块失败:", error);
        throw error;
    }
}

// 清理所有服务模块
function cleanupAllServices() {
    try {
        cleanupAllMonitoring();        // 清理监控模块
        cleanupAllMiddleware();        // 清理中间件模块

    } catch (error) {
        console.error("❌ [服务] 清理服务模块失败:", error);
    }
}

module.exports = {
    initAllServices,        // 统一初始化所有服务模块
    cleanupAllServices,     // 统一清理所有服务模块
};