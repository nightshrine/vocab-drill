// 全部の試験を同時に動かす（1 分ほど）: node tests/all.mjs
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
const jobs = ['record.mjs en 20', 'record.mjs zh 40', 'sync.mjs 12 0', 'sync.mjs 12 12', 'listening.mjs 60', 'front.mjs'];
const ends = await Promise.all(jobs.map(j => new Promise(ok => { const [f, ...a] = j.split(' '); spawn(process.execPath, [fileURLToPath(new URL(f, import.meta.url)), ...a], {stdio: 'inherit'}).on('close', ok); })));
process.exit(ends.some(Boolean) ? 1 : 0);
