const express = require("express");
const {
  isVerifiedUser,
  isAdmin,
  isCashierOrAdmin,
} = require("../middleware/tokenVerification");
const {
  addOrder,
  getOrders,
  findOrders,
  updateOrder,
  getOrdersCount,
  getRecentOrders,
} = require("../controllers/orderController");
const {
  getTotalEarnings,
} = require("../controllers/getTotalEarningController");
const router = express.Router();

// Home-page figures are admin-only; the Orders page is for cashiers and admins
router.route("/earnings").post(isVerifiedUser, isAdmin, getTotalEarnings);
router.route("/count").post(isVerifiedUser, isAdmin, getOrdersCount);
// Every role places orders (waiters complete table orders)
router.route("/").post(isVerifiedUser, addOrder);
router.route("/").get(isVerifiedUser, isCashierOrAdmin, getOrders);
router.route("/recentOrders").get(isVerifiedUser, isAdmin, getRecentOrders);
router.route("/findOrders").post(isVerifiedUser, isCashierOrAdmin, findOrders);
router.route("/:id").put(isVerifiedUser, isCashierOrAdmin, updateOrder);

module.exports = router;
