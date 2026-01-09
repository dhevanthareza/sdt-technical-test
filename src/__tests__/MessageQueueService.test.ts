import { MessageQueueService } from '../services/MessageQueueService';
import { MessageQueue, MessageStatus, MessageType } from '../entities/MessageQueue';
import { User } from '../entities/User';
import { IEmailService, EmailServiceResponse } from '../interfaces/IEmailService';
import { AppDataSource } from '../config/database';
import { Repository } from 'typeorm';

// Mock the database connection
jest.mock('../config/database', () => ({
  AppDataSource: {
    getRepository: jest.fn(),
  }
}));

describe('MessageQueueService', () => {
  let messageQueueService: MessageQueueService;
  let mockMessageQueueRepository: jest.Mocked<Repository<MessageQueue>>;
  let mockUserRepository: jest.Mocked<Repository<User>>;
  let mockEmailService: jest.Mocked<IEmailService>;

  beforeEach(() => {
    mockMessageQueueRepository = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
      createQueryBuilder: jest.fn(() => ({
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
        delete: jest.fn().mockReturnThis(),
        from: jest.fn().mockReturnThis(),
        execute: jest.fn().mockResolvedValue({ affected: 0 }),
      })),
    } as any;

    mockUserRepository = {
      findOne: jest.fn(),
      find: jest.fn(),
    } as any;

    mockEmailService = {
      sendEmail: jest.fn(),
    };

    (AppDataSource.getRepository as jest.Mock).mockImplementation((entity) => {
      if (entity === MessageQueue) return mockMessageQueueRepository;
      if (entity === User) return mockUserRepository;
      return null;
    });

    messageQueueService = new MessageQueueService(mockEmailService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createBirthdayMessage', () => {
    const mockUser: User = {
      id: 'user-123',
      firstName: 'John',
      lastName: 'Doe',
      fullName: 'John Doe',
      email: 'john@example.com',
      birthday: new Date('1990-01-15'),
      timezone: 'America/New_York'
    } as User;

    const scheduledAt = new Date('2024-01-15T14:00:00Z');

    it('should create a new birthday message', async () => {
      const mockMessage = {
        id: 'msg-123',
        userId: mockUser.id,
        user: mockUser,
        messageType: MessageType.BIRTHDAY,
        message: `Hey, ${mockUser.fullName} it's your birthday`,
        scheduledAt,
        status: MessageStatus.PENDING,
        retryCount: 0
      } as MessageQueue;

      mockMessageQueueRepository.findOne.mockResolvedValue(null);
      mockMessageQueueRepository.create.mockReturnValue(mockMessage);
      mockMessageQueueRepository.save.mockResolvedValue(mockMessage);

      const result = await messageQueueService.createBirthdayMessage(mockUser, scheduledAt);

      expect(result).toEqual(mockMessage);
      expect(mockMessageQueueRepository.findOne).toHaveBeenCalledWith({
        where: {
          userId: mockUser.id,
          messageType: MessageType.BIRTHDAY,
          scheduledAt: scheduledAt,
          status: MessageStatus.PENDING
        }
      });
    });

    it('should return existing message to prevent duplicates', async () => {
      const existingMessage = {
        id: 'existing-msg',
        userId: mockUser.id,
        status: MessageStatus.PENDING
      } as MessageQueue;

      mockMessageQueueRepository.findOne.mockResolvedValue(existingMessage);

      const result = await messageQueueService.createBirthdayMessage(mockUser, scheduledAt);

      expect(result).toEqual(existingMessage);
      expect(mockMessageQueueRepository.create).not.toHaveBeenCalled();
      expect(mockMessageQueueRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('sendMessage', () => {
    const mockMessage: MessageQueue = {
      id: 'msg-123',
      userId: 'user-123',
      user: {
        email: 'john@example.com',
        fullName: 'John Doe'
      } as User,
      message: 'Hey, John Doe it\'s your birthday',
      status: MessageStatus.PENDING,
      retryCount: 0
    } as MessageQueue;

    it('should send message successfully', async () => {
      const successResponse: EmailServiceResponse = {
        success: true,
        messageId: 'email-123'
      };

      mockMessageQueueRepository.findOne.mockResolvedValue(mockMessage);
      mockEmailService.sendEmail.mockResolvedValue(successResponse);
      mockMessageQueueRepository.save.mockResolvedValue({
        ...mockMessage,
        status: MessageStatus.SENT,
        sentAt: expect.any(Date)
      });

      const result = await messageQueueService.sendMessage('msg-123');

      expect(result).toBe(true);
      expect(mockEmailService.sendEmail).toHaveBeenCalledWith({
        to: 'john@example.com',
        subject: 'Happy Birthday!',
        text: 'Hey, John Doe it\'s your birthday'
      });
    });

    it('should throw error for non-existent message', async () => {
      mockMessageQueueRepository.findOne.mockResolvedValue(null);

      await expect(messageQueueService.sendMessage('non-existent'))
        .rejects.toThrow('Message not found');
    });
  });

  describe('getPendingMessages', () => {
    it('should return pending messages', async () => {
      const pendingMessages = [
        { id: '1', status: MessageStatus.PENDING, retryCount: 0 },
        { id: '2', status: MessageStatus.PENDING, retryCount: 1 }
      ] as MessageQueue[];

      // Mock the chain and return value
      (mockMessageQueueRepository.createQueryBuilder as jest.Mock).mockReturnValue({
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue(pendingMessages),
      });

      const result = await messageQueueService.getPendingMessages();

      expect(result).toEqual(pendingMessages);
    });
  });

  describe('getMessageStats', () => {
    it('should return message statistics', async () => {
      mockMessageQueueRepository.count
        .mockResolvedValueOnce(5) // pending
        .mockResolvedValueOnce(10) // sent
        .mockResolvedValueOnce(2) // failed
        .mockResolvedValueOnce(17); // total

      const result = await messageQueueService.getMessageStats();

      expect(result).toEqual({
        pending: 5,
        sent: 10,
        failed: 2,
        total: 17
      });
    });
  });
});