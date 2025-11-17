
const deleteMessage = require('./deleteMessage');
const sendMessage = require('./sendMessage');

module.exports = {
  deleteMessage,      // 删除消息
  sendMessage,        // 发送消息
};

/**
使用示例：
const { 
  deleteMessage,      // 删除消息
  sendMessage,        // 发送消息
} = require('../utils/messageUtils/ctxHandlers');

// 然后可以直接使用这些处理器
await sendMessage(ctx, "消息内容");
await deleteMessage(ctx, messageId);
*/