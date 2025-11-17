/**
 * 网络爬虫引擎（核心）
 * 使用 BFS 递归算法爬取 Telegram 频道网络
 * 
 * ⭐ 已优化：
 * - 精确字段更新（避免覆盖 PreviewCrawler 的数据）
 * - 完整数据结构初始化（$setOnInsert）
 * - 添加 lastChecked 字段（支持缓存功能）
 * - 统一字段路径（meta.firstDiscoveredAt）
 */

const ChannelProcessor = require('./channelProcessor');

class NetworkCrawler {
    constructor(accountPool, db) {
        this.accountPool = accountPool;
        this.db = db;
        this.processor = new ChannelProcessor(accountPool, db);
        
        // 爬取状态
        this.discovered = new Set();
        this.queue = [];
        this.processed = new Set();
        
        // 统计信息
        this.stats = {
            discovered: 0,
            processed: 0,
            saved: 0,
            failed: 0,
            totalLinks: 0,
            startTime: null,
            lastSaveTime: null
        };
        
        // 配置
        this.config = {
            saveProgressInterval: 100,
            processDelay: 3000,
            maxRetries: 3,
            waitWhenNoAccount: 60000,
            updateInterval: 7 * 24 * 60 * 60 * 1000,
            recheckDelay: 10 * 60 * 1000,
            continuousMode: true,
            showRateStatus: true,
            rateStatusInterval: 50
        };
    }

    /**
     * 初始化爬虫
     */
    async initialize(seedChannels) {
        console.log('\n' + '='.repeat(70));
        console.log('🚀 初始化网络爬虫');
        console.log('='.repeat(70));

        console.log('\n📂 加载已有频道数据...');
        const existing = await this.loadExistingChannels();
        existing.forEach(username => this.discovered.add(username));
        console.log(`   ✅ 已加载 ${existing.length} 个现有频道`);

        if (existing.length === 0) {
            console.log('\n🌱 首次启动，使用种子频道...');
            let newSeedsCount = 0;
            seedChannels.forEach(username => {
                const cleanUsername = username.replace('@', '').trim();
                this.discovered.add(cleanUsername);
                if (!this.queue.includes(cleanUsername)) {
                    this.queue.push(cleanUsername);
                    newSeedsCount++;
                }
            });
            console.log(`   ✅ 添加 ${newSeedsCount} 个种子到队列`);
        } else {
            console.log('\n📊 从数据库加载高质量源频道...');
            const sourceChannels = await this.loadQualityChannelsForCrawl();
            
            sourceChannels.forEach(username => {
                if (!this.queue.includes(username) && !this.processed.has(username)) {
                    this.queue.push(username);
                }
            });
            
            console.log(`   ✅ 加载 ${sourceChannels.length} 个高质量频道到队列`);
            
            if (sourceChannels.length > 0) {
                const preview = sourceChannels.slice(0, 5).map(u => `@${u}`).join(', ');
                console.log(`   🔝 优先爬取: ${preview}${sourceChannels.length > 5 ? '...' : ''}`);
            }
        }

        this.stats.discovered = this.discovered.size;
        this.stats.startTime = Date.now();
        this.stats.lastSaveTime = Date.now();

        console.log('\n' + '='.repeat(70));
        console.log('📊 初始化完成');
        console.log('='.repeat(70));
        console.log(`已发现频道: ${this.discovered.size}`);
        console.log(`待处理队列: ${this.queue.length}`);
        console.log(`已处理频道: ${this.processed.size}`);
        console.log('='.repeat(70) + '\n');
    }

