// ----------------------  导入模块  ----------------------
const { db3 } = require('../../../db');
const { errorHandler } = require('../../errorUtils');  

// ################  日志保存函数  ################
/*
 * 日志类型及其使用说明：
 * 
 * 1. "商品日志": 用于记录与商品相关的操作。
 *    示例：
 *    const logMessage = `商品 ${productName} 已添加到系统`;
 *    await saveLogToLogMessage(userId, logMessage, "商品日志", '3');
 * 
 * 2. "积分操作": 用于记录用户积分变动的操作。
 *    示例：
 *    const logMessage = `用户 ${userName} 获得了 ${points} 积分`;
 *    await saveLogToLogMessage(userId, logMessage, "积分操作", '3');
 * 
 * 3. "通用日志记录": 用于记录一般性的系统日志。
 *    示例：
 *    const logMessage = `系统维护已完成`;
 *    await saveLogToLogMessage(null, logMessage, "通用日志记录", '3');
 * 
 * 4. "特殊日志记录_群组发送": 用于直接发送到指定群组的日志。
 *    注意：使用此类型时，必须提供 groupId。
 *    示例：
 *    const logMessage = `重要通知：系统更新`;
 *    await saveLogToLogMessage(null, logMessage, "特殊日志记录_群组发送", '3', groupId);
 * 
 * 5. "特殊日志记录_话题发送": 用于回复指定群组中特定消息或话题的日志。
 *    注意：使用此类型时，必须提供 groupId 和 messageId。
 *    示例：
 *    const logMessage = `回复特定话题：新功能讨论`;
 *    await saveLogToLogMessage(null, logMessage, "特殊日志记录_话题发送", '3', groupId, messageId);
 * 
 * 6. 其他类型: 可以根据需要自定义日志类型，但建议使用预定义的类型以确保正确处理。
 *    示例：
 *    const logMessage = `特殊事件：${eventDescription}`;
 *    await saveLogToLogMessage(userId, logMessage, "特殊事件日志", '3');
 * 
 * 注意：
 * - 对于"通用日志记录"，如果不涉及特定用户，可以将 userId 设为 null。
 * - "特殊日志记录_群组发送"类型必须提供 groupId。
 * - "特殊日志记录_话题发送"类型必须提供 groupId 和 messageId。
 * - 自定义的日志类型（除特殊日志记录外）会被系统视为未知类型，并发送到默认日志群组。
 * - 日志消息会自动保存到数据库，并通知后台程序进行处理。
 * - 如果日志保存失败，会触发错误处理机制。
*/
// ----------------------  函数实现  ----------------------
/**
 * 保存日志消息到数据库
 * @param {string|null} userId - 用户ID
 * @param {string} logMessage - 日志消息内容
 * @param {string} logType - 日志类型
 * @param {string} [priority="3"] - 优先级（1-4）
 * @param {string|null} [groupId=null] - 群组ID
 * @param {string|null} [messageId=null] - 消息ID
 * @returns {Promise<Object|undefined>} 插入结果
 * 
 * 日志数据结构:
 * - _id: ObjectId - 数据库唯一标识符
 * - message: String - 日志消息内容
 * - createdAt: Date - 创建时间
 * - sent: Boolean - 是否已发送
 * - logType: String - 日志类型
 * - priority: String - 日志优先级
 * - userId: Number - 用户ID
 * - groupId: Number|String - 群组ID（用于特殊日志记录）
 * - messageId: Number|String - 消息ID（用于特殊日志记录_话题发送）
 *
 * 优先级说明ex�
 * - '1': 最高优先级（如用户日志话题创建）
 * - '2': 高优先级（如重要系统操作）
 * - '3': 普通优先级（默认，常规日志）
 * - '4': 低优先级（如调试信息）
 *
 * 使用示例:
 * 1. 记录最高优先级日志:
 * const logMessage = `创建用户 ${userId} 的日志话题`;
 * await saveLogToLogMessage(userId, logMessage, "用户日志话题创建", '1');
 *
 * 2. 记录高优先级商品日志:
 * const logMessage = `新商品 "${productName}" 已添加到系统`;
 * await saveLogToLogMessage(adminUserId, logMessage, "商品日志", '2');
 *
 * 3. 记录普通优先级日志:
 * const logMessage = `用户 ${userName} 获得了 ${points} 积分`;
 * await saveLogToLogMessage(userId, logMessage, "积分操作", '3');
 *
 * 4. 记录低优先级日志:
 * const logMessage = "系统例行检查完成";
 * await saveLogToLogMessage(null, logMessage, "通用日志记录", '4');
 */
async function saveLogToLogMessage(userId = null,logMessage,logType,priority = "3",groupId = null,messageId = null,) {
  try {
    // 验证优先级值
    if (!["1", "2", "3", "4"].includes(priority)) {
      console.warn(`无效的优先级值 ${priority}，使用默认优先级 '3'`);
      priority = "3";
    }

    const logEntry = {
      message: logMessage,    // 日志消息内容
      createdAt: new Date(),  // 创建时间
      sent: false,           // 是否已发送
      logType: logType,      // 日志类型
      priority: priority,    // 优先级
      userId: userId,        // 日志对应的用户ID
      groupId: groupId,      // 群组ID（用于特殊日志记录）
      messageId: messageId,  // 消息ID（用于特殊日志记录_话题发送）
    };

    const insertResult = await db3.LogMessage.insertOne(logEntry);
    return insertResult;
  } catch (error) {
    console.warn(`保存 ${logType} 日志到数据库时发生错误:`, error.message);
    errorHandler(error);
  }
}

// ----------------------  导出函数  ----------------------
module.exports = {
  saveLogToLogMessage, // 保存日志消息到数据库
};