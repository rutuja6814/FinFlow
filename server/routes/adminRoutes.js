const express = require("express");
const router = express.Router();
const {
  getAllUsers,
  getUser,
  updateUserRole,
  deleteUser,
  getSystemStats,
  getAllTransactions,
  getAllBudgets,
  deleteAnyTransaction,
  deleteAnyBudget,
  toggleUserRestriction,
  deleteUserCompletely,
} = require("../controllers/adminController");
const { protect, authorize } = require("../middleware/auth");

/**
 * @swagger
 * tags:
 *   name: Admin
 *   description: Admin operations (Admin only)
 */

// All routes are protected and admin only (ONLY ONCE!)
router.use(protect);
router.use(authorize("admin"));

// ========== USER MANAGEMENT ROUTES ==========

/**
 * @swagger
 * /api/admin/users:
 *   get:
 *     summary: Get all users (Admin only)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.get("/users", getAllUsers);

/**
 * @swagger
 * /api/admin/users/{id}:
 *   get:
 *     summary: Get single user (Admin only)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.get("/users/:id", getUser);

/**
 * @swagger
 * /api/admin/users/{id}/role:
 *   put:
 *     summary: Update user role (Admin only)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.put("/users/:id/role", updateUserRole);
// router.put("/users/:userId/restriction", toggleUserRestriction);

/**
 * @swagger
 * /api/admin/users/{id}:
 *   delete:
 *     summary: Delete user (Admin only)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
// router.delete("/users/:id", deleteUser);
// router.delete("/users/:id", protect, adminOnly, deleteUser);
router.delete("/users/:userId/complete", deleteUserCompletely);

// ========== SYSTEM STATS ROUTES ==========

/**
 * @swagger
 * /api/admin/stats:
 *   get:
 *     summary: Get system statistics (Admin only)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.get("/stats", getSystemStats);

// ========== TRANSACTION MANAGEMENT ROUTES ==========

/**
 * @swagger
 * /api/admin/transactions:
 *   get:
 *     summary: Get all transactions system-wide (Admin only)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.get("/transactions", getAllTransactions);

/**
 * @swagger
 * /api/admin/transactions/{id}:
 *   delete:
 *     summary: Delete any transaction (Admin only)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.delete("/transactions/:id", deleteAnyTransaction);

// ========== BUDGET MANAGEMENT ROUTES ==========

/**
 * @swagger
 * /api/admin/budgets:
 *   get:
 *     summary: Get all budgets system-wide (Admin only)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.get("/budgets", getAllBudgets);

/**
 * @swagger
 * /api/admin/budgets/{id}:
 *   delete:
 *     summary: Delete any budget (Admin only)
 *     tags: [Admin]
 *     security:
 *       - bearerAuth: []
 */
router.delete("/budgets/:id", deleteAnyBudget);

// router.put("/users/:id/restriction", protect, adminOnly, toggleUserRestriction);
router.put("/users/:userId/restriction", toggleUserRestriction);
module.exports = router;
