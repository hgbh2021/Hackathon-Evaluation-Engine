import express from 'express';
import { analyzePitch } from '../engine/startup/analyzer.js';
import { saveStartupResult } from '../storage/local-store.js';

const router = express.Router();

router.post('/', async (req, res, next) => {
  try {
    const { pitchText, pitchId } = req.body;

    if (!pitchText?.trim()) {
      return res.status(400).json({
        error: 'Missing required field: pitchText',
      });
    }

    const id = pitchId || `pitch_${Date.now()}`;

    console.log(`\n🚀 Analyzing startup pitch "${id}" through 5 frameworks...`);
    const startTime = Date.now();

    // Run analysis
    const result = await analyzePitch({
      pitchText: pitchText.trim(),
      pitchId: id,
    });

    // Save to local storage
    const savedPath = await saveStartupResult(result);
    console.log(`✅ Analysis complete in ${Date.now() - startTime}ms. Saved to ${savedPath}`);

    res.json(result);
  } catch (err) {
    console.error('❌ Analysis failed:', err.message);

    if (err.message.includes('API_KEY') || err.message.includes('PERMISSION_DENIED')) {
      return res.status(401).json({
        error: 'API key error',
        message: err.message,
      });
    }
    if (err.message.includes('RESOURCE_EXHAUSTED') || err.message.includes('429')) {
      return res.status(429).json({
        error: 'Rate limited',
        message: 'Too many requests. Please wait a moment and try again.',
      });
    }

    next(err);
  }
});

export default router;
