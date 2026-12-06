const express = require("express");
const {
  addTable,
  getTables,
  updateTable,
  deleteTable,
  searchTableByTableNo,
} = require("../controllers/tableController");
const router = express.Router();
const { isVerifiedUser, isAdmin } = require("../middleware/tokenVerification");

router.route("/search/table").post(isVerifiedUser, searchTableByTableNo);
router.route("/").post(isVerifiedUser, isAdmin, addTable);
router.route("/").get(isVerifiedUser, getTables);
// All staff set a table's status; changing its seats is admin-only (checked in updateTable)
router.route("/:id").put(isVerifiedUser, updateTable);
router.route("/delete/:id").delete(isVerifiedUser, isAdmin, deleteTable);

module.exports = router;
