/**
 * 交互式添加 Telegram 账号
 * 
 * 命令行执行: node scripts/add_account_interactive.js
 * 
 * 帮助用户添加新账号：
 * 1. 输入账号信息
 * 2. 自动登录并验证
 * 3. 保存到数据库
 */

require('dotenv').config();
const { MongoClient } = require('mongodb');
const { MTProtoAccount } = require('../lifecycleManager/MTProto');
const readline = require('readline');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017';
const DB_NAME = '06_DB_crawler';

/**
 * 创建 readline 接口
 */
function createInterface() {
    return readline.createInterface({
        input: process.stdin,
        output: process.stdout
    });
}

/**
 * 询问问题
 */
function question(rl, prompt) {
    return new Promise((resolve) => {
        rl.question(prompt, (answer) => {
            resolve(answer.trim());
        });
    });
}

/**
 * 交互式添加账号
 */
async function addAccountInteractive() {
    const rl = createInterface();
    
    console.log('\n' + '='.repeat(70));
    console.log('📱 交互式添加 Telegram 账号');
    console.log('='.repeat(70) + '\n');
    
    try {
        // 1. 收集账号信息
        console.log('📝 请输入账号信息：\n');
        
        const name = await question(rl, '账号名称 (例如: Account_3): ');
        if (!name) {
            throw new Error('账号名称不能为空');
        }
        
        const apiIdStr = await question(rl, 'API ID (从 https://my.telegram.org/apps 获取): ');
        const apiId = parseInt(apiIdStr);
        if (!apiId || isNaN(apiId)) {
            throw new Error('API ID 必须是数字');
        }
        
        const apiHash = await question(rl, 'API Hash: ');
        if (!apiHash) {
            throw new Error('API Hash 不能为空');
        }
        
        const phone = await question(rl, '手机号 (包含国家代码，例如: +8613800138000): ');
        if (!phone || !phone.startsWith('+')) {
            throw new Error('手机号格式不正确，应该以 + 开头');
        }
        
        const priorityStr = await question(rl, '优先级 (1-10, 数字越大优先级越高, 默认: 5): ');
        const priority = priorityStr ? parseInt(priorityStr) : 5;
        if (isNaN(priority) || priority < 1 || priority > 10) {
            throw new Error('优先级必须是 1-10 之间的数字');
        }
        
        const note = await question(rl, '备注 (可选): ');
        
        rl.close();
        
        console.log('\n' + '─'.repeat(70));
        console.log('📋 账号信息确认：');
        console.log('─'.repeat(70));
        console.log(`账号名称: ${name}`);
        console.log(`API ID: ${apiId}`);
        console.log(`API Hash: ${apiHash}`);
        console.log(`手机号: ${phone}`);
        console.log(`优先级: ${priority}`);
        console.log(`备注: ${note || '无'}`);
        console.log('─'.repeat(70) + '\n');
        
        const confirm = await new Promise((resolve) => {
            const rl2 = createInterface();
            rl2.question('确认添加此账号？(y/n): ', (answer) => {
                rl2.close();
                resolve(answer.toLowerCase() === 'y');
            });
        });
        
        if (!confirm) {
            console.log('\n❌ 已取消添加\n');
            return;
        }
        
        // 2. 登录 Telegram
        console.log('\n🔐 正在登录 Telegram...\n');
        
        const sessionFile = `./session_${phone}.txt`;
        const account = new MTProtoAccount({
            name,
            apiId,
            apiHash,
            phone,
            sessionFile
        });
        
        await account.start();
        
        // 3. 验证登录
        console.log('\n✅ 正在验证登录...');
        const me = await account.getUserInfo();
        console.log(`✅ 登录成功: ${me.firstName || me.username || phone}\n`);
        
        // 4. 保存到数据库
        console.log('💾 正在保存到数据库...');
        
        // 获取 session string
        const sessionString = account.client.session.save();
        
        // 获取 TAG（决定账号分配）
        const assignedTo = process.env.TAG || 'BotSearch';
        
        const client = new MongoClient(MONGODB_URI);
        await client.connect();
        const db = client.db(DB_NAME);
        
        const now = new Date();
        const accountDoc = {
            name,
            assignedTo,  // ⭐ 新增：账号分配标识
            credentials: {
                apiId,
                apiHash,
                phone,
                sessionString: sessionString  // ✅ 保存真实的 session
            },
            status: {
                isActive: true,
                isAvailable: true,
                isCoolingDown: false,
                cooldownUntil: null,
                lastUsedAt: null
            },
            stats: {
                totalRequests: 0,
                successfulRequests: 0,
                failedRequests: 0,
                floodWaitCount: 0,
                totalFloodWaitSeconds: 0,
                averageRequestsPerDay: 0
            },
            floodWaitHistory: [],
            meta: {
                addedAt: now,
                addedBy: 'interactive',
                note: note || '',
                priority
            },
            createdAt: now,
            updatedAt: now
        };
        
        await db.collection('accounts').insertOne(accountDoc);
        await client.close();
        
        console.log('✅ 账号已保存到数据库\n');
        
        // 5. 断开连接
        await account.disconnect();
        
        console.log('═'.repeat(70));
        console.log('✅ 账号添加成功！');
        console.log('═'.repeat(70));
        console.log(`\n📱 账号名称: ${name}`);
        console.log(`📞 手机号: ${phone}`);
        console.log(`👤 用户名: ${me.firstName || me.username || '未设置'}`);
        console.log(`💾 会话文件: ${sessionFile}`);
        console.log(`🏷️  分配给: ${assignedTo}`);  // ⭐ 显示分配信息
        console.log(`\n💡 提示: 此账号已分配给 ${assignedTo}，启动对应爬虫时将自动加载\n`);
        
    } catch (error) {
        console.error('\n❌ 添加账号失败:', error.message);
        console.error('\n请检查：');
        console.error('  1. API ID 和 API Hash 是否正确');
        console.error('  2. 手机号格式是否正确（需要包含国家代码）');
        console.error('  3. 网络连接是否正常');
        console.error('  4. MongoDB 是否正在运行\n');
        
        if (error.stack) {
            console.error('\n详细错误信息:');
            console.error(error.stack);
        }
        
        process.exit(1);
    } finally {
        if (rl && !rl.closed) {
            rl.close();
        }
    }
}

