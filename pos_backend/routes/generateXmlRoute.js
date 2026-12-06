const express = require("express");
const {
  isVerifiedUser,
  isAdmin,
  isCashierOrAdmin,
} = require("../middleware/tokenVerification");
const {
  generateIncomeReport,
  generateExpensesReport,
  generateProfitReport,
} = require("../controllers/generateXmlController");
const router = express.Router();

router.route("/income/:type").get(isVerifiedUser, isAdmin, generateIncomeReport);
// Cashiers also download this from the Expenses page
router
  .route("/expenses/:type")
  .get(isVerifiedUser, isCashierOrAdmin, generateExpensesReport);
router.route("/profit/month").get(isVerifiedUser, isAdmin, generateProfitReport);

module.exports = router;
