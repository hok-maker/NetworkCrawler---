/**
 * MTProto 多账号管理模块
 * 负责GramJS客户端的创建、会话管理、多账号轮换、FloodWait处理
 */

const { TelegramClient, Api } = require('telegram');
const { StringSession } = require('telegram/sessions');
const { readFileSync, writeFileSync, existsSync } = require('fs');

/**
 * 单个账号管理器
 */
class MTProtoAccount {
    constructor(config) {
        this.name = config.name;
        this.apiId = parseInt(config.apiId);
        this.apiHash = config.apiHash;
        this.phone = config.phone;
        this.sessionFile = config.sessionFile || `./session_${this.phone}.txt`;
        this.client = null;
        this.savedSession = '';
        
        // 状态管理
        this.isAvailable = true;
        this.cooldownUntil = null;
        
        // 统计信息
        this.stats = {
            requests: 0,
            success: 0,
            failed: 0,
            floodWaits: 0,
            lastUsed: null,
            lastFloodWaitRequests: 0  // 上次限流时的请求数
        };
        
        // ⭐ 新增：滑动窗口请求追踪（预防性频率控制）
        this.requestHistory = []; // 存储每次请求的时间戳
        this.rateLimit = {
            maxRequestsPerMinute: 10,  // ⭐ 优化：降到每分钟10次（更保守）
            minDelayBetweenRequests: 6000,  // ⭐ 优化：最小间隔 6 秒（防止过于频繁）
            lastRequestTime: 0,  // 上次请求时间
            maxRequestsBeforeSwitch: 100,  // ⭐ 新增：100次后主动切换账号
            restPeriodMinutes: 30  // ⭐ 优化：切换后休息30分钟
        };
        
        // ⭐ 新增：当前周期内的请求计数
        this.requestsSinceLastSwitch = 0;
        
        // ⭐ 优化：上次切换时间（用于计算休息时长）
        this.lastSwitchTime = null;
        
        this.initSession();
    }

    /**
     * 初始化会话
     */
    initSession() {
        if (existsSync(this.sessionFile)) {
            try {
                this.savedSession = readFileSync(this.sessionFile, 'utf8').trim();
                console.log(`📁 ${this.name} - 找到保存的会话文件`);
            } catch (error) {
                console.log(`⚠️  ${this.name} - 无法读取会话文件`);
                this.savedSession = '';
            }
        } else {
            console.log(`📝 ${this.name} - 未找到会话文件，首次启动需要认证`);
        }
    }

    /**
     * 创建GramJS客户端
     */
    createClient() {
        const session = new StringSession(this.savedSession);
        this.client = new TelegramClient(session, this.apiId, this.apiHash, {
            connectionRetries: 5,
        });
        return this.client;
    }

    /**
     * 启动客户端并处理认证
     */
    async start() {
        if (!this.client) {
            this.createClient();
        }

        await this.client.start({
            phoneNumber: async () => this.phone,
            password: async () => {
                console.log(`🔐 ${this.name} 需要两步验证密码`);
                const readline = require('readline').createInterface({
                    input: process.stdin,
                    output: process.stdout
                });
                return new Promise((resolve) => {
                    readline.question(`请输入 ${this.name} 的两步验证密码: `, (answer) => {
                        readline.close();
                        resolve(answer);
                    });
                });
            },
            phoneCode: async () => {
                console.log(`📨 ${this.name} 需要验证码`);
                const readline = require('readline').createInterface({
                    input: process.stdin,
                    output: process.stdout
                });
                return new Promise((resolve) => {
                    readline.question(`请输入 ${this.name} 的验证码: `, (answer) => {
                        readline.close();
                        resolve(answer);
                    });
                });
            },
            onError: (err) => console.log(`❌ ${this.name} 认证错误:`, err),
        });

        // 保存会话
        this.saveSession();

        return this.client;
    }

    /**
     * 获取用户信息
     */
    async getUserInfo() {
        if (!this.client) {
            throw new Error('客户端未启动');
        }
        return await this.client.getMe();
    }

    /**
     * 保存会话信息
     */
    saveSession() {
        try {
            if (!this.client) return;

            const sessionString = this.client.session.save();
            if (sessionString && sessionString !== this.savedSession) {
                writeFileSync(this.sessionFile, sessionString);
                console.log(`💾 ${this.name} - 会话已保存`);
                this.savedSession = sessionString;
            }
        } catch (error) {
            console.error(`❌ ${this.name} - 保存会话失败:`, error);
        }
    }

