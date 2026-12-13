// "Report a problem" for invited testers (owner approval, 13 December 2026; audit P0 item 4 and P1 item 20).
//
// A report is one short line in the server's own log (on Render: Dashboard → Logs, search "[tester-feedback]").
// There is no database, no email and no paid service. A report holds only what the form asks for: which game,
// which device, what the tester did, what happened and, optionally, whether they would play again, plus the
// server build and a browser family name. It never holds an IP address, a full browser string, a name, a room code,
// a player key or a picture. Free text is cleaned and anything that looks like an email address, a phone number,
// a social handle, a room code or a connection key is replaced with [removed] before it is written.
import { createHash, randomBytes } from 'node:crypto';
import { FEEDBACK_TEXT_MAX, feedbackDeviceIds, feedbackGameIds, playAgainIds } from './public/feedback-options.js';
import { requestBudget } from './room-http.js';

export const FEEDBACK_PATH = '/api/feedback';
/** A full report is well under 2 KB even with every character escaped; anything bigger is refused (413). */
export const FEEDBACK_BODY_LIMIT = '4kb';
export const FEEDBACK_WINDOW_MS = 10 * 60 * 1000;
export const FEEDBACK_PER_WINDOW = 5;
/** The default when the server cannot tell senders apart (no TRUST_PROXY): one budget shared by every tester. */
export const FEEDBACK_SHARED_PER_WINDOW = 30;
/** At most this many senders are remembered at once, so the counter can never grow without limit. */
export const FEEDBACK_SENDER_LIMIT = 2000;
export const LOG_PREFIX = '[tester-feedback] ';
const REMOVED = '[removed]';
const FIELDS = ['game', 'device', 'didWhat', 'whatHappened', 'playAgain'];

