import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import { authenticate } from "../../middleware/authenticate.js";
import {
  projectIdParamSchema,
  listQuerySchema,
} from "../../utils/common.schema.js";
import { controllerListActivity } from "./activity.controller.js";

const router = Router();

router
  .route("/projects/:projectId/activity")
  .get(
    authenticate,
    validate({ params: projectIdParamSchema, query: listQuerySchema }),
    controllerListActivity,
  );

export default router;
