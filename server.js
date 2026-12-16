'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { URL } = require('node:url');

const PORT = Number.parseInt(process.env.PORT, 10) || 8080;
const HOST = '0.0.0.0';
const ROOT_DIR = path.resolve(__dirname);
const ROOT_WITH_SEP = ROOT_DIR.endsWith(path.sep) ? ROOT_DIR : ROOT_DIR + path.sep;
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(ROOT_DIR, 'data'));
const DATA_WITH_SEP = DATA_DIR.endsWith(path.sep) ? DATA_DIR : DATA_DIR + path.sep;
const BOOKINGS_FILE = path.join(DATA_DIR, 'bookings.json');
const CONFIG_FILE = path.join(DATA_DIR, 'config.json');
const MAX_BODY_BYTES = 1048576;

const VALID_STATUSES = new Set(['pending', 'in_progress', 'completed', 'cancelled']);

const BLOCKED_FILENAMES = new Set([
  'server.js',
  'package.json',
  'package-lock.json',
  'render.yaml',
  'readme.md'
]);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.csv': 'text/csv; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8'
};

function ensureDataFiles() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(BOOKINGS_FILE)) {
    fs.writeFileSync(BOOKINGS_FILE, '[]', 'utf8');
  }
  if (!fs.existsSync(CONFIG_FILE)) {
    const defaultConfig = {
      adminPin: '4365',
      shopName: 'Shri Shyam Refrigeration Losal',
      whatsappNumber: '919610004365'
    };
    fs.writeFileSync(CONFIG_FILE, JSON.stringify(defaultConfig, null, 2), 'utf8');
  }
}

function readConfig() {
  ensureDataFiles();
  try {
    const raw = fs.readFileSync(CONFIG_FILE, 'utf8');
    if (raw && raw.trim()) {
      return JSON.parse(raw);
    }
  } catch {
    // Fallback to defaults if config.json is unreadable
  }
  return {
    adminPin: '4365',
    shopName: 'Shri Shyam Refrigeration Losal',
    whatsappNumber: '919610004365'
  };
}

function getExpectedAdminPin(config) {
  if (process.env.ADMIN_PIN && String(process.env.ADMIN_PIN).trim()) {
    return String(process.env.ADMIN_PIN).trim();
  }
  if (config && config.adminPin !== undefined && config.adminPin !== null) {
    return String(config.adminPin);
  }
  return '4365';
}

