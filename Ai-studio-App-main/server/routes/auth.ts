import { Router, Response } from 'express';
import bcrypt from 'bcryptjs';
import pool from '../db/pool';
import { generateToken, authMiddleware, AuthRequest } from '../middleware/auth';

const router = Router();

// POST /api/auth/signup
router.post('/signup', async (req, res: Response) => {
  const { loginId, email, password, role } = req.body;

  try {
    // Validate loginId length
    if (!loginId || loginId.length < 6 || loginId.length > 12) {
      return res.status(400).json({ error: 'Login ID must be between 6-12 characters.' });
    }

    // Check for unique loginId
    const existingLogin = await pool.query('SELECT id FROM users WHERE login_id = $1', [loginId]);
    if (existingLogin.rows.length > 0) {
      return res.status(400).json({ error: 'Login ID already exists.' });
    }

    // Check for unique email
    const existingEmail = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existingEmail.rows.length > 0) {
      return res.status(400).json({ error: 'Email ID already exists.' });
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 12);

    // Create user
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, display_name, login_id, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, display_name, login_id, role, created_at`,
      [email, passwordHash, loginId, loginId, role || 'viewer']
    );

    const user = result.rows[0];
    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
      loginId: user.login_id,
      displayName: user.display_name,
    });

    return res.status(201).json({
      token,
      user: {
        uid: user.id,
        email: user.email,
        displayName: user.display_name,
        loginId: user.login_id,
        role: user.role,
        createdAt: user.created_at,
      },
    });
  } catch (err: any) {
    console.error('Signup error:', err);
    return res.status(500).json({ error: 'Failed to create account.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res: Response) => {
  const { loginId, password } = req.body;

  try {
    // Find user by loginId
    const result = await pool.query(
      'SELECT * FROM users WHERE login_id = $1',
      [loginId]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid Login Id or Password' });
    }

    const user = result.rows[0];

    // Verify password
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid Login Id or Password' });
    }

    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
      loginId: user.login_id,
      displayName: user.display_name,
    });

    return res.json({
      token,
      user: {
        uid: user.id,
        email: user.email,
        displayName: user.display_name,
        loginId: user.login_id,
        role: user.role,
        createdAt: user.created_at,
      },
    });
  } catch (err: any) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Login failed.' });
  }
});

// GET /api/auth/me — get current user profile
router.get('/me', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const result = await pool.query(
      'SELECT id, email, display_name, login_id, role, created_at FROM users WHERE id = $1',
      [req.user!.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    const user = result.rows[0];
    return res.json({
      uid: user.id,
      email: user.email,
      displayName: user.display_name,
      loginId: user.login_id,
      role: user.role,
      createdAt: user.created_at,
    });
  } catch (err) {
    console.error('Get profile error:', err);
    return res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// POST /api/auth/forgot-password (stub — logs instructions)
router.post('/forgot-password', async (req, res: Response) => {
  const { email } = req.body;

  try {
    const result = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    // Always return success for security (don't reveal if email exists)
    return res.json({ message: 'If an account exists with this email, a reset link has been sent.' });
  } catch (err) {
    console.error('Forgot password error:', err);
    return res.status(500).json({ error: 'Failed to process request.' });
  }
});

export default router;
