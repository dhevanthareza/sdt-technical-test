import { Request, Response, NextFunction } from "express";
import { ZodObject, ZodError } from "zod";

type RequestPart = "body" | "params" | "query";

// Generic validation middleware factory
export const validate =
  (schema: ZodObject, property: RequestPart = "body") =>
  (req: Request, res: Response, next: NextFunction) => {
    try {
      const validated = schema.parse(req[property]);
      req[property] = validated;
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        return res.status(400).json({
          error: "Validation failed",
          details: error.issues,
        });
      }

      // Handle unexpected errors
      console.error("Validation middleware error:", error);
      return res.status(500).json({
        error: "Internal validation error",
      });
    }
  };
