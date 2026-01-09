import request from "supertest";
import express from "express";
import { UserController } from "../controllers/UserController";
import { UserService } from "../services/UserService";

// Mock the UserService
jest.mock("../services/UserService");

describe("UserController Integration Tests", () => {
  let app: express.Application;
  let userController: UserController;
  let mockUserService: jest.Mocked<UserService>;

  beforeEach(() => {
    app = express();
    app.use(express.json());

    userController = new UserController();
    mockUserService = (userController as any).userService;

    // Setup routes
    app.post("/user", userController.createUser);
    app.put("/user/:id", userController.updateUser);
    app.delete("/user/:id", userController.deleteUser);
    app.get("/user/:id", userController.getUser);
    app.get("/users", userController.getAllUsers);

    // Add this error handler
    app.use((err: any, req: any, res: any, next: any) => {
      // Customize status code based on error message if needed
      if (err.message === "User not found") {
        return res.status(404).json({ error: err.message });
      }
      if (
        err.message === "Invalid email format" ||
        err.message === "No valid fields provided for update" ||
        err.message === "Missing required fields" ||
        err.message === "User with this email already exists"
      ) {
        return res.status(400).json({ error: err.message });
      }
      res.status(500).json({ error: err.message || "Internal server error" });
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe("createUser", () => {
    it("should create a user successfully", async () => {
      const reqPayload = {
        firstName: "John",
        lastName: "Doe",
        birthday: "1990-01-15",
        timezone: "America/New_York",
        email: "john@mail.com",
      };

      mockUserService.createUser.mockResolvedValue({
        ...reqPayload,
        id: "123",
        createdAt: new Date(),
      } as any);

      const response = await request(app).post("/user").send(reqPayload);

      expect(response.status).toBe(200);
      expect(response.body.data.id).toBe("123");
      expect(mockUserService.createUser).toHaveBeenCalledWith(reqPayload);
    });
  });

  describe("updateUser", () => {
    it("should update a user successfully", async () => {
      const userId = "123";
      const reqPayload = {
        firstName: "Jane",
        email: "jane@mail.com",
      };

      mockUserService.updateUser.mockResolvedValue({
        id: userId,
        firstName: "Jane",
        lastName: "Doe",
        birthday: new Date("1990-01-15"),
        timezone: "America/New_York",
        email: "jane@mail.com",
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any);

      const response = await request(app)
        .put(`/user/${userId}`)
        .send(reqPayload);

      expect(response.status).toBe(200);
      expect(response.body.data.firstName).toBe("Jane");
      expect(response.body.data.email).toBe("jane@mail.com");
    });
  });

  describe("deleteUser", () => {
    it("should delete a user successfully", async () => {
      const userId = "123";

      mockUserService.deleteUser.mockResolvedValue();

      const response = await request(app).delete(`/user/${userId}`);

      expect(response.status).toBe(200);
      expect(response.body.message).toBe("User deleted successfully");
      expect(mockUserService.deleteUser).toHaveBeenCalledWith(userId);
    });
  })

  describe("getUser", () => {
    it("should retrieve a user successfully", async () => {
      const userId = "123";

      mockUserService.getUserById.mockResolvedValue({
        id: userId,
        firstName: "John",
        lastName: "Doe",
        birthday: new Date("1990-01-15"),
        timezone: "America/New_York",
        email: "john@mail.com"
      } as any);

      const response = await request(app).get(`/user/${userId}`);

      expect(response.status).toBe(200);
      expect(response.body.data.id).toBe(userId);
      expect(mockUserService.getUserById).toHaveBeenCalledWith(userId);
    });
  });

  describe("getAllUsers", () => {
    it("should retrieve all users successfully", async () => {
      mockUserService.getAllUsers.mockResolvedValue([
        {
          id: "123",
          firstName: "John",
          lastName: "Doe",
          birthday: new Date("1990-01-15"),
          timezone: "America/New_York",
          email: "john@mail.com"
        } as any,
        {
          id: "456",
          firstName: "Jane",
          lastName: "Smith",
          birthday: new Date("1985-05-20"),
          timezone: "Europe/London",
          email: "jane@mail.com"
        } as any,
      ]);

      const response = await request(app).get("/users");

      expect(response.status).toBe(200);
      expect(response.body.data.length).toBe(2);
      expect(mockUserService.getAllUsers).toHaveBeenCalled();
    });
  });
});
