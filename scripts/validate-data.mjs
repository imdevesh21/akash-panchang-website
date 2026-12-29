import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const readJson = (name) => JSON.parse(fs.readFileSync(path.join(DATA_DIR, name), 'utf8'));

let errors = 0;
const assert = (cond, msg) => {
  if (!cond) {
    console.error('FAIL:', msg);
    errors++;
  } else {
    console.log('OK:', msg);
  }
};

// 1. cities.json
const cities = readJson('cities.json');
assert(Array.isArray(cities) && cities.length >= 10, `cities.json has ${cities.length} cities`);
assert(
  cities.every((c) => Array.isArray(c) && typeof c[0] === 'string' && typeof c[1] === 'number' && typeof c[2] === 'number'),
  'All cities have [name, lat, lon, ...]'
);
assert(!cities.some((c) => /sydney|सिडनी/i.test(c[0])), 'No Sydney entry in cities.json (F17)');

// 2. mantras.json
const mantras = readJson('mantras.json');
assert(Array.isArray(mantras) && mantras.length >= 20, `mantras.json has ${mantras.length} mantras`);
assert(
  mantras.every((m) => ['rv', 'yv', 'av'].includes(m.v) && Array.isArray(m.ref) && m.name && m.text && m.bhav),
  'All mantras have valid v, ref, name, text, bhav'
);

// 3. skydata.json
const skydata = readJson('skydata.json');
assert(Array.isArray(skydata.stars) && skydata.stars.length > 500, `skydata.json has ${skydata.stars.length} stars`);
assert(Array.isArray(skydata.lines) && skydata.lines.length > 50, `skydata.json has ${skydata.lines.length} constellation lines`);

if (errors > 0) {
  console.error(`\nData validation failed with ${errors} error(s).`);
  process.exit(1);
}
console.log('\nAll data JSON validations passed.');
