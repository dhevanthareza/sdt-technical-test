import * as cron from 'node-cron';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import { UserService } from './UserService';
import { MessageQueueService } from './MessageQueueService';
import { IEmailService } from '../interfaces/IEmailService';

dayjs.extend(utc);
dayjs.extend(timezone);

export class SchedulerService {
  private userService: UserService;
  private messageQueueService: MessageQueueService;
  private isRunning: boolean = false;

  constructor(emailService: IEmailService) {
    this.userService = new UserService();
    this.messageQueueService = new MessageQueueService(emailService);
  }

  start(): void {
    console.log('Starting birthday scheduler service...');

    // Run every hour to check for birthdays
    const cronPattern = process.env.BIRTHDAY_CHECK_CRON || '0 * * * *';
    
    cron.schedule(cronPattern, async () => {
      if (this.isRunning) {
        console.log('Scheduler already running, skipping...');
        return;
      }

      this.isRunning = true;
      try {
        await this.checkAndScheduleBirthdayMessages();
        await this.processPendingMessages();
      } catch (error) {
        console.error('Error in scheduler:', error);
      } finally {
        this.isRunning = false;
      }
    });

    // Run message processing every 15 minutes
    cron.schedule('*/15 * * * *', async () => {
      try {
        await this.processPendingMessages();
      } catch (error) {
        console.error('Error processing pending messages:', error);
      }
    });

    // Cleanup old messages daily at 2 AM
    cron.schedule('0 2 * * *', async () => {
      try {
        const deletedCount = await this.messageQueueService.cleanupOldMessages(30);
        console.log(`Cleaned up ${deletedCount} old messages`);
      } catch (error) {
        console.error('Error cleaning up old messages:', error);
      }
    });

    console.log('Scheduler service started successfully');
  }

  private async checkAndScheduleBirthdayMessages(): Promise<void> {
    try {
      console.log('Checking for birthday messages to schedule...');
      
      const users = await this.userService.getUsersWithBirthdayToday();
      console.log(`Found ${users.length} users with birthdays today`);

      for (const user of users) {
        try {
          // Calculate 9 AM in user's timezone
          const now = dayjs().tz(user.timezone);
          const nineAM = dayjs().tz(user.timezone).hour(9).minute(0).second(0).millisecond(0);

          let scheduledTime: dayjs.Dayjs;

          if (now.hour() < 9) {
            // Schedule for 9 AM today
            scheduledTime = nineAM;
          } else if (now.hour() === 9 && now.minute() < 5) {
            // If it's between 9:00 and 9:05, schedule immediately
            scheduledTime = now;
          } else {
            // It's after 9 AM, skip (already missed today's window)
            console.log(`Missed birthday window for user ${user.fullName} (${user.timezone})`);
            continue;
          }

          await this.messageQueueService.createBirthdayMessage(user, scheduledTime.utc().toDate());
          console.log(`Scheduled birthday message for ${user.fullName} at ${scheduledTime.format()}`);
          
        } catch (error) {
          console.error(`Error scheduling message for user ${user.id}:`, error);
        }
      }
    } catch (error) {
      console.error('Error checking for birthday messages:', error);
      throw error;
    }
  }

  private async processPendingMessages(): Promise<void> {
    try {
      const pendingMessages = await this.messageQueueService.getPendingMessages();
      const currentTime = new Date();

      console.log(`Processing ${pendingMessages.length} pending messages...`);

      for (const message of pendingMessages) {
        try {
          // Check if it's time to send the message
          if (message.scheduledAt <= currentTime) {
            const success = await this.messageQueueService.sendMessage(message.id);
            
            if (success) {
              console.log(`Successfully sent birthday message to ${message.user.fullName}`);
            } else {
              console.log(`Failed to send birthday message to ${message.user.fullName}, will retry`);
            }
          }
        } catch (error) {
          console.error(`Error processing message ${message.id}:`, error);
        }
      }
    } catch (error) {
      console.error('Error processing pending messages:', error);
      throw error;
    }
  }

  // Manual trigger for testing
  async triggerBirthdayCheck(): Promise<void> {
    if (this.isRunning) {
      throw new Error('Scheduler is already running');
    }

    this.isRunning = true;
    try {
      await this.checkAndScheduleBirthdayMessages();
      await this.processPendingMessages();
    } finally {
      this.isRunning = false;
    }
  }

  // Manual trigger for processing messages
  async triggerMessageProcessing(): Promise<void> {
    await this.processPendingMessages();
  }

  getStatus(): { isRunning: boolean } {
    return { isRunning: this.isRunning };
  }
}