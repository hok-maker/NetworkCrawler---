
// GramJS使用事件驱动的消息处理方式，需要通过全局函数实现限流检查

/**
 * 设置防抖/限流中间件
 * @param {Object} tg - MTProto TelegramClient实例
 */
function setupRateLimitMiddleware(tg) {
    // 防洪水攻击配置
    const globalLimitConfig = {
        window: 1000, // 时间窗口（毫秒）
        limit: 30, // 时间窗口内的最大请求次数
    };
    
    // 用户请求记录
    const userRequests = new Map();
    
    // 获取全局调度器
    const dp = global.dp;
    
    // mtcute使用不同的事件处理方式，我们需要在消息处理前进行限流检查
    // 将限流逻辑保存到全局，供其他地方调用
    global.checkRateLimit = function(userId) {
        try {
            const currentTime = Date.now();
            const userKey = userId.toString();
            
            // 获取用户请求记录
            if (!userRequests.has(userKey)) {
                userRequests.set(userKey, { 
                    startTime: currentTime, 
                    requestCount: 1 
                });
                return true;
            }
            
            const userData = userRequests.get(userKey);
            
            // 检查时间窗口
            if (currentTime - userData.startTime < globalLimitConfig.window) {
                if (userData.requestCount < globalLimitConfig.limit) {
                    userData.requestCount += 1;
                    return true;
                } else {
                    // 超出限制
                    console.log(`⚠️ [限流] 用户 ${userId} 请求过于频繁，已限制`);
                    return false;
                }
            } else {
                // 重置时间窗口
                userData.startTime = currentTime;
                userData.requestCount = 1;
                return true;
            }
        } catch (error) {
            console.error('❌ [限流中间件] 错误:', error);
            return true; // 出错时允许通过
        }
    };
    
    console.log("✅ [中间件] 防抖/限流中间件已设置（全局函数方式）");
}

module.exports = {
    setupRateLimitMiddleware,
}