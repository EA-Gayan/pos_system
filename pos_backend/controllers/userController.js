const createHttpError = require("http-errors");
const mongoose = require("mongoose");
const User = require("../models/userModel");
const UserRoles = require("../enum/userRoles");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const config = require("../config/config");
const connectDB = require("../config/database");

// The only user fields that are ever sent to the browser (never the password)
const toPublicUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  role: user.role,
  createdAt: user.createdAt,
});

// POST /api/user/register — admin only. There is no public sign-up:
// an admin creates each staff login from Dashboard → User Accounts.
const register = async (req, res, next) => {
  try {
    await connectDB();
    const { name, email, phone, password, role } = req.body;

    // Validate input
    if (!name || !email || !phone || !password || !role) {
      const error = createHttpError(400, "All fields are required!");
      return next(error);
    }

    if (!Object.values(UserRoles).includes(role)) {
      return next(createHttpError(400, "Please select a valid role!"));
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });

    if (existingUser) {
      const error = createHttpError(400, "User already exists!");
      return next(error);
    }

    // Create new user
    const newUser = await User.create({
      name,
      email,
      phone,
      password,
      role,
    });

    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: toPublicUser(newUser),
    });
  } catch (error) {
    // e.g. "Phone number must be 10 digits!" — a form mistake, not a server error
    if (error.name === "ValidationError") {
      const firstMessage = Object.values(error.errors)[0]?.message;
      return next(createHttpError(400, firstMessage || "Invalid user details!"));
    }
    next(error);
  }
};

// GET /api/user/all — admin only
const getUsers = async (req, res, next) => {
  try {
    const users = await User.find({}, "name email phone role createdAt")
      .sort({ name: 1 })
      .lean();
    res.status(200).json({ success: true, data: users });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/user/:id — admin only. The account can't log in afterwards
// (token verification looks the user up on every request).
const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(createHttpError(400, "Invalid user ID!"));
    }
    if (String(req.user._id) === id) {
      return next(createHttpError(400, "You can't delete your own account!"));
    }

    const user = await User.findById(id);
    if (!user) {
      return next(createHttpError(404, "User not found!"));
    }

    if (user.role === UserRoles.ADMIN) {
      const adminCount = await User.countDocuments({ role: UserRoles.ADMIN });
      if (adminCount <= 1) {
        return next(createHttpError(400, "At least one admin account must remain!"));
      }
    }

    await user.deleteOne();

    res.status(200).json({
      success: true,
      message: "User account deleted!",
      data: toPublicUser(user),
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    await connectDB();
    const { email, password } = req.body;

    if (!email || !password) {
      const error = createHttpError(400, "Email and password are required!");
      return next(error);
    }

    // Check if user exists (the password is hidden by default — load it to compare)
    const user = await User.findOne({ email }).select("+password");
    if (!user) {
      const error = createHttpError(401, "Invalid Credentials!");
      return next(error);
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      const error = createHttpError(401, "Invalid password!");
      return next(error);
    }

    // Cleanup is now handled by cron job (see /api/cron/cleanup)

    const accessToken = jwt.sign(
      { id: user._id, role: user.role },
      config.accessTokenSecret,
      { expiresIn: "1d" }
    );

    const isProduction = process.env.NODE_ENV === "production";

    res.cookie("accessToken", accessToken, {
      httpOnly: true,
      maxAge: 1000 * 60 * 60 * 24 * 30,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
    });

    res.status(200).json({
      success: true,
      message: "User Login successful!",
      data: {
        user: {
          id: user._id,
          _id: user._id,
          name: user.name,
          email: user.email,
          phone: user.phone,
          role: user.role,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

const getUserData = async (req, res, next) => {
  try {
    await connectDB();
    const user = await User.findById(req.user.id);
    res.status(200).json({
      success: true,
      message: "User data retrieved successfully",
      data: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });
  } catch (error) {
    next(error);
  }
};

const logout = async (req, res, next) => {
  try {
    const isProduction = process.env.NODE_ENV === "production";
    res.clearCookie("accessToken", {
      httpOnly: true,
      secure: isProduction,
      sameSite: isProduction ? "none" : "lax",
    });
    res.status(200).json({
      success: true,
      message: "User Logout successful!",
    });
  } catch (error) {
    next(error);
  }
};
module.exports = { register, login, getUserData, logout, getUsers, deleteUser };
