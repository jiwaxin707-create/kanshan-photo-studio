import { renderEntrances } from '../render-entrances.mjs';
import { fileURLToPath } from 'node:url';
await renderEntrances(fileURLToPath(new URL('../public/', import.meta.url)));
