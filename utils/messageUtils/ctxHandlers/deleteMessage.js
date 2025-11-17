const { Api } = require('telegram');

/**
 * 验证频道是否有效
 * @param {number|string} chatId - 聊天ID
 * @returns {Promise<boolean>} 是否为有效频道
 */
async function validateChannel(chatId) {
    try {
        // 尝试获取频道信息来验证是否有效
        await global.bot.invoke(
            new Api.channels.GetChannels({
                id: [chatId]
            })
        );
        return true;
    } catch (error) {
        console.warn(`频道验证失败 ${chatId}:`, error.message);
        return false;
    }
}

/**
 * 使用 GramJS 删除消息（突破48小时限制）
 * @param {number|string} chatId - 聊天ID
 * @param {number|number[]} messageId - 消息ID或消息ID数组
 * @returns {Promise<Object>} 删除结果
 */
async function deleteMessage(chatId, messageId) {
    try {
        // 确保messageId是数组格式
        const messageIds = Array.isArray(messageId) ? messageId : [messageId];
        
        try {
            // 先验证频道是否有效（避免CHANNEL_INVALID错误）
            const isValidChannel = await validateChannel(chatId);
            if (!isValidChannel) {
                throw new Error('CHANNEL_INVALID: 频道无效或不存在');
            }
            
            // 尝试频道删除方法（适用于频道和超级群组）
            const result = await global.bot.invoke(
                new Api.channels.DeleteMessages({
                    channel: chatId,
                    id: messageIds
                })
            );
            
            return {
                success: true,
                method: 'channel',
                deleted_count: result.ptsCount || messageIds.length,
                data: result
            };
            
        } catch (channelError) {
            // 回退到普通删除方法（适用于私聊和普通群组）
            const result = await global.bot.invoke(
                new Api.messages.DeleteMessages({
                    revoke: true,
                    id: messageIds
                })
            );
            
            return {
                success: true,
                method: 'messages',
                deleted_count: result.ptsCount || messageIds.length,
                data: result
            };
        }
        
    } catch (error) {
        console.error("删除消息失败:", error.message);
        
        // 提供详细的错误信息
        let errorType = 'unknown';
        let suggestion = '请检查消息ID和聊天ID是否正确';
        
        if (error.message.includes('CHAT_ADMIN_REQUIRED')) {
            errorType = 'permission';
            suggestion = '需要管理员权限才能删除消息';
        } else if (error.message.includes('MESSAGE_DELETE_FORBIDDEN')) {
            errorType = 'forbidden';
            suggestion = '该消息无法删除（可能是系统消息）';
        } else if (error.message.includes('PEER_ID_INVALID')) {
            errorType = 'invalid_chat';
            suggestion = '无法访问此聊天，请确认已加入';
        } else if (error.message.includes('MESSAGE_ID_INVALID')) {
            errorType = 'invalid_message';
            suggestion = '消息ID无效或消息不存在';
        } else if (error.message.includes('CHANNEL_PRIVATE')) {
            errorType = 'private_channel';
            suggestion = '您未加入此私有频道';
        } else if (error.message.includes('CHANNEL_INVALID')) {
            errorType = 'invalid_channel';
            suggestion = '频道无效：频道可能已被删除、不存在或ID格式错误';
        }
        
        return {
            success: false,
            error: error.message,
            errorType,
            suggestion
        };
    }
}

module.exports = { deleteMessage, validateChannel };

/**
调用示例：
// 删除消息
await deleteMessage(ctx, messageId);
*/