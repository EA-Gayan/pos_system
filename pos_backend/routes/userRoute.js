const express = require("express");
const router = express.Router();
const {
  register,
  login,
  getUserData,
  logout,
  getUsers,
  deleteUser,
} = require("../controllers/userController");
const { isVerifiedUser, isAdmin } = require("../middleware/tokenVerification");

router.route("/login").post(login);
router.route("/logout").post(isVerifiedUser, logout);
router.route("/").get(isVerifiedUser, getUserData);

// No public sign-up — only an admin can create, list or remove accounts
router.route("/register").post(isVerifiedUser, isAdmin, register);
router.route("/all").get(isVerifiedUser, isAdmin, getUsers);
router.route("/:id").delete(isVerifiedUser, isAdmin, deleteUser);

module.exports = router;
