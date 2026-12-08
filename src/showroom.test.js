import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getStoreOpenStatus,
  filterCreations,
  validateAppointmentForm,
  validateNewsletterEmail,
} from './showroom.js';
import { JEWELRY_CREATIONS } from './creations.js';

test('getStoreOpenStatus respects Monday-Saturday 11am-8pm IST', () => {
  const monOpen = new Date('2026-12-07T07:00:00Z');
  const openStatus = getStoreOpenStatus(monOpen);
  assert.equal(openStatus.istDayName, 'Monday');
  assert.equal(openStatus.isOpen, true);
  assert.equal(openStatus.statusLabel, 'Open Now');

  const monClosed = new Date('2026-12-07T14:45:00Z');
  const closedStatus = getStoreOpenStatus(monClosed);
  assert.equal(closedStatus.isOpen, false);
  assert.equal(closedStatus.statusLabel, 'Closed');
});

test('getStoreOpenStatus respects Sunday 12pm-5pm IST', () => {
  const sunMorning = new Date('2026-12-06T06:00:00Z');
  const sunMorningStatus = getStoreOpenStatus(sunMorning);
  assert.equal(sunMorningStatus.istDayName, 'Sunday');
  assert.equal(sunMorningStatus.isOpen, false);
  assert.match(sunMorningStatus.scheduleSummary, /12:00 PM IST/);

  const sunAfternoon = new Date('2026-12-06T08:30:00Z');
  assert.equal(getStoreOpenStatus(sunAfternoon).isOpen, true);

  const sunEvening = new Date('2026-12-06T11:45:00Z');
  assert.equal(getStoreOpenStatus(sunEvening).isOpen, false);
});

test('filterCreations filters by category and search term accurately', () => {
  assert.equal(filterCreations(JEWELRY_CREATIONS, 'All').length, 8);
  assert.equal(filterCreations(JEWELRY_CREATIONS, 'Gold Jewellery').length, 4);
  assert.equal(filterCreations(JEWELRY_CREATIONS, 'Silver Jewellery').length, 1);
  assert.equal(filterCreations(JEWELRY_CREATIONS, 'Gifting Items').length, 1);
  assert.equal(filterCreations(JEWELRY_CREATIONS, 'Custom Items').length, 2);
  const polkiMatches = filterCreations(JEWELRY_CREATIONS, 'All', 'Meenakari');
  assert.ok(polkiMatches.length >= 2);
  const hindiSilverMatches = filterCreations(JEWELRY_CREATIONS, 'All', 'चाँदी');
  assert.ok(hindiSilverMatches.length >= 2);
});

test('validateAppointmentForm catches empty fields and accepts valid data', () => {
  const invalid = validateAppointmentForm({
    fullName: '',
    phone: '123',
    preferredDate: '',
    preferredSlot: '',
    interest: 'Bridal Sets',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.fullName);
  assert.ok(invalid.errors.phone);
  assert.ok(invalid.errors.preferredDate);

  const valid = validateAppointmentForm({
    fullName: 'Rajshree Rathore',
    phone: '+91 94142 48298',
    preferredDate: '2026-12-12',
    preferredSlot: '2:00 PM – 4:00 PM',
    interest: 'Thakurani Emerald Aad',
  });
  assert.equal(valid.valid, true);
});

test('validateNewsletterEmail validates standard emails', () => {
  assert.equal(validateNewsletterEmail('patron@jaipur.in'), true);
  assert.equal(validateNewsletterEmail('invalid-email'), false);
});

import {
  computeCharDelayMs,
  segmentCharacters,
  tokenizeBilingualText,
} from './bilingualFlip.js';

test('segmentCharacters keeps Devanagari matras and conjuncts intact as single Akshara slots', () => {
  assert.deepEqual(segmentCharacters('लक्ष्मी', true), ['ल', 'क्ष्मी']);
  assert.deepEqual(segmentCharacters('आभूषण', true), ['आ', 'भू', 'ष', 'ण']);
  assert.deepEqual(segmentCharacters('भण्डार', true), ['भ', 'ण्डा', 'र']);
  assert.deepEqual(segmentCharacters('Laxmi', false), ['L', 'a', 'x', 'm', 'i']);
});

test('tokenizeBilingualText assigns monotonic indices across words without counting spaces', () => {
  const hiTokens = tokenizeBilingualText('लक्ष्मी भण्डार', true);
  assert.equal(hiTokens.tokens.length, 3);
  assert.equal(hiTokens.totalChars, 5);
  assert.equal(computeCharDelayMs(0, 22), 0);
  const d1 = computeCharDelayMs(1, 22);
  const d2 = computeCharDelayMs(2, 22);
  assert.ok(d1 >= 30 && d1 <= 45);
  assert.equal(d2, d1 * 2);
});
