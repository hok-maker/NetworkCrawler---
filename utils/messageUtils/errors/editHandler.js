const debug = require("debug");
const debugMessageWarn = { warn: debug("MessageWarn") };
const { handleCommonError } = require("./base");

/**
 * 处理编辑消息的错误
 * @param {Error} error - 错误对象
 * @returns {Promise<Object>} 错误处理结果
 */
async function handleEditError(error) {
  try {
    if (error.response?.description) {
      const description = error.response.description;

      // 处理消息未修改的情况
      if (description.includes("message is not modified")) {
        debugMessageWarn.warn("尝试编辑的消息没有变化，无需更新。");
        return { success: true, noChange: true };
      }

      // 处理内联键盘格式错误
      if (description.includes("can't parse inline keyboard button")) {
        debugMessageWarn.warn(
          "编辑消息时发生错误: inline keyboard 按钮格式不正确",
        );
        return {
          success: false,
          error: "inline_keyboard_format_error",
          message: "内联键盘格式错误",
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
  handleEditError,
};