    /**
     * ⭐ 新增：检查是否可以发起请求（预防性频率控制）
     * @returns {Object} { canRequest: boolean, reason: string, waitMs: number, shouldSwitch: boolean, isResting: boolean }
     */
    checkRateLimit() {
        const now = Date.now();
        
        // 1. ⭐ 优化：检查是否在休息期（刚切换走不久）
        if (this.lastSwitchTime) {
            const restPeriodMs = this.rateLimit.restPeriodMinutes * 60 * 1000;
            const timeSinceSwitch = now - this.lastSwitchTime;
            if (timeSinceSwitch < restPeriodMs) {
                const remainingMs = restPeriodMs - timeSinceSwitch;
                const remainingMinutes = Math.ceil(remainingMs / 60000);
                return {
                    canRequest: false,
                    reason: `账号休息中（剩余 ${remainingMinutes} 分钟）`,
                    waitMs: remainingMs,
                    shouldSwitch: false,
                    isResting: true  // 标记正在休息
                };
            } else {
                // 休息结束，清除标记
                this.lastSwitchTime = null;
            }
        }
        
        // 2. ⭐ 优化：检查是否达到主动切换阈值（250次）
        if (this.requestsSinceLastSwitch >= this.rateLimit.maxRequestsBeforeSwitch) {
            return {
                canRequest: false,
                reason: `已完成 ${this.rateLimit.maxRequestsBeforeSwitch} 次请求，主动切换账号`,
                waitMs: 0,
                shouldSwitch: true,  // 标记需要切换账号
                isResting: false
            };
        }
        
        // 3. 检查最小间隔
        const timeSinceLastRequest = now - this.rateLimit.lastRequestTime;
        if (timeSinceLastRequest < this.rateLimit.minDelayBetweenRequests) {
            const waitMs = this.rateLimit.minDelayBetweenRequests - timeSinceLastRequest;
            return {
                canRequest: false,
                reason: `距上次请求不足 ${this.rateLimit.minDelayBetweenRequests / 1000} 秒`,
                waitMs: waitMs,
                shouldSwitch: false,
                isResting: false
            };
        }
        
        // 4. 清理过期的请求记录（超过1分钟）
        const oneMinuteAgo = now - 60000;
        this.requestHistory = this.requestHistory.filter(timestamp => timestamp > oneMinuteAgo);
        
        // 5. 检查每分钟请求数
        if (this.requestHistory.length >= this.rateLimit.maxRequestsPerMinute) {
            const oldestRequest = this.requestHistory[0];
            const waitMs = oldestRequest + 60000 - now;
            return {
                canRequest: false,
                reason: `已达每分钟 ${this.rateLimit.maxRequestsPerMinute} 次请求限制`,
                waitMs: waitMs > 0 ? waitMs : 0,
                shouldSwitch: false,
                isResting: false
            };
        }
        
        return { canRequest: true, reason: '', waitMs: 0, shouldSwitch: false, isResting: false };
    }
    
    /**
     * ⭐ 新增：记录请求（更新频率追踪）
     */
    recordRequest() {
        const now = Date.now();
        this.requestHistory.push(now);
        this.rateLimit.lastRequestTime = now;
        this.requestsSinceLastSwitch++;  // ⭐ 优化：累加请求计数
    }
    
    /**
     * ⭐ 优化：重置账号切换计数器并进入休息期（切换账号时调用）
     */
    resetSwitchCounter() {
        this.requestsSinceLastSwitch = 0;
        this.lastSwitchTime = Date.now();  // ⭐ 优化：记录切换时间，进入休息期
        const restMinutes = this.rateLimit.restPeriodMinutes;
        console.log(`   🔄 ${this.name} - 重置计数器，进入 ${restMinutes} 分钟休息期`);
    }
    
