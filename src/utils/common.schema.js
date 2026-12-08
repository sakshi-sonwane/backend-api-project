import { z } from "zod";

// single UUID, har jagah reuse hoga
export const uuidSchema = z.string().uuid("Invalid id");

// params
export const projectIdParam = z.object({
  projectId: uuidSchema,
});

export const taskIdParam = z.object({
  taskId: uuidSchema,
});

// query: ?page=1&limit=20
export const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

// purane naam (alias): taaki routes me sirf import path badalna pade
export const projectIdParamSchema = projectIdParam;
export const taskIdParamSchema = taskIdParam;
export const listQuerySchema = paginationQuery;