// Emails first (they can hold digits), then handles, then long keys, then runs of digits.
const scrubbers = [
  // name@example.com, including the forms people type around them.
  /[^\s@<>()[\]"',;:]+@[^\s@<>()[\]"',;:]+\.[a-z]{2,}/giu,
  // @handle on a social network (a lone "@" or "me @ home" is left alone).
  /(?<![\p{L}\p{N}_])@[\p{L}\p{N}_.]{2,}/gu,
  // A long run of letters and digits: a player's connection key is 36 hex characters.
  /(?<![\p{L}\p{N}_-])(?=[\p{L}\p{N}_-]*\p{N})[\p{L}\p{N}_-]{20,}(?![\p{L}\p{N}_-])/gu,
  // Six or more digits, with or without spaces, dots, dashes or brackets between them: every room code
  // (six digits, server.js) and every phone number.
  /\+?\d(?:[\s().-]*\d){5,}/gu,
];

/** Replaces anything that looks like contact details, a room code or a key with [removed]. */
export function scrubText(text) {
  let clean = String(text);
  for (const pattern of scrubbers) clean = clean.replace(pattern, REMOVED);
  return clean;
}

/**
 * One of the two short answers, ready to log: normalised, control and invisible characters removed, kept on one
 * line, scrubbed and cut to FEEDBACK_TEXT_MAX characters. Returns undefined for anything that is not text.
 */
export function cleanText(value) {
  if (value === undefined || value === null) return '';
  if (typeof value !== 'string') return undefined;
  // NFKC turns full-width and other look-alike digits into plain ones, so the scrubbing still finds them.
  const flat = value.normalize('NFKC')
    .replace(/[\r\n\t\v\f\u0085\u2028\u2029]+/gu, ' ')
    .replace(/[\p{Cc}\p{Cf}\p{Co}\p{Cn}]/gu, '')
    .replace(/\s+/gu, ' ');
  return Array.from(scrubText(flat)).slice(0, FEEDBACK_TEXT_MAX).join('').trim();
}

/**
 * Checks a report from the form. Known fields only (anything else is dropped); fixed choices must be one of the
 * listed values. Returns {report} or {error} with a message the form can show.
 */
export function readFeedback(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return { error: 'Send the report from the Report a problem form.' };
  const picked = Object.fromEntries(FIELDS.filter(name => Object.hasOwn(body, name)).map(name => [name, body[name]]));
  if (!feedbackGameIds.includes(picked.game)) return { error: 'Choose which game it was.' };
  if (!feedbackDeviceIds.includes(picked.device)) return { error: 'Choose which device you were using.' };
  const didWhat = cleanText(picked.didWhat);
  const whatHappened = cleanText(picked.whatHappened);
  if (didWhat === undefined || whatHappened === undefined) return { error: 'Type your answers as words.' };
  if (!didWhat) return { error: 'Tell us what you were doing.' };
  if (!whatHappened) return { error: 'Tell us what happened.' };
  const playAgain = picked.playAgain === undefined || picked.playAgain === null || picked.playAgain === '' ? null : picked.playAgain;
  if (playAgain !== null && !playAgainIds.includes(playAgain)) return { error: 'Choose yes, maybe or no for playing again, or leave it blank.' };
  return { report: { game: picked.game, device: picked.device, didWhat, whatHappened, playAgain } };
}

const deviceFamilies = [
  [/\bJambaloopTV\b/, 'Jambaloop TV app'],
  [/\bAFT[A-Z0-9]{1,8}\b|AmazonWebAppPlatform|\bSilk\//, 'Fire TV'],
  [/Android TV|Google ?TV|SMART-TV|SmartTV|\bTizen\b|Web0S|\bwebOS\b|BRAVIA|HbbTV|\bCrKey\b|AppleTV|\bRoku\b|VIDAA/i, 'Smart TV'],
  [/\biPad\b/, 'iPad'],
  [/\biPhone\b|\biPod\b/, 'iPhone'],
  [/\bAndroid\b.*\bMobile\b/, 'Android phone'],
  [/\bAndroid\b/, 'Android tablet'],
  [/\bCrOS\b/, 'Chromebook'],
  [/\bWindows\b/, 'Windows'],
  [/\bMacintosh\b|\bMac OS X\b/, 'Mac'],
  [/\bLinux\b/, 'Linux'],
];
const browserFamilies = [
  [/\bEdg(?:e|A|iOS)?\//, 'Edge'],
  [/\bSamsungBrowser\//, 'Samsung Internet'],
  [/\bSilk\//, 'Silk'],
  [/\b(?:OPR|Opera)\//, 'Opera'],
  [/\b(?:Firefox|FxiOS)\//, 'Firefox'],
  [/\b(?:CriOS|Chrome|Chromium|HeadlessChrome)\//, 'Chrome'],
  [/\bSafari\//, 'Safari'],
];

/** A short family name from a fixed list ("Android phone · Chrome"), never any part of the browser's own text. */
export function uaFamily(userAgent) {
  const agent = typeof userAgent === 'string' ? userAgent.slice(0, 512) : '';
  const device = deviceFamilies.find(([pattern]) => pattern.test(agent))?.[1] ?? 'Unknown device';
  const browser = browserFamilies.find(([pattern]) => pattern.test(agent))?.[1] ?? 'Other browser';
  return device + ' · ' + browser;
}

/** The single log line for a checked report. */
export function feedbackLogLine(report, { build = '', userAgent = '', now = Date.now() } = {}) {
  return LOG_PREFIX + JSON.stringify({
    at: new Date(now).toISOString(),
    game: report.game,
    device: report.device,
    didWhat: report.didWhat,
    whatHappened: report.whatHappened,
    playAgain: report.playAgain,
    build: String(build).slice(0, 40),
    browser: uaFamily(userAgent),
  });
}

/** A rate-limit counter that remembers at most `senders` senders for `windowMs`. */
export function feedbackBudget({ limit = FEEDBACK_PER_WINDOW, windowMs = FEEDBACK_WINDOW_MS, senders = FEEDBACK_SENDER_LIMIT } = {}) {
  return requestBudget(limit, windowMs, senders);
}

/**
 * The POST /api/feedback handler. The rate limit is per sender; the sender's address is only ever held as a salted
 * hash in memory for the limit's window and is never logged.
 */
export function createFeedbackHandler({ build = '', log = console.log, budget = feedbackBudget(), now = Date.now } = {}) {
  const salt = randomBytes(16);
  const sender = address => createHash('sha256').update(salt).update(String(address ?? '')).digest('base64url').slice(0, 22);
  return (req, res) => {
    res.set('Cache-Control', 'no-store');
    const retry = budget.retryIn(sender(req.ip));
    if (retry) {
      return res.set('Retry-After', String(retry)).status(429)
        .json({ error: 'You have sent a few reports in a short time. Please wait a few minutes, then try again.' });
    }
    if (!req.is('application/json')) return res.status(400).json({ error: 'Send the report from the Report a problem form.' });
    const { report, error } = readFeedback(req.body);
    if (error) return res.status(400).json({ error });
    log(feedbackLogLine(report, { build, userAgent: req.get('user-agent'), now: now() }));
    res.status(200).json({ message: 'Thank you. Your report has been sent.' });
  };
}
