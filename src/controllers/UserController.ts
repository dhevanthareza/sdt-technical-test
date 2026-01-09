import { Request, Response } from "express";
import { UserService } from "../services/UserService";
import { CreateUserDto, UpdateUserDto } from "../dto/user.dto";
import HandleResponse from "../handler/response";

export class UserController {
  private userService: UserService;

  constructor() {
    this.userService = new UserService();
  }

  createUser = async (req: Request, res: Response) => {
    const { firstName, lastName, birthday, timezone, email }: CreateUserDto = req.body;
    const user = await this.userService.createUser({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      birthday,
      timezone,
      email: email.toLowerCase().trim(),
    });

    return HandleResponse.success(
      res,
      {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        fullName: user.fullName,
        birthday: user.birthday,
        timezone: user.timezone,
        email: user.email,
        createdAt: user.createdAt,
      },
      "User created successfully"
    );
  };

  updateUser = async (req: Request, res: Response) => {
    const { id } = req.params;
    const updateData: UpdateUserDto = {};

    if (req.body.firstName) updateData.firstName = req.body.firstName.trim();
    if (req.body.lastName) updateData.lastName = req.body.lastName.trim();
    if (req.body.birthday) updateData.birthday = req.body.birthday;
    if (req.body.timezone) updateData.timezone = req.body.timezone;
    if (req.body.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(req.body.email)) {
        throw new Error("Invalid email format");
      }
      updateData.email = req.body.email.toLowerCase().trim();
    }

    if (Object.keys(updateData).length === 0) {
      throw new Error("No valid fields provided for update");
    }

    const user = await this.userService.updateUser(id, updateData);

    HandleResponse.success(
      res,
      {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        fullName: user.fullName,
        birthday: user.birthday,
        timezone: user.timezone,
        email: user.email,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      "User updated successfully"
    );
  };

  deleteUser = async (req: Request, res: Response) => {
    const { id } = req.params;
    await this.userService.deleteUser(id);

    HandleResponse.success(res, null, "User deleted successfully");
  };

  getUser = async (req: Request, res: Response) => {
    const { id } = req.params;
    const user = await this.userService.getUserById(id);

    if (!user) {
      throw new Error("User not found");
    }

    HandleResponse.success(
      res,
      {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        fullName: user.fullName,
        birthday: user.birthday,
        timezone: user.timezone,
        email: user.email,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      "User retrieved successfully"
    );
  };

  getAllUsers = async (req: Request, res: Response) => {
    const users = await this.userService.getAllUsers();

    HandleResponse.success(
      res,
      users.map((user) => ({
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        fullName: user.fullName,
        birthday: user.birthday,
        timezone: user.timezone,
        email: user.email,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      })),
      "Users retrieved successfully"
    );
  };
}