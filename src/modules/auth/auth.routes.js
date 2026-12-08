import { Router } from "express";
import { registerSchema, loginSchema } from "./auth.schema.js";
import { validate } from "../../middleware/validate.js";
import { authenticate } from "../../middleware/authenticate.js";
import { loginLimiter, authLimiter } from "../../middleware/rateLimiter.js";
import { register, login, logout, refresh } from "./auth.controllers.js";

const router = Router();

// auth routes
router
  .route("/register")
  .post(authLimiter, validate({ body: registerSchema }), register);

router
  .route("/login")
  .post(loginLimiter, validate({ body: loginSchema }), login);

router.route("/logout").post(logout);

router.route("/refresh").post(authLimiter, refresh);

router.route("/me").get(authenticate, currentUser);

router.route("/sessions").get(authenticate, sessions);

router.route("/sessions/:id").delete(authenticate, deleteSession);

export default router;
