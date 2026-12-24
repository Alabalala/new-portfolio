import { z } from "zod";

export const contactSchema = z.object({
  name: z.string().trim().min(3, "nameMinLength").max(100, "nameMaxLength"),
  email: z.string().max(254, "emailInvalid").email("emailInvalid"),
  message: z.string().trim().min(10, "messageMinLength").max(3000, "messageMaxLength"),
});
