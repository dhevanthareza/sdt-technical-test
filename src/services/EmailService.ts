import axios, { AxiosError } from 'axios';
import { IEmailService, EmailMessage, EmailServiceResponse } from '../interfaces/IEmailService';

export class DigitalEnvisionEmailService implements IEmailService {
  private readonly baseUrl: string;
  private readonly timeout: number;

  constructor(baseUrl?: string, timeout = 30000) {
    this.baseUrl = baseUrl || process.env.EMAIL_SERVICE_URL || 'https://email-service.digitalenvision.com.au';
    this.timeout = timeout;
  }

  async sendEmail(message: EmailMessage): Promise<EmailServiceResponse> {
    try {
      const payload = {
        email: message.to,
        subject: message.subject,
        message: message.text
      };

      const response = await axios.post(`${this.baseUrl}/send-email`, payload, {
        timeout: this.timeout,
        headers: {
          'Content-Type': 'application/json'
        }
      });

      // Check if status is 'sent'
      if (response.data?.status === 'sent') {
        return {
          success: true,
          messageId: response.data?.sentTime || new Date().toISOString()
        };
      }

      return {
        success: false,
        error: `Email service returned unexpected status: ${response.data?.status}`
      };

    } catch (error) {
      if (error instanceof AxiosError) {
        const statusCode = error.response?.status;
        const errorMessage = error.response?.data?.message || error.message;
        
        return {
          success: false,
          error: `HTTP ${statusCode}: ${errorMessage}`
        };
      }

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    }
  }
}

// Mock implementation for testing
export class MockEmailService implements IEmailService {
  private shouldFail: boolean;
  private failureRate: number;

  constructor(shouldFail = false, failureRate = 0) {
    this.shouldFail = shouldFail;
    this.failureRate = failureRate;
  }

  async sendEmail(message: EmailMessage): Promise<EmailServiceResponse> {
    // Simulate random failures based on failure rate
    if (this.shouldFail || Math.random() < this.failureRate) {
      return {
        success: false,
        error: 'Mock service failure'
      };
    }

    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 100));

    return {
      success: true,
      messageId: new Date().toISOString()
    };
  }
}