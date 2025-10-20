import { DataSource } from 'typeorm';

import {
  Application,
  AuditLog,
  Job,
  ProcessingResult,
} from './entities';

export const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_DATABASE || 'ccdc',
  entities: [Job, Application, ProcessingResult, AuditLog],
  migrations: ['src/database/migrations/*.ts'],
  synchronize: false,
  logging: true,
});
