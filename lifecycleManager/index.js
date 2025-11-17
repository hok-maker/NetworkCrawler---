/**
 * lifecycleManager 模块导出
 * 主要导出 MTProtoManager 用于多账号管理
 */

const { MTProtoManager, MTProtoAccount, Api } = require('./MTProto');

module.exports = {
    MTProtoManager,
    MTProtoAccount,
    Api
}   