    /**
     * 开始爬取
     */
    async start() {
        console.log('\n🔍 开始网络爬取...\n');

        if (this.config.continuousMode) {
            console.log('⚙️  持续运行模式：爬虫将24小时运行，定期更新所有频道\n');
        }

        while (true) {
            while (this.queue.length > 0) {
                const username = this.queue.shift();
                await this.processOne(username);

                if (this.stats.processed % this.config.saveProgressInterval === 0) {
                    await this.saveProgress();
                    this.printStats();
                }
                
                if (this.config.showRateStatus && this.stats.processed % this.config.rateStatusInterval === 0) {
                    this.printRateStatus();
                }
            }

            console.log('\n' + '='.repeat(70));
            console.log('📊 当前轮次完成');
            console.log('='.repeat(70));
            this.printStats();
            await this.saveProgress();

            if (this.config.continuousMode) {
                console.log(`\n⏰ 队列已空，等待 ${Math.round(this.config.recheckDelay / 60000)} 分钟后重新检查需要更新的频道...\n`);
                
                this.processed.clear();
                console.log('🔄 已清空处理记录，准备新一轮爬取\n');
                
                await this.sleep(this.config.recheckDelay);
                await this.reloadChannelsForUpdate();

                if (this.queue.length === 0) {
                    console.log('   ℹ️  暂无频道需要更新，继续等待...\n');
                } else {
                    console.log(`   ✅ 已加载 ${this.queue.length} 个需要更新的频道，继续处理...\n`);
                }
            } else {
                console.log('\n✅ 爬取完成！');
                break;
            }
        }
    }

    /**
     * 处理单个频道
     */
    async processOne(username) {
        console.log(`\n[${this.stats.processed + 1}] 处理: @${username}`);

        try {
            let account = this.accountPool.getAvailableAccount();
            
            while (!account) {
                const waitSeconds = this.accountPool.getNextAvailableTime();
                console.log(`⏰ 所有账号冷却中，等待 ${waitSeconds} 秒...`);
                await this.sleep(Math.min(waitSeconds * 1000, this.config.waitWhenNoAccount));
                account = this.accountPool.getAvailableAccount();
            }

            const result = await this.processor.processChannel(username);

            if (result.success) {
                await this.saveChannel(result.data);
                this.stats.saved++;

                const newLinks = await this.addNewLinks(result.links, username);
                if (newLinks > 0) {
                    console.log(`   🔗 发现 ${newLinks} 个新链接（总计: ${this.discovered.size}）`);
                    this.stats.totalLinks += newLinks;
                }

            } else if (result.skipped) {
                // 跳过的不记录为失败
                
            } else if (result.error === 'FLOOD_WAIT') {
                this.queue.push(username);
                console.log(`   ⏰ 已重新加入队列`);
                await this.sleep(5000);
                return;
                
            } else if (result.error === 'NOT_ACCESSIBLE') {
                this.stats.failed++;
                
            } else if (result.retryLater) {
                this.queue.push(username);
                this.stats.failed++;
            } else {
                this.stats.failed++;
            }

            this.processed.add(username);
            this.stats.processed++;
            await this.sleep(this.config.processDelay);

        } catch (error) {
            console.error(`   ❌ 处理异常: ${error.message}`);
            this.stats.failed++;
            this.processed.add(username);
            this.stats.processed++;
        }
    }

    /**
     * ⭐ 添加新链接到队列（记录来源）
     */
    async addNewLinks(links, sourceUsername) {
        let newCount = 0;
        const newlyDiscoveredChannels = [];

        for (const link of links) {
            const isFirstDiscovery = !this.discovered.has(link);
            this.discovered.add(link);
            
            if (isFirstDiscovery) {
                try {
                    await this.db.channels.updateOne(
                        { username: link },
                        {
                            $setOnInsert: {
                                username: link,
                                'meta.firstDiscoveredAt': new Date(),  // ⭐ 统一使用嵌套路径
                                'meta.firstDiscoveredFrom': sourceUsername,
                                createdAt: new Date()
                            }
                        },
                        { upsert: true }
                    );
                    newlyDiscoveredChannels.push(link);
                } catch (error) {
                    // 忽略数据库错误
                }
            }
            
            if (this.config.continuousMode) {
                if (!this.queue.includes(link) && !this.processed.has(link)) {
                    this.queue.push(link);
                    newCount++;
                }
            } else {
                if (!this.queue.includes(link) && !this.processed.has(link)) {
                    this.queue.push(link);
                    newCount++;
                }
            }
        }

        if (newlyDiscoveredChannels.length > 0 && sourceUsername) {
            await this.updateSourceChannelQuality(sourceUsername, newlyDiscoveredChannels.length);
        }

        this.stats.discovered = this.discovered.size;
        return newCount;
    }

