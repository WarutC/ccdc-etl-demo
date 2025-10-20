export const configuration = () => ({
  NODE_ENV: process.env.NODE_ENV,
  PORT: parseInt(process.env.PORT, 10) || 3000,
  API_PREFIX: process.env.API_PREFIX || '/api/v1',
  database: {
    host: process.env.DB_HOST || 'localhost',
    dbname: process.env.DB_DATABASE || 'ccdc',
    username: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD || 'postgres',
    port: parseInt(process.env.DB_PORT, 10) || 5432,
  },
  redis: {
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT, 10) || 6379,
    password: process.env.REDIS_PASSWORD,
    prefix: process.env.REDIS_PREFIX || 'local',
    db: parseInt(process.env.REDIS_DB, 10) || 0,
  },
  etl: {
    mockApiUrl: process.env.MOCK_API_URL || 'http://localhost:3001',
    dataDir: process.env.DATA_DIR || './data',
  },
});
