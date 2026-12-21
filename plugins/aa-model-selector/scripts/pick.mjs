import { catalog, recommendations, picks } from './selector.mjs';

const [host, ...args] = process.argv.slice(2);
const noFable = host === 'claude' && args.includes('--no-fable');
const eco = args.includes('--eco') || process.env.AA_ECO === '1';
const keys = args.filter(key => key !== '--eco' && !(noFable && key === '--no-fable'));
if (!['claude', 'codex'].includes(host) || keys.length > 1) {
  console.error('Usage: node scripts/pick.mjs claude|codex [task] [--eco] [--no-fable]\nTasks: ' + Object.keys(picks).join(', '));
  process.exitCode = 2;
} else {
  try {
    const available = host === 'codex' ? catalog() : null;
    console.log(recommendations(host, { available, noFable, eco }, keys.length ? keys : undefined));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