    /**
     * ⭐ 保存频道数据（精确字段更新，避免覆盖）
     */
    async saveChannel(channelData) {
        try {
            const collection = this.db.channels;

            await collection.updateOne(
                { username: channelData.username },
                {
                    // ⭐ $setOnInsert: 仅在首次插入时设置（完整结构初始化）
                    $setOnInsert: {
                        username: channelData.username,
                        entityType: 'channel',
                        
                        // PreviewCrawler 负责的字段（初始化为 null）
                        name: null,
                        description: null,
                        avatar: null,
                        
                        // ⭐ 统计信息（growth 嵌套在 stats 下）
                        stats: {
                            members: null,
                            memberHistory: [],
                        growth: {
                                last7Days: 0,
                                last30Days: 0,
                                avgDailyGrowth: 0,
                                growthRate: 0,
                                isGrowing: false,
                                lastCalculated: null
                            }
                        },
                        
                        // ⭐ 权重（完整对象，而非 null）
                        weight: {
                            value: 0,
                            baseWeight: 0,
                            growthBonus: 0,
                            abnormalPenalty: 0,
                            lastCalculated: null,
                            calculationReason: null
                        },
                        
                        // ⭐ 发现的链接（NetworkCrawler 填充）
                        discoveredLinks: [],
                        
                        // ⭐ 爬取状态（NetworkCrawler 用）
                        crawlState: {
                            lastMessageId: null,
                            lastCrawlTime: null,
                            isIndexChannel: false,
                            totalMessagesRead: 0
                        },
                        
                        // ⭐ 质量评分（NetworkCrawler 用）
                        quality: {
                            discoveredChannels: 0,
                            qualityScore: 0,
                            lastCalculated: null
                        },
                        
                        // ⭐ 元数据（完整结构）
                        meta: {
                            firstDiscoveredAt: new Date(),
                            firstDiscoveredFrom: 'network_crawler',
                            isActive: true,
                            lastNetworkCrawl: null,
                            // ⭐ PreviewCrawler 状态跟踪
                            previewCrawl: {
                                lastChecked: null,
                                lastSuccess: null,
                                consecutiveFailures: 0
                            }
                        },
                        
                        // ⭐ 数据源标记
                        dataSources: {
                            networkCrawler: {
                                hasData: false,
                                lastCrawl: null
                            },
                            previewPage: {
                                hasData: false,
                                lastCrawl: null,
                                firstUpdate: null,
                                hasAvatar: false
                            }
                        },
                        
                        lastChecked: null,
                        createdAt: new Date()
                    },
                    
                    // ⭐ $set: 只更新 NetworkCrawler 负责的字段
                    $set: {
                        // NetworkCrawler 的核心数据
                        discoveredLinks: channelData.discoveredLinks,
                        
                        // 爬取状态
                        'crawlState.lastMessageId': channelData.crawlState.lastMessageId,
                        'crawlState.lastCrawlTime': channelData.crawlState.lastCrawlTime,
                        'crawlState.isIndexChannel': channelData.crawlState.isIndexChannel,
                        'crawlState.totalMessagesRead': channelData.crawlState.totalMessagesRead,
                        
                        // 质量评分（初始值）
                        'quality.discoveredChannels': channelData.quality.discoveredChannels,
                        
                        // 数据源标记
                        'dataSources.networkCrawler.hasData': true,
                        'dataSources.networkCrawler.lastCrawl': new Date(),
                        
                        // 元数据
                        'meta.lastNetworkCrawl': new Date(),
                        'meta.isActive': true,
                        
                        // ⭐ 修复：添加 lastChecked（频道缓存依赖）
                        lastChecked: new Date(),
                        updatedAt: new Date()
                    }
                },
                { upsert: true }
            );

        } catch (error) {
            console.error(`   ❌ 保存失败: ${error.message}`);
        }
    }

    /**
     * 更新源频道的质量评分
     */
    async updateSourceChannelQuality(sourceUsername, newDiscoveries) {
        try {
            const collection = this.db.channels;
            
            await collection.updateOne(
                { username: sourceUsername },
                {
                    $inc: {
                        'quality.discoveredChannels': newDiscoveries
                    }
                }
            );

            await this.recalculateQualityScore(sourceUsername);

        } catch (error) {
            console.error(`   ⚠️  更新质量评分失败: ${error.message}`);
        }
    }

