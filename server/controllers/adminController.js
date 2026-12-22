const User = require("../models/User");
const Transaction = require("../models/Transaction");
const Budget = require("../models/Budget");
// const AccessRequest = require("../models/AccessRequest");

// @desc    Get all users
// @route   GET /api/admin/users
// @access  Private/Admin
exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find().select("-password").sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: users.length,
      data: users,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// @desc    Get single user
// @route   GET /api/admin/users/:id
// @access  Private/Admin
exports.getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const transactionCount = await Transaction.countDocuments({
      user: user._id,
    });
    const budgetCount = await Budget.countDocuments({ user: user._id });

    res.status(200).json({
      success: true,
      data: {
        ...user.toObject(),
        statistics: {
          transactions: transactionCount,
          budgets: budgetCount,
        },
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

// @desc    Update user role
// @route   PUT /api/admin/users/:id/role
// @access  Private/Admin
exports.updateUserRole = async (req, res) => {
  try {
    const { role } = req.body;

    if (!["user", "admin"].includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role. Must be either "user" or "admin"',
      });
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true, runValidators: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "User role updated successfully",
      data: user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// @desc    Toggle user restriction
// @route   PUT /api/admin/users/:userId/restriction
// @access  Private/Admin
exports.toggleUserRestriction = async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (user._id.toString() === req.user.id) {
      return res.status(400).json({
        success: false,
        message: "You cannot restrict your own account",
      });
    }

    // Toggle restriction
    user.isRestricted = !user.isRestricted;
    user.restrictedAt = user.isRestricted ? new Date() : null;
    await user.save();

    res.status(200).json({
      success: true,
      message: `User ${
        user.isRestricted ? "restricted" : "unrestricted"
      } successfully`,
      data: user,
    });
  } catch (error) {
    console.error("Toggle restriction error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// @desc    Delete user and all associated data
// @route   DELETE /api/admin/users/:userId/complete
// @access  Private/Admin
exports.deleteUserCompletely = async (req, res) => {
  try {
    const userId = req.params.userId;

    const userToDelete = await User.findById(userId);
    if (!userToDelete) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (userId === req.user.id) {
      return res.status(400).json({
        success: false,
        message: "You cannot delete your own account",
      });
    }

    // Delete all associated data
    const deletedTransactions = await Transaction.deleteMany({ user: userId });
    const deletedBudgets = await Budget.deleteMany({ user: userId });

    let deletedRequests = { deletedCount: 0 };
    try {
      deletedRequests = await AccessRequest.deleteMany({ user: userId });
    } catch (err) {
      console.log("AccessRequest deletion skipped");
    }

    // Delete user
    await userToDelete.deleteOne();

    res.status(200).json({
      success: true,
      message: "User and all data deleted successfully",
      data: {
        deletedTransactions: deletedTransactions.deletedCount,
        deletedBudgets: deletedBudgets.deletedCount,
        deletedRequests: deletedRequests.deletedCount,
      },
    });
  } catch (error) {
    console.error("Delete user error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// @desc    Get system statistics
// @route   GET /api/admin/stats
// @access  Private/Admin
exports.getSystemStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments();
    const totalAdmins = await User.countDocuments({ role: "admin" });
    const totalTransactions = await Transaction.countDocuments();
    const totalBudgets = await Budget.countDocuments();

    const transactionStats = await Transaction.aggregate([
      {
        $group: {
          _id: "$type",
          total: { $sum: "$amount" },
          count: { $sum: 1 },
        },
      },
    ]);

    const recentUsers = await User.find()
      .select("-password")
      .sort({ createdAt: -1 })
      .limit(5);

    res.status(200).json({
      success: true,
      data: {
        users: {
          total: totalUsers,
          admins: totalAdmins,
          regular: totalUsers - totalAdmins,
        },
        transactions: {
          total: totalTransactions,
          breakdown: transactionStats,
        },
        budgets: {
          total: totalBudgets,
        },
        recentUsers,
      },
    });
  } catch (error) {
    console.error("Get System Stats Error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// @desc    Get all transactions (system-wide)
// @route   GET /api/admin/transactions
// @access  Private/Admin
exports.getAllTransactions = async (req, res) => {
  try {
    const transactions = await Transaction.find()
      .populate("user", "name email")
      .sort({ date: -1 })
      .limit(100);

    res.status(200).json({
      success: true,
      count: transactions.length,
      data: transactions,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// @desc    Get all budgets (system-wide)
// @route   GET /api/admin/budgets
// @access  Private/Admin
exports.getAllBudgets = async (req, res) => {
  try {
    const budgets = await Budget.find()
      .populate("user", "name email")
      .sort({ createdAt: -1 });

    const budgetsWithSpent = await Promise.all(
      budgets.map(async (budget) => {
        const transactions = await Transaction.find({
          user: budget.user._id,
          category: budget.category,
          type: "expense",
          date: { $gte: budget.startDate, $lte: budget.endDate },
        });

        const spent = transactions.reduce((sum, t) => sum + t.amount, 0);
        const percentageUsed = (spent / budget.amount) * 100;

        return {
          ...budget.toObject(),
          spent,
          percentageUsed: Math.round(percentageUsed),
        };
      })
    );

    res.status(200).json({
      success: true,
      count: budgetsWithSpent.length,
      data: budgetsWithSpent,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// @desc    Delete any transaction (admin power)
// @route   DELETE /api/admin/transactions/:id
// @access  Private/Admin
exports.deleteAnyTransaction = async (req, res) => {
  try {
    const transaction = await Transaction.findById(req.params.id);

    if (!transaction) {
      return res.status(404).json({
        success: false,
        message: "Transaction not found",
      });
    }

    await transaction.deleteOne();

    res.status(200).json({
      success: true,
      message: "Transaction deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// @desc    Delete any budget (admin power)
// @route   DELETE /api/admin/budgets/:id
// @access  Private/Admin
exports.deleteAnyBudget = async (req, res) => {
  try {
    const budget = await Budget.findById(req.params.id);

    if (!budget) {
      return res.status(404).json({
        success: false,
        message: "Budget not found",
      });
    }

    await budget.deleteOne();

    res.status(200).json({
      success: true,
      message: "Budget deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};