    /**
     * ⭐ 新增：获取当前速率状态
     */
    getRateStatus() {
        const now = Date.now();
        const oneMinuteAgo = now - 60000;
        const recentRequests = this.requestHistory.filter(timestamp => timestamp > oneMinuteAgo).length;
        
        // ⭐ 优化：计算休息状态
        let isResting = false;
        let restingMinutesLeft = 0;
        if (this.lastSwitchTime) {
            const restPeriodMs = this.rateLimit.restPeriodMinutes * 60 * 1000;
            const timeSinceSwitch = now - this.lastSwitchTime;
            if (timeSinceSwitch < restPeriodMs) {
                isResting = true;
                restingMinutesLeft = Math.ceil((restPeriodMs - timeSinceSwitch) / 60000);
            }
        }
        
        return {
            requestsInLastMinute: recentRequests,
            maxPerMinute: this.rateLimit.maxRequestsPerMinute,
            availableRequests: Math.max(0, this.rateLimit.maxRequestsPerMinute - recentRequests),
            utilizationPercent: Math.round((recentRequests / this.rateLimit.maxRequestsPerMinute) * 100),
            // ⭐ 优化：添加切换计数信息
            requestsSinceLastSwitch: this.requestsSinceLastSwitch,
            maxBeforeSwitch: this.rateLimit.maxRequestsBeforeSwitch,
            switchProgress: Math.round((this.requestsSinceLastSwitch / this.rateLimit.maxRequestsBeforeSwitch) * 100),
            // ⭐ 优化：添加休息状态信息
            isResting: isResting,
            restingMinutesLeft: restingMinutesLeft,
            restPeriodMinutes: this.rateLimit.restPeriodMinutes
        };
    }

    /**
     * 关闭客户端连接
     */
    async disconnect() {
        if (this.client) {
            try {
                await this.client.disconnect();
                console.log(`✅ ${this.name} - 已断开连接`);
            } catch (error) {
                console.error(`❌ ${this.name} - 断开连接失败:`, error);
            }
        }
    }
}

/**
 * 多账号池管理器
 */
class MTProtoManager {
    constructor() {
        this.accounts = [];
        this.currentIndex = 0;
        this.initialized = false;
        this.db = null;  // 数据库引用
    }

    /**
     * 从数据库加载账号配置
     */
    async loadAccountsFromDatabase(db) {
        this.db = db;  // 保存数据库引用
        console.log('\n📊 从数据库加载账号配置...');
        
        // 🆕 从环境变量读取 TAG
        const programTag = process.env.TAG || null;
        console.log(`🏷️  程序标识: ${programTag || '(未设置)'}`);
        
        // 🆕 根据 TAG 过滤账号
        const query = { 
            'status.isActive': true
        };
        
        if (programTag) {
            query.assignedTo = programTag;  // 🆕 只加载分配给当前程序的账号
        }
        
        const accountDocs = await db.accounts.find(query)
            .sort({ 'meta.priority': -1 })
            .toArray();

        if (accountDocs.length === 0) {
            const errorMsg = programTag 
                ? `数据库中没有分配给 [${programTag}] 的可用账号！请先使用 MongoDB 命令分配账号。`
                : '数据库中没有可用账号！请先运行 node scripts/manage_accounts.js migrate';
            throw new Error(errorMsg);
        }

        console.log(`📱 找到 ${accountDocs.length} 个${programTag ? `分配给 [${programTag}] 的` : ''}账号配置\n`);

        this.accounts = accountDocs.map(doc => {
            const account = new MTProtoAccount({
                name: doc.name,
                apiId: doc.credentials.apiId,
                apiHash: doc.credentials.apiHash,
                phone: doc.credentials.phone,
                sessionFile: `./session_${doc.credentials.phone}.txt`
            });
            
            // 从数据库恢复冷却状态
            if (doc.status.cooldownUntil) {
                const cooldownTime = new Date(doc.status.cooldownUntil).getTime();
                const now = Date.now();
                if (cooldownTime > now) {
                    account.cooldownUntil = cooldownTime;
                    account.isAvailable = false;
                    const remainingSeconds = Math.ceil((cooldownTime - now) / 1000);
                    console.log(`   ⚠️  ${account.name} 仍在冷却中（剩余 ${Math.ceil(remainingSeconds / 60)} 分钟）`);
                }
            }
            
            return account;
        });

        return this.accounts;
    }