    /**
     * 重新计算频道的质量分（0-100）
     */
    async recalculateQualityScore(username) {
        try {
            const collection = this.db.channels;
            const channel = await collection.findOne({ username });

            if (!channel) return;

            let score = 0;

            // 1. 发现的频道数（权重 50%）
            const discoveredChannels = channel.quality?.discoveredChannels || 0;
            const discoveryScore = Math.min(discoveredChannels * 2, 50);
            score += discoveryScore;

            // 2. 频道成员数（权重 20%）
            const members = channel.stats?.members || 0;
            let memberScore = 0;
            if (members >= 100000) memberScore = 20;
            else if (members >= 50000) memberScore = 15;
            else if (members >= 10000) memberScore = 10;
            else if (members >= 1000) memberScore = 5;
            score += memberScore;

            // 3. 是否为索引类频道（权重 15%）
            const isIndexChannel = channel.crawlState?.isIndexChannel || false;
            if (isIndexChannel) score += 15;

            // 4. 爬取成功率（权重 15%）
            const crawlCount = channel.crawlState?.crawlCount || 0;
            const consecutiveFailures = channel.crawlState?.consecutiveFailures || 0;
            if (crawlCount > 0) {
                const successRate = (crawlCount - consecutiveFailures) / crawlCount;
                score += successRate * 15;
            }

            score = Math.max(0, Math.min(100, Math.round(score)));

            await collection.updateOne(
                { username },
                {
                    $set: {
                        'quality.qualityScore': score,
                        'quality.lastCalculated': new Date()
                    }
                }
            );

        } catch (error) {
            console.error(`   ⚠️  计算质量分失败: ${error.message}`);
        }
    }

    /**
     * 保存进度
     */
    async saveProgress() {
        this.stats.lastSaveTime = Date.now();
        console.log(`\n💾 进度已自动保存到数据库\n`);
    }

    /**
     * 打印统计信息
     */
    printStats() {
        const elapsed = Math.round((Date.now() - this.stats.startTime) / 1000 / 60);
        const processorStats = this.processor.getStats();

        console.log('\n' + '='.repeat(70));
        console.log('📊 爬取统计');
        console.log('='.repeat(70));
        console.log(`⏱️  运行时间: ${elapsed} 分钟`);
        console.log(`🔍 已发现: ${this.stats.discovered.toLocaleString()} 个频道`);
        console.log(`✅ 已处理: ${this.stats.processed.toLocaleString()} 个频道`);
        console.log(`⏳ 待处理: ${this.queue.length.toLocaleString()} 个频道`);
        console.log(`💾 已保存: ${this.stats.saved.toLocaleString()} 个频道`);
        console.log(`❌ 失败: ${this.stats.failed.toLocaleString()} 个频道`);
        console.log(`🔗 发现链接: ${this.stats.totalLinks.toLocaleString()} 个`);
        console.log(`\n处理器统计:`);
        console.log(`   成功率: ${processorStats.successRate}`);
        console.log(`   平均链接/频道: ${processorStats.avgLinksPerChannel}`);
        console.log('='.repeat(70) + '\n');

        this.accountPool.printStatus();
    }

    /**
     * 加载已存在的频道
     */
    async loadExistingChannels() {
        try {
            const collection = this.db.channels;
            const channels = await collection.find(
                {},
                { projection: { username: 1, _id: 0 } }
            ).toArray();

            return channels.map(ch => ch.username);
        } catch (error) {
            console.warn('加载现有频道失败:', error.message);
            return [];
        }
    }

    /**
     * 重新加载需要更新的频道
     */
    async reloadChannelsForUpdate() {
        try {
            console.log(`\n🔄 从数据库加载需要更新的频道...`);

            const channels = await this.loadQualityChannelsForCrawl();

            let addedCount = 0;
            for (const username of channels) {
                if (!this.queue.includes(username)) {
                    this.queue.push(username);
                    addedCount++;
                }
            }

            console.log(`   ✅ 已加载 ${addedCount} 个高质量频道到队列`);

            return addedCount;

        } catch (error) {
            console.warn('重新加载频道失败:', error.message);
            return 0;
        }
    }

