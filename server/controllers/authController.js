const User = require("../models/User");
const { sendTokenResponse } = require("../utils/tokenUtils");

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
exports.register = async (req, res, next) => {
  try {
    const { name, email, password } = req.body;

    // Check if user exists
    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({
        success: false,
        message: "User already exists with this email address",
      });
    }

    // Create user
    const user = await User.create({
      name,
      email,
      password,
    });

    // Send token response
    sendTokenResponse(user, 201, res, "User registered successfully");
  } catch (error) {
    console.error("Register Error:", error);
    res.status(500).json({
      success: false,
      message: "Server error during registration",
      error: error.message,
    });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Find user and include password
    const user = await User.findOne({ email }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Check password
    const isPasswordMatch = await user.comparePassword(password);

    if (!isPasswordMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    // Update last login
    user.lastLogin = Date.now();
    await user.save();

    // Send token response
    sendTokenResponse(user, 200, res, "Login successful");
  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({
      success: false,
      message: "Server error during login",
      error: error.message,
    });
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    res.status(200).json({
      success: true,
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

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
exports.logout = async (req, res, next) => {
  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
// exports.updateProfile = async (req, res, next) => {
//   try {
//     const {
//       name,
//       email,
//       phone,
//       dateOfBirth,
//       university,
//       major,
//       graduationYear,
//       bio,
//     } = req.body;

//     const user = await User.findById(req.user.id);

//     if (!user) {
//       return res.status(404).json({
//         success: false,
//         message: "User not found",
//       });
//     }

//     // Update fields
//     if (name) user.name = name;
//     if (email) user.email = email;
//     if (phone !== undefined) user.phone = phone;
//     if (dateOfBirth !== undefined) user.dateOfBirth = dateOfBirth;
//     if (university !== undefined) user.university = university;
//     if (major !== undefined) user.major = major;
//     if (graduationYear !== undefined) user.graduationYear = graduationYear;
//     if (bio !== undefined) user.bio = bio;

//     await user.save();

//     res.status(200).json({
//       success: true,
//       message: "Profile updated successfully",
//       data: user,
//     });
//   } catch (error) {
//     res.status(500).json({
//       success: false,
//       message: "Server error",
//       error: error.message,
//     });
//   }
// };
exports.updateProfile = async (req, res, next) => {
  try {
    const {
      name,
      email,
      phone,
      dateOfBirth,
      university,
      major,
      graduationYear,
      bio,
    } = req.body;

    const user = await User.findById(req.user.id);
    if (!user) {
      return res
        .status(404)
        .json({ success: false, message: "User not found" });
    }

    // ✅ Backend validation
    if (name) {
      if (!/^[a-zA-Z\s]+$/.test(name)) {
        return res.status(400).json({
          success: false,
          message: "Name can only contain letters and spaces",
        });
      }
      if (name.length < 2 || name.length > 50) {
        return res
          .status(400)
          .json({ success: false, message: "Name must be 2-50 characters" });
      }
      user.name = name;
    }

    if (phone) {
      const cleaned = phone.replace(/\D/g, "");
      if (cleaned.length !== 10) {
        return res
          .status(400)
          .json({ success: false, message: "Phone must be exactly 10 digits" });
      }
      user.phone = phone;
    }

    if (graduationYear) {
      const year = parseInt(graduationYear);
      const currentYear = new Date().getFullYear();
      if (year < currentYear - 10 || year > currentYear + 10) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid graduation year" });
      }
      user.graduationYear = year;
    }

    if (bio && bio.length > 200) {
      return res
        .status(400)
        .json({ success: false, message: "Bio cannot exceed 200 characters" });
    }

    // Update other fields
    if (dateOfBirth !== undefined) user.dateOfBirth = dateOfBirth;
    if (university !== undefined) user.university = university;
    if (major !== undefined) user.major = major;
    if (bio !== undefined) user.bio = bio;

    await user.save();

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: user,
    });
  } catch (error) {
    res
      .status(500)
      .json({ success: false, message: "Server error", error: error.message });
  }
};

// @desc    Upload profile picture
// @route   POST /api/auth/profile/picture
// @access  Private
exports.uploadProfilePicture = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "Please upload a file",
      });
    }

    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Update profile picture path
    user.profilePicture = `/uploads/${req.file.filename}`;
    await user.save();

    res.status(200).json({
      success: true,
      message: "Profile picture uploaded successfully",
      data: {
        profilePicture: user.profilePicture,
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
