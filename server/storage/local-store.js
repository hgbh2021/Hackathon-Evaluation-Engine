import fs from 'fs/promises';
import path from 'path';
import config from '../config.js';

/**
 * Ensure a directory exists, creating it recursively if needed.
 */
async function ensureDir(dirPath) {
  try {
    await fs.mkdir(dirPath, { recursive: true });
  } catch (err) {
    if (err.code !== 'EEXIST') throw err;
  }
}

/**
 * Create a URL-safe slug from text.
 */
function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .substring(0, 50)
    .replace(/-+$/, '');
}

/**
 * Get today's date as YYYY-MM-DD.
 */
function today() {
  return new Date().toISOString().split('T')[0];
}

// --- Hackathon Storage ---

/**
 * Save a hackathon evaluation result.
 */
export async function saveHackathonResult(problemStatement, result) {
  const slug = slugify(problemStatement.substring(0, 60));
  const dirPath = path.join(config.evaluationsDir, 'hackathon', `${today()}_${slug}`);
  await ensureDir(dirPath);

  const filePath = path.join(dirPath, `${result.submissionId}.json`);
  const data = {
    ...result,
    problemStatement,
  };

  await fs.writeFile(filePath, JSON.stringify(data, null, 2), 'utf-8');
  return filePath;
}

/**
 * Get all hackathon results for a problem (by directory slug).
 */
export async function getHackathonResults(problemSlug) {
  const hackathonDir = path.join(config.evaluationsDir, 'hackathon');

  try {
    const dirs = await fs.readdir(hackathonDir);
    const matchingDir = dirs.find((d) => d.includes(problemSlug));
    if (!matchingDir) return [];

    const dirPath = path.join(hackathonDir, matchingDir);
    const files = await fs.readdir(dirPath);
    const results = [];

    for (const file of files) {
      if (!file.endsWith('.json')) continue;
      const content = await fs.readFile(path.join(dirPath, file), 'utf-8');
      results.push(JSON.parse(content));
    }

    return results;
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

// --- Startup Storage ---

/**
 * Save a startup analysis result.
 */
export async function saveStartupResult(result) {
  const dirPath = path.join(config.evaluationsDir, 'startup');
  await ensureDir(dirPath);

  const slug = slugify(result.pitchId || 'pitch');
  const filePath = path.join(dirPath, `${today()}_${slug}.json`);

  await fs.writeFile(filePath, JSON.stringify(result, null, 2), 'utf-8');
  return filePath;
}

// --- History ---

/**
 * List all past evaluations (summaries only).
 */
export async function getHistory() {
  const history = { hackathon: [], startup: [] };

  // Hackathon history
  try {
    const hackathonDir = path.join(config.evaluationsDir, 'hackathon');
    const dirs = await fs.readdir(hackathonDir);

    for (const dir of dirs) {
      const dirPath = path.join(hackathonDir, dir);
      const stat = await fs.stat(dirPath);
      if (!stat.isDirectory()) continue;

      const files = await fs.readdir(dirPath);
      const jsonFiles = files.filter((f) => f.endsWith('.json'));

      let problemStatement = '';
      if (jsonFiles.length > 0) {
        try {
          const content = await fs.readFile(path.join(dirPath, jsonFiles[0]), 'utf-8');
          const firstSub = JSON.parse(content);
          problemStatement = firstSub.problemStatement || '';
        } catch {}
      }

      history.hackathon.push({
        problemSlug: dir,
        date: dir.split('_')[0],
        count: jsonFiles.length,
        problemStatement,
      });
    }
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }

  // Startup history
  try {
    const startupDir = path.join(config.evaluationsDir, 'startup');
    const files = await fs.readdir(startupDir);

    for (const file of files) {
      if (!file.endsWith('.json')) continue;
      try {
        const content = await fs.readFile(path.join(startupDir, file), 'utf-8');
        const data = JSON.parse(content);
        history.startup.push({
          pitchId: data.pitchId,
          date: file.split('_')[0],
          oneLiner: data.verdict?.one_liner || '',
          file,
        });
      } catch {
        // Skip malformed files
      }
    }
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }

  return history;
}

/**
 * Get a single result by ID (searches both hackathon and startup).
 */
export async function getResultById(id) {
  // Search hackathon dirs
  try {
    const hackathonDir = path.join(config.evaluationsDir, 'hackathon');
    const dirs = await fs.readdir(hackathonDir);

    for (const dir of dirs) {
      const filePath = path.join(hackathonDir, dir, `${id}.json`);
      try {
        const content = await fs.readFile(filePath, 'utf-8');
        return { type: 'hackathon', data: JSON.parse(content) };
      } catch {
        continue;
      }
    }
  } catch {
    // No hackathon dir
  }

  // Search startup files
  try {
    const startupDir = path.join(config.evaluationsDir, 'startup');
    const files = await fs.readdir(startupDir);

    for (const file of files) {
      if (file.includes(id)) {
        const content = await fs.readFile(path.join(startupDir, file), 'utf-8');
        return { type: 'startup', data: JSON.parse(content) };
      }
    }
  } catch {
    // No startup dir
  }

  return null;
}

export async function getStartupResultByFile(file) {
  const filePath = path.join(config.evaluationsDir, 'startup', path.basename(file));
  const content = await fs.readFile(filePath, 'utf-8');
  return JSON.parse(content);
}

export async function deleteStartupResult(file) {
  const filePath = path.join(config.evaluationsDir, 'startup', path.basename(file));
  await fs.unlink(filePath);
  return { success: true };
}

export async function deleteHackathonResult(problemSlug, submissionId) {
  const hackathonDir = path.join(config.evaluationsDir, 'hackathon');
  const dirs = await fs.readdir(hackathonDir);
  const matchingDir = dirs.find((d) => d === problemSlug || d.includes(problemSlug));
  if (!matchingDir) throw new Error('Directory not found');

  if (submissionId) {
    const filePath = path.join(hackathonDir, matchingDir, `${submissionId}.json`);
    await fs.unlink(filePath);
  } else {
    await fs.rm(path.join(hackathonDir, matchingDir), { recursive: true, force: true });
  }
  return { success: true };
}
