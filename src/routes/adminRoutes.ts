import express, { Application, Request, Response, Router } from "express";
import { SchedulerService } from "../services/SchedulerService";
import { DigitalEnvisionEmailService } from "../services/EmailService";

const router = Router();

const emailService = new DigitalEnvisionEmailService();
const schedulerService = new SchedulerService(emailService);

router.get("/scheduler/status", (req: Request, res: Response) => {
  res.json(schedulerService.getStatus());
});

router.post("/scheduler/trigger", async (req: Request, res: Response) => {
  try {
    await schedulerService.triggerBirthdayCheck();
    res.json({ message: "Birthday check triggered successfully" });
  } catch (error) {
    res.status(400).json({
      error:
        error instanceof Error
          ? error.message
          : "Failed to trigger birthday check",
    });
  }
});

router.post(
  "/scheduler/process-messages",
  async (req: Request, res: Response) => {
    try {
      await schedulerService.triggerMessageProcessing();
      res.json({ message: "Message processing triggered successfully" });
    } catch (error) {
      res.status(400).json({
        error:
          error instanceof Error ? error.message : "Failed to process messages",
      });
    }
  }
);

export default router;