    /**
     * 初始化所有账号
     */
    async initializeAll() {
        if (this.initialized) {
            console.log('⚠️  账号池已初始化，跳过');
            return;
        }

        console.log('🚀 开始初始化所有账号...\n');

        for (const account of this.accounts) {
            try {
                console.log(`📱 正在初始化: ${account.name} (${account.phone})`);
                await account.start();
                
                const me = await account.getUserInfo();
                console.log(`   ✅ ${account.name} 登录成功: ${me.firstName || me.username}\n`);
                
                account.isAvailable = true;
            } catch (error) {
                console.error(`   ❌ ${account.name} 初始化失败:`, error.message, '\n');
                account.isAvailable = false;
            }
        }

        const availableCount = this.accounts.filter(acc => acc.isAvailable).length;
        if (availableCount === 0) {
            throw new Error('没有可用账号！所有账号初始化都失败了');
        }

        this.initialized = true;
        console.log(`✅ 账号池初始化完成！可用账号: ${availableCount}/${this.accounts.length}\n`);
    }

    /**
     * ⭐ 优化：获取可用账号（主动切换 + 预防性频率检查）
     */
    getAvailableAccount() {
        const now = Date.now();

        // 检查当前账号（加入频率检查）
        const currentAccount = this.accounts[this.currentIndex];
        const rateCheck = currentAccount.checkRateLimit();
        
        // ⭐ 优化：如果需要主动切换（达到250次）
        if (rateCheck.shouldSwitch) {
            console.log(`\n🔄 ${currentAccount.name} ${rateCheck.reason}`);
            currentAccount.resetSwitchCounter();  // 重置计数器
            
            // 立即切换到下一个可用账号
            return this.switchToNextAccount(now);
        }
        
        // 如果当前账号可用，继续使用
        if (this.isAccountAvailableWithRateLimit(currentAccount, now)) {
            return currentAccount;
        }

        // 当前账号不可用，切换到下一个
        return this.switchToNextAccount(now);
    }
    
    /**
     * ⭐ 优化：切换到下一个可用账号（智能等待提示）
     */
    switchToNextAccount(now = Date.now()) {
        const startIndex = this.currentIndex;

        // 轮询查找下一个可用账号
        for (let i = 0; i < this.accounts.length; i++) {
            this.currentIndex = (this.currentIndex + 1) % this.accounts.length;
            const account = this.accounts[this.currentIndex];
            
            if (this.isAccountAvailableWithRateLimit(account, now)) {
                // 如果切换了账号，打印提示
                if (this.currentIndex !== startIndex) {
                    console.log(`   ➡️  切换到账号: ${account.name}`);
                }
                return account;
            }
        }

        // ⭐ 优化：所有账号都不可用时，给出更详细的等待提示
        console.log(`\n⚠️  所有账号暂时不可用，分析状态...`);
        
        let restingCount = 0;
        let coolingCount = 0;
        let minRestTime = Infinity;
        
        this.accounts.forEach(account => {
            const rateStatus = account.getRateStatus();
            if (rateStatus.isResting && rateStatus.restingMinutesLeft > 0) {
                restingCount++;
                minRestTime = Math.min(minRestTime, rateStatus.restingMinutesLeft);
            } else if (account.cooldownUntil && account.cooldownUntil > now) {
                coolingCount++;
                const coolMinutes = Math.ceil((account.cooldownUntil - now) / 60000);
                minRestTime = Math.min(minRestTime, coolMinutes);
            }
        });
        
        if (restingCount > 0) {
            console.log(`   💤 ${restingCount} 个账号正在休息中（最快恢复: ${minRestTime} 分钟）`);
        }
        if (coolingCount > 0) {
            console.log(`   ❄️  ${coolingCount} 个账号限流冷却中`);
        }
        
        return null;  // 所有账号都不可用
    }
    
    /**
     * ⭐ 新增：检查账号是否可用（包含频率限制检查）
     */
    isAccountAvailableWithRateLimit(account, now = Date.now()) {
        // 1. 基础可用性检查
        if (!this.isAccountAvailable(account, now)) {
            return false;
        }
        
        // 2. ⭐ 频率限制检查
        const rateCheck = account.checkRateLimit();
        if (!rateCheck.canRequest) {
            // 不可用，但不是硬冷却，只是速率限制
            // 可以选择等待或切换账号
            return false;
        }
        
        return true;
    }

    /**
     * 检查账号是否可用
     */
    isAccountAvailable(account, now = Date.now()) {
        if (!account.isAvailable) return false;
        if (account.cooldownUntil && account.cooldownUntil > now) return false;
        return true;
    }

