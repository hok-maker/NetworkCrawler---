/**
 * 用户活跃度统计数据库连接和配置
 */
const { MongoClient } = require("mongodb");
const debug = require('debug');
require("dotenv").config();

const debugDB4 = { log: debug('DB4') };

/**
 * 数据库 URI 和名称
 * 使用统一的MONGODB_URI
 * 通过数据库名称来隔离不同的数据库
 * 该文件的命名:04_DB_UserStats
 * 04 为前缀,方便我将所有同类项数据库放在一起
 * DB 为后缀,防止命名过于通用与其他文件冲突
 * UserStats 为数据库名称,方便我们区分不同的数据库
 * 
 * 该数据其实挺特别,主要记录用户的发言记录
 * 分别为:每日,每周.每月,总发言
 * 但是这个数据库实际上只记录发言数,并未真正投入使用
 *
 */
const userActivityStatsDbUri = process.env.MONGODB_URI; // 使用统一的MONGODB_URI
const DB_NAME_USER_ACTIVITY_STATS = "04_DB_UserStats"; // 数据库名称区分数据库**重要**

// 数据库客户端和集合
const client4 = new MongoClient(userActivityStatsDbUri, {
  serverSelectionTimeoutMS: 10000, // 10秒超时
  socketTimeoutMS: 45000, // 45秒socket超时
  connectTimeoutMS: 10000, // 10秒连接超时
  maxPoolSize: 10, // 连接池大小
  minPoolSize: 1,
  maxIdleTimeMS: 30000, // 30秒空闲超时
  retryWrites: true,
  retryReads: true
});

let db4 = {};
let userActivityStatsChangeStream;
let isConnected = false;
let reconnectTimer = null;

/**
 * 连接用户活跃度统计数据库
 */
async function connectDB4() {
  try {
    await client4.connect();
    isConnected = true;
    console.log("成功连接到 用户活跃度统计数据库");

    // 初始化集合
    db4.userActivityStats = client4.db(DB_NAME_USER_ACTIVITY_STATS).collection("userActivityStats"); // 用户活跃度统计集合

    // 设置数据库级别的 Change Stream 监听器
    userActivityStatsChangeStream = client4.db(DB_NAME_USER_ACTIVITY_STATS).watch();
    debugDB4.log('用户活跃度统计数据库 Change Stream 已设置');

    // 监听连接事件
    client4.on('close', () => {
      console.warn('[用户活跃度统计数据库] 连接已关闭');
      isConnected = false;
      scheduleReconnect();
    });

    client4.on('error', (error) => {
      console.error('[用户活跃度统计数据库] 连接错误:', error);
      isConnected = false;
      scheduleReconnect();
    });

    client4.on('reconnect', () => {
      console.log('[用户活跃度统计数据库] 重新连接成功');
      isConnected = true;
    });

  } catch (error) {
    console.error("连接到 用户活跃度统计数据库 失败:", error);
    isConnected = false;
    scheduleReconnect();
  }
}

/**
 * 安排重连
 */
function scheduleReconnect() {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
  }

  reconnectTimer = setTimeout(async () => {
    console.log('[用户活跃度统计数据库] 尝试重新连接...');
    try {
      await connectDB4();
    } catch (error) {
      console.error('[用户活跃度统计数据库] 重连失败:', error);
      // 继续尝试重连
      scheduleReconnect();
    }
  }, 5000); // 5秒后重试
}

/**
 * 检查连接状态
 */
function isDB4Connected() {
  return isConnected && client4 && client4.topology && client4.topology.isConnected();
}

/**
 * 获取用户活跃度统计数据库的 Change Stream 监听器
 */
function getUserActivityStatsChangeStream() {
  return userActivityStatsChangeStream;
}

/**
 * 关闭数据库连接
 */
async function closeDB4() {
  try {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
    }
    await client4.close();
    isConnected = false;
    console.log('[用户活跃度统计数据库] 连接已关闭');
  } catch (error) {
    console.error('[用户活跃度统计数据库] 关闭连接时出错:', error);
  }
}

module.exports = {
  db4,
  connectDB4,
  getUserActivityStatsChangeStream,
  isDB4Connected,
  closeDB4
}; 