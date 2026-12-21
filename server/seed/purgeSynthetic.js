// One-off cleanup for databases seeded by the old template generators:
// deletes questions that have no `source` (i.e. the synthetic seed data) along
// with the bookmarks/review items that point at them. Imported and hand-written
// content from the admin console (which has a source or is edited by hand) is
// not touched only if it has a source, so run this BEFORE adding hand-written
// questions, or export them first.
//   npm run purge-synthetic            -> dry run
//   npm run purge-synthetic -- --yes   -> delete
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Question = require("../models/Question");
const Bookmark = require("../models/Bookmark");
const ReviewItem = require("../models/ReviewItem");

(async () => {
  await connectDB();
  const filter = { $or: [{ source: "" }, { source: { $exists: false } }] };
  const count = await Question.countDocuments(filter);
  console.log(`${count} questions have no source (synthetic or hand-written).`);
  if (!process.argv.includes("--yes")) {
    console.log("Dry run. Re-run with --yes to delete them.");
  } else {
    const ids = (await Question.find(filter).select("_id").lean()).map((q) => q._id);
    await Bookmark.deleteMany({ question: { $in: ids } });
    await ReviewItem.deleteMany({ question: { $in: ids } });
    const res = await Question.deleteMany({ _id: { $in: ids } });
    console.log(`Deleted ${res.deletedCount} questions.`);
  }
  await mongoose.disconnect();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
