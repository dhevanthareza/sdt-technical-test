import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initializeDatabase } from './config/database';
import { DigitalEnvisionEmailService } from './services/EmailService';
import { SchedulerService } from './services/SchedulerService';
import apiRoutes from './routes/apiRoutes';
import adminRoutes from './routes/adminRoutes';


// Load environment variables
dotenv.config();

class App {
  public app: Application;
  private schedulerService: SchedulerService;

  constructor() {
    this.app = express();
    this.initializeMiddlewares();
    this.initializeRoutes();
    this.initializeErrorHandling();
    
    // Initialize scheduler with email service
    const emailService = new DigitalEnvisionEmailService();
    this.schedulerService = new SchedulerService(emailService);
  }

  private initializeMiddlewares(): void {
    this.app.use(cors());
    this.app.use(express.json());
    this.app.use(express.urlencoded({ extended: true }));
  }

  private initializeRoutes(): void {
    // Health check endpoint
    this.app.get('/health', (req: Request, res: Response) => {
      res.status(200).json({
        status: 'OK',
        timestamp: new Date().toISOString(),
        service: 'Birthday Reminder API'
      });
    });

    // API routes
    this.app.use('/api', apiRoutes);
    this.app.use('/admin', adminRoutes);
    this.app.use('*', (req: Request, res: Response) => {
      res.status(404).json({
        error: 'Endpoint not found'
      });
    });
  }

  private initializeErrorHandling(): void {
    this.app.use((error: Error, req: Request, res: Response, next: Function) => {
      console.error('Unhandled error:', error);
      res.status(500).json({
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
      });
    });
  }

  public async start(): Promise<void> {
    const PORT = process.env.PORT || 3000;

    try {
      // Initialize database
      await initializeDatabase();
      console.log('Database connected successfully');

      // Start scheduler
      this.schedulerService.start();
      console.log('Scheduler started successfully');

      // Start server
      this.app.listen(PORT, () => {
        console.log(`🚀 Birthday Reminder API is running on port ${PORT}`);
        console.log(`📊 Health check: http://localhost:${PORT}/health`);
        console.log(`📖 Environment: ${process.env.NODE_ENV || 'development'}`);
      });

    } catch (error) {
      console.error('Failed to start application:', error);
      process.exit(1);
    }
  }
}

export default App;