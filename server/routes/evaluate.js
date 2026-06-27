import express from 'express';
import { evaluateSubmission } from '../engine/hackathon/evaluator.js';
import { saveHackathonResult } from '../storage/local-store.js';
import { DEFAULT_CRITERIA } from '../engine/hackathon/prompts.js';

const router = express.Router();

router.post('/', async (req, res, next) => {
  try {
    const { problemStatement, submissionText, submissionId, criteria } = req.body;

    // Validation
    if (!problemStatement?.trim()) {
      return res.status(400).json({ error: 'Missing required field: problemStatement' });
    }
    if (!submissionText?.trim()) {
      return res.status(400).json({ error: 'Missing required field: submissionText' });
    }

    // Use provided criteria or defaults
    const evalCriteria = criteria?.length ? criteria : DEFAULT_CRITERIA;

    // Validate criteria shape
    for (const c of evalCriteria) {
      if (!c.name || !c.description) {
        return res.status(400).json({
          error: `Each criterion must have "name" and "description". Got: ${JSON.stringify(c)}`,
        });
      }
      c.weight = c.weight || 1;
    }

    const id = submissionId || `sub_${Date.now()}`;

    console.log(`\n📝 Evaluating submission "${id}" against ${evalCriteria.length} criteria...`);
    const startTime = Date.now();

    // Run evaluation
    const result = await evaluateSubmission({
      problemStatement: problemStatement.trim(),
      submissionText: submissionText.trim(),
      submissionId: id,
      criteria: evalCriteria,
    });

    // Save to local storage
    const savedPath = await saveHackathonResult(problemStatement, result);
    console.log(`✅ Evaluation complete in ${Date.now() - startTime}ms. Saved to ${savedPath}`);

    res.json(result);
  } catch (err) {
    console.error('❌ Evaluation failed:', err.message);

    // Return user-friendly errors for common issues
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
