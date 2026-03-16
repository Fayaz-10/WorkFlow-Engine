import 'dotenv/config';
import app from './app';
import config from './config/env';
import logger from './utils/logger';

const startServer = async () => {
  try {
    app.listen(config.port, () => {
      logger.info(`🚀 ${config.app.name} API server running on port ${config.port}`);
      logger.info(`📚 API Documentation available at ${config.app.url}/api`);
      logger.info(`🏥 Health check available at ${config.app.url}/api/health`);
    });
  } catch (error) {
    logger.error('Failed to start server', { error });
    process.exit(1);
  }
};

startServer();
