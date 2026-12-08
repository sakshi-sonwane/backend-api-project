import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import { authenticate } from "../../middleware/authenticate.js";

import {
  createTaskSchema,
  updateTaskSchema,
  taskIdParamSchema,
} from "./task.schema.js";
import {
  createTaskController,
  controllerListTask,
  controllerGetTask,
  controllerUpdateTask,
  controllerDeleteTask,
} from "./task.controller.js";

const router = Router();

router
  .route("/:taskId")
  .get(
    authenticate,
    validate({ params: taskIdParamSchema }),
    controllerGetTask,
  );

router
  .route("/:taskId")
  .patch(
    authenticate,
    validate({ params: taskIdParamSchema, body: updateTaskSchema }),
    controllerUpdateTask,
  );

router
  .route("/:taskId")
  .delete(
    authenticate,
    validate({ params: taskIdParamSchema }),
    controllerDeleteTask,
  );

router
  .route("/:taskId/comments")
  .post(
    authenticate,
    validate({ params: taskIdParamSchema, body: createCommentSchema }),
    controllerAddComment,
  );

router
  .route("/:taskId/comments")
  .get(
    authenticate,
    validate({ params: taskIdParamSchema }),
    controllerListComments,
  );

export default router;