    /**
     * 设置账号冷却时间
     */
    setCooldown(account, seconds) {
        const cooldownUntil = Date.now() + (seconds * 1000);
        account.cooldownUntil = cooldownUntil;
        account.isAvailable = false;
        
        // 计算距离上次限流的请求数
        const requestsSinceLastFloodWait = account.stats.requests - account.stats.lastFloodWaitRequests;
        account.stats.lastFloodWaitRequests = account.stats.requests;
        
        console.log(`❄️  ${account.name} 进入冷却 ${Math.ceil(seconds / 60)} 分钟`);
        console.log(`   📊 本次限流前已请求: ${account.stats.requests} 次（距上次限流: ${requestsSinceLastFloodWait} 次）`);

        // 保存到数据库
        if (this.db) {
            this.db.accounts.updateOne(
                { 'credentials.phone': account.phone },
                { 
                    $set: {
                        'status.cooldownUntil': new Date(cooldownUntil),
                        'status.isAvailable': false,
                        'status.isCoolingDown': true,
                        updatedAt: new Date()
                    },
                    $inc: {
                        'stats.floodWaitCount': 1,
                        'stats.totalFloodWaitSeconds': seconds
                    },
                    $push: {
                        floodWaitHistory: {
                            $each: [{
                                timestamp: new Date(),
                                waitSeconds: seconds,
                                totalRequestsAtTime: account.stats.requests,
                                requestsSinceLastFloodWait: requestsSinceLastFloodWait,
                                triggerReason: 'api_limit'
                            }],
                            $slice: -50  // 只保留最近50条记录
                        }
                    }
                }
            ).catch(err => console.error(`❌ 保存冷却状态失败:`, err.message));
        }

        // 设置定时器恢复
        setTimeout(() => {
            account.isAvailable = true;
            account.cooldownUntil = null;
            console.log(`✅ ${account.name} 冷却结束`);
            
            // 更新数据库
            if (this.db) {
                this.db.accounts.updateOne(
                    { 'credentials.phone': account.phone },
                    { 
                        $set: {
                            'status.cooldownUntil': null,
                            'status.isAvailable': true,
                            'status.isCoolingDown': false,
                            updatedAt: new Date()
                        }
                    }
                ).catch(err => console.error(`❌ 更新冷却状态失败:`, err.message));
            }
        }, seconds * 1000);
    }

    /**
     * ⭐ 改进：记录成功请求（加入频率追踪）
     */
    recordSuccess(account) {
        // ⭐ 记录请求到频率追踪
        account.recordRequest();
        
        account.stats.requests++;
        account.stats.success++;
        account.stats.lastUsed = new Date();
        
        // 更新数据库
        if (this.db) {
            this.db.accounts.updateOne(
                { 'credentials.phone': account.phone },
                { 
                    $inc: {
                        'stats.totalRequests': 1,
                        'stats.successfulRequests': 1
                    },
                    $set: {
                        'status.lastUsedAt': account.stats.lastUsed,
                        updatedAt: new Date()
                    }
                }
            ).catch(err => console.error(`❌ 记录成功请求失败:`, err.message));
        }
    }

    /**
     * ⭐ 改进：记录失败请求（加入频率追踪）
     */
    recordFailure(account) {
        // ⭐ 记录请求到频率追踪
        account.recordRequest();
        
        account.stats.requests++;
        account.stats.failed++;
        account.stats.lastUsed = new Date();
        
        // 更新数据库
        if (this.db) {
            this.db.accounts.updateOne(
                { 'credentials.phone': account.phone },
                { 
                    $inc: {
                        'stats.totalRequests': 1,
                        'stats.failedRequests': 1
                    },
                    $set: {
                        'status.lastUsedAt': account.stats.lastUsed,
                        updatedAt: new Date()
                    }
                }
            ).catch(err => console.error(`❌ 记录失败请求失败:`, err.message));
        }
    }

    /**
     * 记录 FloodWait
     */
    recordFloodWait(account) {
        account.stats.floodWaits++;
    }

