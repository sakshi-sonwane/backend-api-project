import { Router } from "express";
import { validate } from "../middleware/validate.js";
import { authenticate } from "../middleware/authenticate.js";
import {
  projectIdParamSchema,
  listQuerySchema,
} from "../schema/project.Schema.js";
import {
  addMemberSchema,
  memberParamsSchema,
  updateMemberSchema,
} from "../schema/member.Schema.js";
import {
  addMember,
  contollerListProjectMembers,
  updateMemberRoleController,
  removeMemberController,
} from "../controllers/member.controller.js";

const router = Router();

router
  .route("/projects/:projectId/members")
  .post(
    authenticate,
    validate({ params: projectIdParamSchema, body: addMemberSchema }),
    addMember,
  )
  .get(
    authenticate,
    validate({ params: projectIdParamSchema, query: listQuerySchema }),
    contollerListProjectMembers,
  );

router
  .route("/projects/:projectId/members/:userId")
  .patch(
    authenticate,
    validate({ params: memberParamsSchema, body: updateMemberSchema }),
    updateMemberRoleController,
  )
  .delete(
    authenticate,
    validate({ params: memberParamsSchema }),
    removeMemberController,
  );

export default router;
