/**
 * 课表数据库连接和配置
 */
const { MongoClient } = require("mongodb");
const debug = require('debug');
require("dotenv").config();

const debugDB = { log: debug('DB') };

/**
 * 数据库 URI 和名称
 * 使用统一的 MONGODB_URI
 * 通过数据库名称来隔离不同的数据库
 * 该文件的命名:01_DB_CeShi
 * 01 为前缀,方便我将所有同类项数据库放在一起
 * 01 代表是该程序独享的数据库
 * DB 为后缀,防止命名过于通用与其他文件冲突
 * CeShi 虽然名为测试,但是它其实是地区,或者某个数据库的名称
 * 例如:珠海的机器人,就会使用 01_DB_ZhuHai 作为前缀
 * 例如:防护机器人就会使用 01_DB_FangHu 作为前缀
 * 例如:MiniApp 就会使用 01_DB_MiniApp 作为前缀
 * 例如:admin-panel 就会使用 01_DB_AdminPanel 作为前缀
 * 
 * 需要注意的:虽然现在的文件名以及函数名称与我们实际功能不符合
 * 但是,我们懒得改了,就这样吧
 */
const uri = process.env.MONGODB_URI; // 使用统一的MONGODB_URI
const DB_NAME_SCHEDULE = process.env.DB_NAME_SCHEDULE; // 数据库名称区分数据库**重要**

// 数据库客户端和集合
const client = new MongoClient(uri);
let db = {};
let scheduleChangeStream;

/**
 * 连接课表数据库
 */
async function connectDB() {
  try {
    await client.connect();
    console.log("成功连接到 课表服务器");
    
    // 现有集合初始化
    db.TCHShopAD = client.db(DB_NAME_SCHEDULE).collection("TCHShopAD"); // 老师活动集合
    db.advertise = client.db(DB_NAME_SCHEDULE).collection("advertise"); // 广告设置
    db.Settings = client.db(DB_NAME_SCHEDULE).collection("Settings"); // 机器人设置集合
    db.groups = client.db(DB_NAME_SCHEDULE).collection("groups"); // 群组
    db.badge = client.db(DB_NAME_SCHEDULE).collection("badge"); // 特殊推广栏
    db.LogMessage = client.db(DB_NAME_SCHEDULE).collection("LogMessage"); // 日志信息
    db.daohangOS = client.db(DB_NAME_SCHEDULE).collection("daohangOS"); // 群组导航
    db.groupDaoHang = client.db(DB_NAME_SCHEDULE).collection("groupDaoHang"); // 群组导航
    db.groupTagDaoHang = client.db(DB_NAME_SCHEDULE).collection("groupTagDaoHang"); // 群组标签导航
    db.userPages = client.db(DB_NAME_SCHEDULE).collection("userPages"); // 翻页页码
    db.anonymousList = client.db(DB_NAME_SCHEDULE).collection("anonymousList"); // 匿名名单
    
    // 设置数据库级别的 Change Stream 监听器
    scheduleChangeStream = client.db(DB_NAME_SCHEDULE).watch();
    debugDB.log('课表数据库 Change Stream 已设置');
  } catch (error) {
    console.error("连接到 课表服务器 失败:", error);
  }
}

/**
 * 获取课表数据库的 Change Stream 监听器
 */
function getScheduleChangeStream() {
  return scheduleChangeStream;
}

module.exports = {
  db,
  connectDB,
  getScheduleChangeStream
}; 