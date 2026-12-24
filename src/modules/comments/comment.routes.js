import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import { authenticate } from "../../middleware/authenticate.js";
import { listQuerySchema } from "../projects/project.schema.js";
import { taskIdParamSchema } from "../tasks/task.schema.js";
import { createCommentSchema } from "./comment.schema.js";
import {
  controllerAddComment,
  controllerListComments,
} from "./comment.controller.js";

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
