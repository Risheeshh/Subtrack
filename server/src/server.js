import app from './app.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';

async function startServer() {
  await connectDatabase();

  const server = app.listen(env.PORT);
  server.on('error', (error) => {
    process.stderr.write(`Server failed to listen: ${error.message}\n`);
    process.exitCode = 1;
  });
}

startServer().catch((error) => {
  process.stderr.write(`Server startup failed: ${error.message}\n`);
  process.exitCode = 1;
});
