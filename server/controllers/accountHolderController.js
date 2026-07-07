const AccountHolder = require('../models/AccountHolder');

exports.list = async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search = '' } = req.query;
    const query = { owner: req.user._id };

    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { vehicleNumber: { $regex: search, $options: 'i' } },
        { mobileNumber: { $regex: search, $options: 'i' } }
      ];
    }

    const holders = await AccountHolder.find(query)
      .skip((page - 1) * limit)
      .limit(Number(limit))
      .sort({ createdAt: -1 });

    const total = await AccountHolder.countDocuments(query);
    res.json({ holders, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    next(error);
  }
};

exports.create = async (req, res, next) => {
  try {
    const holder = await AccountHolder.create({ ...req.body, owner: req.user._id });
    res.status(201).json(holder);
  } catch (error) {
    next(error);
  }
};

exports.update = async (req, res, next) => {
  try {
    const holder = await AccountHolder.findOneAndUpdate({ _id: req.params.id, owner: req.user._id }, req.body, { new: true });
    if (!holder) return res.status(404).json({ message: 'Account holder not found' });
    res.json(holder);
  } catch (error) {
    next(error);
  }
};

exports.remove = async (req, res, next) => {
  try {
    const holder = await AccountHolder.findOneAndDelete({ _id: req.params.id, owner: req.user._id });
    if (!holder) return res.status(404).json({ message: 'Account holder not found' });
    res.json({ message: 'Account holder deleted' });
  } catch (error) {
    next(error);
  }
};
