module.exports = {
  apps: [
    {
      name: 'main-server',
      script: './server.js',
      watch: true,
      instances: 'max',
      exec_mode: 'cluster',
      env: {
        NODE_ENV: 'development',
      },
    },
  ],
};
