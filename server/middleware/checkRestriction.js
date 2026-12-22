const User = require("../models/User");

// Middleware to check if user is restricted
const checkRestriction = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // If user is restricted, block write operations (POST, PUT, DELETE)
    if (user.isRestricted) {
      // Allow GET requests (viewing data)
      if (req.method === "GET") {
        return next();
      }

      // Block POST, PUT, DELETE
      return res.status(403).json({
        success: false,
        message:
          "Your account has been restricted. You can view data but cannot add or modify anything. Please contact an administrator.",
        isRestricted: true,
      });
    }

    next();
  } catch (error) {
    console.error("Check restriction error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

module.exports = checkRestriction;
