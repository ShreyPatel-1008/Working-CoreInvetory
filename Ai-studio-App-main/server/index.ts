// ============================================
// CoreInventory — Express + PostgreSQL Backend
// ============================================
// Server: http://localhost:5000
// Frontend: http://localhost:3000
// ============================================

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables FIRST (override any auto-injected values)
dotenv.config({ path: path.resolve(__dirname, '../.env.local'), override: true });

import { initializeDatabase, testConnection } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import apiRoutes from './routes/apiRoutes.js';

const app = express();
const PORT = process.env.SERVER_PORT || 5000;

// ============================================
// MIDDLEWARE
// ============================================

// CORS — allow frontend to call backend
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// Parse JSON request bodies
app.use(express.json());

// Request logger
app.use((req, res, next) => {
  const timestamp = new Date().toLocaleTimeString();
  console.log(`[${timestamp}] ${req.method} ${req.path}`);
  next();
});

// ============================================
// PUBLIC ROUTES (no authentication required)
// ============================================

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'Backend running successfully',
    timestamp: new Date().toISOString(),
    port: PORT,
    database: 'PostgreSQL',
  });
});

// Auth routes (register, login are public)
app.use('/api/auth', authRoutes);

// ============================================
// PROTECTED ROUTES (JWT token required)
// ============================================

// All /api/* routes below require valid JWT
app.use('/api', apiRoutes);

// ============================================
// 404 HANDLER
// ============================================
app.use((req, res) => {
  res.status(404).json({
    error: 'Route not found',
    path: req.path,
    method: req.method,
    hint: 'Available endpoints: GET /api/health, POST /api/auth/register, POST /api/auth/login',
  });
});

// ============================================
// START SERVER
// ============================================
async function start() {
  try {
    // Test database connection
    const connected = await testConnection();
    if (!connected) {
      console.error('❌ Cannot connect to PostgreSQL. Check your DATABASE_URL in .env.local');
      process.exit(1);
    }

    // Initialize database tables
    await initializeDatabase();

    // Start listening
    app.listen(PORT, () => {
      console.log('');
      console.log('═══════════════════════════════════════════');
      console.log('  🚀 CoreInventory API Server');
      console.log('═══════════════════════════════════════════');
      console.log(`  Backend:  http://localhost:${PORT}`);
      console.log(`  Health:   http://localhost:${PORT}/api/health`);
      console.log(`  Frontend: http://localhost:3000`);
      console.log('═══════════════════════════════════════════');
      console.log('');
      console.log('  PUBLIC routes:');
      console.log('    POST /api/auth/register');
      console.log('    POST /api/auth/login');
      console.log('    GET  /api/health');
      console.log('');
      console.log('  PROTECTED routes (require Bearer token):');
      console.log('    GET  /api/auth/me');
      console.log('    GET  /api/users');
      console.log('    GET  /api/inventory');
      console.log('    POST /api/inventory');
      console.log('    GET  /api/products');
      console.log('    POST /api/products');
      console.log('    GET  /api/operations');
      console.log('    POST /api/operations');
      console.log('    GET  /api/stock');
      console.log('    GET  /api/warehouses');
      console.log('    GET  /api/locations');
      console.log('    GET  /api/move-history');
      console.log('    POST /api/seed');
      console.log('═══════════════════════════════════════════');
      console.log('');
    });
  } catch (err) {
    console.error('❌ Failed to start server:', err);
    process.exit(1);
  }
}

start();
