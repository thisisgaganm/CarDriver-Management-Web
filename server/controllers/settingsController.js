const Setting = require('../models/Setting');

exports.getSettings = async (req, res, next) => {
  try {
    let settings = await Setting.findOne({ owner: req.user._id });
    if (!settings) {
      settings = await Setting.create({ owner: req.user._id });
    }
    res.json(settings);
  } catch (error) {
    next(error);
  }
};

exports.updateSettings = async (req, res, next) => {
  try {
    const settings = await Setting.findOneAndUpdate({ owner: req.user._id }, req.body, { new: true, upsert: true });
    res.json(settings);
  } catch (error) {
    next(error);
  }
};
