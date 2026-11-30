import { z } from "zod";

export const createTaskSchema = z.object({
  title: z.string().min(1).max(100).trim(),
  description: z.string().min(1).max(1000).trim(),
  assigneeId: z.string().min(1).default(null),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
  dueAt: z.coerce.date().optional(),
});
