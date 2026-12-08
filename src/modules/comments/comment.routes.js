import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { authenticate } from "../middleware/authenticate.js";
import { listQuerySchema } from "../schema/project.Schema.js";
import { taskIdParamSchema } from "../schema/task.Schema.js";
import { createCommentSchema } from "../schema/comment.Schema.js";
import {
  controllerAddComment,
  controllerListComments,
} from "../controllers/comment.controller.js";

const router = Router();

router
  .route("/tasks/:taskId/comments")
  .post(
    authenticate,
    validate({ params: taskIdParamSchema, body: createCommentSchema }),
    controllerAddComment,
  )
  .get(
    authenticate,
    validate({ params: taskIdParamSchema, query: listQuerySchema }),
    controllerListComments,
  );

export default router;
