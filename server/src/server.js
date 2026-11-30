import express from 'express';
import cors from 'cors';
import routes from './routes/complaints.js';
import { waitForDatabase } from './config/database.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use('/api', routes);
app.use((req, res) => res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'API route not found.' } }));
app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ success: false, error: { code: 'SERVER_ERROR', message: 'An unexpected error occurred.' } });
});

const port = Number(process.env.PORT || 3000);
try {
  await waitForDatabase();
  app.listen(port, '0.0.0.0', () => console.log(`VAANI API listening on port ${port}`));
} catch (error) {
  console.error('Database unavailable:', error.message);
  process.exit(1);
}
