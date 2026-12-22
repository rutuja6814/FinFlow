const Budget = require("../models/Budget");
const Transaction = require("../models/Transaction");

// @desc    Get all budgets for logged-in user
// @route   GET /api/budgets
// @access  Private
exports.getBudgets = async (req, res) => {
  try {
    const budgets = await Budget.find({ user: req.user.id }).sort({
      createdAt: -1,
    });

    // Calculate spent amount for each budget
    const budgetsWithSpent = await Promise.all(
      budgets.map(async (budget) => {
        const transactions = await Transaction.find({
          user: req.user.id,
          category: budget.category,
          type: "expense",
          date: { $gte: budget.startDate, $lte: budget.endDate },
        });

        const spent = transactions.reduce((sum, t) => sum + t.amount, 0);
        const remaining = budget.amount - spent;
        const percentageUsed = (spent / budget.amount) * 100;

        return {
          ...budget.toObject(),
          spent,
          remaining,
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
    console.error("Get Budgets Error:", error);
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// @desc    Get single budget
// @route   GET /api/budgets/:id
// @access  Private
exports.getBudget = async (req, res) => {
  try {
    const budget = await Budget.findById(req.params.id);

    if (!budget) {
      return res.status(404).json({
        success: false,
        message: "Budget not found",
      });
    }

    if (budget.user.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
      });
    }

    res.status(200).json({
      success: true,
      data: budget,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// @desc    Create budget
// @route   POST /api/budgets
// @access  Private
exports.createBudget = async (req, res) => {
  try {
    req.body.user = req.user.id;

    const { category, startDate, endDate } = req.body;

    // Check for overlapping budgets in the same category
    const overlappingBudget = await Budget.findOne({
      user: req.user.id,
      category: category,
      $or: [
        // New budget starts during existing budget
        {
          startDate: { $lte: new Date(startDate) },
          endDate: { $gte: new Date(startDate) },
        },
        // New budget ends during existing budget
        {
          startDate: { $lte: new Date(endDate) },
          endDate: { $gte: new Date(endDate) },
        },
        // New budget completely contains existing budget
        {
          startDate: { $gte: new Date(startDate) },
          endDate: { $lte: new Date(endDate) },
        },
      ],
    });

    if (overlappingBudget) {
      return res.status(400).json({
        success: false,
        message: `A budget for ${category} already exists for this time period (${new Date(
          overlappingBudget.startDate
        ).toLocaleDateString()} - ${new Date(
          overlappingBudget.endDate
        ).toLocaleDateString()}). Please choose different dates or delete the existing budget.`,
      });
    }

    const budget = await Budget.create(req.body);

    res.status(201).json({
      success: true,
      message: "Budget created successfully",
      data: budget,
    });
  } catch (error) {
    console.error("Create Budget Error:", error);

    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};
// @desc    Update budget
// @route   PUT /api/budgets/:id
// @access  Private
exports.updateBudget = async (req, res) => {
  try {
    let budget = await Budget.findById(req.params.id);

    if (!budget) {
      return res.status(404).json({
        success: false,
        message: "Budget not found",
      });
    }

    if (budget.user.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
      });
    }

    // Ownership can never be changed through this endpoint
    delete req.body.user;

    budget = await Budget.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({
      success: true,
      message: "Budget updated successfully",
      data: budget,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Server error",
      error: error.message,
    });
  }
};

// @desc    Delete budget
// @route   DELETE /api/budgets/:id
// @access  Private
exports.deleteBudget = async (req, res) => {
  try {
    const budget = await Budget.findById(req.params.id);

    if (!budget) {
      return res.status(404).json({
        success: false,
        message: "Budget not found",
      });
    }

    if (budget.user.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: "Not authorized",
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
