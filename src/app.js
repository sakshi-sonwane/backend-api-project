import express from "express";
import cors from "cors";
import helmet from "helmet";
import crypto from "node:crypto";
import { env } from "./config/env.js";
import { errorHandler } from "./middleware/error-handler.js";
import { notFound } from "./middleware/not-found.js";

import authRouter from "./modules/auth/auth.routes.js";
import userRouter from "./modules/users/user.routes.js";
import projectRouter from "./modules/projects/project.routes.js";
import taskRouter from "./modules/tasks/task.routes.js";
import commentRouter from "./modules/comments/comment.routes.js";
import memberRouter from "./modules/members/member.routes.js";
import activityRouter from "./modules/activity/activity.routes.js";

const app = express();

app.use((req, _res, next) => {
  req.id = crypto.randomUUID();
  next();
});

app.use(helmet());
app.use(
  cors({
    origin: env.APP_ORIGIN,
    credentials: true,
  }),
);
app.use(express.json({ limit: "16kb" }));

app.get("/api/v1/health", (_req, res) => res.json({ data: { status: "ok" } }));

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/users", userRouter);
app.use("/api/v1/projects", projectRouter);
app.use("/api/v1", taskRouter);
app.use("/api/v1", commentRouter);
app.use("/api/v1", memberRouter);
app.use("/api/v1", activityRouter);

app.use(notFound);
app.use(errorHandler);

export { app };
