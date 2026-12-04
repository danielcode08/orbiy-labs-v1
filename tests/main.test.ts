import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const {
  isValidEmail,
  validateContactForm,
  getDemoPrefillMessage,
  buildMailtoUrl,
} = require('../main.js');

test('isValidEmail accepts standard emails and rejects invalid ones', () => {
  assert.equal(isValidEmail('daniel@orbitlabs.com'), true);
  assert.equal(isValidEmail('  user.name+tag@school.ac.ug  '), true);
  assert.equal(isValidEmail('invalid-email'), false);
  assert.equal(isValidEmail('user@domain'), false);
  assert.equal(isValidEmail(''), false);
});

test('validateContactForm enforces required name, valid email, and min 10-char message', () => {
  const emptyResult = validateContactForm({ name: '', email: '', message: '' });
  assert.equal(emptyResult.valid, false);
  assert.equal(emptyResult.errors.name, 'Please enter your name.');
  assert.equal(emptyResult.errors.email, 'Please enter your email address.');
  assert.equal(emptyResult.errors.message, 'Please enter a message of at least 10 characters.');

  const shortMessage = validateContactForm({
    name: 'Grace',
    email: 'bad-email',
    message: 'Too short',
  });
  assert.equal(shortMessage.valid, false);
  assert.equal(shortMessage.errors.name, undefined);
  assert.equal(shortMessage.errors.email, 'Please enter a valid email address.');
  assert.equal(shortMessage.errors.message, 'Please enter a message of at least 10 characters.');

  const validResult = validateContactForm({
    name: '  Grace Nabirye ',
    email: ' grace@school.org ',
    message: 'We would like to schedule a demo.',
    honeypot: '',
  });
  assert.equal(validResult.valid, true);
  assert.equal(validResult.isSpam, false);
  assert.deepEqual(validResult.values, {
    name: 'Grace Nabirye',
    email: 'grace@school.org',
    message: 'We would like to schedule a demo.',
  });
});

test('validateContactForm flags non-empty honeypot as spam', () => {
  const spamResult = validateContactForm({
    name: 'Bot',
    email: 'bot@example.com',
    message: 'Hello this is at least ten characters.',
    honeypot: 'http://spam.example.com',
  });
  assert.equal(spamResult.valid, true);
  assert.equal(spamResult.isSpam, true);
});

test('getDemoPrefillMessage prefills only when topic=demo is present', () => {
  assert.equal(getDemoPrefillMessage('?topic=demo'), 'I would like a demo of Orbit Schools.');
  assert.equal(getDemoPrefillMessage('?foo=bar&topic=demo'), 'I would like a demo of Orbit Schools.');
  assert.equal(getDemoPrefillMessage('?topic=other'), '');
  assert.equal(getDemoPrefillMessage(''), '');
});

test('buildMailtoUrl encodes recipient, subject, and body properly', () => {
  const url = buildMailtoUrl({
    name: 'Samuel',
    email: 'samuel@example.com',
    message: 'I would like a demo of Orbit Schools.',
  });
  assert.ok(url.startsWith('mailto:orbitlabs20@gmail.com?subject='));
  assert.ok(url.includes(encodeURIComponent('Orbit Labs inquiry from Samuel')));
  assert.ok(url.includes(encodeURIComponent('I would like a demo of Orbit Schools.')));
});
