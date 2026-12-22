const express = require("express");
const router = express.Router();
const checkRestriction = require("../middleware/checkRestriction");

const {
  getBudgets,
  getBudget,
  createBudget,
  updateBudget,
  deleteBudget,
} = require("../controllers/budgetController");
const { protect } = require("../middleware/auth");
const {
  budgetValidation,
  validateRequest,
} = require("../middleware/validator");

/**
 * @swagger
 * tags:
 *   name: Budgets
 *   description: Budget management
 */

router.use(protect);
/**
 * @swagger
 * /api/budgets:
 *   get:
 *     summary: Get all budgets for logged-in user
 *     tags: [Budgets]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Budgets retrieved successfully
 */
router.get("/", getBudgets);

/**
 * @swagger
 * /api/budgets:
 *   post:
 *     summary: Create a new budget
 *     tags: [Budgets]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - category
 *               - amount
 *               - period
 *               - startDate
 *               - endDate
 *             properties:
 *               category:
 *                 type: string
 *               amount:
 *                 type: number
 *               period:
 *                 type: string
 *                 enum: [weekly, monthly, yearly]
 *               startDate:
 *                 type: string
 *                 format: date
 *               endDate:
 *                 type: string
 *                 format: date
 *     responses:
 *       201:
 *         description: Budget created successfully
 */
// router.post("/", budgetValidation, validateRequest, createBudget);
router.post("/", protect, checkRestriction, createBudget);

/**
 * @swagger
 * /api/budgets/{id}:
 *   get:
 *     summary: Get single budget
 *     tags: [Budgets]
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
 *         description: Budget retrieved successfully
 */
router.get("/:id", getBudget);

/**
 * @swagger
 * /api/budgets/{id}:
 *   put:
 *     summary: Update budget
 *     tags: [Budgets]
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
 *               category:
 *                 type: string
 *               amount:
 *                 type: number
 *               period:
 *                 type: string
 *               startDate:
 *                 type: string
 *               endDate:
 *                 type: string
 *     responses:
 *       200:
 *         description: Budget updated successfully
 */
// router.put("/:id", updateBudget);
router.put("/:id", protect, checkRestriction, updateBudget);

/**
 * @swagger
 * /api/budgets/{id}:
 *   delete:
 *     summary: Delete budget
 *     tags: [Budgets]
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
 *         description: Budget deleted successfully
 */
// router.delete("/:id", deleteBudget);
router.delete("/:id", protect, checkRestriction, deleteBudget);

module.exports = router;
