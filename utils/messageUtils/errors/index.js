// messageUtils/errors/handlers/index.js

/**
文件夹模块命名：错误处理工具模块

messageUtils/errors/handlers/
├── base.js                  # 基础错误处理函数
├── sendHandler.js           # 发送消息错误处理
├── editHandler.js           # 编辑消息错误处理
├── answerCbQueryHandler.js  # 回调查询错误处理
├── pinHandler.js            # 置顶消息错误处理
├── deleteHandler.js         # 删除消息错误处理
└── index.js                 # 错误处理模块的统一接口

错误处理工具的统一导出接口
说明：该接口负责导出 messageUtils/errors/handlers 目录下的所有错误处理函数
*/

// ----------------------  导入模块  ----------------------
const { handleCommonError } = require("./base");
const { handleSendError } = require("./sendHandler");
const { handleEditError } = require("./editHandler");
const { handleCallbackError } = require("./answerCbQueryHandler");
const { handlePinUnpinError } = require("./pinHandler");
const { handleDeleteError } = require("./deleteHandler");
// ----------------------  导入模块  ----------------------

// 明确导出我们想要公开的函数
module.exports = {
    handleCommonError, // 处理通用API错误
    handleSendError, // 处理发送消息错误
    handleEditError, // 处理编辑消息错误
    handleCallbackError, // 处理回调查询错误
    handlePinUnpinError, // 处理置顶/取消置顶消息错误
    handleDeleteError, // 处理删除消息错误
};

/**
* 文件使用说明:
以下是导入示例
-------------------------------
const { 
    handleCommonError,     // 处理通用API错误
    handleSendError,       // 处理发送消息错误
    handleEditError,       // 处理编辑消息错误
    handleCallbackError,   // 处理回调查询错误
    handlePinUnpinError,   // 处理置顶/取消置顶消息错误
    handleDeleteError      // 处理删除消息错误
} = require('./messageUtils/errors/handlers');
----------------------------------
*/
