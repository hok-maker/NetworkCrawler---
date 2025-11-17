/**
 * 频道处理器
 * 负责获取频道信息、提取链接、保存数据
 * 
 * ⭐ 已优化：
 * - 移除 entities 缓存检查（交给 PreviewCrawler 处理）
 * - 创建完整的数据结构（所有字段都存在）
 * - 不再获取订阅数、头像等（交给 PreviewCrawler）
 * - 只专注于链接提取
 */

const { Api } = require('telegram');
const LinkExtractor = require('./linkExtractor');

class ChannelProcessor {
    constructor(accountPool, db) {
        this.accountPool = accountPool;
        this.db = db;
        this.linkExtractor = new LinkExtractor();
        
        // 统计信息
        this.stats = {
            processed: 0,
            success: 0,
            failed: 0,
            linksFound: 0
        };
    }

    /**
     * 处理单个频道（核心方法）
     * @param {string} username - 频道用户名
     * @returns {Object} 频道数据和提取的链接
     */
    async processChannel(username) {
        // 清理用户名
        username = username.replace('@', '').trim();

        let currentAccount = null;  // 记录当前使用的账号

        try {
            // 1. ⭐ 移除：不再检查 entities 缓存
            //    原因：交给 PreviewCrawler 处理，避免永久失去频道

            // 2. ⭐ 检查频道缓存（避免重复爬取刚更新的频道）
            const channelCache = await this.checkChannelCache(username);
            if (channelCache && channelCache.shouldSkip) {
                console.log(`   ⚡ ${username} - 频道已缓存，${channelCache.nextUpdateIn}后更新`);
                return {
                    success: false,
                    skipped: true,
                    reason: 'cached_channel_fresh',
                    data: null,
                    links: []
                };
            }

            // 3. 获取可用账号
            currentAccount = this.accountPool.getAvailableAccount();
            if (!currentAccount) {
                throw new Error('无可用账号');
            }

            // ⭐ 预检查频率限制（如果接近限制，主动等待）
            const rateCheck = currentAccount.checkRateLimit();
            if (!rateCheck.canRequest && rateCheck.waitMs > 0) {
                const waitSec = Math.ceil(rateCheck.waitMs / 1000);
                console.log(`   ⏳ ${currentAccount.name} ${rateCheck.reason}，等待 ${waitSec} 秒...`);
                await this.sleep(rateCheck.waitMs);
            }

            const client = currentAccount.client;
            currentAccount.stats.requests++;

            // 4. 获取频道实体
            const entity = await client.getEntity(username);

            // 验证是否是频道/群组
            if (entity.className !== 'Channel') {
                // ⭐ 优化：不是频道，直接跳过，不再保存到 entities
                // 理由：PreviewCrawler 会处理（HTTP 爬虫，无 API 限制）
                const entityType = entity.className === 'User' ? 'user' : 'bot';
                console.log(`   ⏭️  ${username} - 不是频道/群组（${entityType}），跳过`);
                
                this.accountPool.recordSuccess(currentAccount);
                return {
                    success: false,
                    skipped: true,
                    reason: 'not_channel',
                    data: null,
                    links: []
                };
            }

            // 5. 获取完整频道信息
            const fullChannel = await client.invoke(
                new Api.channels.GetFullChannel({
                    channel: entity
                })
            );

            const fullChat = fullChannel.fullChat;

            // 6. 提取链接（从描述）
            const links = this.linkExtractor.extractFromFullChannel(fullChannel);

            // 7. 获取置顶消息（如果有）
            let pinnedLinks = [];
            if (fullChat.pinnedMsgId) {
                try {
                    const pinnedMsg = await client.getMessages(entity, {
                        ids: [fullChat.pinnedMsgId]
                    });
                    
                    if (pinnedMsg && pinnedMsg[0]) {
                        pinnedLinks = this.linkExtractor.extractFromMessage(pinnedMsg[0]);
                    }
                } catch (e) {
                    console.warn(`   ⚠️  无法获取置顶消息: ${e.message}`);
                }
            }

            // 8. 智能识别：是否需要深度提取（读取历史消息）⭐ 增量读取优化
            let historyLinks = [];
            let latestMessageId = null;
            let oldestMessageIdRead = null;
            
            const isIndexChannel = this.isIndexChannel(entity.title, fullChat.about);
            
            if (isIndexChannel) {
                try {
                    console.log(`   📚 检测到索引类频道，读取历史消息...`);
                    
                    // ⭐ 检查是否有上次的 lastMessageId（增量读取）
                    const existingChannel = await this.db.channels.findOne({ username });
                    const lastKnownMessageId = existingChannel?.crawlState?.lastMessageId || 0;
                    
                    if (lastKnownMessageId > 0) {
                        console.log(`   🔄 使用增量读取，从消息 ID ${lastKnownMessageId} 之后开始`);
                    }
                    
                    // 读取最近的消息（从新到旧，分批读取）
                    const batchSize = 100;
                    const maxMessages = 2000;
                    let totalRead = 0;
                    let offsetId = 0;
                    
                    while (totalRead < maxMessages) {
                        const messages = await client.getMessages(entity, {
                            limit: batchSize,
                            offsetId: offsetId,
                            minId: lastKnownMessageId
                        });
                        
                        if (!messages || messages.length === 0) break;
                        
                        if (latestMessageId === null && messages[0]) {
                            latestMessageId = messages[0].id;
                        }
                        
                        for (const msg of messages) {
                            const msgLinks = this.linkExtractor.extractFromMessage(msg);
                            historyLinks.push(...msgLinks);
                        }
                        
                        totalRead += messages.length;
                        offsetId = messages[messages.length - 1].id;
                        oldestMessageIdRead = offsetId;
                        
                        if (messages.length < batchSize) break;
                        await this.sleep(3000);
                    }
                    
                    console.log(`   📖 已读取 ${totalRead} 条${lastKnownMessageId > 0 ? '新' : '历史'}消息，提取 ${historyLinks.length} 个链接`);
                    
                } catch (e) {
                    console.warn(`   ⚠️  读取历史消息失败: ${e.message}`);
                }
            }

            // 合并所有链接（去重）
            const allLinks = [...new Set([...links, ...pinnedLinks, ...historyLinks])];

            // 9. ⭐ 构建完整的数据结构（保持数据模型一致性）
            // NetworkCrawler 负责的字段填充真实数据
            // PreviewCrawler 负责的字段初始化为 null，等待填充
            const channelData = {
                username: username,
                entityType: 'channel',
                
                // === PreviewCrawler 负责的字段（初始化为 null）===
                name: null,
                description: null,
                avatar: null,
                
                stats: {
                    members: null,
                    memberHistory: []
                },
                
                growth: {
                    baseWeight: null,
                    weeklyGrowth: null,
                    monthlyGrowth: null,
                    avgDailyGrowth: null,
                    growthRate: null
                },
                
                weight: null,
                
                // === NetworkCrawler 负责的字段 ===
                discoveredLinks: allLinks,
                
                crawlState: {
                    lastMessageId: latestMessageId || null,
                    lastCrawlTime: new Date(),
                    isIndexChannel: isIndexChannel,
                    totalMessagesRead: historyLinks.length
                },
                
                quality: {
                    discoveredChannels: 0,
                    qualityScore: 0,
                    lastCalculated: null
                },
                
                // === 元数据 ===
                meta: {
                    firstDiscoveredAt: null,
                    firstDiscoveredFrom: null,
                    lastNetworkCrawl: new Date(),
                    lastPreviewCrawl: null,
                    isActive: true
                },
                
                // === 数据源标记 ===
                dataSources: {
                    networkCrawler: {
                        hasData: true,
                        lastCrawl: new Date()
                    },
                    previewPage: {
                        hasData: false,
                        lastCrawl: null
                    }
                }
            };

            // 10. 记录成功
            this.accountPool.recordSuccess(currentAccount);
            this.stats.processed++;
            this.stats.success++;
            this.stats.linksFound += allLinks.length;

            // ⭐ 修复：不再引用 stats.members（字段为 null）
            console.log(`   ✅ ${username} | 链接: ${allLinks.length} | 索引频道: ${isIndexChannel ? '是' : '否'}`);

            return {
                success: true,
                data: channelData,
                links: allLinks
            };

        } catch (error) {
            return this.handleError(username, error, currentAccount);
        }
    }

