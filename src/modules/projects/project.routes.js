import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import { authenticate } from "../../middleware/authenticate.js";
import { zodProjectSchema, updateProjectSchema } from "./project.schema.js";
import {
  projectIdParamSchema,
  listQuerySchema,
} from "../../utils/common.schema.js";
import {
  createProjectController,
  controllerProjectList,
  findProjectById,
  updateProjById,
  deleteprojById,
} from "./project.contoller.js";

const router = Router();

router
  .route("/")
  .post(
    authenticate,
    validate({ body: zodProjectSchema }),
    createProjectController,
  );

router
  .route("/list")
  .get(
    authenticate,
    validate({ query: listQuerySchema }),
    controllerProjectList,
  );

router
  .route("/:projectId")
  .get(
    authenticate,
    validate({ params: projectIdParamSchema }),
    findProjectById,
  )
  .patch(
    authenticate,
    validate({ params: projectIdParamSchema, body: updateProjectSchema }),
    updateProjById,
  );

router
  .route("/delete/:projectId")
  .delete(
    authenticate,
    validate({ params: projectIdParamSchema }),
    deleteprojById,
  );

export default router;
