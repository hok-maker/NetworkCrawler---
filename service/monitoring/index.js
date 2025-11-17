/**
 * 监控模块统一入口
 * 
 * 包含：
 * - Sentry监控（错误监控、性能监控）
 * - 全局异常处理
 * 
 */

const { 
    initSentry, 
    setupGlobalErrorHandling, 
    capturePerformanceWarning 
} = require('./sentry');

/**
 * 初始化所有监控模块
 */
function initAllMonitoring() {
    try {
        initSentry();                    // 初始化Sentry监控
        setupGlobalErrorHandling();      // 设置全局异常处理
    } catch (error) {
        console.error("❌ [监控] 初始化监控模块失败:", error);
        throw error;
    }
}

/**
 * 清理所有监控模块
 */
function cleanupAllMonitoring() {
    try {
        // 这里可以添加清理逻辑，比如关闭Sentry连接等
        
    } catch (error) {
        console.error("❌ [监控] 清理监控模块失败:", error);
    }
}

module.exports = {
    initAllMonitoring,           // 初始化所有监控模块
    cleanupAllMonitoring,        // 清理所有监控模块
    capturePerformanceWarning,   // 记录性能警告（供其他模块使用）
}; 