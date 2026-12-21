import { readFileSync } from 'node:fs';
import { catalog } from './selector.mjs';
import { route } from './route.mjs';

try {
  const event = JSON.parse(readFileSync(0, 'utf8'));
  const result = route(event, {
    available: event?.tool_name?.endsWith('spawn_agent') ? catalog() : null,
    eco: process.env.AA_ECO === '1',
    noFable: process.env.AA_NO_FABLE === '1',
  });
  if (result) process.stdout.write(JSON.stringify(result));
} catch {
  // A malformed hook payload must not block a launch or expose a task in logs.
}
