import { Router } from 'express';
import { register, login, getProfile, forgotPassword } from '../controllers/authController.js';
import { authMiddleware } from '../middleware/authMiddleware.js';

const router = Router();

// ============================================
// PUBLIC ROUTES (no token required)
// ============================================
router.post('/register', register);      // POST /api/auth/register
router.post('/login', login);            // POST /api/auth/login
router.post('/forgot-password', forgotPassword); // POST /api/auth/forgot-password

// ============================================
// PROTECTED ROUTES (token required)
// ============================================
router.get('/me', authMiddleware, getProfile); // GET /api/auth/me

export default router;
