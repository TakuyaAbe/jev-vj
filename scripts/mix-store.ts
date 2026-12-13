import { constants } from 'node:fs';
import { open, rename, unlink } from 'node:fs/promises';
import type { IncomingMessage } from 'node:http';
import { join } from 'node:path';
import type { Plugin } from 'vite';
import { parseMixFile } from '../src/macvj/mix-file';

const limit = 1024 * 1024;

function sameLocalOrigin(req: IncomingMessage, https: boolean) {
  const { remoteAddress, localPort } = req.socket;
  const { host, origin } = req.headers;
  if (!['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(remoteAddress ?? '')) return false;
  return ['127.0.0.1', 'localhost', '[::1]'].some(name => {
    const expected = new URL(`${https ? 'https' : 'http'}://${name}:${localPort}`);
    return host === expected.host && origin === expected.origin;
  });
}

async function readMixes(file: string) {
  const handle = await open(file, constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const stat = await handle.stat();
    if (!stat.isFile() || stat.size > limit) throw new Error('Invalid mixes.json');
    const text = await handle.readFile('utf8');
    parseMixFile(text);
    return text;
  } finally {
    await handle.close();
  }
}

async function saveMixes(file: string, temp: string, previous: string, text: string) {
  // The Mac app uses the same exclusive temporary file. Check for external
  // edits while holding it, immediately before replacing the document.
  const handle = await open(temp, 'wx', 0o600);
  let replaced = false;
  try {
    try {
      await handle.writeFile(text);
    } finally {
      await handle.close();
    }
    if (await readMixes(file) !== previous) return false;
    await rename(temp, file);
    replaced = true;
    return true;
  } finally {
    if (!replaced) await unlink(temp);
  }
}

export function mixStore(): Plugin {
  let file: string, temp: string;
  return {
    name: 'macvj-mix-store',
    apply: 'serve',
    configureServer(server) {
      file = join(server.config.root, 'mixes.json');
      temp = join(server.config.root, '.mixes.json.tmp');
      server.middlewares.use(async (req, res, next) => {
        if (req.url !== '/api/macvj/mixes') return next();
        res.setHeader('Cache-Control', 'no-store');
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        const fail = (status: number, message: string) => {
          res.statusCode = status;
          res.end(message);
        };
        if (req.method !== 'POST') return fail(405, 'Use POST.');
        if (!sameLocalOrigin(req, !!server.config.server.https)) return fail(403, 'Open MacVJ on localhost.');
        if (req.headers['content-type']?.split(';')[0]?.trim() !== 'application/json') {
          return fail(415, 'Send JSON.');
        }
        let body: { action?: unknown; previous?: unknown; text?: unknown };
        try {
          // Two documents plus JSON string escaping.
          let size = 0;
          const chunks: Buffer[] = [];
          for await (const chunk of req) {
            size += chunk.length;
            if (size > limit * 5) return fail(413, 'Mix request is too large.');
            chunks.push(chunk);
          }
          body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        } catch {
          return fail(400, 'Invalid mix request.');
        }
        let result: string;
        try {
          if (body?.action === 'load') {
            result = await readMixes(file);
          } else if (body?.action === 'save' && typeof body.previous === 'string' && typeof body.text === 'string') {
            if (Buffer.byteLength(body.text) > limit) return fail(413, 'mixes.json exceeds 1 MiB.');
            try { parseMixFile(body.text); } catch { return fail(400, 'Invalid mix data.'); }
            if (!await saveMixes(file, temp, body.previous, body.text)) {
              return fail(409, 'mixes.json changed. Reload before saving.');
            }
            result = body.text;
          } else {
            return fail(400, 'Invalid mix request.');
          }
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code === 'EEXIST') return fail(409, 'Mix save in progress. Try again.');
          return fail(500, 'Check mixes.json and repository permissions.');
        }
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(result);
      });
    },
    // The editor updates the library itself. A reload would interrupt Program.
    handleHotUpdate({ file: changed }) {
      if (changed === file || changed === temp) return [];
    },
  };
}
