const express = require("express");
const { isVerifiedUser, isAdmin } = require("../middleware/tokenVerification");
const {
  getItemDetails,
  getWeeklyIncomeExpenses,
  getMonthlyIncomeExpenses,
  getBestSellingProducts,
  getTodaySessionSales,
} = require("../controllers/dashboardController");
const router = express.Router();

// The admin dashboard's figures are admin-only
router.use(isVerifiedUser, isAdmin);

router.route("/item-details").get(getItemDetails);
router.route("/getWeeklyData").get(getWeeklyIncomeExpenses);
router.route("/getMonthlyData").get(getMonthlyIncomeExpenses);
router.route("/best-selling").get(getBestSellingProducts);
router.route("/session-sales").get(getTodaySessionSales);

module.exports = router;
