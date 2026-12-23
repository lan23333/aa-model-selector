import { readFileSync } from 'node:fs';
import { catalog } from './selector.mjs';
import { route, reuseContext } from './route.mjs';

try {
  const event = JSON.parse(readFileSync(0, 'utf8'));
  const options = {
    available: /^(?:(?:collaboration|multi_agent)\.)?(?:spawn_agent|followup_task)$/.test(event?.tool_name) ? catalog() : null,
    eco: process.env.AA_ECO === '1',
    noFable: process.env.AA_NO_FABLE === '1',
  };
  const result = reuseContext(event, options) ?? route(event, options);
  if (result) process.stdout.write(JSON.stringify(result));
} catch {
  // A malformed hook payload must not block a launch or expose a task in logs.
}
