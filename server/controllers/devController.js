const User = require('../models/User');
const AccountHolder = require('../models/AccountHolder');
const DailyEntry = require('../models/DailyEntry');
const bcrypt = require('bcryptjs');

const seedDemo = async (req, res) => {
  try {
    console.log('seed: start');
    // create demo user
    const email = 'demo@local';
    let user = await User.findOne({ email });
    if (!user) {
      user = new User({ name: 'Demo', email, password: await bcrypt.hash('password', 10) });
      await user.save();
    }

    // create a couple drivers
    const drivers = [
      { name: 'Raju', vehicleNumber: 'KA01AA1111', mobileNumber: '9876500001' },
      { name: 'Suresh', vehicleNumber: 'KA01BB2222', mobileNumber: '9876500002' }
    ];
    const holders = [];
    for (const d of drivers) {
      console.log('seed: processing driver', d.name);
      let h = await AccountHolder.findOne({ name: d.name });
      console.log('seed: found existing holder:', !!h);
      if (!h) {
        console.log('seed: creating holder for', d.name);
        h = new AccountHolder({ ...d, owner: user._id });
        console.log('seed: about to save holder', h.name, h.mobileNumber);
        await h.save();
        console.log('seed: saved holder', h._id.toString());
      } else {
        let changed = false;
        if (!h.mobileNumber && d.mobileNumber) { h.mobileNumber = d.mobileNumber; changed = true; }
        if (!h.vehicleNumber && d.vehicleNumber) { h.vehicleNumber = d.vehicleNumber; changed = true; }
        if (!h.owner) { h.owner = user._id; changed = true; }
        if (changed) {
          console.log('seed: updating holder', h.name, 'changed fields');
          await h.save();
          console.log('seed: updated holder', h._id.toString());
        }
      }
      holders.push(h);
    }

    // create some daily entries for the past 10 days
    const now = new Date();
    for (let i = 0; i < 10; i++) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const holder = holders[i % holders.length];
      const entry = new DailyEntry({
        accountHolder: holder._id,
        owner: user._id,
        date: day,
        income: { ola: 500 + i * 10, uber: 300 + i * 5 },
        expenses: { diesel: 200 + i * 2, platformFees: 30 },
        workingHours: 8,
        kilometersDriven: 120
      });
      await entry.save();
    }

    return res.json({ ok: true, user: { email: user.email }, drivers: holders.length });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: err.message });
  }
};

const seedLite = async (req, res) => {
  try {
    const conn = AccountHolder.db; // mongoose connection
    const usersCol = conn.collection('users');
    const holdersCol = conn.collection('accountholders');
    const entriesCol = conn.collection('dailyentries');

    const userDoc = { name: 'Demo', email: 'demo@local', password: await bcrypt.hash('password', 10), role: 'admin', createdAt: new Date() };
    await usersCol.updateOne({ email: userDoc.email }, { $set: userDoc }, { upsert: true });
    const user = await usersCol.findOne({ email: userDoc.email });

    const holders = [
      { name: 'Raju', mobileNumber: '9876500001', vehicleNumber: 'KA01AA1111', owner: user._id, createdAt: new Date() },
      { name: 'Suresh', mobileNumber: '9876500002', vehicleNumber: 'KA01BB2222', owner: user._id, createdAt: new Date() }
    ];
    for (const h of holders) {
      await holdersCol.updateOne({ name: h.name }, { $set: h }, { upsert: true });
    }
    const savedHolders = await holdersCol.find({}).toArray();

    const now = new Date();
    for (let i = 0; i < 10; i++) {
      const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const holder = savedHolders[i % savedHolders.length];
      const entry = { accountHolder: holder._id, owner: user._id, date: day, income: { ola: 500 + i * 10, uber: 300 + i * 5 }, expenses: { diesel: 200 + i * 2, platformFees: 30 }, workingHours: 8, kilometersDriven: 120, createdAt: new Date() };
      await entriesCol.insertOne(entry);
    }

    res.json({ ok: true, seeded: true });
  } catch (err) {
    console.error('seedLite error', err);
    res.status(500).json({ error: err.message });
  }
};

module.exports = { seedDemo, seedLite };
