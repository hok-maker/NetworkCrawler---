const debug = require("debug");
const debugMessageWarn = { warn: debug("MessageWarn") };
const { handleCommonError } = require("./base");

/**
 * 处理发送消息的错误
 * @param {Error} error - 错误对象
 * @param {string|number} chatId - 聊天ID
 * @returns {Promise<Object>} 错误处理结果
 */
async function handleSendError(error, chatId) {
  try {
    if (error.response?.description) {
      const description = error.response.description;

      // 处理机器人被封禁
      if (description.includes("bot was blocked by the user")) {
        debugMessageWarn.warn(
          "警告: 机器人被用户拉黑，无法发送消息。用户ID: ",
          chatId,
        );
        return {
          success: false,
          error: "bot_blocked",
          message: "机器人被用户拉黑",
        };
      }

      // 处理消息不存在
      if (description.includes("message to reply not found")) {
        debugMessageWarn.warn("警告: 尝试回复的消息不存在或已被删除。");
        return {
          success: false,
          error: "message_not_found",
          message: "回复的消息不存在",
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
  handleSendError,
};
