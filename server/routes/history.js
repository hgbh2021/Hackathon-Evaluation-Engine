import express from 'express';
import {
  getHistory,
  getResultById,
  getHackathonResults,
  getStartupResultByFile,
  deleteStartupResult,
  deleteHackathonResult,
} from '../storage/local-store.js';

const router = express.Router();

// List all past evaluations
router.get('/', async (req, res, next) => {
  try {
    const history = await getHistory();
    res.json(history);
  } catch (err) {
    next(err);
  }
});

// Get specific startup result by file name
router.get('/startup/:file', async (req, res, next) => {
  try {
    const result = await getStartupResultByFile(req.params.file);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Delete specific startup result
router.delete('/startup/:file', async (req, res, next) => {
  try {
    const result = await deleteStartupResult(req.params.file);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Get hackathon results for a specific problem slug
router.get('/hackathon/:slug', async (req, res, next) => {
  try {
    const results = await getHackathonResults(req.params.slug);
    res.json(results);
  } catch (err) {
    next(err);
  }
});

// Delete hackathon evaluation (or specific submission)
router.delete('/hackathon/:slug', async (req, res, next) => {
  try {
    const result = await deleteHackathonResult(req.params.slug);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.delete('/hackathon/:slug/:submissionId', async (req, res, next) => {
  try {
    const result = await deleteHackathonResult(req.params.slug, req.params.submissionId);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

// Get a single result by ID
router.get('/:id', async (req, res, next) => {
  try {
    const result = await getResultById(req.params.id);
    if (!result) {
      return res.status(404).json({ error: 'Evaluation not found' });
    }
    res.json(result);
  } catch (err) {
    next(err);
  }
});

export default router;
