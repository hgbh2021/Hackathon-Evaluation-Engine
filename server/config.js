import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const config = {
  port: parseInt(process.env.PORT || '3001', 10),
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
  geminiModelLite: process.env.GEMINI_MODEL_LITE || 'gemini-3.1-flash-lite',
  geminiMaxRpm: process.env.GEMINI_MAX_RPM ? parseInt(process.env.GEMINI_MAX_RPM, 10) : null,
  evaluationsDir: path.resolve(__dirname, '..', 'evaluations'),
};

export default config;