/**
 * 批量添加账号（从文件）
 */
async function addAccountsFromFile(filename) {
    console.log(`\n📂 从文件添加账号: ${filename}\n`);
    
    const fs = require('fs');
    if (!fs.existsSync(filename)) {
        throw new Error(`文件不存在: ${filename}`);
    }
    
    const content = fs.readFileSync(filename, 'utf8');
    const lines = content.split('\n').filter(line => line.trim() && !line.startsWith('#'));
    
    console.log(`找到 ${lines.length} 个账号配置\n`);
    
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i].trim();
        const parts = line.split(',').map(p => p.trim());
        
        if (parts.length < 3) {
            console.log(`⚠️  跳过无效行 ${i + 1}: ${line}`);
            continue;
        }
        
        const [apiIdStr, apiHash, phone, name, priorityStr, note] = parts;
        const apiId = parseInt(apiIdStr);
        const priority = priorityStr ? parseInt(priorityStr) : 5;
        
        console.log(`\n[${i + 1}/${lines.length}] 添加账号: ${phone}`);
        
        try {
            const account = new MTProtoAccount({
                name: name || `Account_${phone}`,
                apiId,
                apiHash,
                phone,
                sessionFile: `./session_${phone}.txt`
            });
            
            await account.start();
            const me = await account.getUserInfo();
            console.log(`   ✅ 登录成功: ${me.firstName || me.username}`);
            
            // 保存到数据库
            const client = new MongoClient(MONGODB_URI);
            await client.connect();
            const db = client.db(DB_NAME);
            
            const now = new Date();
            const sessionString = account.client.session.save();
            const assignedTo = process.env.TAG || 'BotSearch';  // ⭐ 获取 TAG
            
            await db.collection('accounts').insertOne({
                name: name || `Account_${phone}`,
                assignedTo,  // ⭐ 新增：账号分配标识
                credentials: { apiId, apiHash, phone, sessionString },
                status: {
                    isActive: true,
                    isAvailable: true,
                    isCoolingDown: false,
                    cooldownUntil: null,
                    lastUsedAt: null
                },
                stats: {
                    totalRequests: 0,
                    successfulRequests: 0,
                    failedRequests: 0,
                    floodWaitCount: 0,
                    totalFloodWaitSeconds: 0
                },
                floodWaitHistory: [],
                meta: {
                    addedAt: now,
                    addedBy: 'batch_file',
                    note: note || '',
                    priority
                },
                createdAt: now,
                updatedAt: now
            });
            
            await client.close();
            await account.disconnect();
            
            console.log('   💾 已保存到数据库');
            
        } catch (error) {
            console.error(`   ❌ 添加失败: ${error.message}`);
        }
    }
    
    console.log('\n✅ 批量添加完成\n');
}

/**
 * 主函数
 */
async function main() {
    const args = process.argv.slice(2);
    const command = args[0];

    if (command === 'file' && args[1]) {
        await addAccountsFromFile(args[1]);
    } else if (command === '--help' || command === '-h') {
        console.log(`
📱 Telegram 账号添加工具

使用方法:

1. 交互式添加单个账号:
   node scripts/add_account_interactive.js

2. 从文件批量添加:
   node scripts/add_account_interactive.js file accounts.txt

文件格式 (CSV, 每行一个账号):
   API_ID,API_HASH,PHONE,NAME,PRIORITY,NOTE
   
示例:
   20938621,abc123def456,+8613800138000,Account_1,10,主力账号
   28175105,def789ghi012,+8613900139000,Account_2,5,备用账号

说明:
   - API_ID: 必填，从 https://my.telegram.org/apps 获取
   - API_HASH: 必填
   - PHONE: 必填，需要包含国家代码（如 +86）
   - NAME: 可选，默认为 Account_手机号
   - PRIORITY: 可选，1-10，默认为 5
   - NOTE: 可选，备注信息
   - 以 # 开头的行会被忽略
        `);
    } else {
        await addAccountInteractive();
    }
}

// 如果直接运行此脚本
if (require.main === module) {
    main().catch(error => {
        console.error('❌ 程序异常:', error);
        process.exit(1);
    });
}

module.exports = {
    addAccountInteractive,
    addAccountsFromFile
};

