require('dotenv').config();
const { connectDB, disconnectDB } = require('./config/db');
const { createApp } = require('./app');

const PORT = process.env.PORT || 5000;

async function startServer() {
  try {
    await connectDB(process.env.MONGO_URI);
    const app = createApp({ mongoUrl: process.env.MONGO_URI });
    const server = app.listen(PORT, () => {
      console.log(`SPMS backend listening on http://localhost:${PORT}`);
    });

    const shutdown = async () => {
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('Failed to start SPMS backend:', err.message);
    process.exit(1);
  }
}

startServer();
