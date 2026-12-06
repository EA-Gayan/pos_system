const express = require("express");
const {
  addExpenseRecord,
  getExpenseRecords,
  getExpenseEmployees,
  updateExpenseRecord,
  deleteExpenseRecord,
  searchByExpensesRecord,
  getTotalExpenses,
} = require("../controllers/expensesController");
const router = express.Router();
const {
  isVerifiedUser,
  isAdmin,
  isCashierOrAdmin,
} = require("../middleware/tokenVerification");

// Cashiers and admins keep the expenses book; waiters have no access.
// The dashboard's total is admin-only.
router.route("/").post(isVerifiedUser, isCashierOrAdmin, addExpenseRecord);
router.route("/").get(isVerifiedUser, isCashierOrAdmin, getExpenseRecords);
router.route("/employees").get(isVerifiedUser, isCashierOrAdmin, getExpenseEmployees);
router.route("/:id").put(isVerifiedUser, isCashierOrAdmin, updateExpenseRecord);
router.route("/delete/:id").delete(isVerifiedUser, isCashierOrAdmin, deleteExpenseRecord);
router.route("/search").get(isVerifiedUser, isCashierOrAdmin, searchByExpensesRecord);
router.route("/totalExpenses").post(isVerifiedUser, isAdmin, getTotalExpenses);

module.exports = router;
