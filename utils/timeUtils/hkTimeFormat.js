/**
文件夹模块命名：时间处理工具模块

utils/timeUtils/
├── hkTimeFormat.js  # 香港时间格式化函数
└── index.js        # 时间模块的统一接口

时间处理工具的核心文件
提供各种香港时区的时间格式化和处理功能

注意：该文件所有函数 <禁止> 导出其他文件夹模块中
注意：随着模块的发展，可能会添加更多的函数。请定期查看此文件以了解最新的可用函数。
*/

// -------------------------------  时间格式化函数  -------------------------------

/**
 * 格式化时间为香港时间（24小时制）
 * @param {Date} date - 要格式化的日期对象
 * @returns {string} 格式化后的时间字符串，例如： 14:30 
 */
function formatTimeToHKHour(date) {
  return date.toLocaleString("zh-HK", {
    timeZone: "Asia/Hong_Kong",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  });
}

/**
 * 格式化日期为香港日期格式
 * @param {Date} date - 要格式化的日期对象
 * @returns {string} 格式化后的日期字符串，例如： 2023-05-20
 */
function formatDateToHK(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * 格式化时间为简单的香港时间格式
 * @param {Date} date - 要格式化的日期对象
 * @returns {string} 格式化后的时间字符串，例如： 3月18日
 */
function formatTimeToHKSimple(date) {
  return date.toLocaleString("zh-HK", {
    timeZone: "Asia/Hong_Kong",
    month: "long",
    day: "numeric",
  });
}

/**
 * 格式化时间为自定义的香港时间格式
 * @param {Date} date - 要格式化的日期对象
 * @returns {string} 格式化后的时间字符串，例如： 2024-02-01 00:05
 */
function formatTimeToHKCustom(date) {
  date = new Date(date.toLocaleString("en-US", { timeZone: "Asia/Hong_Kong" }));
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}-${month}-${day} ${hours}:${minutes}`;
}

/**
 * 格式化时间为年月日时分的香港时间格式
 * @param {Date} date - 要格式化的日期对像
 * @returns {string} 格式化后的时间字符串，例如： 2024年1月11日 12点39分
 */
function formatTimeToHKYMD(date) {
  date = new Date(date.toLocaleString("en-US", { timeZone: "Asia/Hong_Kong" }));
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();
  const hours = date.getHours();
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${year}年${month}月${day}日 ${hours}点${minutes}分`;
}

/**
 * 转换时间为完整的香港时间格式 
 * @param {Date} date - 要格式化的日期对象
 * @returns {string} 格式化后的时间字符串，例如：2024年1月11日 12:39
 */
function formatTimeToHK(date) {
  return date.toLocaleString("zh-CN", {
    timeZone: "Asia/Hong_Kong",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// -------------------------------  导出函数  -------------------------------

module.exports = {
    formatTimeToHKHour,   // 格式化时间为：14:30
    formatDateToHK,       // 格式化日期为：2023-05-20
    formatTimeToHKSimple, // 格式化时间为：3月18日
    formatTimeToHKCustom, // 格式化时间为：2024-02-01 00:05
    formatTimeToHKYMD,    // 格式化时间为: 2024年1月11日 12点39分
    formatTimeToHK        // 转换时间为完整格式: 2024年1月11日 12:39
};

/**
* 重点：
1. 该文件所有函数只能导入对应文件模块的文件中
2. 所有该文件的函数，都需要导入 utils/timeUtils/index.js 文件中
3. 所有 utils/timeUtils 目录的函数，导入其他模块时，都必须通过 index.js 文件

* 文件使用说明:
以下示例只能导入 utils/timeUtils/index.js 文件中
-------------------------------
// 从 hkTimeFormat.js 导入时间处理功能
const { 
    formatTimeToHKHour,   // 格式化时间为：14:30
    formatDateToHK,       // 格式化日期为：2023-05-20
    formatTimeToHKSimple, // 格式化时间为：3月18日
    formatTimeToHKCustom, // 格式化时间为：2024-02-01 00:05
    formatTimeToHKYMD,    // 格式化时间为: 2024年1月11日 12点39分
    formatTimeToHK        // 转换时间为完整格式: 2024年1月11日 12:39
} = require('./hkTimeFormat');
----------------------------------
*/