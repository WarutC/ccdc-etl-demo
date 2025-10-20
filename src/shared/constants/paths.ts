import { join } from 'path';

// These paths use process.env directly as they're needed at module initialization
// The same values are also available via ConfigService under 'etl.dataDir'
export const DATA_DIR =
  process.env.DATA_DIR || join(process.cwd(), 'data');
export const INPUT_DIR = join(DATA_DIR, 'input');
export const PROCESSED_DIR = join(DATA_DIR, 'processed');
export const FAILED_DIR = join(DATA_DIR, 'failed');
