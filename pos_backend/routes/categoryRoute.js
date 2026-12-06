const express = require("express");
const { isVerifiedUser, isAdmin } = require("../middleware/tokenVerification");
const {
  addCategory,
  getCategories,
  updateCategory,
  deleteCategory,
  searchCategory,
} = require("../controllers/categoryController");
const router = express.Router();

// Everyone reads the menu; only admins change it
router.route("/").post(isVerifiedUser, isAdmin, addCategory);
router.route("/").get(isVerifiedUser, getCategories);
router.route("/:id").put(isVerifiedUser, isAdmin, updateCategory);
router.route("/delete/:id").delete(isVerifiedUser, isAdmin, deleteCategory);
router.route("/search").post(isVerifiedUser, searchCategory);


module.exports = router;
