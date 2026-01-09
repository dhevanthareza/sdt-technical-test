import { z } from "zod";
import { format, isValid } from "date-fns";
import { TZDate } from "@date-fns/tz";

const timezoneValidator = z.string().refine(
  (tz) => {
    return isValid(new TZDate(new Date(), tz));
  },
  { message: "Invalid timezone" }
);

export const createUserSchema = z.object({
  firstName: z
    .string()
    .min(1, "First name is required")
    .max(50, "First name must be less than 50 characters")
    .regex(/^[a-zA-Z\s]+$/, "First name can only contain letters and spaces"),

  lastName: z
    .string()
    .min(1, "Last name is required")
    .max(50, "Last name must be less than 50 characters")
    .regex(/^[a-zA-Z\s]+$/, "Last name can only contain letters and spaces"),

  email: z
    .string()
    .email("Invalid email format")
    .max(255, "Email must be less than 255 characters"),

  birthday: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Birthday must be in YYYY-MM-DD format")
    .refine(
      (date) => {
        return isValid(new Date(date)) && date < format(new Date(), "yyyy-MM-dd");
      },
      { message: "Birthday must be a valid date in the past" }
    ),

  timezone: timezoneValidator,
});

export const updateUserSchema = createUserSchema.partial();

export type CreateUserDto = z.infer<typeof createUserSchema>;
export type UpdateUserDto = z.infer<typeof updateUserSchema>;