    /**
     * 判断是否是索引/导航类频道
     */
    isIndexChannel(title, description) {
        const keywords = [
            '索引', '导航', '目录', '搜索', '合集', '收录', '大全', '集合',
            '推荐', '列表', '频道列表', '群组列表', '资源', '精选',
            'index', 'navigation', 'directory', 'search', 'collection',
            'list', 'channel list', 'group list', 'resources', 'curated'
        ];
        
        const text = `${title} ${description}`.toLowerCase();
        return keywords.some(keyword => text.includes(keyword.toLowerCase()));
    }

    /**
     * 错误处理
     */
    handleError(username, error, currentAccount = null) {
        this.stats.processed++;
        this.stats.failed++;

        const isFloodWait = error.message && (
            error.message.includes('FLOOD_WAIT') ||
            error.message.includes('A wait of') ||
            error.message.includes('wait') && error.message.includes('seconds is required')
        );
        
        if (isFloodWait) {
            const seconds = parseInt(error.message.match(/\d+/)?.[0] || 60);
            
            if (currentAccount) {
                this.accountPool.setCooldown(currentAccount, seconds);
                this.accountPool.recordFloodWait(currentAccount);
                
                const nextAccount = this.accountPool.getAvailableAccount();
                if (nextAccount) {
                    console.log(`   ⚠️  账号 ${currentAccount.name} 触发限流（${Math.round(seconds/60)} 分钟）`);
                    console.log(`   🔄 自动切换到: 账号 ${nextAccount.name}`);
                } else {
                    console.log(`   ⚠️  账号 ${currentAccount.name} 触发限流（${Math.round(seconds/60)} 分钟）`);
                    console.log(`   ⚠️  警告：所有账号都在冷却中！`);
                }
            } else {
                console.log(`   ⏰ FloodWait: ${seconds}秒，切换账号`);
            }
            
            return {
                success: false,
                error: 'FLOOD_WAIT',
                waitSeconds: seconds,
                retryLater: true
            };
        }

        if (error.message && (
            error.message.includes('USERNAME_INVALID') ||
            error.message.includes('USERNAME_NOT_OCCUPIED') ||
            error.message.includes('No user has') ||
            error.message.includes('CHANNEL_PRIVATE') ||
            error.message.includes('CHANNEL_INVALID') ||
            error.message.includes('PEER_ID_INVALID')
        )) {
            console.log(`   ❌ ${username} - 频道不存在或私有`);
            
            return {
                success: false,
                error: 'NOT_ACCESSIBLE',
                retryLater: false
            };
        }

        if (currentAccount) {
            this.accountPool.recordFailure(currentAccount);
        }

        console.log(`   ❌ ${username} - ${error.message}`);
        
        return {
            success: false,
            error: error.message,
            retryLater: true
        };
    }

