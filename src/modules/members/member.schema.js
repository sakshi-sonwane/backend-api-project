import { z } from "zod";

export const addMemberSchema = z
  .object({
    email: z.string().trim().toLowerCase().email().max(254),
  })
  .strict();

export const updateMemberSchema = {
  params: z.object({
    projectId: z.string().uuid(),
    userId: z.string().uuid(),
  }),
  body: z.object({ role: z.enum(["MANAGER", "MEMBER"]) }).strict(),
};


export const memberParamsSchema = z.object({
  projectId: z.string().uuid("Invalid project id"),
  userId: z.string().uuid("Invalid user id"),
});