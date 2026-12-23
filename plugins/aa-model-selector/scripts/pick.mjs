import { catalog, recommendations, picks, dispatch } from './selector.mjs';

const [host, ...args] = process.argv.slice(2);
const noFable = host === 'claude' && (args.includes('--no-fable') || process.env.AA_NO_FABLE === '1');
const eco = args.includes('--eco') || process.env.AA_ECO === '1';
const flags = args.filter(key => key !== '--eco' && !(noFable && key === '--no-fable'));
const plan = flags.includes('--dispatch');
const keys = flags.filter(key => key !== '--dispatch');
let confirmed;
if (plan && keys.length === 4 && keys[1] === '--confirmed' && keys.slice(2).every(x => x && !x.startsWith('-'))) {
  confirmed = { model: keys[2], effort: keys[3] };
  keys.length = 1;
}
if (!['claude', 'codex'].includes(host) || keys.length > 1 || (plan && keys.length !== 1)) {
  console.error('Usage: node scripts/pick.mjs claude|codex [task] [--dispatch [--confirmed MODEL EFFORT]] [--eco] [--no-fable]\nTasks: ' + Object.keys(picks).join(', '));
  process.exitCode = 2;
} else {
  try {
    const available = host === 'codex' ? catalog() : null;
    const options = { available, noFable, eco };
    if (plan) {
      const result = dispatch(host, keys[0], options, confirmed);
      console.log(JSON.stringify(result));
      if (result.action === 'local') process.exitCode = 3;
    } else {
      console.log(recommendations(host, options, keys.length ? keys : undefined));
    }
  } catch (error) {
    console.error(error.message);
    process.exitCode = 2;
  }
}