function sanitizeLocationUrl(rawUrl) {
  if (rawUrl === null || rawUrl === undefined) return '';
  const u = String(rawUrl).trim();
  if (!u || u.length > 300) return '';
  if (!/^https:\/\/[^\s<>"'`]+$/.test(u)) return '';
  try {
    const parsed = new URL(u);
    if (parsed.protocol !== 'https:' || !parsed.hostname) return '';
    return u;
  } catch {
    return '';
  }
}

function normalizeBooking(item) {
  const src = item && typeof item === 'object' ? item : {};
  const idVal = src.id && String(src.id).trim() ? String(src.id) : String(src.refId || '');
  const refVal = src.refId && String(src.refId).trim() ? String(src.refId) : idVal;
  return {
    id: idVal,
    refId: refVal,
    status: src.status !== undefined && src.status !== null ? String(src.status) : 'pending',
    name: src.name !== undefined && src.name !== null ? String(src.name) : '',
    phone: src.phone !== undefined && src.phone !== null ? String(src.phone) : '',
    appliance: src.appliance !== undefined && src.appliance !== null ? String(src.appliance) : '',
    area: src.area !== undefined && src.area !== null ? String(src.area) : '',
    locationUrl: sanitizeLocationUrl(src.locationUrl),
    slot: src.slot !== undefined && src.slot !== null ? String(src.slot) : '',
    issue: src.issue !== undefined && src.issue !== null ? String(src.issue) : '',
    lang: src.lang && String(src.lang).trim() ? String(src.lang) : 'en',
    notes: src.notes !== undefined && src.notes !== null ? String(src.notes) : '',
    createdAt: src.createdAt !== undefined && src.createdAt !== null ? String(src.createdAt) : '',
    updatedAt: src.updatedAt !== undefined && src.updatedAt !== null ? String(src.updatedAt) : ''
  };
}

function readBookings() {
  ensureDataFiles();
  const raw = fs.readFileSync(BOOKINGS_FILE, 'utf8');
  if (!raw || !raw.trim()) return [];
  const parsed = JSON.parse(raw);
  if (!Array.isArray(parsed)) return [];
  return parsed.filter(Boolean).map(normalizeBooking);
}

function saveBookings(bookings) {
  ensureDataFiles();
  const list = Array.isArray(bookings) ? bookings.map(normalizeBooking) : [];
  const json = JSON.stringify(list, null, 2);
  const tmpFile = BOOKINGS_FILE + '.tmp';
  fs.writeFileSync(tmpFile, json, 'utf8');
  fs.renameSync(tmpFile, BOOKINGS_FILE);
}

function normalizeIndianPhone(rawPhone) {
  if (rawPhone === null || rawPhone === undefined) return '';
  let digits = String(rawPhone).replace(/\D/g, '');
  if (digits.length > 10 && digits.startsWith('0091')) {
    digits = digits.slice(4);
  } else if (digits.length > 10 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length > 10 && digits.startsWith('0')) {
    digits = digits.replace(/^0+/, '');
  }
  return digits;
}

function newBookingRefId(existingBookings) {
  const used = new Set();
  for (const b of existingBookings) {
    if (b.id) used.add(String(b.id).toUpperCase());
    if (b.refId) used.add(String(b.refId).toUpperCase());
  }
  for (let i = 0; i < 500; i++) {
    const num = Math.floor(1000 + Math.random() * 9000);
    const candidate = `SSR-${num}`;
    if (!used.has(candidate)) return candidate;
  }
  return 'SSR-' + Date.now().toString(36).toUpperCase().slice(-6);
}

function getBookingCounts(bookings) {
  const counts = {
    total: 0,
    pending: 0,
    in_progress: 0,
    completed: 0,
    cancelled: 0
  };
  for (const b of bookings) {
    counts.total++;
    if (Object.prototype.hasOwnProperty.call(counts, b.status)) {
      counts[b.status]++;
    }
  }
  return counts;
}

function sortBookingsNewestFirst(bookings) {
  return bookings
    .map((booking, index) => {
      const ms = Date.parse(booking.createdAt);
      return {
        ts: Number.isNaN(ms) ? 0 : ms,
        index,
        booking
      };
    })
    .sort((a, b) => (b.ts !== a.ts ? b.ts - a.ts : b.index - a.index))
    .map((entry) => entry.booking);
}

function escapeCsvField(value) {
  const s = value === null || value === undefined ? '' : String(value);
  if (/[",\r\n]/.test(s)) {
    return '"' + s.replace(/"/g, '""') + '"';
  }
  return s;
}

function bookingsToCsv(bookings) {
  const lines = [
    'Ref ID,Status,Name,Phone,Appliance,Area,Location URL,Preferred Slot,Issue,Language,Notes,Created At,Updated At'
  ];
  for (const b of bookings) {
    lines.push(
      [
        escapeCsvField(b.refId),
        escapeCsvField(b.status),
        escapeCsvField(b.name),
        escapeCsvField(b.phone),
        escapeCsvField(b.appliance),
        escapeCsvField(b.area),
        escapeCsvField(b.locationUrl),
        escapeCsvField(b.slot),
        escapeCsvField(b.issue),
        escapeCsvField(b.lang),
        escapeCsvField(b.notes),
        escapeCsvField(b.createdAt),
        escapeCsvField(b.updatedAt)
      ].join(',')
    );
  }
  return lines.join('\r\n') + '\r\n';
}

function sendResponse(res, statusCode, contentType, body, extraHeaders = {}, headOnly = false) {
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(body || '', 'utf8');
  const headers = {
    'Content-Length': buf.length,
    'X-Content-Type-Options': 'nosniff',
    ...extraHeaders
  };
  if (contentType) {
    headers['Content-Type'] = contentType;
  }
  res.writeHead(statusCode, headers);
  if (headOnly) {
    res.end();
  } else {
    res.end(buf);
  }
}

function sendJson(res, statusCode, payload, headOnly = false) {
  const json = JSON.stringify(payload, null, 2);
  sendResponse(
    res,
    statusCode,
    'application/json; charset=utf-8',
    json,
    { 'Cache-Control': 'no-store' },
    headOnly
  );
}

function isAdminAuthorized(req, config) {
  const provided = req.headers['x-admin-pin'];
  if (provided === undefined || provided === null) return false;
  const expected = getExpectedAdminPin(config);
  return Boolean(expected) && String(provided) === expected;
}

function isBlockedStaticPath(relPath) {
  if (!relPath) return true;
  const normalized = relPath.replace(/\\/g, '/');
  if (normalized.includes('..')) return true;

  const segments = normalized.replace(/^\/+/, '').split('/').filter(Boolean);
  for (const seg of segments) {
    if (seg.startsWith('.')) return true;
  }
  if (segments.length >= 1 && segments[0].toLowerCase() === 'data') {
    return true;
  }
  if (normalized.toLowerCase().endsWith('.ps1')) {
    return true;
  }
  if (segments.length === 1 && BLOCKED_FILENAMES.has(segments[0].toLowerCase())) {
    return true;
  }
  return false;
}

function readRequestBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let totalBytes = 0;

    req.on('data', (chunk) => {
      totalBytes += chunk.length;
      if (totalBytes > MAX_BODY_BYTES) {
        const err = new Error('Payload Too Large');
        err.statusCode = 413;
        req.destroy();
        reject(err);
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      resolve(Buffer.concat(chunks).toString('utf8'));
    });

    req.on('error', (err) => {
      reject(err);
    });
  });
}

async function parseJsonBody(req) {
  const raw = await readRequestBody(req);
  if (!raw || !raw.trim()) {
    throw new Error('Empty body');
  }
  return JSON.parse(raw);
}

async function handleApiRequest(req, res, pathname, searchParams) {
  const method = (req.method || 'GET').toUpperCase();
  const cleanPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  const headOnly = method === 'HEAD';

  if (method === 'OPTIONS') {
    sendResponse(
      res,
      204,
      '',
      '',
      {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PATCH, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, X-Admin-Pin',
        'Cache-Control': 'no-store'
      },
      true
    );
    return;
  }

  // GET /api/health
  if (cleanPath === '/api/health') {
    if (method !== 'GET' && method !== 'HEAD') {
      sendJson(res, 405, { ok: false, error: 'Method not allowed' });
      return;
    }
    sendJson(res, 200, { ok: true, service: 'shri-shyam-backend' }, headOnly);
    return;
  }

  // POST /api/admin/login
  if (cleanPath === '/api/admin/login') {
    if (method !== 'POST') {
      sendJson(res, 405, { ok: false, error: 'Method not allowed' });
      return;
    }
    let bodyObj;
    try {
      bodyObj = await parseJsonBody(req);
    } catch (err) {
      if (err && err.statusCode === 413) {
        sendJson(res, 413, { ok: false, error: 'Payload too large.' });
        return;
      }
      sendJson(res, 400, { ok: false, error: 'Invalid JSON request body.' });
      return;
    }

    const cfg = readConfig();
    const expectedPin = getExpectedAdminPin(cfg);
    const pin = bodyObj && bodyObj.pin !== undefined && bodyObj.pin !== null ? String(bodyObj.pin) : '';
    if (expectedPin && pin === expectedPin) {
      sendJson(res, 200, { ok: true });
    } else {
      sendJson(res, 401, { ok: false, error: 'Invalid PIN' });
    }
    return;
  }

  // GET /api/bookings/export.csv (Protected)
  if (cleanPath === '/api/bookings/export.csv') {
    if (method !== 'GET' && method !== 'HEAD') {
      sendJson(res, 405, { ok: false, error: 'Method not allowed' });
      return;
    }
    const cfg = readConfig();
    if (!isAdminAuthorized(req, cfg)) {
      sendJson(res, 401, { ok: false, error: 'Unauthorized' });
      return;
    }
    const sorted = sortBookingsNewestFirst(readBookings());
    const csvText = bookingsToCsv(sorted);
    sendResponse(
      res,
      200,
      'text/csv; charset=utf-8',
      csvText,
      {
        'Content-Disposition': 'attachment; filename="bookings-export.csv"',
        'Cache-Control': 'no-store'
      },
      headOnly
    );
    return;
  }

  // /api/bookings (GET protected, POST public)
  if (cleanPath === '/api/bookings') {
    if (method === 'POST') {
      let bodyObj;
      try {
        bodyObj = await parseJsonBody(req);
      } catch (err) {
        if (err && err.statusCode === 413) {
          sendJson(res, 413, { ok: false, error: 'Payload too large.' });
          return;
        }
        sendJson(res, 400, { ok: false, error: 'Invalid JSON request body.' });
        return;
      }

      const name = bodyObj && bodyObj.name !== undefined && bodyObj.name !== null ? String(bodyObj.name).trim() : '';
      const phoneDigits = normalizeIndianPhone(bodyObj ? bodyObj.phone : '');
      const appliance = bodyObj && bodyObj.appliance !== undefined && bodyObj.appliance !== null ? String(bodyObj.appliance).trim() : '';
      const area = bodyObj && bodyObj.area !== undefined && bodyObj.area !== null ? String(bodyObj.area).trim() : '';
      const locationUrl = sanitizeLocationUrl(bodyObj ? bodyObj.locationUrl : '');
      const slot = bodyObj && bodyObj.slot !== undefined && bodyObj.slot !== null ? String(bodyObj.slot).trim() : '';
      const issue = bodyObj && bodyObj.issue !== undefined && bodyObj.issue !== null ? String(bodyObj.issue).trim() : '';
      const lang = bodyObj && bodyObj.lang && String(bodyObj.lang).trim() ? String(bodyObj.lang).trim().toLowerCase() : 'en';

      if (name.length < 2) {
        sendJson(res, 400, { ok: false, error: 'Please enter a valid customer name (at least 2 characters).' });
        return;
      }
      if (!/^[6-9]\d{9}$/.test(phoneDigits)) {
        sendJson(res, 400, { ok: false, error: 'Please enter a valid 10-digit Indian mobile number.' });
        return;
      }
      if (!appliance) {
        sendJson(res, 400, { ok: false, error: 'Please select an appliance or service category.' });
        return;
      }
      if (area.length < 3) {
        sendJson(res, 400, { ok: false, error: 'Please enter your area or street address (at least 3 characters).' });
        return;
      }

      const allBookings = readBookings();
      const refId = newBookingRefId(allBookings);
      const now = new Date().toISOString();

      const booking = {
        id: refId,
        refId,
        status: 'pending',
        name,
        phone: phoneDigits,
        appliance,
        area,
        locationUrl,
        slot,
        issue,
        lang,
        notes: '',
        createdAt: now,
        updatedAt: now
      };

      allBookings.push(booking);
      saveBookings(allBookings);

      sendJson(res, 201, { ok: true, booking });
      return;
    }

    if (method === 'GET' || method === 'HEAD') {
      const cfg = readConfig();
      if (!isAdminAuthorized(req, cfg)) {
        sendJson(res, 401, { ok: false, error: 'Unauthorized' });
        return;
      }

      const allBookings = readBookings();
      const counts = getBookingCounts(allBookings);
      const sorted = sortBookingsNewestFirst(allBookings);

      const statusFilter = (searchParams.get('status') || '').trim().toLowerCase();
      let filtered = sorted;
      if (statusFilter && statusFilter !== 'all') {
        if (!VALID_STATUSES.has(statusFilter)) {
          sendJson(res, 400, { ok: false, error: 'Invalid status filter.' });
          return;
        }
        filtered = sorted.filter((b) => String(b.status).toLowerCase() === statusFilter);
      }

      sendJson(res, 200, { ok: true, bookings: filtered, counts }, headOnly);
      return;
    }

    sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    return;
  }

  // PATCH or DELETE /api/bookings/:id (Protected)
  const idMatch = cleanPath.match(/^\/api\/bookings\/([^/]+)$/);
  if (idMatch) {
    const targetId = idMatch[1].trim();
    if (method !== 'PATCH' && method !== 'DELETE') {
      sendJson(res, 405, { ok: false, error: 'Method not allowed' });
      return;
    }

    const cfg = readConfig();
    if (!isAdminAuthorized(req, cfg)) {
      sendJson(res, 401, { ok: false, error: 'Unauthorized' });
      return;
    }

    const allBookings = readBookings();
    const matchIndex = allBookings.findIndex(
      (b) =>
        String(b.id).toLowerCase() === targetId.toLowerCase() ||
        String(b.refId).toLowerCase() === targetId.toLowerCase()
    );

    if (matchIndex < 0) {
      sendJson(res, 404, { ok: false, error: 'Booking not found' });
      return;
    }

    if (method === 'DELETE') {
      allBookings.splice(matchIndex, 1);
      saveBookings(allBookings);
      sendJson(res, 200, { ok: true });
      return;
    }

    // PATCH
    let bodyObj;
    try {
      bodyObj = await parseJsonBody(req);
    } catch (err) {
      if (err && err.statusCode === 413) {
        sendJson(res, 413, { ok: false, error: 'Payload too large.' });
        return;
      }
      sendJson(res, 400, { ok: false, error: 'Invalid JSON request body.' });
      return;
    }

    const booking = normalizeBooking(allBookings[matchIndex]);

    if (Object.prototype.hasOwnProperty.call(bodyObj, 'status')) {
      const newStatus = String(bodyObj.status || '').trim().toLowerCase();
      if (!VALID_STATUSES.has(newStatus)) {
        sendJson(res, 400, {
          ok: false,
          error: 'Invalid status. Must be pending, in_progress, completed, or cancelled.'
        });
        return;
      }
      booking.status = newStatus;
    }

    if (Object.prototype.hasOwnProperty.call(bodyObj, 'notes')) {
      booking.notes = bodyObj.notes === null || bodyObj.notes === undefined ? '' : String(bodyObj.notes);
    }

    booking.updatedAt = new Date().toISOString();
    allBookings[matchIndex] = booking;
    saveBookings(allBookings);

    sendJson(res, 200, { ok: true, booking });
    return;
  }

  sendJson(res, 404, { ok: false, error: 'Endpoint not found' });
}

function handleStaticRequest(req, res, pathname) {
  const method = (req.method || 'GET').toUpperCase();
  if (method !== 'GET' && method !== 'HEAD') {
    sendJson(res, 405, { ok: false, error: 'Method not allowed' });
    return;
  }

  const headOnly = method === 'HEAD';
  const relPath = pathname === '/' ? '/index.html' : pathname;

  if (isBlockedStaticPath(relPath)) {
    sendResponse(res, 403, 'text/plain; charset=utf-8', '403 Forbidden', {}, headOnly);
    return;
  }

  const safeRel = relPath.replace(/^[/\\]+/, '');
  const fullPath = path.resolve(ROOT_DIR, safeRel);

  const isInsideRoot =
    process.platform === 'win32'
      ? fullPath.toLowerCase().startsWith(ROOT_WITH_SEP.toLowerCase())
      : fullPath.startsWith(ROOT_WITH_SEP);

  if (!isInsideRoot) {
    sendResponse(res, 403, 'text/plain; charset=utf-8', '403 Forbidden', {}, headOnly);
    return;
  }

  const cmp = (a, b) => (process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b);
  const startsWithCmp = (a, b) =>
    process.platform === 'win32' ? a.toLowerCase().startsWith(b.toLowerCase()) : a.startsWith(b);

  if (
    cmp(fullPath, DATA_DIR) ||
    startsWithCmp(fullPath, DATA_WITH_SEP) ||
    fullPath.toLowerCase().endsWith('.ps1')
  ) {
    sendResponse(res, 403, 'text/plain; charset=utf-8', '403 Forbidden', {}, headOnly);
    return;
  }

  const relativePart = fullPath.slice(ROOT_WITH_SEP.length);
  const relParts = relativePart.split(/[/\\]+/).filter(Boolean);
  if (relParts.some((part) => part.startsWith('.'))) {
    sendResponse(res, 403, 'text/plain; charset=utf-8', '403 Forbidden', {}, headOnly);
    return;
  }
  if (relParts.length === 1 && BLOCKED_FILENAMES.has(relParts[0].toLowerCase())) {
    sendResponse(res, 403, 'text/plain; charset=utf-8', '403 Forbidden', {}, headOnly);
    return;
  }

  let stat;
  try {
    stat = fs.statSync(fullPath);
  } catch {
    sendResponse(res, 404, 'text/plain; charset=utf-8', '404 Not Found', {}, headOnly);
    return;
  }

  if (!stat.isFile()) {
    sendResponse(res, 404, 'text/plain; charset=utf-8', '404 Not Found', {}, headOnly);
    return;
  }

  const ext = path.extname(fullPath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';
  const body = fs.readFileSync(fullPath);
  sendResponse(res, 200, contentType, body, { 'Cache-Control': 'no-cache' }, headOnly);
}

ensureDataFiles();

const server = http.createServer(async (req, res) => {
  try {
    const reqUrl = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
    let pathname;
    try {
      pathname = decodeURIComponent(reqUrl.pathname);
    } catch {
      sendResponse(res, 400, 'text/plain; charset=utf-8', '400 Bad Request');
      return;
    }

    if (pathname === '/api' || pathname.startsWith('/api/')) {
      await handleApiRequest(req, res, pathname, reqUrl.searchParams);
    } else {
      handleStaticRequest(req, res, pathname);
    }
  } catch {
    if (!res.headersSent) {
      sendJson(res, 500, { ok: false, error: 'Internal server error' });
    } else {
      res.end();
    }
  }
});

server.listen(PORT, HOST, () => {
  console.log(`Serving '${ROOT_DIR}' at http://${HOST}:${PORT}/ (DATA_DIR='${DATA_DIR}')`);
});
