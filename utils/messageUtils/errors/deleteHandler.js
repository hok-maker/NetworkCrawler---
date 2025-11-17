const debug = require("debug");
const debugMessageWarn = { warn: debug("MessageWarn") };
const { handleCommonError } = require("./base");

/**
 * 处理删除消息的错误
 * @param {Error} error - 错误对象
 * @param {string|number} chatId - 群组ID
 * @param {string|number} messageId - 消息ID
 * @returns {Promise<Object>} 错误处理结果
 */
async function handleDeleteError(error, chatId, messageId) {
  try {
    if (error.response?.description) {
      const description = error.response.description;

      // 处理消息不存在
      if (description.includes("message to delete not found")) {
        debugMessageWarn.warn("要删除的消息不存在或已被删除");
        return { success: true, notFound: true };
      }

      // 处理权限不足
      if (description.includes("not enough rights to delete messages")) {
        debugMessageWarn.warn(`机器人在群组 ${chatId} 中没有删除消息的权限。`);
        return {
          success: false,
          error: "not_enough_rights",
          message: "没有删除消息的权限",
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

      // 处理无法为所有人删除消息
      if (description.includes("message can't be deleted for everyone")) {
        debugMessageWarn.warn(
          `消息 ${messageId} 在群组 ${chatId} 中无法为所有人删除。可能是由于消息年龄超过48小时。`,
        );
        return { success: true, cannotDeleteForEveryone: true };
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
  handleDeleteError,
};