    /**
     * ⭐ 优化：获取下一个可用账号的等待时间（考虑休息期）
     */
    getNextAvailableTime() {
        const now = Date.now();
        let minWaitTime = Infinity;

        for (const account of this.accounts) {
            // 1. 检查是否真正可用（包含频率限制检查）
            if (this.isAccountAvailableWithRateLimit(account, now)) {
                return 0;  // 有账号立即可用
            }
            
            // 2. 检查限流冷却时间
            if (account.cooldownUntil && account.cooldownUntil > now) {
                const waitTime = Math.ceil((account.cooldownUntil - now) / 1000);
                minWaitTime = Math.min(minWaitTime, waitTime);
            }
            
            // 3. ⭐ 检查休息期剩余时间
            if (account.lastSwitchTime) {
                const restPeriodMs = account.rateLimit.restPeriodMinutes * 60 * 1000;
                const restEndTime = account.lastSwitchTime + restPeriodMs;
                if (restEndTime > now) {
                    const waitTime = Math.ceil((restEndTime - now) / 1000);
                    minWaitTime = Math.min(minWaitTime, waitTime);
                }
            }
        }

        // 如果所有账号都不可用且没有具体等待时间，等待1小时
        return minWaitTime === Infinity ? 3600 : minWaitTime;
    }

    /**
     * 打印账号池状态
     */
    printStatus() {
        const now = Date.now();

        console.log('\n' + '='.repeat(60));
        console.log('📱 账号池状态');
        console.log('='.repeat(60));
        console.log(`总账号数: ${this.accounts.length}`);
        
        const available = this.accounts.filter(acc => this.isAccountAvailable(acc, now)).length;
        const cooling = this.accounts.filter(acc => acc.cooldownUntil && acc.cooldownUntil > now).length;
        
        console.log(`可用账号: ${available}`);
        console.log(`冷却中: ${cooling}`);
        console.log('');

        // 详细状态
        this.accounts.forEach(account => {
            const rateStatus = account.getRateStatus();
            
            // ⭐ 优化：更精确的状态判断（优先显示休息状态）
            let status, statusText;
            if (rateStatus.isResting) {
                status = '💤';
                statusText = `${account.name} (休息中, 剩余 ${rateStatus.restingMinutesLeft} 分钟)`;
            } else if (account.cooldownUntil && account.cooldownUntil > now) {
                status = '❄️';
                const remaining = Math.ceil((account.cooldownUntil - now) / 1000);
                statusText = `${account.name} (限流冷却, 剩余 ${Math.ceil(remaining / 60)} 分钟)`;
            } else if (!account.isAvailable) {
                status = '❌';
                statusText = `${account.name} (不可用)`;
            } else {
                status = '✅';
                statusText = `${account.name} (${account.phone})`;
            }

            console.log(`${status} ${statusText}`);
            console.log(`   请求: ${account.stats.requests} | 成功: ${account.stats.success} | 失败: ${account.stats.failed} | 限流: ${account.stats.floodWaits}`);
            
            // 只在非休息状态显示速率和进度
            if (!rateStatus.isResting) {
            console.log(`   📊 速率: ${rateStatus.requestsInLastMinute}/${rateStatus.maxPerMinute} 次/分 (${rateStatus.utilizationPercent}% 使用率)`);
                console.log(`   🔄 进度: ${rateStatus.requestsSinceLastSwitch}/${rateStatus.maxBeforeSwitch} 次 (${rateStatus.switchProgress}% → 切换)`);
            } else {
                console.log(`   💤 正在休息，恢复后可继续使用`);
            }
        });

        console.log('='.repeat(60) + '\n');
    }

    /**
     * 获取统计信息
     */
    getStats() {
        const now = Date.now();
        return {
            total: this.accounts.length,
            available: this.accounts.filter(acc => this.isAccountAvailable(acc, now)).length,
            cooling: this.accounts.filter(acc => acc.cooldownUntil && acc.cooldownUntil > now).length,
            accounts: this.accounts.map(acc => ({
                name: acc.name,
                phone: acc.phone,
                isAvailable: this.isAccountAvailable(acc, now),
                stats: acc.stats
            }))
        };
    }

    /**
     * 关闭所有客户端连接
     */
    async disconnectAll() {
        console.log('\n🔌 正在断开所有账号连接...');
        for (const account of this.accounts) {
            await account.disconnect();
        }
        console.log('✅ 所有账号已断开连接\n');
    }
}

module.exports = {
    MTProtoManager,
    MTProtoAccount,
    Api
};
