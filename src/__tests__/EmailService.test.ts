import { DigitalEnvisionEmailService, MockEmailService } from '../services/EmailService';
import { EmailMessage } from '../interfaces/IEmailService';
import axios, { AxiosError } from 'axios';

jest.mock('axios');
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe('EmailService', () => {
  describe('DigitalEnvisionEmailService', () => {
    let emailService: DigitalEnvisionEmailService;

    beforeEach(() => {
      emailService = new DigitalEnvisionEmailService('https://test-api.com', 5000);
      jest.clearAllMocks();
    });

    const testMessage: EmailMessage = {
      to: 'test@example.com',
      subject: 'Test Subject',
      text: 'Test message'
    };

    it('should send email successfully', async () => {
      const mockResponse = {
        data: {
          status: 'sent',
          sentTime: '2022-07-01T14:48:00.000Z'
        },
        status: 200
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const result = await emailService.sendEmail(testMessage);

      expect(result.success).toBe(true);
      expect(result.messageId).toBe('2022-07-01T14:48:00.000Z');
      expect(mockedAxios.post).toHaveBeenCalledWith(
        'https://test-api.com/send-email',
        {
          email: testMessage.to,
          subject: testMessage.subject,
          message: testMessage.text
        },
        {
          timeout: 5000,
          headers: { 'Content-Type': 'application/json' }
        }
      );
    });

    it('should handle unexpected status response', async () => {
      const mockResponse = {
        data: {
          status: 'pending',
          sentTime: '2022-07-01T14:48:00.000Z'
        },
        status: 200
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const result = await emailService.sendEmail(testMessage);

      expect(result.success).toBe(false);
      expect(result.error).toContain('unexpected status: pending');
    });

    it('should handle API errors gracefully', async () => {
      const axiosError = new AxiosError('Request failed');
      axiosError.response = {
        status: 500,
        data: { message: 'Internal server error' }
      } as any;

      mockedAxios.post.mockRejectedValue(axiosError);

      const result = await emailService.sendEmail(testMessage);

      expect(result.success).toBe(false);
      expect(result.error).toContain('HTTP 500');
      expect(result.error).toContain('Internal server error');
    });

    it('should handle network errors', async () => {
      const networkError = new Error('Network error');
      mockedAxios.post.mockRejectedValue(networkError);

      const result = await emailService.sendEmail(testMessage);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Network error');
    });
  });

  describe('MockEmailService', () => {
    it('should send email successfully by default', async () => {
      const emailService = new MockEmailService(false, 0);
      const testMessage: EmailMessage = {
        to: 'test@example.com',
        subject: 'Test',
        text: 'Test message'
      };

      const result = await emailService.sendEmail(testMessage);

      expect(result.success).toBe(true);
      expect(result.messageId).toBeDefined();
    });

    it('should fail when configured to fail', async () => {
      const emailService = new MockEmailService(true, 0);
      const testMessage: EmailMessage = {
        to: 'test@example.com',
        subject: 'Test',
        text: 'Test message'
      };

      const result = await emailService.sendEmail(testMessage);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Mock service failure');
    });

    it('should respect failure rate', async () => {
      const emailService = new MockEmailService(false, 1); // 100% failure rate
      const testMessage: EmailMessage = {
        to: 'test@example.com',
        subject: 'Test',
        text: 'Test message'
      };

      const result = await emailService.sendEmail(testMessage);

      expect(result.success).toBe(false);
      expect(result.error).toBe('Mock service failure');
    });
  });
});