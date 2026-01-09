import { Repository } from 'typeorm';
import { MessageQueue, MessageStatus, MessageType } from '../entities/MessageQueue';
import { User } from '../entities/User';
import { AppDataSource } from '../config/database';
import { IEmailService } from '../interfaces/IEmailService';
import dayjs from 'dayjs';

export class MessageQueueService {
  private messageQueueRepository: Repository<MessageQueue>;
  private emailService: IEmailService;
  private maxRetryAttempts: number;

  constructor(emailService: IEmailService) {
    this.messageQueueRepository = AppDataSource.getRepository(MessageQueue);
    this.emailService = emailService;
    this.maxRetryAttempts = parseInt(process.env.MESSAGE_RETRY_ATTEMPTS || '3');
  }

  async createBirthdayMessage(user: User, scheduledAt: Date): Promise<MessageQueue> {
    // Check if message already exists for this user and date
    const existingMessage = await this.messageQueueRepository.findOne({
      where: {
        userId: user.id,
        messageType: MessageType.BIRTHDAY,
        scheduledAt: scheduledAt,
        status: MessageStatus.PENDING
      }
    });

    if (existingMessage) {
      return existingMessage; // Prevent duplicates
    }

    const message = this.messageQueueRepository.create({
      userId: user.id,
      user,
      messageType: MessageType.BIRTHDAY,
      message: `Hey, ${user.fullName} it's your birthday`,
      scheduledAt,
      status: MessageStatus.PENDING,
      retryCount: 0
    });

    return await this.messageQueueRepository.save(message);
  }

  async sendMessage(messageId: string): Promise<boolean> {
    const message = await this.messageQueueRepository.findOne({
      where: { id: messageId },
      relations: ['user']
    });

    if (!message) {
      throw new Error('Message not found');
    }

    if (message.status !== MessageStatus.PENDING) {
      return false; // Already processed
    }

    try {
      const emailResponse = await this.emailService.sendEmail({
        to: message.user.email,
        subject: 'Happy Birthday!',
        text: message.message
      });

      if (emailResponse.success) {
        message.status = MessageStatus.SENT;
        message.sentAt = new Date();
        message.errorMessage = undefined;
      } else {
        message.retryCount += 1;
        message.errorMessage = emailResponse.error;

        if (message.retryCount >= this.maxRetryAttempts) {
          message.status = MessageStatus.FAILED;
        }
      }

      await this.messageQueueRepository.save(message);
      return emailResponse.success;

    } catch (error) {
      message.retryCount += 1;
      message.errorMessage = error instanceof Error ? error.message : 'Unknown error';

      if (message.retryCount >= this.maxRetryAttempts) {
        message.status = MessageStatus.FAILED;
      }

      await this.messageQueueRepository.save(message);
      return false;
    }
  }

  async getPendingMessages(): Promise<MessageQueue[]> {
    const pendingMessages = await this.messageQueueRepository
      .createQueryBuilder('message')
      .leftJoinAndSelect('message.user', 'user')
      .where('message.status = :status', { status: MessageStatus.PENDING })
      .andWhere('message.retryCount < :maxRetries', { maxRetries: this.maxRetryAttempts })
      .orderBy('message.scheduledAt', 'ASC')
      .getMany();

    return pendingMessages;
  }

  async getFailedMessages(): Promise<MessageQueue[]> {
    return await this.messageQueueRepository.find({
      where: { status: MessageStatus.FAILED },
      relations: ['user'],
      order: { updatedAt: 'DESC' }
    });
  }

  async retryFailedMessage(messageId: string): Promise<boolean> {
    const message = await this.messageQueueRepository.findOne({
      where: { id: messageId },
      relations: ['user']
    });

    if (!message || message.status !== MessageStatus.FAILED) {
      return false;
    }

    // Reset message for retry
    message.status = MessageStatus.PENDING;
    message.retryCount = 0;
    message.errorMessage = undefined;
    await this.messageQueueRepository.save(message);

    return await this.sendMessage(messageId);
  }

  async cleanupOldMessages(olderThanDays: number = 30): Promise<number> {
    const cutoffDate = dayjs().subtract(olderThanDays, 'day').toDate();
    
    const result = await this.messageQueueRepository
      .createQueryBuilder()
      .delete()
      .from(MessageQueue)
      .where('status = :status', { status: MessageStatus.SENT })
      .andWhere('sentAt < :cutoffDate', { cutoffDate })
      .execute();

    return result.affected || 0;
  }

  async getMessageStats(): Promise<{
    pending: number;
    sent: number;
    failed: number;
    total: number;
  }> {
    const [pending, sent, failed, total] = await Promise.all([
      this.messageQueueRepository.count({ where: { status: MessageStatus.PENDING } }),
      this.messageQueueRepository.count({ where: { status: MessageStatus.SENT } }),
      this.messageQueueRepository.count({ where: { status: MessageStatus.FAILED } }),
      this.messageQueueRepository.count()
    ]);

    return { pending, sent, failed, total };
  }
}