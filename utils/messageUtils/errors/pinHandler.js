const debug = require("debug");
const debugMessageWarn = { warn: debug("MessageWarn") };
const { handleCommonError } = require("./base");

/**
 * 处理置顶/取消置顶消息的错误
 * @param {Error} error - 错误对象
 * @param {string|number} chatId - 群组ID
 * @param {string|number} messageId - 消息ID
 * @param {string} action - 操作类型（'置顶'或'取消置顶'）
 * @returns {Promise<Object>} 错误处理结果
 */
async function handlePinUnpinError(error, chatId, messageId, action) {
  try {
    if (error.response?.description) {
      const description = error.response.description;

      // 处理消息不存在
      if (
        description.includes("message to pin not found") ||
        description.includes("message to unpin not found")
      ) {
        debugMessageWarn.warn(
          `消息 ${messageId} 在群组 ${chatId} 中不存在或已被删除。`,
        );
        return {
          success: false,
          error: "message_not_found",
          message: "要操作的消息不存在",
        };
      }

      // 处理权限不足
      if (
        description.includes("not enough rights to pin messages") ||
        description.includes("not enough rights to unpin messages")
      ) {
        debugMessageWarn.warn(
          `机器人在群组 ${chatId} 中没有${action}消息的权限。`,
        );
        return {
          success: false,
          error: "not_enough_rights",
          message: `没有${action}消息的权限`,
        };
      }

      // 处理群组不存在
      if (description.includes("chat not found")) {
        debugMessageWarn.warn(`群组 ${chatId} 不存在。`);
        return {
          success: false,
          error: "chat_not_found",
          message: "目标群组不存在",
        };
      }

      // 处理机器人被踢出群组
      if (description.includes("bot was kicked")) {
        debugMessageWarn.warn(`机器人被移出群组 ${chatId}。`);
        return {
          success: false,
          error: "bot_kicked",
          message: "机器人已被移出群组",
        };
      }

      // 对于其他常见错误，使用通用错误处理
      return handleCommonError(error);
    }

    // 使用通用错误处理
    return handleCommonError(error);
  } catch (e) {
    debugMessageWarn.warn("处理错误时发生异常:", e);
    return {
      success: false,
      error: "error_handling_exception",
      message: e.message,
    };
  }
}

module.exports = {
  handlePinUnpinError,
};
