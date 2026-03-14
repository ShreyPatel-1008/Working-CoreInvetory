import { Router } from 'express';
import { authMiddleware, requireRole } from '../middleware/authMiddleware.js';
import { getAllUsers } from '../controllers/userController.js';
import {
  getInventory,
  addInventory,
  getProducts,
  createProduct,
  getStock,
  getWarehouses,
  getLocations,
  getMoveHistory,
  getOperations,
  createOperation,
  validateOperation,
  seedDemoData,
} from '../controllers/inventoryController.js';

const router = Router();

// ============================================
// ALL ROUTES BELOW REQUIRE AUTHENTICATION
// ============================================
router.use(authMiddleware);

// --- USERS ---
router.get('/users', getAllUsers);                                    // GET /api/users

// --- INVENTORY (stock with product+location details) ---
router.get('/inventory', getInventory);                              // GET /api/inventory
router.post('/inventory', addInventory);                             // POST /api/inventory

// --- PRODUCTS ---
router.get('/products', getProducts);                                // GET /api/products
router.post('/products', requireRole('admin', 'manager'), createProduct); // POST /api/products

// --- STOCK (raw) ---
router.get('/stock', getStock);                                      // GET /api/stock

// --- WAREHOUSES ---
router.get('/warehouses', getWarehouses);                            // GET /api/warehouses

// --- LOCATIONS ---
router.get('/locations', getLocations);                              // GET /api/locations

// --- OPERATIONS ---
router.get('/operations', getOperations);                            // GET /api/operations?type=receipt
router.post('/operations', requireRole('admin', 'manager'), createOperation); // POST /api/operations
router.post('/operations/:id/validate', requireRole('admin', 'manager', 'staff'), validateOperation);

// --- MOVE HISTORY ---
router.get('/move-history', getMoveHistory);                         // GET /api/move-history

// --- SEED DEMO DATA ---
router.post('/seed', requireRole('admin'), seedDemoData);            // POST /api/seed

export default router;
