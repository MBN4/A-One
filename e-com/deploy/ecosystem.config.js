// PM2 process file — alternative to docker-compose for running directly on
// the droplet. Two long-running processes: the Next.js web app (can be
// scaled with `instances`, since the app is stateless) and the notifications
// worker (BullMQ consumer — keep this at instances: 1 per queue unless you
// shard queues; concurrency inside the worker already parallelizes sends).
module.exports = {
  apps: [
    {
      name: "skinstore-web",
      script: "node_modules/next/dist/bin/next",
      args: "start",
      instances: process.env.WEB_INSTANCES || 2,
      exec_mode: "cluster",
      env: { NODE_ENV: "production", PORT: 3000 },
      max_memory_restart: "500M",
    },
    {
      name: "skinstore-worker",
      script: "npx",
      args: "tsx server/notify/worker.ts",
      instances: 1,
      exec_mode: "fork",
      env: { NODE_ENV: "production" },
      max_memory_restart: "300M",
    },
  ],
};
