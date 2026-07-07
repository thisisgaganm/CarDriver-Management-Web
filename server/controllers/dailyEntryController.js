const DailyEntry = require('../models/DailyEntry');
const AccountHolder = require('../models/AccountHolder');

const sumIncome = (entry) => {
  const income = entry.income || {};
  return (income.ola || 0) + (income.uber || 0) + (income.rapido || 0) + (income.nammaYatri || 0) + (income.company || 0) + (income.personal || 0);
};

const sumExpenses = (entry) => {
  const expenses = entry.expenses || {};
  return (expenses.diesel || 0) + (expenses.platformFees || 0) + (expenses.toll || 0) + (expenses.rent || 0) + (expenses.maintenance || 0) + (expenses.parking || 0) + (expenses.other || 0);
};

exports.list = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, search = '', sort = 'newest' } = req.query;
    const query = { owner: req.user._id };

    if (search) {
      const holders = await AccountHolder.find({ owner: req.user._id, $or: [{ name: { $regex: search, $options: 'i' } }, { vehicleNumber: { $regex: search, $options: 'i' } }] }).select('_id');
      query.accountHolder = { $in: holders.map((holder) => holder._id) };
    }

    let sortQuery = { date: -1 };
    if (sort === 'highest-profit') sortQuery = { profit: -1 };
    if (sort === 'lowest-profit') sortQuery = { profit: 1 };
    if (sort === 'highest-income') sortQuery = { incomeTotal: -1 };
    if (sort === 'oldest') sortQuery = { date: 1 };
    if (sort === 'most-kilometers') sortQuery = { kilometersDriven: -1 };

    const entries = await DailyEntry.find(query).populate('accountHolder').skip((page - 1) * limit).limit(Number(limit)).sort(sortQuery);
    const total = await DailyEntry.countDocuments(query);

    const enriched = entries.map((entry) => {
      const incomeTotal = sumIncome(entry);
      const expenseTotal = sumExpenses(entry);
      const profit = incomeTotal - expenseTotal;
      return { ...entry.toObject(), incomeTotal, expenseTotal, profit };
    });

    res.json({ entries: enriched, total, page: Number(page), pages: Math.ceil(total / limit) });
  } catch (error) {
    next(error);
  }
};

exports.create = async (req, res, next) => {
  try {
    const { accountHolder, date, income, expenses, workStartTime, workEndTime, kilometersDriven, fuelFilled, mileage, notes } = req.body;

    if (!accountHolder || !date) {
      return res.status(400).json({ message: 'Account holder and date are required' });
    }

    const incomeTotal = (income?.ola || 0) + (income?.uber || 0) + (income?.rapido || 0) + (income?.nammaYatri || 0) + (income?.company || 0) + (income?.personal || 0);
    const expenseTotal = (expenses?.diesel || 0) + (expenses?.platformFees || 0) + (expenses?.toll || 0) + (expenses?.rent || 0) + (expenses?.maintenance || 0) + (expenses?.parking || 0) + (expenses?.other || 0);

    let workHours = 0;
    if (workStartTime && workEndTime) {
      const [startHour, startMinute] = workStartTime.split(':').map(Number);
      const [endHour, endMinute] = workEndTime.split(':').map(Number);
      const start = startHour * 60 + startMinute;
      const end = endHour * 60 + endMinute;
      workHours = Math.max(0, (end - start) / 60);
    }

    const entry = await DailyEntry.create({
      accountHolder,
      date,
      income,
      expenses,
      workStartTime,
      workEndTime,
      workingHours: workHours,
      kilometersDriven,
      fuelFilled,
      mileage,
      notes,
      owner: req.user._id
    });

    res.status(201).json({ ...entry.toObject(), incomeTotal, expenseTotal, profit: incomeTotal - expenseTotal });
  } catch (error) {
    next(error);
  }
};

exports.getSummary = async (req, res, next) => {
  try {
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const endOfMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);

    const [todayEntries, monthEntries, totalDrivers] = await Promise.all([
      DailyEntry.find({ owner: req.user._id, date: { $gte: startOfDay, $lt: endOfDay } }),
      DailyEntry.find({ owner: req.user._id, date: { $gte: startOfMonth, $lt: endOfMonth } }),
      AccountHolder.countDocuments({ owner: req.user._id })
    ]);

    const todayIncome = todayEntries.reduce((sum, entry) => sum + sumIncome(entry), 0);
    const todayExpenses = todayEntries.reduce((sum, entry) => sum + sumExpenses(entry), 0);
    const todayProfit = todayIncome - todayExpenses;
    const monthIncome = monthEntries.reduce((sum, entry) => sum + sumIncome(entry), 0);
    const monthExpenses = monthEntries.reduce((sum, entry) => sum + sumExpenses(entry), 0);
    const monthProfit = monthIncome - monthExpenses;
    const workingHours = todayEntries.reduce((sum, entry) => sum + (entry.workingHours || 0), 0);
    const kilometers = todayEntries.reduce((sum, entry) => sum + (entry.kilometersDriven || 0), 0);

    res.json({
      todayIncome,
      todayExpenses,
      todayProfit,
      monthIncome,
      monthExpenses,
      monthProfit,
      totalDrivers,
      workingHours,
      kilometers
    });
  } catch (error) {
    next(error);
  }
};

exports.getRecent = async (req, res, next) => {
  try {
    const entries = await DailyEntry.find({ owner: req.user._id }).populate('accountHolder').sort({ date: -1 }).limit(8);
    res.json(entries);
  } catch (error) {
    next(error);
  }
};
