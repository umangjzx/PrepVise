const AppSettings = require("../models/AppSettings");

async function getSettings() {
  let settings = await AppSettings.findOne();
  if (!settings) {
    settings = await AppSettings.create({});
  }
  return settings;
}

module.exports = { getSettings };
