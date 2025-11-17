/**
 * NetworkCrawler - PM2 配置文件
 * 网络爬虫：通过MTProto协议爬取Telegram频道的关联推荐
 */

module.exports = {
  apps: [
    {
      name: 'NetworkCrawler',
      script: './bot.js',
      cwd: __dirname,
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
        TAG: 'NetworkCrawler'
      },
      error_file: './logs/error.log',
      out_file: './logs/out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss',
      merge_logs: true,
      
      // 启动延迟（等待数据库启动）
      wait_ready: true,
      listen_timeout: 10000,
    }
  ]
};

