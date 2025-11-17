# 数据库模块重构说明

## 重构概述

原来的 `db.js` 文件包含了所有数据库的连接和配置，随着项目发展变得越来越大。为了更好的维护性和模块化，我们将其重构为独立的模块。

## 文件结构

```
db/
├── index.js                    # 统一导出文件，保持原有接口
├── db_schedule.js              # 课表数据库
├── db2_points.js               # 积分数据库
├── db3_federation.js           # 联盟设置数据库
├── db4_userActivityStats.js    # 用户活跃度统计数据库
├── db5_echoBot.js              # 回声机器人数据库（保留但不使用）
└── README.md                   # 说明文档
```

## 数据库说明

1. **db_schedule.js** - 课表数据库
   - 集合：Settings, LogMessage
   - 用途：机器人设置和日志

2. **db2_points.js** - 积分数据库
   - 集合：messageCounts, BackupmessageCounts, dailyUserStats, dailyGroupStats
   - 用途：用户积分和发言统计

3. **db3_federation.js** - 联盟设置数据库
   - 集合：LogMessage, admins, Fedteachers, shezhi, postfixAdmins, fenGroups, PostEditingTasks, PostPublishingTasks, AdForwardTasks
   - 用途：联盟管理和任务处理

4. **db4_userActivityStats.js** - 用户活跃度统计数据库（新增）
   - 集合：userActivityStats
   - 用途：用户活跃度统计，支持抽奖机器人和排行榜功能

5. **db5_echoBot.js** - 回声机器人数据库（保留）
   - 集合：bots, botAdmins, userStates, topicMappings, messageRates, settings, superAdmins
   - 用途：回声机器人功能（当前项目不使用）

## 重构优势

1. **模块化**：每个数据库独立管理，便于维护
2. **职责分离**：每个文件只负责一个数据库
3. **接口兼容**：保持原有的导入接口不变
4. **易于扩展**：新增数据库只需添加新文件
5. **独立部署**：每个数据库可以独立配置和部署

## 迁移说明

### 原有导入方式（仍然有效）
```javascript
const { 
  db, db2, db3, db4, dbEchoBot,
  connectDB, connectDB2, connectDB3, connectDB4, connectEchoBotDB,
  getScheduleChangeStream, getAllianceChangeStream, 
  getPointsChangeStream, getUserActivityStatsChangeStream, getEchoBotChangeStream
} = require('./db');
```

### 新的导入路径
```javascript
// 从 db/index.js 导入（推荐）
const db = require('./db');

// 或者直接导入特定数据库（如果需要）
const scheduleDB = require('./db/db_schedule');
const pointsDB = require('./db/db2_points');
const userActivityStatsDB = require('./db/db4_userActivityStats');
```

## 新增功能

### 用户活跃度统计数据库 (db4)
专门用于用户活跃度统计，支持：
- 多维度发言统计（日、周、月、总）
- 群组级别活跃度记录
- 封禁状态管理
- 抽奖资格验证
- 排行榜功能

```javascript
// 使用示例
const { db4, connectDB4 } = require('./db');

// 连接数据库
await connectDB4();

// 访问用户活跃度统计集合
const userStats = await db4.userActivityStats.findOne({ userId: "123456789" });
```

## 环境变量配置

需要在 `.env` 文件中添加：
```env
# 用户活跃度统计数据库
USER_ACTIVITY_STATS=mongodb://localhost:27017/myDatabase
DB_NAME_USER_ACTIVITY_STATS=myDatabase
```

## 注意事项

1. **接口兼容性**：所有原有的导入方式都保持不变
2. **功能完整性**：所有原有功能都得到保留
3. **性能影响**：重构不会影响性能，只是代码组织更清晰
4. **扩展性**：未来添加新数据库更容易
5. **db5保留**：回声机器人数据库保留但不使用，避免影响现有代码

## 开发建议

1. 修改特定数据库时，直接编辑对应的文件
2. 新增数据库时，创建新文件并在 `index.js` 中导出
3. 保持 `index.js` 的接口稳定，避免破坏现有代码
4. 使用 `db4` 进行用户活跃度相关的所有操作 