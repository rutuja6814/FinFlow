const express = require("express");
const router = express.Router();
const upload = require("../middleware/upload");
const { uploadProfilePicture } = require("../controllers/authController");
const passport = require("passport");
const jwt = require("jsonwebtoken");
const { generateToken } = require("../utils/tokenUtils");
const {
  register,
  login,
  getMe,
  logout,
  updateProfile,
} = require("../controllers/authController");
const {
  registerValidation,
  loginValidation,
  validateRequest,
} = require("../middleware/validator");
const { protect } = require("../middleware/auth");

/**
 * @swagger
 * tags:
 *   name: Authentication
 *   description: User authentication and management
 */

/**
 * @swagger
 * /api/auth/register:
 *   post:
 *     summary: Register a new user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - email
 *               - password
 *             properties:
 *               name:
 *                 type: string
 *                 example: John Doe
 *               email:
 *                 type: string
 *                 example: john@example.com
 *               password:
 *                 type: string
 *                 example: password123
 *     responses:
 *       201:
 *         description: User registered successfully
 *       400:
 *         description: Validation error or user already exists
 */
router.post("/register", registerValidation, validateRequest, register);

/**
 * @swagger
 * /api/auth/login:
 *   post:
 *     summary: Login user
 *     tags: [Authentication]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - email
 *               - password
 *             properties:
 *               email:
 *                 type: string
 *                 example: john@example.com
 *               password:
 *                 type: string
 *                 example: password123
 *     responses:
 *       200:
 *         description: Login successful
 *       401:
 *         description: Invalid credentials
 */
router.post("/login", loginValidation, validateRequest, login);

/**
 * @swagger
 * /api/auth/me:
 *   get:
 *     summary: Get current logged-in user
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: User details retrieved successfully
 *       401:
 *         description: Not authorized
 */
router.get("/me", protect, getMe);

/**
 * @swagger
 * /api/auth/logout:
 *   post:
 *     summary: Logout user
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Logged out successfully
 */
router.post("/logout", protect, logout);

/**
 * @swagger
 * /api/auth/profile:
 *   put:
 *     summary: Update user profile
 *     tags: [Authentication]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               email:
 *                 type: string
 *     responses:
 *       200:
 *         description: Profile updated successfully
 */
router.put("/profile", protect, updateProfile);
router.post(
  "/profile/picture",
  protect,
  upload.single("profilePicture"),
  uploadProfilePicture
);

// ============================================
// GOOGLE OAUTH ROUTES
// ============================================

// Google OAuth - Initiate authentication
router.get(
  "/google",
  passport.authenticate("google", {
    scope: ["profile", "email"],
    session: false,
    prompt: "select_account", // ✅ Forces Google to show account picker
    accessType: "offline", // ✅ Better for refresh tokens
  })
);

// Google OAuth - Callback handler
router.get(
  "/google/callback",
  passport.authenticate("google", {
    session: false,
    failureRedirect: "http://localhost:3000/login?error=auth_failed",
  }),
  async (req, res) => {
    try {
      console.log("✅ Google OAuth callback - User:", req.user?.email);

      // Generate JWT token
      const token = jwt.sign({ id: req.user._id }, process.env.JWT_SECRET, {
        expiresIn: "7d",
      });

      console.log("✅ Token generated, redirecting to React app");

      // ✅ Redirect to React auth-success handler
      res.redirect(`http://localhost:3000/auth-success?token=${token}`);
    } catch (error) {
      console.error("❌ Google OAuth callback error:", error);
      res.redirect("http://localhost:3000/login?error=auth_failed");
    }
  }
);

module.exports = router;
