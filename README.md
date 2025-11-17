# Telegram 网络爬虫

基于 MTProto 的多账号递归网络爬虫系统

---

## 🚀 快速开始

### 1. 安装依赖

```bash
npm install
```

### 2. 配置 MongoDB

确保 MongoDB 正在运行：

```bash
# macOS (使用 Homebrew)
brew services start mongodb-community

# 或直接运行
mongod
```

### 3. 添加第一个账号

```bash
node scripts/add_account_interactive.js
```

按提示输入账号信息：
- API ID 和 API Hash（从 https://my.telegram.org/apps 获取）
- 手机号（包含国家代码，如 +8613800138000）
- 验证码（Telegram 会发送到手机）

### 4. 创建数据库索引

```bash
node scripts/create_indexes.js create
```

### 5. 启动爬虫

```bash
# 开发模式
node bot.js

# 生产模式（使用 PM2）
pm2 start bot.js --name telegram-crawler
pm2 logs telegram-crawler
```

---

## 📚 完整文档

详细使用说明请查看：[启动说明.md](./启动说明.md)

---

## 🛠️ 常用命令

### 账号管理

```bash
# 添加账号（交互式）
node scripts/add_account_interactive.js

# 查看所有账号
node scripts/manage_accounts.js list

# 删除账号
node scripts/manage_accounts.js remove +手机号
```

### 限流历史分析

```bash
# 查看限流历史
node scripts/view_floodwait_history.js view

# 导出为 CSV
node scripts/view_floodwait_history.js export
```

### 数据库管理

```bash
# 创建索引
node scripts/create_indexes.js create

# 查看索引
node scripts/create_indexes.js list
```

---

## 📊 功能特点

- ✅ **多账号管理** - 支持多个 Telegram 账号，自动轮换
- ✅ **FloodWait 处理** - 自动检测限流，切换账号，状态持久化
- ✅ **递归网络爬虫** - BFS 算法遍历 Telegram 内网
- ✅ **增量更新** - 只读取新消息，节省 API 调用
- ✅ **持续运行** - 24小时自动运行，定期更新
- ✅ **数据持久化** - MongoDB 存储，断电不丢失
- ✅ **限流分析** - 记录每个账号的 API 使用情况

---

## 🗄️ 数据库结构

| 集合 | 说明 |
|------|------|
| `channels` | 频道/群组数据 |
| `entities` | 实体缓存（非频道用户名） |
| `accounts` | 账号池 |
| `crawl_logs` | 爬取日志 |

---

## ⚠️ 注意事项

1. **API 限制**：Telegram 对 API 调用有速率限制
   - 建议使用多个账号
   - 设置合理的延迟时间
   - 系统会自动处理限流

2. **账号安全**：
   - 妥善保管 API ID 和 API Hash
   - 不要将会话文件提交到 Git
   - 定期更换账号密码

3. **法律合规**：
   - 仅用于合法目的
   - 尊重隐私和版权
   - 遵守 Telegram 服务条款

---

## 📞 获取 API 凭证

1. 访问 https://my.telegram.org/apps
2. 登录 Telegram 账号
3. 创建新应用
4. 获取 `api_id` 和 `api_hash`

---

## 🔧 故障排除

### Q: 首次启动需要输入验证码？

A: 是的，每个账号首次登录时需要：
1. 输入手机号
2. 输入 Telegram 发送的验证码
3. （如有）输入两步验证密码

会话保存后，以后无需重新认证。

### Q: 所有账号都被限流了怎么办？

A: 系统会自动等待最短的冷却时间。建议：
1. 添加更多账号
2. 增加 `PROCESS_DELAY`（请求间隔）
3. 查看限流历史，分析规律

### Q: 如何查看爬虫运行状态？

A: 
```bash
# 使用 PM2
pm2 logs telegram-crawler
pm2 status

# 查看数据库
node scripts/manage_accounts.js list
node scripts/view_floodwait_history.js view
```

---

## 📄 许可证

MIT License

---

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！
