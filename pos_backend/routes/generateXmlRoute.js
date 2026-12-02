const express = require("express");
const { isVerifiedUser } = require("../middleware/tokenVerification");
const {
  generateIncomeReport,
  generateExpensesReport,
  generateProfitReport,
} = require("../controllers/generateXmlController");
const router = express.Router();

router.route("/income/:type").get(isVerifiedUser, generateIncomeReport);
router.route("/expenses/:type").get(isVerifiedUser, generateExpensesReport);
router.route("/profit/month").get(isVerifiedUser, generateProfitReport);

module.exports = router;
