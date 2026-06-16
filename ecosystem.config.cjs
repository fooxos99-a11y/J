module.exports = {
  apps: [
    {
      name: "admin-dashboard",
      script: "npm",
      args: "start",
      env: {
        NODE_ENV: "production",
      },
    },
    {
      name: "admin-dashboard-whatsapp-worker",
      script: "whatsapp-worker/index.js",
      env: {
        NODE_ENV: "production",
        WHATSAPP_HEADLESS: "true",
      },
    },
  ],
};
