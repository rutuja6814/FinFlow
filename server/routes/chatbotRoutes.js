const express = require("express");
const router = express.Router();
const {
  sendMessage,
  getInsights,
  getAccessStatus,
  requestAccess,
} = require("../controllers/chatbotController");
const { protect } = require("../middleware/auth");

/**
 * @swagger
 * tags:
 *   name: Chatbot
 *   description: AI Financial Advisor chatbot endpoints
 */

// All routes require authentication
router.use(protect);

/**
 * @swagger
 * /api/chatbot:
 *   post:
 *     summary: Send message to AI chatbot
 *     tags: [Chatbot]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - message
 *             properties:
 *               message:
 *                 type: string
 *                 description: User's message to the AI
 *                 example: "I spent $15 on coffee"
 *               conversationHistory:
 *                 type: array
 *                 description: Previous conversation messages
 *                 items:
 *                   type: object
 *                   properties:
 *                     role:
 *                       type: string
 *                       enum: [user, assistant]
 *                     content:
 *                       type: string
 *     responses:
 *       200:
 *         description: AI response with optional function call results
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *                   description: AI's response message
 *                 actionTaken:
 *                   type: boolean
 *                   description: Whether AI performed an action
 *                 functionCalled:
 *                   type: string
 *                   description: Name of function called (if any)
 *                 functionResult:
 *                   type: object
 *                   description: Result of function execution
 *       403:
 *         description: Access denied - user doesn't have chatbot access
 *       500:
 *         description: Server error or OpenAI API error
 */
router.post("/", sendMessage);

/**
 * @swagger
 * /api/chatbot/insights:
 *   post:
 *     summary: Get AI-generated financial insights
 *     tags: [Chatbot]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Financial insights generated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 insights:
 *                   type: string
 *                   description: AI-generated insights text
 *                 data:
 *                   type: object
 *                   properties:
 *                     summary:
 *                       type: object
 *                     budgetStatus:
 *                       type: object
 *       500:
 *         description: Error generating insights
 */
router.post("/insights", getInsights);

/**
 * @swagger
 * /api/chatbot/status:
 *   get:
 *     summary: Check user's chatbot access status
 *     tags: [Chatbot]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Access status retrieved
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 data:
 *                   type: object
 *                   properties:
 *                     status:
 *                       type: string
 *                       enum: [none, pending, approved, denied]
 *                       description: Current access status
 *                     hasAccess:
 *                       type: boolean
 *                       description: Whether user can use chatbot
 *       500:
 *         description: Server error
 */
router.get("/status", getAccessStatus);

/**
 * @swagger
 * /api/chatbot/request:
 *   post:
 *     summary: Request access to AI chatbot
 *     tags: [Chatbot]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Access request submitted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success:
 *                   type: boolean
 *                 message:
 *                   type: string
 *       400:
 *         description: Already has access or request pending
 *       500:
 *         description: Server error
 */
router.post("/request", requestAccess);

module.exports = router;
