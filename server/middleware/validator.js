const { body, validationResult } = require("express-validator");

// Validation middleware
exports.validateRequest = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: errors.array().map((err) => ({
        field: err.path,
        message: err.msg,
      })),
    });
  }
  next();
};

// Registration validation rules
exports.registerValidation = [
  body("name")
    .trim()
    .isLength({ min: 2 })
    .withMessage("Name must be at least 2 characters")
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage("Name can only contain letters and spaces"),
  body("email")
    .isEmail()
    .withMessage("Please enter a valid email")
    .custom((value) => {
      if (!value.endsWith("@northeastern.edu")) {
        throw new Error("Only @northeastern.edu emails are allowed");
      }
      return true;
    })
    .normalizeEmail(),
  body("password")
    .isLength({ min: 6 })
    .withMessage("Password must be at least 6 characters long"),
];

// Login validation rules
exports.loginValidation = [
  body("email")
    .isEmail()
    .withMessage("Please enter a valid email")
    .custom((value) => {
      if (!value.endsWith("@northeastern.edu")) {
        throw new Error("Only @northeastern.edu emails are allowed");
      }
      return true;
    })
    .normalizeEmail(),
  body("password").notEmpty().withMessage("Password is required"),
];

// Transaction validation rules
exports.transactionValidation = [
  body("type")
    .isIn(["income", "expense"])
    .withMessage("Type must be either income or expense"),
  body("category").notEmpty().withMessage("Category is required"),
  body("amount")
    .isFloat({ min: 0 })
    .withMessage("Amount must be a positive number"),
  body("description")
    .trim()
    .isLength({ min: 1, max: 200 })
    .withMessage("Description must be between 1 and 200 characters"),
];

// Budget validation rules
exports.budgetValidation = [
  body("category").notEmpty().withMessage("Category is required"),
  body("amount")
    .isFloat({ min: 0 })
    .withMessage("Amount must be a positive number"),
  body("period")
    .isIn(["weekly", "monthly", "yearly"])
    .withMessage("Period must be weekly, monthly, or yearly"),
  body("startDate").isISO8601().withMessage("Start date must be a valid date"),
  body("endDate").isISO8601().withMessage("End date must be a valid date"),
];
