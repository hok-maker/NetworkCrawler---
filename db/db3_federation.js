/**
 * 联盟设置数据库连接和配置
 */
const { MongoClient } = require("mongodb");
const debug = require('debug');
require("dotenv").config();

const debugDB3 = { log: debug('DB3') };

/**
 * 数据库 URI 和名称
 * 使用统一的MONGODB_URI
 * 通过数据库名称来隔离不同的数据库
 * 该文件的命名:03_DB_Fed
 * 03 为前缀,方便我将所有同类项数据库放在一起
 * DB 为后缀,防止命名过于通用与其他文件冲突
 * Fed 为数据库名称,方便我们区分不同的数据库
 */
const allianceDbUri = process.env.MONGODB_URI; // 使用统一的MONGODB_URI
const DB_NAME_ALLIANCE = "03_DB_Fed"; // 数据库名称区分数据库**重要**

// 数据库客户端和集合
const client3 = new MongoClient(allianceDbUri);
let db3 = {};
let allianceChangeStream;

/**
 * 连接联盟设置数据库
 */
async function connectDB3() {
  try {
    await client3.connect();
    console.log("成功连接到 联盟设置数据库");
    db3.Reports = client3.db(DB_NAME_ALLIANCE).collection("Reports"); // 老师报告
    db3.similarReports = client3.db(DB_NAME_ALLIANCE).collection("similarReports"); // 查重结构
    db3.FedShop = client3.db(DB_NAME_ALLIANCE).collection("FedShop"); // 联盟商店
    db3.FedShopAD = client3.db(DB_NAME_ALLIANCE).collection("FedShopAD"); // 联盟活动集合
    db3.LogMessage = client3.db(DB_NAME_ALLIANCE).collection("LogMessage"); // 日志信息
    db3.Advertisements = client3.db(DB_NAME_ALLIANCE).collection("Advertisements"); // 广告机器人
    db3.Telegraph = client3.db(DB_NAME_ALLIANCE).collection("Telegraph"); // Telegraph页面
    // 用户资料
    db3.admins = client3.db(DB_NAME_ALLIANCE).collection("admins"); // 管理员
    db3.Fedteachers = client3.db(DB_NAME_ALLIANCE).collection("Fedteachers"); // 联盟教师集合
    // 联盟设置
    db3.GroupsSettings = client3.db(DB_NAME_ALLIANCE).collection("GroupsSettings"); // 群组设置
    db3.reportSettings = client3.db(DB_NAME_ALLIANCE).collection("reportSettings"); // 报告榜设置
    db3.sticker = client3.db(DB_NAME_ALLIANCE).collection("sticker"); // 贴纸设置
    db3.game = client3.db(DB_NAME_ALLIANCE).collection("game"); // 游戏设置
    db3.luckyDiceDetails = client3.db(DB_NAME_ALLIANCE).collection("luckyDiceDetails"); // 幸运骰子详细历史记录
    db3.jiangchi = client3.db(DB_NAME_ALLIANCE).collection("jiangchi"); // 奖池数据
    db3.shezhi = client3.db(DB_NAME_ALLIANCE).collection("shezhi"); // 设置集合
    db3.fedDaoHang = client3.db(DB_NAME_ALLIANCE).collection("fedDaoHang"); // 联盟导航
    db3.fedTagDaoHang = client3.db(DB_NAME_ALLIANCE).collection("fedTagDaoHang"); // 联盟标签导航
    db3.postfixAdmins = client3.db(DB_NAME_ALLIANCE).collection("postfixAdmins"); // 后缀管理
    // 搜索APP
    db3.SearchTags = client3.db(DB_NAME_ALLIANCE).collection("SearchTags"); // 搜索标签集合
    db3.fenGroups = client3.db(DB_NAME_ALLIANCE).collection("fenGroups"); // 联盟群组集合
    db3.PostPublishingTasks = client3.db(DB_NAME_ALLIANCE).collection("PostPublishingTasks"); // 帖子发布任务集合
    db3.MessageDeletionTasks = client3.db(DB_NAME_ALLIANCE).collection("MessageDeletionTasks"); // 消息删除任务集合
    // 查重系统
    db3.plagiarismTasks = client3.db(DB_NAME_ALLIANCE).collection("plagiarismTasks"); // 查重任务集合
    // 设置数据库级别的 Change Stream 监听器
    allianceChangeStream = client3.db(DB_NAME_ALLIANCE).watch();
    debugDB3.log('联盟设置数据库 Change Stream 已设置');
  } catch (error) {
    console.error("连接到 联盟设置数据库 失败:", error);
  }
}

/**
 * 获取联盟设置数据库的 Change Stream 监听器
 */
function getAllianceChangeStream() {
  return allianceChangeStream;
}

module.exports = {
  db3,
  connectDB3,
  getAllianceChangeStream
}; 