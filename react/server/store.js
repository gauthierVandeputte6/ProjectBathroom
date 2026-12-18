// Kleine opslag in JSON-bestanden. Schrijven gebeurt via een tijdelijk bestand, zodat een
// lezer nooit een half bestand ziet. Wijzigingen door een ander proces worden opgemerkt.
import fs from 'node:fs';
import path from 'node:path';

export function createStore(dir) {
  const cache = new Map();
  const file = name => path.join(dir, `${name}.json`);
  return {
    read(name, fallback) {
      let stat;
      try {
        stat = fs.statSync(file(name));
      } catch {
        return fallback;
      }
      const stamp = `${stat.mtimeMs}:${stat.size}:${stat.ino}`;
      const hit = cache.get(name);
      if (hit?.stamp === stamp) return hit.value;
      const value = JSON.parse(fs.readFileSync(file(name), 'utf8'));
      cache.set(name, { stamp, value });
      return value;
    },
    write(name, value) {
      fs.mkdirSync(dir, { recursive: true });
      const temp = `${file(name)}.${process.pid}.tmp`;
      fs.writeFileSync(temp, JSON.stringify(value), { mode: 0o600 });
      fs.renameSync(temp, file(name));
      cache.delete(name);
    },
  };
}
