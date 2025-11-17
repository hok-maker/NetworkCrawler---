/**
 * 智能链接提取器
 * 从 Telegram 频道/群组的描述、置顶消息中提取链接
 */

class LinkExtractor {
    constructor() {
        // 链接提取正则表达式
        this.patterns = {
            // @username 格式
            atUsername: /@([a-zA-Z0-9_]{5,32})/g,
            
            // t.me/username 格式
            tmeLink: /t\.me\/([a-zA-Z0-9_]{5,32})/g,
            
            // telegram.me/username 格式
            telegramMe: /telegram\.me\/([a-zA-Z0-9_]{5,32})/g,
            
            // +joinchat 邀请链接
            joinChat: /t\.me\/joinchat\/([a-zA-Z0-9_-]+)/g,
            
            // +频道邀请链接
            joinLink: /t\.me\/\+([a-zA-Z0-9_-]+)/g
        };
    }

    /**
     * 从文本中提取所有 Telegram 链接
     * @param {string} text - 要提取的文本
     * @returns {Array<string>} 提取到的用户名数组
     */
    extractFromText(text) {
        if (!text || typeof text !== 'string') {
            return [];
        }

        const links = new Set();

        // 1. 提取 @username
        const atMatches = text.matchAll(this.patterns.atUsername);
        for (const match of atMatches) {
            const username = match[1].toLowerCase();  // ⭐ 统一小写
            if (this.isValidUsername(username)) {
                links.add(username);
            }
        }

        // 2. 提取 t.me/username
        const tmeMatches = text.matchAll(this.patterns.tmeLink);
        for (const match of tmeMatches) {
            const username = match[1].toLowerCase();  // ⭐ 统一小写
            // 排除 t.me/s/ (公开预览链接)
            if (username !== 's' && this.isValidUsername(username)) {
                links.add(username);
            }
        }

        // 3. 提取 telegram.me/username
        const telegramMatches = text.matchAll(this.patterns.telegramMe);
        for (const match of telegramMatches) {
            const username = match[1].toLowerCase();  // ⭐ 统一小写
            if (this.isValidUsername(username)) {
                links.add(username);
            }
        }

        // 注意：joinchat 和 + 链接需要特殊处理，暂不包含

        return Array.from(links);
    }

    /**
     * 从频道完整信息中提取链接
     * @param {Object} fullInfo - Telegram API 返回的完整频道信息
     * @returns {Array<string>} 提取到的用户名数组
     */
    extractFromFullChannel(fullInfo) {
        const links = new Set();

        try {
            // 1. 从描述中提取
            if (fullInfo.fullChat && fullInfo.fullChat.about) {
                const descLinks = this.extractFromText(fullInfo.fullChat.about);
                descLinks.forEach(link => links.add(link));
            }

            // 2. 从频道标题提取（虽然不常见）
            if (fullInfo.chats && fullInfo.chats[0] && fullInfo.chats[0].title) {
                const titleLinks = this.extractFromText(fullInfo.chats[0].title);
                titleLinks.forEach(link => links.add(link));
            }

        } catch (error) {
            console.warn('提取链接时出错:', error.message);
        }

        return Array.from(links);
    }

    /**
     * 从消息中提取链接
     * @param {Object} message - Telegram 消息对象
     * @returns {Array<string>} 提取到的用户名数组
     */
    extractFromMessage(message) {
        const links = new Set();

        try {
            // 1. 从消息文本提取
            if (message.message) {
                const textLinks = this.extractFromText(message.message);
                textLinks.forEach(link => links.add(link));
            }

            // 2. 从按钮链接提取
            if (message.replyMarkup && message.replyMarkup.rows) {
                for (const row of message.replyMarkup.rows) {
                    for (const button of row.buttons) {
                        if (button.url) {
                            const buttonLinks = this.extractFromText(button.url);
                            buttonLinks.forEach(link => links.add(link));
                        }
                    }
                }
            }

            // 3. 从实体（entities）提取
            if (message.entities) {
                for (const entity of message.entities) {
                    if (entity._ === 'MessageEntityTextUrl' && entity.url) {
                        const entityLinks = this.extractFromText(entity.url);
                        entityLinks.forEach(link => links.add(link));
                    }
                }
            }

        } catch (error) {
            console.warn('从消息提取链接时出错:', error.message);
        }

        return Array.from(links);
    }

    /**
     * 验证用户名是否有效
     * @param {string} username - 要验证的用户名
     * @returns {boolean}
     */
    isValidUsername(username) {
        if (!username || typeof username !== 'string') {
            return false;
        }

        // 用户名长度限制
        if (username.length < 5 || username.length > 32) {
            return false;
        }

        // 只能包含字母、数字、下划线
        if (!/^[a-zA-Z0-9_]+$/.test(username)) {
            return false;
        }

        // 排除明显的bot用户名（以 _bot 结尾的）
        if (username.toLowerCase().endsWith('_bot')) {
            return false;
        }

        return true;
    }

    /**
     * 批量提取链接（从多个文本）
     * @param {Array<string>} texts - 文本数组
     * @returns {Array<string>} 去重后的用户名数组
     */
    extractBatch(texts) {
        const allLinks = new Set();

        for (const text of texts) {
            const links = this.extractFromText(text);
            links.forEach(link => allLinks.add(link));
        }

        return Array.from(allLinks);
    }

    /**
     * 统计文本中的链接数量
     * @param {string} text - 文本
     * @returns {Object} 统计信息
     */
    countLinks(text) {
        if (!text) {
            return {
                total: 0,
                atUsername: 0,
                tmeLink: 0,
                telegramMe: 0
            };
        }

        return {
            total: this.extractFromText(text).length,
            atUsername: (text.match(this.patterns.atUsername) || []).length,
            tmeLink: (text.match(this.patterns.tmeLink) || []).length,
            telegramMe: (text.match(this.patterns.telegramMe) || []).length
        };
    }
}

module.exports = LinkExtractor;

