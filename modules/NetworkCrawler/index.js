/**
 * 网络爬虫模块 - 统一入口
 * 用于替代 MessageDeletionTasks 模块
 */

const NetworkCrawler = require('./crawler');
const ChannelProcessor = require('./channelProcessor');
const LinkExtractor = require('./linkExtractor');

/**
 * 初始化并启动网络爬虫
 * @param {Object} options - 配置选项
 * @param {Array<string>} options.seedChannels - 种子频道列表
 * @param {Object} options.accountPool - 账号池实例
 * @param {Object} options.db - 数据库实例
 * @param {Object} options.config - 爬虫配置（持续模式、更新间隔等）
 */
async function startNetworkCrawler(options = {}) {
    const {
        seedChannels = [],
        accountPool = global.accountPool,
        db = global.db6_crawler,
        config = {}
    } = options;

    if (!accountPool) {
        throw new Error('账号池未初始化！请先初始化 accountPool');
    }

    if (!db) {
        throw new Error('数据库未初始化！请先初始化 db6_crawler');
    }

    if (seedChannels.length === 0) {
        throw new Error('未提供种子频道！请至少提供一个种子频道');
    }

    console.log('\n' + '='.repeat(70));
    console.log('🚀 启动 Telegram 网络爬虫');
    console.log('='.repeat(70));
    console.log(`种子频道: ${seedChannels.length} 个`);
    console.log(`账号数量: ${accountPool.accounts.length} 个`);
    console.log('='.repeat(70) + '\n');

    try {
        // 创建爬虫实例
        const crawler = new NetworkCrawler(accountPool, db);

        // 应用自定义配置
        if (config) {
            Object.assign(crawler.config, config);
        }

        // 初始化
        await crawler.initialize(seedChannels);

        // 开始爬取
        await crawler.start();

        // 显示最终数据库统计
        const dbStats = await crawler.getDbStats();
        if (dbStats) {
            console.log('\n' + '='.repeat(70));
            console.log('📊 数据库统计');
            console.log('='.repeat(70));
            console.log(`总频道数: ${dbStats.totalChannels.toLocaleString()}`);
            console.log(`总订阅数: ${dbStats.totalMembers.toLocaleString()}`);
            console.log('\nTop 10 频道:');
            dbStats.topChannels.forEach((ch, i) => {
                console.log(`   ${i + 1}. @${ch.username} - ${ch.stats.members.toLocaleString()} 成员`);
            });
            console.log('='.repeat(70) + '\n');
        }

        return {
            success: true,
            crawler: crawler
        };

    } catch (error) {
        console.error('\n❌ 爬虫运行失败:', error);
        throw error;
    }
}

/**
 * 从进度文件恢复爬取（已废弃）
 * @deprecated 此方法已废弃，所有进度已自动保存到数据库
 * @param {string} progressFile - 进度文件路径
 * @param {Object} options - 配置选项
 */
async function resumeFromProgress(progressFile, options = {}) {
    console.warn('\n⚠️  resumeFromProgress 方法已废弃');
    console.warn('   所有进度已自动保存到数据库');
    console.warn('   请直接使用 startNetworkCrawler() 启动爬虫\n');
    
    throw new Error('resumeFromProgress 已废弃，请使用 startNetworkCrawler()');
}

/**
 * 获取爬虫状态
 */
function getCrawlerStatus() {
    // 这里可以实现状态查询接口
    return {
        accountPool: global.accountPool ? global.accountPool.getStats() : null,
        // 可以添加更多状态信息
    };
}

// 导出模块接口
module.exports = {
    // 主要接口
    startNetworkCrawler,
    resumeFromProgress,
    getCrawlerStatus,

    // 底层类（高级用法）
    NetworkCrawler,
    ChannelProcessor,
    LinkExtractor
};

/**
 * 使用示例：
 * 
 * 1. 启动爬虫：
 * const { startNetworkCrawler } = require('./modules/NetworkCrawler');
 * 
 * await startNetworkCrawler({
 *     seedChannels: ['durov', 'telegram', 'bbcchinese'],
 *     accountPool: global.accountPool,
 *     db: global.db6_crawler,
 *     config: {
 *         continuousMode: true,
 *         updateInterval: 7 * 24 * 60 * 60 * 1000,
 *         recheckDelay: 10 * 60 * 1000
 *     }
 * });
 * 
 * 2. 高级用法：
 * const { NetworkCrawler } = require('./modules/NetworkCrawler');
 * 
 * const crawler = new NetworkCrawler(accountPool, db);
 * await crawler.initialize(['seed1', 'seed2']);
 * await crawler.start();
 * 
 * 注意：所有进度已自动保存到数据库，无需手动管理进度文件
 */

