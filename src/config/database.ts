import { DataSource } from 'typeorm';
import { User } from '../entities/User';
import { MessageQueue } from '../entities/MessageQueue';
import dotenv from 'dotenv';

dotenv.config();

export const AppDataSource = new DataSource({
  type: 'mysql',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  username: process.env.DB_USERNAME || 'root',
  password: process.env.DB_PASSWORD || 'password',
  database: process.env.DB_DATABASE || 'birthday_reminder',
  entities: [User, MessageQueue],
  migrations: ['src/migrations/*.ts'],
  synchronize: false, // Only for development
  logging: process.env.NODE_ENV === 'development',
  timezone: '+00:00', // Store all dates in UTC
});

export const initializeDatabase = async (): Promise<void> => {
  try {
    await AppDataSource.initialize();
    console.log('Database connection established successfully');
  } catch (error) {
    console.error('Error during database initialization:', error);
    throw error;
  }
};