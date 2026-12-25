'use strict';
const test = require('node:test');
const assert = require('node:assert');
const p = require('../parser.js');

test('extracts CNR', () => {
  assert.strictEqual(p.extractCNR('CNR No: DLSW040034332026 listed'), 'DLSW040034332026');
  assert.strictEqual(p.extractCNR('no cnr here'), '');
});

test('extracts case number', () => {
  assert.strictEqual(p.extractCaseNumber('Case No: CC NI Act/725/2026'), 'CC NI Act/725/2026');
  assert.strictEqual(p.extractCaseNumber('CS SCJ/2166/2026 M/s Ps Electricals vs Satyam'), 'CS SCJ/2166/2026');
});

test('extracts Indian day-first dates', () => {
  assert.strictEqual(p.extractNextDate('Next date: 18-01-2027'), '2027-01-18');
  assert.strictEqual(p.extractNextDate('listed on 06/04/2027'), '2027-04-06');
});

test('extracts written dates', () => {
  assert.strictEqual(p.extractNextDate('hearing on 30 Jan 2027'), '2027-01-30');
  assert.strictEqual(p.extractNextDate('fixed for 4 February 2027'), '2027-02-04');
});

test('prefers the date after a next-date cue over earlier dates', () => {
  const msg = 'Last listed 25-08-2026. Next date 18-01-2027 before Family Court.';
  assert.strictEqual(p.extractNextDate(msg), '2027-01-18');
});

test('rejects impossible dates', () => {
  assert.strictEqual(p.extractNextDate('next date 31-02-2027'), '');
});

test('parses a full eCourts-style message', () => {
  const msg = 'Case No: CC NI Act/725/2026, CNR DLNT020103142026, ' +
    'Court: JMFC, North, Rohini Courts. Next date: 06-04-2027 for appearance.';
  const r = p.parseCourtMessage(msg);
  assert.strictEqual(r.cnr, 'DLNT020103142026');
  assert.strictEqual(r.caseNumber, 'CC NI Act/725/2026');
  assert.strictEqual(r.nextDate, '2027-04-06');
  assert.match(r.court, /JMFC/);
});
