const express = require("express");
const router = express.Router();
const {
  requestChatbotAccess,
  getChatbotAccessStatus,
  getPendingRequests,
  approveChatbotAccess,
  denyChatbotAccess,
  revokeChatbotAccess,
} = require("../controllers/accessRequestController");
const { protect, authorize } = require("../middleware/auth");

/**
 * @swagger
 * tags:
 *   name: Access Requests
 *   description: Premium feature access management
 */

// User routes
router.post("/chatbot/request", protect, requestChatbotAccess);
router.get("/chatbot/status", protect, getChatbotAccessStatus);

// Admin routes
router.get("/chatbot/pending", protect, authorize("admin"), getPendingRequests);
router.put(
  "/chatbot/approve/:userId",
  protect,
  authorize("admin"),
  approveChatbotAccess
);
router.put(
  "/chatbot/deny/:userId",
  protect,
  authorize("admin"),
  denyChatbotAccess
);
router.put(
  "/chatbot/revoke/:userId",
  protect,
  authorize("admin"),
  revokeChatbotAccess
);

module.exports = router;
