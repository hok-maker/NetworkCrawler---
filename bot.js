/**
 * Telegram 网络爬虫 - 主程序入口
 * 基于 MTProto 的多账号网络爬虫系统
 */

const { MTProtoManager } = require('./lifecycleManager/MTProto');
const { connectDB6, db6 } = require('./db/db6_crawler');
require("dotenv").config();

// 全局变量
global.mtproto = null;
global.db6_crawler = null;

/**
 * 初始化系统
 */
async function initialize() {
    console.log('\n' + '='.repeat(70));
    console.log('🚀 Telegram 网络爬虫系统');
    console.log('='.repeat(70) + '\n');

    try {
        // 1. 连接数据库
        console.log('🔧 连接数据库...');
        await connectDB6();
        global.db6_crawler = db6;
        console.log('✅ 数据库连接成功\n');

        // 2. 初始化账号池
        console.log('🔧 初始化账号池...');
        const mtproto = new MTProtoManager();
        await mtproto.loadAccountsFromDatabase(db6);
        await mtproto.initializeAll();
        global.mtproto = mtproto;

        // 3. 启动爬虫
        console.log('🔧 启动爬虫...\n');
        const { startNetworkCrawler } = require('./modules/NetworkCrawler');

        // 获取种子频道
        const seedChannels = (process.env.SEED_CHANNELS || 'shenmashenma')
            .split(',')
            .map(s => s.trim())
            .filter(s => s.length > 0);

        console.log(`🌱 种子频道: ${seedChannels.join(', ')}\n`);

        // 爬虫配置
        const crawlerConfig = {
            continuousMode: process.env.CONTINUOUS_MODE !== 'false',
            updateInterval: parseInt(process.env.UPDATE_INTERVAL_DAYS || '7') * 24 * 60 * 60 * 1000,
            recheckDelay: parseInt(process.env.RECHECK_DELAY_MINUTES || '10') * 60 * 1000
        };

        console.log('⚙️  爬虫配置：');
        console.log(`   持续运行模式: ${crawlerConfig.continuousMode ? '✅ 开启' : '❌ 关闭'}`);
        console.log(`   更新间隔: ${process.env.UPDATE_INTERVAL_DAYS || '7'} 天`);
        console.log(`   重新检查延迟: ${process.env.RECHECK_DELAY_MINUTES || '10'} 分钟\n`);

        // 启动爬虫（持续运行，不会退出）
        await startNetworkCrawler({
            seedChannels: seedChannels,
            accountPool: global.mtproto,
            db: global.db6_crawler,
            config: crawlerConfig
        });

    } catch (error) {
        console.error('\n❌ 系统启动失败:', error);
        console.error(error.stack);
        await cleanup();
        process.exit(1);
    }
}

/**
 * 清理资源
 */
async function cleanup() {
    console.log('\n🧹 清理资源...');

    try {
        // 断开所有账号
        if (global.mtproto) {
            await global.mtproto.disconnectAll();
        }

        console.log('✅ 清理完成\n');
    } catch (error) {
        console.error('清理资源时出错:', error.message);
    }
}

// 处理退出信号
process.once("SIGINT", async () => {
    console.log('\n\n⚠️  收到退出信号 (SIGINT)...');
    await cleanup();
    process.exit(0);
});

process.once("SIGTERM", async () => {
    console.log('\n\n⚠️  收到退出信号 (SIGTERM)...');
    await cleanup();
    process.exit(0);
});

// ########################  启动程序  ########################
if (require.main === module) {
    initialize().catch(async (error) => {
        console.error('❌ 程序异常:', error);
        await cleanup();
        process.exit(1);
    });
}

module.exports = {
    initialize,
    cleanup
};
