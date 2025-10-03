import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { json, urlencoded } from 'express';
import { configureEnv } from './config/env';
import { connectToDatabase } from './config/db';
import authRouter from './routes/auth';
import eventsRouter from './routes/events';
import guestsRouter from './routes/guests';
import budgetsRouter from './routes/budgets';
import tasksRouter from './routes/tasks';
import invitationsRouter from './routes/invitations';
import profileRouter from './routes/profile';
import path from 'path';
import mediaRouter from './routes/media';
import rateLimit from 'express-rate-limit';

configureEnv();
if (process.env.NODE_ENV !== 'test') {
  void connectToDatabase();
}

const app = express();
app.set('trust proxy', 1);

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 });
app.use(limiter);

if (process.env.NODE_ENV === 'production') {
  app.use((req, res, next) => {
    if (req.headers['x-forwarded-proto'] !== 'https') {
      return res.redirect('https://' + req.headers.host + req.url);
    }
    next();
  });
}

app.use(cors());
app.use(helmet({
  contentSecurityPolicy: process.env.NODE_ENV === 'production' ? undefined : false,
}));
app.use(morgan('dev'));
app.use(json());
app.use(urlencoded({ extended: true }));

app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/events', eventsRouter);
app.use('/api/guests', guestsRouter);
app.use('/api/budgets', budgetsRouter);
app.use('/api/tasks', tasksRouter);
app.use('/api/invitations', invitationsRouter);
app.use('/api/profile', profileRouter);
app.use('/api/media', mediaRouter);

// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  // eslint-disable-next-line no-console
  console.error(err);
  res.status(500).json({ error: 'Internal Server Error' });
});

export default app; 