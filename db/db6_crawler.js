/**
 * 联盟设置数据库连接和配置
 */
const { MongoClient } = require("mongodb");
const debug = require('debug');
require("dotenv").config();

const debugDB6 = { log: debug('DB6') };

/**
 * 数据库 URI 和名称
 * 使用统一的MONGODB_URI
 * 通过数据库名称来隔离不同的数据库
 * 该文件的命名:03_DB_Fed
 * 03 为前缀,方便我将所有同类项数据库放在一起
 * DB 为后缀,防止命名过于通用与其他文件冲突
 * Fed 为数据库名称,方便我们区分不同的数据库
 */
const crawlerDbUri = process.env.MONGODB_URI; // 使用统一的MONGODB_URI
const DB_NAME_CRAWLER = "06_DB_crawler"; // 数据库名称区分数据库**重要**

// 数据库客户端和集合
const client6 = new MongoClient(crawlerDbUri);
let db6 = {};
let crawlerChangeStream;

/**
 * 连接联盟设置数据库
 */
async function connectDB6() {
  try {
    await client6.connect();
    console.log("成功连接到 爬虫数据库");

    db6.channels = client6.db(DB_NAME_CRAWLER).collection("channels");   // 频道集合
    db6.accounts = client6.db(DB_NAME_CRAWLER).collection("accounts");   // 账号集合
    db6.crawlLogs = client6.db(DB_NAME_CRAWLER).collection("crawl_logs"); // 爬取日志
    
    // 设置数据库级别的 Change Stream 监听器
    crawlerChangeStream = client6.db(DB_NAME_CRAWLER).watch();
    debugDB6.log('爬虫数据库 Change Stream 已设置');
  } catch (error) {
    console.error("连接到 爬虫数据库 失败:", error);
  }
}

/**
 * 获取联盟设置数据库的 Change Stream 监听器
 */
function getCrawlerChangeStream() {
  return crawlerChangeStream;
}

module.exports = {
  db6,
  connectDB6,
  getCrawlerChangeStream
}; 