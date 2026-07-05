import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initDb } from './db';

import authRoutes from './routes/auth.routes';
import clientsRoutes from './routes/clients.routes';
import servicesRoutes from './routes/services.routes';
import invoicesRoutes from './routes/invoices.routes';
import repertoireRoutes from './routes/repertoire.routes';
import shippingRecordsRoutes from './routes/shipping-records.routes';
import usersRoutes from './routes/users.routes';
import settingsRoutes from './routes/settings.routes';
import reportsRoutes from './routes/reports.routes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware

app.use(cors({
  origin: 'http://localhost:5173',
  credentials: true
}));
app.use(express.json());

// Routes mapping
app.use('/api/auth', authRoutes);
app.use('/api/clients', clientsRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/invoices', invoicesRoutes);
app.use('/api/repertoire', repertoireRoutes);
app.use('/api/shipping-records', shippingRecordsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/reports', reportsRoutes);

// Base route
app.get('/', (req, res) => {
  res.json({ message: 'Excel Clearance Express API' });
});

// Start server after DB initialization
async function startServer() {
  try {
    await initDb();
    app.listen(PORT, () => {
      console.log(`Server is running on port ${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

startServer();
