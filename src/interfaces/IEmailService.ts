export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

export interface EmailServiceResponse {
  success: boolean;
  messageId?: string;
  error?: string;
}

export interface IEmailService {
  sendEmail(message: EmailMessage): Promise<EmailServiceResponse>;
}