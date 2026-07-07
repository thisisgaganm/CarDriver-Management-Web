const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const dotenv = require('dotenv');
const path = require('path');
const { MongoMemoryServer } = require('mongodb-memory-server');

dotenv.config();
process.env.JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 200 }));

app.use(express.static(path.join(__dirname, '../public')));

app.get('/', (_req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.get('/index.html', (_req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

const authRoutes = require('./routes/authRoutes');
const accountHolderRoutes = require('./routes/accountHolderRoutes');
const dailyEntryRoutes = require('./routes/dailyEntryRoutes');
const reportRoutes = require('./routes/reportRoutes');
const devRoutes = require('./routes/devRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const exportRoutes = require('./routes/exportRoutes');

app.use('/api/auth', authRoutes);
app.use('/api/account-holders', accountHolderRoutes);
app.use('/api/daily-entries', dailyEntryRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/dev', devRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/export', exportRoutes);

app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(err.status || 500).json({ message: err.message || 'Something went wrong' });
});

const connectDatabase = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/cab-driver-account-manager-pro');
    console.log('MongoDB connected');
  } catch (error) {
    console.warn('Primary MongoDB connection failed, starting temporary in-memory MongoDB server...');
    const mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    console.log('MongoDB connected using temporary in-memory server');
  }
};

connectDatabase().then(() => {
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}).catch((error) => {
  console.error('Database setup failed:', error);
  process.exit(1);
});
