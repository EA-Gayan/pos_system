const config = require("../config/config");
const User = require("../models/userModel");
const UserRoles = require("../enum/userRoles");
const jwt = require("jsonwebtoken");
const createHttpError = require("http-errors");

const isVerifiedUser = async (req, res, next) => {
  try {
    const { accessToken } = req.cookies;

    if (!accessToken) {
      const error = createHttpError(401, "Please provide token!");
      return next(error);
    }

    const decodeToken = jwt.verify(accessToken, config.accessTokenSecret);

    const user = await User.findById(decodeToken.id);
    if (!user) {
      const error = createHttpError(401, "User not found!");
      return next(error);
    }

    req.user = user;
    next();
  } catch (error) {
    console.error("Error during token verification:", error.message);
    const err = createHttpError(401, "Invalid access token!");
    return next(err);
  }
};

// Use after isVerifiedUser — restricts a route to Admin accounts
const isAdmin = (req, res, next) => {
  if (req.user?.role !== UserRoles.ADMIN) {
    return next(createHttpError(403, "Only admins can access this resource!"));
  }
  next();
};

// Use after isVerifiedUser — allows only the listed roles,
// e.g. requireRole(UserRoles.ADMIN, UserRoles.CASHIER)
const requireRole =
  (...roles) =>
  (req, res, next) => {
    if (!roles.includes(req.user?.role)) {
      return next(createHttpError(403, "You don't have permission to do this!"));
    }
    next();
  };

// Screens waiters can't open: Orders, Menu (cashier billing), Expenses
const isCashierOrAdmin = requireRole(UserRoles.ADMIN, UserRoles.CASHIER);

module.exports = { isVerifiedUser, isAdmin, requireRole, isCashierOrAdmin };
