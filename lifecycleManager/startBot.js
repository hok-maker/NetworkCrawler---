// -------------------------- 服务模块 --------------------------
const {
    initAllServices,
} = require('../service');

// -------------------------- 业务模块 --------------------------
const {
    initAllModules,
} = require('../modules');

// 从 utils/botEvents 导入重启事件
const {
    setBotStartTime, // 设置启动时间
} = require("../utils");

// 从 dbjs 导入数据库功能
const {
    connectDB, // 课表数据库的连接函数
    connectDB2, // 积分数据库的连接函数
    connectDB3, // 联盟设置数据库的连接函数
    connectDB4, // 用户活跃度统计数据库的连接函数
} = require("../db");

// -------------------------- 服务模块 --------------------------

async function startBot(client) {
    while (true) {
        try {
            // 尝试同时启动所有数据库连接
            await Promise.all([connectDB(), connectDB2(), connectDB3(), connectDB4()]);
            console.log("所有数据库连接成功。");

            // 启动GramJS机器人
            console.log("正在启动GramJS后台程序...");
            
            // 使用MTProto管理器启动客户端
            await global.mtproto.startClient();
            
            // 获取用户信息
            const me = await global.mtproto.getUserInfo();
            console.log(`✅ GramJS后台程序已启动，登录为: ${me.firstName} (ID: ${me.id})`);
            
            // 保存会话信息（重要！）
            global.mtproto.saveSession();

            // ---------- 主体业务模块 ----------
            const { initAllModules } = require('../modules');
            await initAllModules(client);
            // ---------- 测试模块 ----------
            const { initAllTests } = require("../tests");
            initAllTests(client);
            console.log("✅ [主程序] 所有后台处理模块已初始化");

            // 初始化所有服务模块
            // 该模块会注册服务模块（中间件、监控等）
            initAllServices(client);

            // 初始化业务模块（后台任务处理器等）
            await initAllModules(client);

            setBotStartTime(); // 这会自动设置为当前时间 + 1秒
            
            console.log("🚀 GramJS后台程序运行中，等待数据库任务...");
            break; // 成功后跳出循环
        } catch (error) {
            console.error(
                "连接数据库或启动GramJS后台程序时发生错误，将在5秒后重试:",
                error,
            );
            // 等待5秒后重试
            await new Promise((resolve) => setTimeout(resolve, 5000));
        }
    }
}

module.exports = {
    startBot
}