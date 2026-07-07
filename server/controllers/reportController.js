const DailyEntry = require('../models/DailyEntry');
const AccountHolder = require('../models/AccountHolder');
const PDFDocument = require('pdfkit');
const dayjs = require('dayjs');

const sumIncome = (entry) => {
  const income = entry.income || {};
  return (income.ola || 0) + (income.uber || 0) + (income.rapido || 0) + (income.nammaYatri || 0) + (income.company || 0) + (income.personal || 0);
};

const sumExpenses = (entry) => {
  const expenses = entry.expenses || {};
  return (expenses.diesel || 0) + (expenses.platformFees || 0) + (expenses.toll || 0) + (expenses.rent || 0) + (expenses.maintenance || 0) + (expenses.parking || 0) + (expenses.other || 0);
};

exports.generateMonthlySettlement = async (req, res, next) => {
  try {
    const { driver, startDate, endDate } = req.query;
    const query = { owner: req.user._id };

    const parseDate = (value, isEndDate = false) => {
      if (!value) return null;
      const date = isEndDate ? new Date(`${value}T23:59:59`) : new Date(`${value}T00:00:00`);
      return Number.isNaN(date.getTime()) ? null : date;
    };

    const start = parseDate(startDate);
    const end = parseDate(endDate, true);

    if (start || end) {
      query.date = {};
      if (start) query.date.$gte = start;
      if (end) query.date.$lte = end;
    }

    if (driver) {
      query.accountHolder = driver;
    }

    const entries = await DailyEntry.find(query).populate('accountHolder');
    const income = entries.reduce((sum, entry) => sum + sumIncome(entry), 0);
    const expenses = entries.reduce((sum, entry) => sum + sumExpenses(entry), 0);
    const profit = income - expenses;

    const breakdown = {
      ola: entries.reduce((sum, entry) => sum + (entry.income?.ola || 0), 0),
      uber: entries.reduce((sum, entry) => sum + (entry.income?.uber || 0), 0),
      rapido: entries.reduce((sum, entry) => sum + (entry.income?.rapido || 0), 0),
      nammaYatri: entries.reduce((sum, entry) => sum + (entry.income?.nammaYatri || 0), 0),
      company: entries.reduce((sum, entry) => sum + (entry.income?.company || 0), 0),
      personal: entries.reduce((sum, entry) => sum + (entry.income?.personal || 0), 0),
      diesel: entries.reduce((sum, entry) => sum + (entry.expenses?.diesel || 0), 0),
      platformFees: entries.reduce((sum, entry) => sum + (entry.expenses?.platformFees || 0), 0),
      toll: entries.reduce((sum, entry) => sum + (entry.expenses?.toll || 0), 0),
      maintenance: entries.reduce((sum, entry) => sum + (entry.expenses?.maintenance || 0), 0),
      parking: entries.reduce((sum, entry) => sum + (entry.expenses?.parking || 0), 0),
      rent: entries.reduce((sum, entry) => sum + (entry.expenses?.rent || 0), 0),
      other: entries.reduce((sum, entry) => sum + (entry.expenses?.other || 0), 0)
    };

    res.json({
      entries,
      summary: {
        totalIncome: income,
        totalExpenses: expenses,
        netProfit: profit,
        totalWorkingDays: entries.length,
        totalWorkingHours: entries.reduce((sum, entry) => sum + (entry.workingHours || 0), 0),
        totalKilometers: entries.reduce((sum, entry) => sum + (entry.kilometersDriven || 0), 0),
        averageIncomePerDay: entries.length ? income / entries.length : 0,
        averageProfitPerDay: entries.length ? profit / entries.length : 0,
        incomePerKM: entries.reduce((sum, entry) => sum + (entry.kilometersDriven || 0), 0) ? income / entries.reduce((sum, entry) => sum + (entry.kilometersDriven || 0), 0) : 0,
        incomePerHour: entries.reduce((sum, entry) => sum + (entry.workingHours || 0), 0) ? income / entries.reduce((sum, entry) => sum + (entry.workingHours || 0), 0) : 0,
        dieselCostPerKM: entries.reduce((sum, entry) => sum + (entry.kilometersDriven || 0), 0) ? breakdown.diesel / entries.reduce((sum, entry) => sum + (entry.kilometersDriven || 0), 0) : 0
      },
      breakdown
    });
  } catch (error) {
    next(error);
  }
};

exports.getDrivers = async (req, res, next) => {
  try {
    const drivers = await AccountHolder.find({ owner: req.user._id }).select('_id name vehicleNumber');
    res.json(drivers);
  } catch (error) {
    next(error);
  }
};

exports.generateMonthlyPdf = async (req, res, next) => {
  try {
    const { driver, startDate, endDate } = req.query;
    const query = { owner: req.user._id };
    const parseDate = (value, isEndDate = false) => {
      if (!value) return null;
      const date = isEndDate ? new Date(`${value}T23:59:59`) : new Date(`${value}T00:00:00`);
      return Number.isNaN(date.getTime()) ? null : date;
    };
    const start = parseDate(startDate);
    const end = parseDate(endDate, true);
    if (start || end) {
      query.date = {};
      if (start) query.date.$gte = start;
      if (end) query.date.$lte = end;
    }
    if (driver) query.accountHolder = driver;
    const entries = await DailyEntry.find(query).populate('accountHolder');

    // build summary
    const income = entries.reduce((sum, entry) => sum + sumIncome(entry), 0);
    const expenses = entries.reduce((sum, entry) => sum + sumExpenses(entry), 0);
    const profit = income - expenses;

    // prepare PDF
    const doc = new PDFDocument({ margin: 40, size: 'A4' });
    res.setHeader('Content-Type', 'application/pdf');
    const fileName = `report_${startDate || 'all'}_${endDate || 'all'}.pdf`;
    res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
    doc.fontSize(18).text('Monthly Settlement Report', { align: 'center' });
    doc.moveDown();
    doc.fontSize(10).text(`Date Range: ${startDate || 'All'} → ${endDate || 'All'}`);
    doc.text(`Generated: ${dayjs().format('YYYY-MM-DD HH:mm')}`);
    doc.moveDown();
    doc.fontSize(12).text(`Total Income: ${income.toFixed(2)}    Total Expenses: ${expenses.toFixed(2)}    Net Profit: ${profit.toFixed(2)}`);
    doc.moveDown();

    // table header
    doc.fontSize(10).text('Date', { continued: true, width: 80 });
    doc.text('Driver', { continued: true, width: 120 });
    doc.text('Income', { continued: true, width: 80, align: 'right' });
    doc.text('Expenses', { continued: true, width: 80, align: 'right' });
    doc.text('Profit', { width: 80, align: 'right' });
    doc.moveDown(0.5);

    entries.forEach((e) => {
      const inc = sumIncome(e);
      const ex = sumExpenses(e);
      const pf = inc - ex;
      doc.fontSize(9).text(dayjs(e.date).format('YYYY-MM-DD'), { continued: true, width: 80 });
      doc.text(e.accountHolder?.name || '-', { continued: true, width: 120 });
      doc.text(inc.toFixed(2), { continued: true, width: 80, align: 'right' });
      doc.text(ex.toFixed(2), { continued: true, width: 80, align: 'right' });
      doc.text(pf.toFixed(2), { width: 80, align: 'right' });
      doc.moveDown(0.2);
    });

    doc.end();
    doc.pipe(res);
  } catch (err) {
    next(err);
  }
};
