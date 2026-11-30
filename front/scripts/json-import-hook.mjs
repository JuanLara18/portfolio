// Lets Node scripts import modules from src/ that import JSON without an import attribute
// (react-scripts cannot parse `with { type: 'json' }`, Node 22 requires it).
// Used as: node --import ./scripts/json-import-hook.mjs scripts/<script>.mjs
import { register } from 'node:module';

register(
  'data:text/javascript,' +
    encodeURIComponent(`
      export async function load(url, context, nextLoad) {
        if (url.endsWith('.json')) {
          return nextLoad(url, { ...context, importAttributes: { type: 'json' } });
        }
        return nextLoad(url, context);
      }
    `),
  import.meta.url,
);
