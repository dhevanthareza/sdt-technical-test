# Birthday Reminder Application

A scalable TypeScript application for sending birthday messages to users at 9 AM in their local timezone.

## 🎯 Features

- **User Management**: Create, update, and delete users with timezone support
- **Smart Scheduling**: Sends birthday messages at exactly 9 AM in user's local timezone
- **Retry Mechanism**: Handles email service failures with configurable retry attempts
- **Recovery System**: Processes missed messages when service comes back online
- **Timezone Support**: Full support for all world timezones using moment-timezone
- **Scalable Architecture**: Clean separation of concerns with dependency injection
- **Comprehensive Testing**: Unit tests and integration tests with high coverage
- **Future-Ready**: Extensible design for additional message types (anniversaries, etc.)

## 🏗️ Architecture

### Core Components

1. **User Service**: Manages user CRUD operations with validation
2. **Email Service Interface**: Abstract interface allowing easy switching between email providers
3. **Message Queue Service**: Handles message scheduling and retry logic
4. **Scheduler Service**: Cron-based scheduler for checking birthdays and processing messages
5. **Database Layer**: TypeORM with MySQL for data persistence

### Design Patterns

- **Interface Segregation**: Clean email service interface for easy provider switching
- **Dependency Injection**: Services are loosely coupled
- **Repository Pattern**: Data access abstraction with TypeORM
- **Queue Pattern**: Message queue for reliable delivery
- **Strategy Pattern**: Different email service implementations

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ 
- MySQL 8.0+
- npm or yarn

### Installation

1. **Clone and install dependencies:**
```bash
git clone <repository>
cd sdt-app
npm install
```

2. **Setup environment:**
```bash
cp .env.example .env
# Edit .env with your database credentials
```

3. **Setup MySQL database:**
```sql
CREATE DATABASE birthday_reminder;
```

4. **Start the application:**
```bash
# Development
npm run dev

# Production
npm run build
npm start
```

### Database Configuration

Update your `.env` file:
```env
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=your_password
DB_DATABASE=birthday_reminder

PORT=3000
NODE_ENV=development

EMAIL_SERVICE_URL=https://email-service.digitalenvision.com.au

BIRTHDAY_CHECK_CRON=0 * * * *
MESSAGE_RETRY_ATTEMPTS=3
MESSAGE_RETRY_DELAY_MS=60000
```

## 📚 API Documentation

### User Management

#### Create User
```http
POST /api/user
Content-Type: application/json

{
  "firstName": "John",
  "lastName": "Doe",
  "birthday": "1990-01-15",
  "timezone": "America/New_York",
  "email": "john.doe@example.com"
}
```

#### Update User
```http
PUT /api/user/:id
Content-Type: application/json

{
  "firstName": "Jane",
  "timezone": "Europe/London"
}
```

#### Delete User
```http
DELETE /api/user/:id
```

#### Get User
```http
GET /api/user/:id
```

#### Get All Users
```http
GET /api/users
```

### Admin Endpoints

#### Health Check
```http
GET /health
```

#### Scheduler Status
```http
GET /admin/scheduler/status
```

#### Trigger Birthday Check (Manual)
```http
POST /admin/scheduler/trigger
```

#### Process Pending Messages (Manual)
```http
POST /admin/scheduler/process-messages
```

### Supported Timezones

The application supports all IANA timezone identifiers, including:
- `America/New_York`
- `Europe/London`
- `Asia/Tokyo`
- `Australia/Sydney`
- `Pacific/Auckland`
- And many more...

## 🧪 Testing

```bash
# Run all tests
npm test

# Run tests with coverage
npm run test:coverage

# Run tests in watch mode
npm run test:watch

# Type checking
npm run typecheck
```

### Test Coverage

- **User Service**: Complete unit tests for all CRUD operations
- **Email Service**: Tests for both real and mock implementations
- **Message Queue**: Tests for scheduling, retry logic, and failure handling
- **API Controllers**: Integration tests for all endpoints
- **Error Scenarios**: Comprehensive error handling tests

## 🔧 Configuration

### Scheduler Configuration

- **Birthday Check**: Runs every hour by default (`0 * * * *`)
- **Message Processing**: Every 15 minutes
- **Cleanup**: Daily at 2 AM for old sent messages
- **Retry Logic**: 3 attempts with exponential backoff

### Email Service

