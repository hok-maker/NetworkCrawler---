const debug = require('debug');
const debugSentry = { log: debug('SENTRY') };

/**
 * 设置性能监控中间件
 * @param {Object} tg - MTProto TelegramClient实例
 */
function setupPerformanceMiddleware(tg) {
    // mtcute使用不同的事件处理方式
    // 将性能监控逻辑保存到全局，供其他地方调用
    
    global.performanceMonitor = {
        startTiming: function(updateType, additionalInfo = {}) {
            return {
                startTime: Date.now(),
                updateType: updateType,
                additionalInfo: additionalInfo
            };
        },
        
        endTiming: function(timingData) {
            const duration = Date.now() - timingData.startTime;
            const { updateType, additionalInfo } = timingData;
            
            // 构建信息字符串
            let infoStr = updateType;
            if (additionalInfo.command) {
                infoStr += `, 命令: ${additionalInfo.command}`;
            }
            if (additionalInfo.callback_data) {
                infoStr += `, 回调: ${additionalInfo.callback_data}`;
            }
            if (additionalInfo.userId) {
                infoStr += `, 用户ID: ${additionalInfo.userId}`;
            }
            
            debugSentry.log(`处理完成${infoStr}, 耗时: ${duration}ms`);
            
            // 如果处理时间超过阈值，记录警告
            if (duration > 2000) {  // 2秒为阈值
                console.warn(`性能警告: ${infoStr} 处理时间过长: ${duration}ms`);

                // 可选：发送到 Sentry（如果Sentry已初始化）
                if (global.Sentry) {
                    global.Sentry.captureException(
                        new Error(`性能警告: ${infoStr} 处理时间过长: ${duration}ms`),
                        {
                            level: 'warning',
                            extra: {
                                duration,
                                updateType,
                                ...additionalInfo
                            }
                        }
                    );
                }
            }
            
            return duration;
        }
    };
    
    console.log("✅ [中间件] 性能监控中间件已设置（全局函数方式）");
}


module.exports = {
    setupPerformanceMiddleware,
}