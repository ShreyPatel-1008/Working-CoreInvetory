import { Response } from 'express';
import bcrypt from 'bcryptjs';
import pool from '../config/db.js';
import { generateToken, AuthRequest } from '../middleware/authMiddleware.js';

// ============================================
// POST /api/auth/register
// Public — creates a new user account
// ============================================
export async function register(req: AuthRequest, res: Response) {
  const { loginId, email, password, role } = req.body;

  try {
    // Validate required fields
    if (!loginId || !email || !password) {
      return res.status(400).json({ error: 'loginId, email, and password are required.' });
    }

    // Validate loginId length
    if (loginId.length < 6 || loginId.length > 12) {
      return res.status(400).json({ error: 'Login ID must be between 6-12 characters.' });
    }

    // Validate password
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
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

    // Hash password with bcrypt (12 salt rounds)
    const passwordHash = await bcrypt.hash(password, 12);

    // Insert user into database
    const result = await pool.query(
      `INSERT INTO users (email, password_hash, display_name, login_id, role)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, display_name, login_id, role, created_at`,
      [email, passwordHash, loginId, loginId, role || 'viewer']
    );

    const user = result.rows[0];

    // Generate JWT token
    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
      loginId: user.login_id,
      displayName: user.display_name,
    });

    console.log(`✅ User registered: ${user.login_id} (${user.role})`);

    return res.status(201).json({
      message: 'User registered successfully',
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
    console.error('❌ Register error:', err.message);
    return res.status(500).json({ error: 'Failed to create account.' });
  }
}

// ============================================
// POST /api/auth/login
// Public — authenticates user and returns JWT
// ============================================
export async function login(req: AuthRequest, res: Response) {
  const { loginId, password } = req.body;

  try {
    // Validate required fields
    if (!loginId || !password) {
      return res.status(400).json({ error: 'loginId and password are required.' });
    }

    // Find user by loginId
    const result = await pool.query('SELECT * FROM users WHERE login_id = $1', [loginId]);

    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid Login Id or Password' });
    }

    const user = result.rows[0];

    // Verify password against bcrypt hash
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: 'Invalid Login Id or Password' });
    }

    // Generate JWT token
    const token = generateToken({
      id: user.id,
      email: user.email,
      role: user.role,
      loginId: user.login_id,
      displayName: user.display_name,
    });

    console.log(`✅ User logged in: ${user.login_id}`);

    return res.json({
      message: 'Login successful',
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
    console.error('❌ Login error:', err.message);
    return res.status(500).json({ error: 'Login failed.' });
  }
}

// ============================================
// GET /api/auth/me
// Protected — returns current user's profile
// ============================================
export async function getProfile(req: AuthRequest, res: Response) {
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
  } catch (err: any) {
    console.error('❌ Get profile error:', err.message);
    return res.status(500).json({ error: 'Failed to fetch profile' });
  }
}

// ============================================
// POST /api/auth/forgot-password
// Public — sends password reset (stub)
// ============================================
export async function forgotPassword(req: AuthRequest, res: Response) {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ error: 'Email is required.' });
  }

  // Always return success (don't reveal if email exists)
  return res.json({ message: 'If an account exists with this email, a reset link has been sent.' });
}