The application uses an interface-based approach for email services:

```typescript
interface IEmailService {
  sendEmail(message: EmailMessage): Promise<EmailServiceResponse>;
}
```

Current implementations:
- `DigitalEnvisionEmailService`: Production email service
- `MockEmailService`: Testing and development

To add a new email provider, simply implement the `IEmailService` interface.

## 🔄 How It Works

### Birthday Detection

1. **Hourly Check**: Scheduler runs every hour to check for birthdays
2. **Timezone Calculation**: For each user, calculates if today is their birthday in their timezone
3. **Message Scheduling**: Creates a message scheduled for 9 AM in their timezone
4. **Duplicate Prevention**: Prevents duplicate messages for the same user/date

### Message Processing

1. **Queue Processing**: Every 15 minutes, processes pending messages
2. **Time Validation**: Only sends messages at or after their scheduled time
3. **Error Handling**: Captures failures and schedules retries
4. **Status Tracking**: Updates message status (pending → sent/failed)

### Recovery Mechanism

- **Service Recovery**: When the service restarts, it processes all pending messages
- **Retry Logic**: Failed messages are retried up to 3 times
- **Exponential Backoff**: Delays between retries to avoid overwhelming the email service
- **Manual Recovery**: Admin endpoints for manual message processing

## 📈 Scalability Considerations

### Current Implementation

- **Database Indexing**: Optimized queries for user and message retrieval
- **Cron Efficiency**: Smart scheduling to avoid overlapping operations
- **Memory Management**: Processes messages in batches
- **Error Isolation**: Failed messages don't block successful ones

### Future Enhancements

1. **Horizontal Scaling**: 
   - Redis for distributed locks
   - Message queues (Redis/RabbitMQ)
   - Multiple service instances

2. **Performance Optimization**:
   - Database read replicas
   - Caching layer for user data
   - Bulk message processing

3. **Monitoring & Observability**:
   - Metrics collection
   - Health checks
   - Logging aggregation

## 🛡️ Production Considerations

### Security
- Input validation and sanitization
- SQL injection prevention (TypeORM)
- Rate limiting (recommended)
- Authentication for admin endpoints (to be added)

### Monitoring
- Health check endpoint for load balancers
- Scheduler status monitoring
- Message queue statistics

### Error Handling
- Graceful degradation for email service failures
- Comprehensive error logging
- Dead letter queue for permanently failed messages

## 🔮 Future Extensions

The application is designed for easy extension:

### Additional Message Types
```typescript
enum MessageType {
  BIRTHDAY = 'birthday',
  ANNIVERSARY = 'anniversary',
  REMINDER = 'reminder'
}
```

### Advanced Scheduling
- Custom message times per user
- Multiple messages per event
- Recurring notifications

### Enhanced Email Features
- HTML email templates
- Personalized content
- Multiple languages

## 🐛 Troubleshooting

### Common Issues

1. **Database Connection Errors**
   - Verify MySQL is running
   - Check credentials in `.env`
   - Ensure database exists

2. **Timezone Issues**
   - Verify timezone string format
   - Use IANA timezone identifiers
   - Check moment-timezone data

3. **Email Service Failures**
   - Check EMAIL_SERVICE_URL in environment
   - Verify network connectivity
   - Review retry configuration

### Debug Mode

Set `NODE_ENV=development` for detailed logging and error messages.

### Manual Testing

Use the admin endpoints to manually trigger operations:
```bash
# Trigger birthday check
curl -X POST http://localhost:3000/admin/scheduler/trigger

# Process pending messages
curl -X POST http://localhost:3000/admin/scheduler/process-messages

# Check scheduler status
curl http://localhost:3000/admin/scheduler/status
```

## 📝 License

This project is for technical assessment purposes.

---

## 💡 Technical Decisions

### Why node-cron?
- Simple, lightweight, and reliable
- Good for single-instance applications
- Easy to understand and maintain
- For multi-instance deployments, consider Redis-based schedulers

### Why TypeORM?
- Type safety with TypeScript
- Clean entity definitions
- Migration support
- Good MySQL compatibility

### Why Interface-based Email Service?
- Easy testing with mocks
- Future provider switching
- Clean dependency injection
- Separation of concerns

### Why Message Queue Pattern?
- Reliability and retry logic
- Audit trail of message attempts
- Recovery capabilities
- Scalable for future enhancements