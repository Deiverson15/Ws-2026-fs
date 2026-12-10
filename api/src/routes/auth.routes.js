import { Router } from "express";
import {
  forgotPassword,
  login,
  resetPassword,
  updateEmail,
  updatePassword,
} from "../controllers/auth.controller.js";
import validateRole from "../middleware/validateRole.js";
const router = Router();

router.post("/login", login);
router.post("/forgot", forgotPassword);
router.post("/forgot-password", forgotPassword);
router.post("/reset", resetPassword);
router.post("/reset-password", resetPassword);
router.post("/update-password", updatePassword);
router.post("/update-email", updateEmail);

export default router;