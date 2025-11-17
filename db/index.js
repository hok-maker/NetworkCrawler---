/**
 * 前台机器人的数据库统一导出文件
 * 
 * 所有数据库都设置数据库级别的 Change Stream 监听器
 * 并导出 Change Stream 监听器以供其他模块使用
 * 
 * 重构说明：
 * - 将原来的 db.js 拆分为多个独立文件
 * - 保持原有的导入接口不变
 * - 支持从 db.js 平滑迁移到 db/index.js
 */

// 导入各个数据库模块
const scheduleDB = require('./db_schedule');
const pointsDB = require('./db2_points');
const FedDB = require('./db3_federation'); // 从云端db3_federation切换到本地03_DB_Fed
const echoBotDB = require('./db5_echoBot');
const userActivityStatsDB = require('./db4_userActivityStats');
const crawlerDB = require('./db6_crawler'); // 爬虫数据库

// 统一导出，保持原有接口
module.exports = {
  // 数据库集合引用
  db: scheduleDB.db,                   // 课表数据库的集合引用
  db2: pointsDB.db2,                   // 积分数据库的集合引用
  db3: FedDB.db3,                      // 联盟设置数据库的集合引用（现在指向本地数据库）
  dbEchoBot: echoBotDB.dbEchoBot,      // 回声机器人数据库的集合引用
  db4: userActivityStatsDB.db4,        // 用户活跃度统计数据库的集合引用
  db6_crawler: null,                   // 爬虫数据库（动态初始化）

  // 数据库客户端（用于事务）
  client3: FedDB.client3,              // 联盟设置数据库的客户端（现在指向本地数据库）
  client4: userActivityStatsDB.client4, // 用户活跃度统计数据库的客户端（现在指向本地数据库）
  
  // 爬虫数据库初始化函数
  initCrawlerDB: crawlerDB,            // 爬虫数据库初始化函数
  
  // 数据库连接函数
  connectDB: scheduleDB.connectDB,            // 课表数据库的连接函数
  connectDB2: pointsDB.connectDB2,            // 积分数据库的连接函数
  connectDB3: FedDB.connectDB3,               // 联盟设置数据库的连接函数（现在连接本地数据库）
  connectEchoBotDB: echoBotDB.connectEchoBotDB, // 回声机器人数据库的连接函数
  connectDB4: userActivityStatsDB.connectDB4, // 用户活跃度统计数据库的连接函数
  
  // Change Stream 监听器
  getScheduleChangeStream: scheduleDB.getScheduleChangeStream, // 课表数据库的Change Stream 监听器
  getAllianceChangeStream: FedDB.getAllianceChangeStream, // 联盟设置数据库的Change Stream 监听器（保持原函数名）
  getPointsChangeStream: pointsDB.getPointsChangeStream,       // 积分数据库的Change Stream 监听器
  getEchoBotChangeStream: echoBotDB.getEchoBotChangeStream,     // 回声机器人数据库的Change Stream 监听器
  getUserActivityStatsChangeStream: userActivityStatsDB.getUserActivityStatsChangeStream, // 用户活跃度统计数据库的Change Stream 监听器

  // 关闭数据库
  closeDB4: userActivityStatsDB.closeDB4, // 用户活跃度统计数据库的关闭函数
};

/**
* 文件使用说明:
-------------------------------
// 从 db 导入数据库功能（保持原有接口）
const { 
  db,                      // 课表数据库的集合引用
  db2,                     // 积分数据库的集合引用
  db3,                     // 联盟设置数据库的集合引用
  db4,                     // 用户活跃度统计数据库的集合引用
  dbEchoBot,               // 回声机器人数据库的集合引用
  connectDB,               // 课表数据库的连接函数
  connectDB2,              // 积分数据库的连接函数
  connectDB3,              // 联盟设置数据库的连接函数
  connectDB4,              // 用户活跃度统计数据库的连接函数
  connectEchoBotDB,        // 回声机器人数据库的连接函数
  getScheduleChangeStream, // 课表数据库的Change Stream 监听器
  getAllianceChangeStream, // 联盟设置数据库的Change Stream 监听器
  getPointsChangeStream,   // 积分数据库的Change Stream 监听器
  getUserActivityStatsChangeStream, // 用户活跃度统计数据库的Change Stream 监听器
  getEchoBotChangeStream,  // 回声机器人数据库的Change Stream 监听器
  getReportsChangeStream   // 报告数据库的Change Stream 监听器
} = require('./db');
-------------------------------

// Change Stream 使用示例:
// 示例1: 监听特定集合的变化
const scheduleChangeStream = getScheduleChangeStream();
scheduleChangeStream.on('change', (change) => {
  // 检查变更是否来自 teachers 集合
  if (change.ns.coll === 'teachers') {
    console.log('教师集合发生变化:', change);
    // 在这里添加处理教师集合变化的逻辑
  }
});

// 示例2: 监听特定操作类型
const allianceChangeStream = getAllianceChangeStream();
allianceChangeStream.on('change', (change) => {
  if (change.operationType === 'insert') {
    console.log('联盟设置数据库有新文档插入:', change.fullDocument);
    // 在这里添加处理新插入文档的逻辑
  }
});

// 示例3: 监听特定字段的更新
const pointsChangeStream = getPointsChangeStream();
pointsChangeStream.on('change', (change) => {
  if (change.operationType === 'update' && change.updateDescription.updatedFields.points) {
    console.log('积分更新:', change.documentKey._id, change.updateDescription.updatedFields.points);
    // 在这里添加处理积分更新的逻辑
  }
});

// 示例4: 监听报告数据库的变化
const reportsChangeStream = getReportsChangeStream();
reportsChangeStream.on('change', (change) => {
  if (change.ns.coll === 'Reports') {
    console.log('报告集合发生变化:', change);
    // 在这里添加处理报告集合变化的逻辑
  }
});

 * 更多使用建议:
 * 1. 可以根据需要组合多个条件来精确监听所需的变化
 * 2. 考虑使用 async/await 处理异步操作
 * 3. 对于复杂的处理逻辑，可以将其抽取为单独的函数以提高代码可读性
 * 4. 记得在不再需要监听时关闭 Change Stream 以释放资源

// 注意: 请在适当的地方调用 connectDB, connectDB2, connectDB3, connectEchoBotDB 函数来建立数据库连接和设置 Change Stream
----------------------------------
*/
