const User = require("../models/User");

// @desc    Request AI chatbot access
// @route   POST /api/access/chatbot/request
// @access  Private
exports.requestChatbotAccess = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Check if already approved
    if (user.aiChatbotAccess.status === "approved") {
      return res.status(400).json({
        success: false,
        message: "You already have access to AI Chatbot",
      });
    }

    // Check if already pending
    if (user.aiChatbotAccess.status === "pending") {
      return res.status(400).json({
        success: false,
        message: "Your request is already pending approval",
      });
    }

    // Update user with pending request
    user.aiChatbotAccess = {
      status: "pending",
      requestedAt: new Date(),
      approvedAt: null,
      approvedBy: null,
      deniedAt: null,
      deniedReason: null,
    };

    await user.save();

    res.status(200).json({
      success: true,
      message:
        "Access request submitted successfully. Please wait for admin approval.",
      data: {
        status: user.aiChatbotAccess.status,
        requestedAt: user.aiChatbotAccess.requestedAt,
      },
    });
  } catch (error) {
    console.error("Request Access Error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// @desc    Get my chatbot access status
// @route   GET /api/access/chatbot/status
// @access  Private
exports.getChatbotAccessStatus = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);

    res.status(200).json({
      success: true,
      data: {
        status: user.aiChatbotAccess.status,
        requestedAt: user.aiChatbotAccess.requestedAt,
        approvedAt: user.aiChatbotAccess.approvedAt,
        deniedAt: user.aiChatbotAccess.deniedAt,
        deniedReason: user.aiChatbotAccess.deniedReason,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// @desc    Get all pending access requests (Admin)
// @route   GET /api/access/chatbot/pending
// @access  Private/Admin
exports.getPendingRequests = async (req, res) => {
  try {
    const pendingUsers = await User.find({
      "aiChatbotAccess.status": "pending",
    })
      .select("-password")
      .sort({ "aiChatbotAccess.requestedAt": -1 });

    res.status(200).json({
      success: true,
      count: pendingUsers.length,
      data: pendingUsers,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// @desc    Approve chatbot access (Admin)
// @route   PUT /api/access/chatbot/approve/:userId
// @access  Private/Admin
exports.approveChatbotAccess = async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    user.aiChatbotAccess = {
      status: "approved",
      requestedAt: user.aiChatbotAccess.requestedAt,
      approvedAt: new Date(),
      approvedBy: req.user.id, // Admin who approved
      deniedAt: null,
      deniedReason: null,
    };

    await user.save();

    res.status(200).json({
      success: true,
      message: `AI Chatbot access approved for ${user.name}`,
      data: user.aiChatbotAccess,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// @desc    Deny chatbot access (Admin)
// @route   PUT /api/access/chatbot/deny/:userId
// @access  Private/Admin
exports.denyChatbotAccess = async (req, res) => {
  try {
    const { reason } = req.body;

    const user = await User.findById(req.params.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    user.aiChatbotAccess = {
      status: "denied",
      requestedAt: user.aiChatbotAccess.requestedAt,
      approvedAt: null,
      approvedBy: null,
      deniedAt: new Date(),
      deniedReason: reason || "No reason provided",
    };

    await user.save();

    res.status(200).json({
      success: true,
      message: `AI Chatbot access denied for ${user.name}`,
      data: user.aiChatbotAccess,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// @desc    Revoke chatbot access (Admin)
// @route   PUT /api/access/chatbot/revoke/:userId
// @access  Private/Admin
exports.revokeChatbotAccess = async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    user.aiChatbotAccess.status = "none";

    await user.save();

    res.status(200).json({
      success: true,
      message: `AI Chatbot access revoked for ${user.name}`,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};
