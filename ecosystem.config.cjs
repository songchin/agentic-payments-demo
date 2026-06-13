module.exports = {
  apps: [
    {
      name: 'ap-server',
      cwd: './server',
      script: 'index.js',
      watch: false,
      autorestart: true,
      max_memory_restart: '512M',
      min_uptime: '5s',
      max_restarts: 20,
      restart_delay: 2000,
      env: { NODE_ENV: 'production', PORT: 3001 },
    },
    {
      name: 'ap-frontend',
      cwd: './frontend',
      script: 'start.js',
      watch: false,
      autorestart: true,
      max_memory_restart: '1G',
      min_uptime: '5s',
      max_restarts: 10,
      restart_delay: 3000,
    },
  ],
}