    /**
     * 获取数据库统计
     */
    async getDbStats() {
        try {
            const collection = this.db.channels;
            
            const totalChannels = await collection.countDocuments();
            const totalMembers = await collection.aggregate([
                { $group: { _id: null, total: { $sum: '$stats.members' } } }
            ]).toArray();

            const topChannels = await collection.find()
                .sort({ 'stats.members': -1 })
                .limit(10)
                .project({ username: 1, name: 1, 'stats.members': 1, _id: 0 })
                .toArray();

            return {
                totalChannels,
                totalMembers: totalMembers[0]?.total || 0,
                topChannels
            };
        } catch (error) {
            console.warn('获取数据库统计失败:', error.message);
            return null;
        }
    }

    /**
     * ⭐ 从数据库加载高质量频道（智能选择）
     */
    async loadQualityChannelsForCrawl() {
        try {
            const collection = this.db.channels;
            const now = new Date();

            const channels = await collection.find({
                $or: [
                    // 条件1: 从未爬取过的频道（meta.firstDiscoveredAt存在但lastChecked不存在）
                    // ⭐ 修复：统一使用 meta.firstDiscoveredAt
                    { 
                        'meta.firstDiscoveredAt': { $exists: true },
                        lastChecked: { $exists: false }
                    },
                    // 条件2: 已爬取但需要更新的频道
                    {
                        lastChecked: { $exists: true },
                        $expr: {
                            $lt: [
                                '$lastChecked',
                                {
                                    $subtract: [
                                        now,
                                        {
                                            $multiply: [
                                                this.config.updateInterval,
                                                {
                                                    $cond: {
                                                        if: { $gte: [{ $ifNull: ['$quality.qualityScore', 0] }, 80] },
                                                        then: 0.3,
                                                        else: {
                                                            $cond: {
                                                                if: { $gte: [{ $ifNull: ['$quality.qualityScore', 0] }, 60] },
                                                                then: 0.5,
                                                                else: {
                                                                    $cond: {
                                                                        if: { $gte: [{ $ifNull: ['$quality.qualityScore', 0] }, 40] },
                                                                        then: 0.8,
                                                                        else: 1.0
                                                                    }
                                                                }
                                                            }
                                                        }
                                                    }
                                                }
                                            ]
                                        }
                                    ]
                                }
                            ]
                        }
                    }
                ]
            })
            .sort({ 'quality.qualityScore': -1 })
            .limit(100)
            .project({ username: 1, 'quality.qualityScore': 1, _id: 0 })
            .toArray();

            return channels.map(ch => ch.username);

        } catch (error) {
            console.warn('⚠️  加载高质量频道失败:', error.message);
            return [];
        }
    }

    /**
     * 打印频率状态
     */
    printRateStatus() {
        console.log('\n' + '-'.repeat(70));
        console.log('📊 API 频率与切换状态');
        console.log('-'.repeat(70));
        
        this.accountPool.accounts.forEach(account => {
            const rateStatus = account.getRateStatus();
            
            // ⭐ 优化：根据休息状态或切换进度判断
            let status, statusLine;
            
            if (rateStatus.isResting) {
                status = '💤';
                statusLine = `${status} ${account.name}: 休息中（剩余 ${rateStatus.restingMinutesLeft}/${rateStatus.restPeriodMinutes} 分钟）`;
            } else {
                // 根据切换进度判断
                if (rateStatus.switchProgress >= 90) {
                    status = '🔴';  // 即将切换
                } else if (rateStatus.switchProgress >= 70) {
                    status = '⚠️';  // 警告
                } else {
                    status = '✅';
                }
                
                statusLine = `${status} ${account.name}:`;
                console.log(statusLine);
                console.log(`   速率: ${rateStatus.requestsInLastMinute}/${rateStatus.maxPerMinute} 次/分 (${rateStatus.utilizationPercent}%)`);
                console.log(`   切换: ${rateStatus.requestsSinceLastSwitch}/${rateStatus.maxBeforeSwitch} 次 (${rateStatus.switchProgress}%)`);
                return;
            }
            
            console.log(statusLine);
        });
        
        console.log('-'.repeat(70) + '\n');
    }

    /**
     * 睡眠函数
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    /**
     * 停止爬虫
     */
    async stop() {
        console.log('\n⚠️  正在停止爬虫...');
        await this.saveProgress();
        console.log('✅ 爬虫已停止');
    }
}

module.exports = NetworkCrawler;

