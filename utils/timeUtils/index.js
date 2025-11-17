/**
文件夹模块命名：时间处理工具模块

utils/timeUtils/
├── hkTimeFormat.js  # 香港时间格式化函数
└── index.js        # 时间模块的统一接口

时间处理工具的统一导出接口
说明：该接口负责导出 utils/timeUtils 目录下的所有公共函数

注意：该文件所有函数 <允许> 导出到其他模块中
注意：导入时间处理工具模块功能时，请使用 utils/timeUtils
注意：随着模块的发展，可能会添加更多的函数。请定期查看此文件以了解最新的可用函数。
*/

// ----------------------  导入模块  ----------------------
// 从 hkTimeFormat.js 导入时间处理功能
const { 
    formatTimeToHKHour,   // 格式化时间为：14:30
    formatDateToHK,       // 格式化日期为：2023-05-20
    formatTimeToHKSimple, // 格式化时间为：3月18日
    formatTimeToHKCustom, // 格式化时间为：2024-02-01 00:05
    formatTimeToHKYMD,    // 格式化时间为: 2024年1月11日 12点39分
    formatTimeToHK        // 转换时间为完整格式: 2024年1月11日 12:39
} = require('./hkTimeFormat');
// ----------------------  导入模块  ----------------------

// 明确导出我们想要公开的函数
module.exports = {
    formatTimeToHKHour,   // 格式化时间为：14:30
    formatDateToHK,       // 格式化日期为：2023-05-20
    formatTimeToHKSimple, // 格式化时间为：3月18日
    formatTimeToHKCustom, // 格式化时间为：2024-02-01 00:05
    formatTimeToHKYMD,    // 格式化时间为: 2024年1月11日 12点39分
    formatTimeToHK        // 转换时间为完整格式: 2024年1月11日 12:39
};

/**
* 快捷的导入注释
1. 保持一致性：在整个项目中使用统一的命名和导入方式
2. 使用明确的路径：建议使用完整路径以避免潜在的命名冲突
3. 请保持导入的函数与 module.exports 导出的函数及其注释标签保持一致

* 文件使用说明:
以下是不同位置导入的示例
-------------------------------
// 从主程序目录导入
const { 
    formatTimeToHKHour,   // 格式化时间为：14:30
    formatDateToHK,       // 格式化日期为：2023-05-20
    formatTimeToHKSimple, // 格式化时间为：3月18日
    formatTimeToHKCustom, // 格式化时间为：2024-02-01 00:05
    formatTimeToHKYMD,    // 格式化时间为: 2024年1月11日 12点39分
    formatTimeToHK        // 转换时间为完整格式: 2024年1月11日 12:39
} = require('./utils/timeUtils');

// 从 utils 目录下的其他模块导入
const { 
    formatTimeToHKHour,   // 格式化时间为：14:30
    formatDateToHK,       // 格式化日期为：2023-05-20
    formatTimeToHKSimple, // 格式化时间为：3月18日
    formatTimeToHKCustom, // 格式化时间为：2024-02-01 00:05
    formatTimeToHKYMD,    // 格式化时间为: 2024年1月11日 12点39分
    formatTimeToHK        // 转换时间为完整格式: 2024年1月11日 12:39
} = require('../timeUtils');

// 从其他目录导入
const { 
    formatTimeToHKHour,   // 格式化时间为：14:30
    formatDateToHK,       // 格式化日期为：2023-05-20
    formatTimeToHKSimple, // 格式化时间为：3月18日
    formatTimeToHKCustom, // 格式化时间为：2024-02-01 00:05
    formatTimeToHKYMD,    // 格式化时间为: 2024年1月11日 12点39分
    formatTimeToHK        // 转换时间为完整格式: 2024年1月11日 12:39
} = require('../utils/timeUtils');
----------------------------------
*/