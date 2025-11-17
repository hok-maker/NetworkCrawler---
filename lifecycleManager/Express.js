/**
 * Express服务器模块
 * 简单的Express服务器配置和启动
 */

const express = require("express");

// Express应用实例
const app = express();

// Express 配置
app.use(express.json());

/**
 * 启动 Express 服务器
 * @param {number} port - 服务器端口，默认为3000
 */
function startServer(port = 3000) {
  app
    .listen(port, () => {
      console.log(`主程序启动在端口 ${port}`);
    })
    .on("error", (err) => {
      if (err.code === "EADDRINUSE") {
        console.warn(`端口 ${port} 已被占用，尝试使用下一个端口...`);
        startServer(port + 1); // 尝试使用下一个端口
      } else {
        console.error("服务器启动时发生错误:", err);
      }
    });
}

module.exports = {
  startServer,  // 启动服务器
  app          // 导出app实例，供其他模块使用
}; 