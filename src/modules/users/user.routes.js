import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { currentUser, sessions, deleteSession } from "./user.controller.js";
import { validate } from "../../middleware/validate.js";
import { sessionIdParamSchema } from "./user.schema.js";


const router = Router();

router.route("/me").get(authenticate, currentUser);

router.route("/sessions").get(authenticate, sessions);

router
  .route("/sessions/:id")
  .delete(
    authenticate,
    validate({ params: sessionIdParamSchema }),
    deleteSession,
  );

export default router;
