// const express = require("express");
// const checkRestriction = require("../middleware/checkRestriction");
// const router = express.Router();
// const {
//   getTransactions,
//   getTransaction,
//   createTransaction,
//   updateTransaction,
//   deleteTransaction,
//   getStats,
// } = require("../controllers/transactionController");
// const { protect } = require("../middleware/auth");
// const {
//   transactionValidation,
//   validateRequest,
// } = require("../middleware/validator");
// const upload = require("../middleware/upload");

const express = require("express");
const router = express.Router();
const checkRestriction = require("../middleware/checkRestriction");
const upload = require("../middleware/upload");
const {
  getTransactions,
  getTransaction,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getStats,
} = require("../controllers/transactionController");
const { protect } = require("../middleware/auth");

/**
 * @swagger
 * tags:
 *   name: Transactions
 *   description: Transaction management
 */

// All routes are protected
router.use(protect);

/**
 * @swagger
 * /api/transactions:
 *   get:
 *     summary: Get all transactions for logged-in user
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: type
 *         schema:
 *           type: string
 *           enum: [income, expense]
 *       - in: query
 *         name: category
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Transactions retrieved successfully
 */
router.get("/", getTransactions);

/**
 * @swagger
 * /api/transactions/stats:
 *   get:
 *     summary: Get transaction statistics
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Statistics retrieved successfully
 */
router.get("/stats", getStats);

/**
 * @swagger
 * /api/transactions:
 *   post:
 *     summary: Create a new transaction
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required:
 *               - type
 *               - category
 *               - amount
 *               - description
 *             properties:
 *               type:
 *                 type: string
 *                 enum: [income, expense]
 *               category:
 *                 type: string
 *               amount:
 *                 type: number
 *               description:
 *                 type: string
 *               receipt:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Transaction created successfully
 */
// router.post("/", upload.single("receipt"), createTransaction);
// router.post("/", protect, checkRestriction, createTransaction);
router.post("/", checkRestriction, upload.single("receipt"), createTransaction);

/**
 * @swagger
 * /api/transactions/{id}:
 *   get:
 *     summary: Get single transaction
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Transaction retrieved successfully
 *       404:
 *         description: Transaction not found
 */
router.get("/:id", getTransaction);

/**
 * @swagger
 * /api/transactions/{id}:
 *   put:
 *     summary: Update transaction
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               type:
 *                 type: string
 *               category:
 *                 type: string
 *               amount:
 *                 type: number
 *               description:
 *                 type: string
 *     responses:
 *       200:
 *         description: Transaction updated successfully
 */
// router.put("/:id", updateTransaction);
// router.put("/:id", protect, checkRestriction, updateTransaction);
router.put("/:id", checkRestriction, updateTransaction);

/**
 * @swagger
 * /api/transactions/{id}:
 *   delete:
 *     summary: Delete transaction
 *     tags: [Transactions]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Transaction deleted successfully
 */
// router.delete("/:id", deleteTransaction);
// router.delete("/:id", protect, checkRestriction, deleteTransaction);
router.delete("/:id", checkRestriction, deleteTransaction);

module.exports = router;