    /**
     * 批量处理频道
     */
    async processBatch(usernames, delay = 2000) {
        const results = [];

        for (let i = 0; i < usernames.length; i++) {
            const username = usernames[i];
            
            console.log(`\n[${i + 1}/${usernames.length}] 处理: @${username}`);
            
            const result = await this.processChannel(username);
            results.push({
                username,
                ...result
            });

            if (i < usernames.length - 1 && delay > 0) {
                await this.sleep(delay);
            }
        }

        return results;
    }

    /**
     * 获取统计信息
     */
    getStats() {
        return {
            ...this.stats,
            successRate: this.stats.processed > 0 
                ? ((this.stats.success / this.stats.processed) * 100).toFixed(2) + '%'
                : '0%',
            avgLinksPerChannel: this.stats.success > 0
                ? (this.stats.linksFound / this.stats.success).toFixed(2)
                : 0
        };
    }

    /**
     * 重置统计
     */
    resetStats() {
        this.stats = {
            processed: 0,
            success: 0,
            failed: 0,
            linksFound: 0
        };
    }

    /**
     * ⭐ 检查频道缓存（避免重复爬取刚更新的频道）
     */
    async checkChannelCache(username) {
        try {
            const channel = await this.db.channels.findOne({ username });
            
            if (!channel || !channel.lastChecked) {
                return null;
            }

            const now = new Date();
            const lastChecked = new Date(channel.lastChecked);
            const qualityScore = channel.quality?.qualityScore || 0;

            const baseInterval = 7 * 24 * 60 * 60 * 1000;
            let intervalFactor = 1.0;

            if (qualityScore >= 80) {
                intervalFactor = 0.3;
            } else if (qualityScore >= 60) {
                intervalFactor = 0.5;
            } else if (qualityScore >= 40) {
                intervalFactor = 0.8;
            } else {
                intervalFactor = 1.0;
            }

            const updateInterval = baseInterval * intervalFactor;
            const nextUpdateTime = lastChecked.getTime() + updateInterval;

            if (now.getTime() < nextUpdateTime) {
                const remainingMs = nextUpdateTime - now.getTime();
                const remainingHours = Math.ceil(remainingMs / (60 * 60 * 1000));
                const remainingDays = Math.floor(remainingHours / 24);
                
                let nextUpdateIn;
                if (remainingDays > 0) {
                    nextUpdateIn = `${remainingDays}天`;
                } else {
                    nextUpdateIn = `${remainingHours}小时`;
                }

                return {
                    shouldSkip: true,
                    nextUpdateIn,
                    qualityScore,
                    lastChecked
                };
            }

            return null;
        } catch (error) {
            console.error(`   ❌ 检查频道缓存失败 (${username}):`, error.message);
            return null;
        }
    }

    /**
     * 睡眠函数
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

module.exports = ChannelProcessor;

