const { defaultOptions, formatText } = require('../config/config');  // 配置模块
const { handleSendError } = require('../errors');                    // 错误模块
const debug = require("debug");
const debugMessageWarn = { warn: debug("MessageWarn") };

/**
 * 使用 GramJS 发送消息
 * @param {Object} ctx - GramJS 更新上下文或聊天ID
 * @param {String} text - 要发送的文本
 * @param {Object} options - 发送选项
 * @returns {Promise<Object>} 发送结果
 */
async function sendMessage(ctx, text, options = {}) {
  try {
    const finalOptions = { ...defaultOptions, ...options };
    const formattedText = formatText(text);
    
    // 获取聊天ID - 兼容GramJS和传统ctx格式
    let chatId;
    if (typeof ctx === 'number' || typeof ctx === 'string') {
      // 直接传入聊天ID
      chatId = ctx;
    } else if (ctx.chat?.id) {
      // 传统Bot API风格的上下文对象
      chatId = ctx.chat.id;
    } else if (ctx.peer?.id) {
      // GramJS风格的更新对象
      chatId = ctx.peer.id;
    } else if (ctx.chatId) {
      // GramJS事件对象
      chatId = ctx.chatId;
    } else {
      throw new Error('无法从上下文中获取聊天ID');
    }
    
    // 使用全局的GramJS客户端发送消息
    const sendResult = await global.bot.sendMessage(
      chatId,
      {
        message: formattedText,
        parseMode: finalOptions.parse_mode,
        linkPreview: finalOptions.disable_web_page_preview ? false : true,
        replyTo: finalOptions.reply_to_message_id,
        ...finalOptions
      }
    );

    if (!sendResult?.id) {
      debugMessageWarn.warn("警告: sendMessage 操作成功，但返回的数据结构不完整");
      return {
        success: true,
        warning: "incomplete_data",
        data: { message_id: null },
        originalResult: sendResult,
      };
    }

    return {
      success: true,
      data: { 
        message_id: sendResult.id,           // GramJS返回的消息ID
        chat_id: sendResult.peerId || chatId  // 发送成功后返回的群组ID
      }
    };
  } catch (error) {
    const errorResult = await handleSendError(error, chatId || (ctx.chat?.id));
    if (errorResult.retryAfter) {
      await new Promise(resolve => setTimeout(resolve, errorResult.retryAfter * 1000));
      return sendMessage(ctx, text, options);
    }
    return errorResult;
  }
}

module.exports = sendMessage;

/**
调用示例：
// 使用GramJS更新对象发送消息
await sendMessage(update, "要发送的消息", options);

// 直接使用聊天ID发送消息
await sendMessage(chatId, "要发送的消息", options);

// 兼容旧版ctx对象
await sendMessage(ctx, "要发送的消息", options);
*/