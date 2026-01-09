import { Repository } from 'typeorm';
import { User } from '../entities/User';
import { AppDataSource } from '../config/database';
import moment from 'moment-timezone';
import { CreateUserDto, UpdateUserDto } from '../dto/user.dto';
import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

dayjs.extend(utc);
dayjs.extend(timezone);

export class UserService {
  private userRepository: Repository<User>;

  constructor() {
    this.userRepository = AppDataSource.getRepository(User);
  }

  async createUser(userData: CreateUserDto): Promise<User> {
    // Check if user with email already exists
    const existingUser = await this.userRepository.findOne({
      where: { email: userData.email }
    });

    if (existingUser) {
      throw new Error('User with this email already exists');
    }

    const user = this.userRepository.create({
      ...userData,
      birthday: new Date(userData.birthday)
    });

    return await this.userRepository.save(user);
  }

  async updateUser(id: string, userData: UpdateUserDto): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id } });
    if (!user) {
      throw new Error('User not found');
    }

    // Check email uniqueness if email is being updated
    if (userData.email && userData.email !== user.email) {
      const existingUser = await this.userRepository.findOne({
        where: { email: userData.email }
      });
      if (existingUser) {
        throw new Error('User with this email already exists');
      }
    }

    Object.assign(user, userData);
    if (userData.birthday) {
      user.birthday = moment(userData.birthday).toDate();
    }

    return await this.userRepository.save(user);
  }

  async deleteUser(id: string): Promise<void> {
    const result = await this.userRepository.delete(id);
    if (result.affected === 0) {
      throw new Error('User not found');
    }
  }

  async getUserById(id: string): Promise<User | null> {
    return await this.userRepository.findOne({ where: { id } });
  }

  async getAllUsers(): Promise<User[]> {
    return await this.userRepository.find({
      order: { createdAt: 'DESC' }
    });
  }

  async getUsersWithBirthdayToday(): Promise<User[]> {
    const users = await this.userRepository.find();
    const usersWithBirthdayToday: User[] = [];

    for (const user of users) {
      const now = moment().tz(user.timezone);
      const birthday = moment(user.birthday).tz(user.timezone);
      
      // Check if today is the user's birthday
      if (now.format('MM-DD') === birthday.format('MM-DD')) {
        usersWithBirthdayToday.push(user);
      }
    }

    return usersWithBirthdayToday;
  }

  async getUsersWithBirthdayWindow(): Promise<User[]> {
    const users = await this.userRepository.find();
    const result: User[] = [];

    for (const user of users) {
      const now = dayjs().tz(user.timezone);
      const datesToCheck = [
        now.subtract(1, 'day'),
        now,
        now.add(1, 'day')
      ];

      for (const date of datesToCheck) {
        const birthday = dayjs(user.birthday).tz(user.timezone);
        if (
          date.format('MM-DD') === birthday.format('MM-DD')
        ) {
          result.push(user);
          break; // No need to check other dates for this user
        }
      }
    }

    return result;
  }
}