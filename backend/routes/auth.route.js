import express from 'express';
import { signup, login, logout, authCheck, forgotPassword, resetPassword } from '../controllers/auth.controller.js';
import { protectRoute } from '../middleware/protectRoute.js';

const router = express.Router();


router.post('/signup', signup);
router.post('/login', login);
router.post('/logout', logout);
router.post('/forgot-password', forgotPassword);
router.post('/reset-password/:token', resetPassword);

router.get('/authCheck', protectRoute, authCheck);


export default router;
