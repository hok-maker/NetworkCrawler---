const debug = require("debug");
const debugMessageWarn = { warn: debug("MessageWarn") };
const { handleCommonError } = require("./base");

/**
 * 处理回调查询错误
 * @param {Error} error - 错误对象
 * @returns {Promise<Object>} 错误处理结果
 */
async function handleCallbackError(error) {
  try {
    if (error.response?.description) {
      const description = error.response.description;

      // 处理查询过期 (回调查询特有错误)
      if (
        description.includes(
          "query is too old and response timeout expired or query ID is invalid",
        )
      ) {
        debugMessageWarn.warn("回调查询已过期或无效，无法响应。");
        return {
          success: false,
          error: "query_too_old_or_invalid",
          message: "回调查询已过期或无效",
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
  handleCallbackError,
};
