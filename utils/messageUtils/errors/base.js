const debug = require("debug");
const debugMessageWarn = { warn: debug("MessageWarn") };

/**
 * 处理通用API错误
 * @param {Error} error - 错误对象
 * @returns {Promise<Object>} 错误处理结果
 */
async function handleCommonError(error) {
  try {
    // 处理网络错误
    if (
      error.code === "ECONNRESET" ||
      error.message.includes("socket hang up")
    ) {
      debugMessageWarn.warn("网络连接错误:", error.message);
      return { success: false, error: "network_error" };
    }

    // 处理API响应错误
    if (error.response?.description) {
      const description = error.response.description;

      // 处理请求频率限制
      if (description.includes("Too Many Requests")) {
        const retryAfter = error.response.parameters.retry_after;
        debugMessageWarn.warn(`请求过多，等待 ${retryAfter} 秒后重试。`);
        return { success: false, error: "too_many_requests", retryAfter };
      }

      // 处理常见API错误
      if (description.includes("Bad Request")) {
        debugMessageWarn.warn("请求参数错误:", description);
        return { success: false, error: "bad_request" };
      }

      if (description.includes("Unauthorized")) {
        debugMessageWarn.warn("身份验证失败:", description);
        return { success: false, error: "unauthorized" };
      }

      if (description.includes("Forbidden")) {
        debugMessageWarn.warn("无权限访问:", description);
        return { success: false, error: "forbidden" };
      }

      // 处理未知的API错误
      debugMessageWarn.warn("未知API错误:", description);
      return { success: false, error: "unknown_error", message: description };
    }

    // 处理API结构错误
    if (
      error instanceof TypeError &&
      error.message.includes("Cannot read properties of undefined")
    ) {
      debugMessageWarn.warn("API返回的数据结构不符合预期");
      return { success: false, error: "unexpected_api_response" };
    }

    // 处理其他未知错误
    debugMessageWarn.warn("未知错误:", error);
    return { success: false, error: "unknown_error", message: error.message };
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
  handleCommonError,
};
