import express from 'express';
import { authMe, updateProfile, updateOnlineStatus, searchUserByUsername, uploadAvatar, changePassword } from '../controllers/userController.js';
import { upload } from '../middlewares/uploadMiddleWare.js';

const router = express.Router();

router.get("/me", authMe);
router.patch("/me", updateProfile);
router.patch("/me/online-status", updateOnlineStatus);
router.get("/search", searchUserByUsername);
router.post("/uploadAvatar", upload.single("file"), uploadAvatar);
router.post("/changePassword", changePassword);

export default router;
