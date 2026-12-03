import express from 'express';
import { pinoHttp } from 'pino-http';

import apiRoutes from './routes/index.js';
import { logger } from './utils/logger.js';

import { errorHandler } from './middlewares/error.middleware.js';
import { notFoundHandler } from './middlewares/not-found.middleware.js';
import { apiLimiter } from './middlewares/rate-limit.middleware.js';

const app = express();

// Parse incoming JSON requests
app.use(express.json());

// Log incoming HTTP requests
app.use(pinoHttp({ logger }));

// API routes
app.use('/api/v1', apiLimiter, apiRoutes);

// Handling unknown routes
app.use(notFoundHandler);

// Centralized error handling
app.use(errorHandler);

export default app;
