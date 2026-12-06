const express = require("express");
const { isVerifiedUser, isAdmin } = require("../middleware/tokenVerification");
const {
  addProduct,
  getProductsByCategory,
  updateProduct,
  deleteProduct,
  searchProduct,
} = require("../controllers/productController");
const router = express.Router();

// Everyone reads and searches the menu; only admins change it
router.route("/").post(isVerifiedUser, isAdmin, addProduct);
router.route("/search").post(isVerifiedUser, searchProduct);
router.route("/:id").get(isVerifiedUser, getProductsByCategory);
router.route("/:id").put(isVerifiedUser, isAdmin, updateProduct);
router.route("/delete/:id").delete(isVerifiedUser, isAdmin, deleteProduct);
module.exports = router;
