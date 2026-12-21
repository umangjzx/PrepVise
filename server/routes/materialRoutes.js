const express = require("express");
const { listMaterials, getMaterial } = require("../controllers/contentController");
const { protect } = require("../middleware/auth");
const asyncHandler = require("../middleware/asyncHandler");

const router = express.Router();
router.get("/", protect, asyncHandler(listMaterials));
router.get("/:id", protect, asyncHandler(getMaterial));

module.exports = router;
