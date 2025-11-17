/**
 * Sentry监控模块
 * 用于错误上报和性能监控
 */

const Sentry = require('@sentry/node');
const { nodeProfilingIntegration } = require('@sentry/profiling-node');

/**
 * 初始化Sentry监控
 */
function initSentry() {
    try {
        // 检查是否配置了Sentry DSN
        if (!process.env.SENTRY_DSN) {
            console.log("⚠️ [监控] 未配置SENTRY_DSN，跳过Sentry初始化");
            return;
        }

        // 初始化Sentry
        Sentry.init({
            dsn: process.env.SENTRY_DSN,
            environment: process.env.NODE_ENV || 'development',
            
            // 性能监控
            tracesSampleRate: 0.1, // 10% 的事务会被采样
            
            // 性能分析（可选）
            profilesSampleRate: 0.1, // 10% 的事务会进行性能分析
            
            // 集成配置
            integrations: [
                // HTTP请求监控
                Sentry.httpIntegration(),
                
                // Node.js 性能分析（如果需要）
                ...(process.env.ENABLE_PROFILING === 'true' ? [nodeProfilingIntegration()] : []),
            ],
            
            // 过滤敏感数据
            beforeSend(event) {
                // 移除敏感信息
                if (event.request && event.request.headers) {
                    delete event.request.headers.authorization;
                    delete event.request.headers.cookie;
                }
                return event;
            },
        });

        console.log("✅ [监控] Sentry初始化成功");
        
        // 设置用户上下文
        Sentry.setContext("runtime", {
            name: "node",
            version: process.version,
        });

        // 将Sentry设置为全局变量，供其他模块使用
        global.Sentry = Sentry;

    } catch (error) {
        console.error("❌ [监控] Sentry初始化失败:", error);
    }
}

/**
 * 设置全局异常处理
 */
function setupGlobalErrorHandling() {
    try {
        const { errorHandler, botEvents } = require("../../utils");

        // 全局未捕获异常处理
        process.on("uncaughtException", (err) => {
            console.error("未捕获的异常:", err);
            if (global.Sentry) {
                global.Sentry.captureException(err);
            }
            errorHandler(err);
        });

        process.on("unhandledRejection", (reason, promise) => {
            console.error("未处理的拒绝:", promise, "原因:", reason);
            if (global.Sentry) {
                global.Sentry.captureException(reason);
            }
            errorHandler(reason);
            botEvents.emit("restartBot");
        });

        console.log("✅ [监控] 全局异常处理已设置");
        
    } catch (error) {
        console.error("❌ [监控] 设置全局异常处理失败:", error);
    }
}

/**
 * 捕获异常到Sentry
 * @param {Error} error - 错误对象
 * @param {Object} context - 额外的上下文信息
 */
function captureException(error, context = {}) {
    try {
        if (process.env.SENTRY_DSN && global.Sentry) {
            global.Sentry.withScope((scope) => {
                // 添加自定义标签
                if (context.tags) {
                    Object.keys(context.tags).forEach(key => {
                        scope.setTag(key, context.tags[key]);
                    });
                }
                
                // 添加额外上下文
                if (context.extra) {
                    scope.setContext("extra", context.extra);
                }
                
                // 设置用户信息
                if (context.user) {
                    scope.setUser(context.user);
                }
                
                global.Sentry.captureException(error);
            });
        }
    } catch (err) {
        console.error("❌ [监控] 发送错误到Sentry失败:", err);
    }
}

/**
 * 记录消息到Sentry
 * @param {String} message - 消息内容
 * @param {String} level - 日志级别 (info, warning, error)
 */
function captureMessage(message, level = 'info') {
    try {
        if (process.env.SENTRY_DSN && global.Sentry) {
            global.Sentry.captureMessage(message, level);
        }
    } catch (error) {
        console.error("❌ [监控] 发送消息到Sentry失败:", error);
    }
}

/**
 * 记录性能警告
 * @param {string} message - 警告消息
 * @param {Object} extra - 额外信息
 */
function capturePerformanceWarning(message, extra = {}) {
    try {
        if (global.Sentry) {
            global.Sentry.captureException(
                new Error(message),
                {
                    level: 'warning',
                    extra: extra
                }
            );
        }
    } catch (error) {
        console.error("❌ [监控] 记录性能警告失败:", error);
    }
}

/**
 * 清理Sentry资源
 */
async function closeSentry() {
    try {
        if (process.env.SENTRY_DSN && global.Sentry) {
            await global.Sentry.close(2000); // 2秒超时
            console.log("✅ [监控] Sentry已关闭");
        }
    } catch (error) {
        console.error("❌ [监控] 关闭Sentry失败:", error);
    }
}

module.exports = {
    initSentry,
    setupGlobalErrorHandling,      // 恢复这个函数的导出
    captureException,
    captureMessage,
    capturePerformanceWarning,     // 恢复这个函数的导出
    closeSentry,
    Sentry // 导出Sentry实例，以便其他模块使用
}; 