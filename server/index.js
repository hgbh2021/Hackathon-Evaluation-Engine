import express from 'express';
import cors from 'cors';
import config from './config.js';
import evaluateRouter from './routes/evaluate.js';
import analyzeRouter from './routes/analyze.js';
import historyRouter from './routes/history.js';

const app = express();

app.use(cors());
app.use(express.json({ limit: '1mb' }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    ok: true,
    model: config.geminiModel,
    hasApiKey: !!config.geminiApiKey && config.geminiApiKey !== 'your_api_key_here',
  });
});

// Routes
app.use('/api/evaluate', evaluateRouter);
app.use('/api/analyze', analyzeRouter);
app.use('/api/history', historyRouter);

// Error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: err.message,
  });
});

app.listen(config.port, () => {
  console.log(`\n🚀 HackEval server running on http://localhost:${config.port}`);
  console.log(`   Model: ${config.geminiModel}`);
  const hasRealKey = !!config.geminiApiKey && config.geminiApiKey !== 'your_api_key_here';
  console.log(`   API Key: ${hasRealKey ? '✓ configured' : '✗ missing or placeholder (set GEMINI_API_KEY in .env)'}\n`);
});
