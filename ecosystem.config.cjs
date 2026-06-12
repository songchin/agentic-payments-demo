module.exports = {
  apps: [
    {
      name: 'ap-server',
      cwd: './server',
      script: 'index.js',
      watch: false,
      autorestart: true,
      env: { NODE_ENV: 'production', PORT: 3001 },
    },
    {
      name: 'ap-frontend',
      cwd: './frontend',
      script: 'start.js',
      watch: false,
      autorestart: true,
    },
  ],
}
