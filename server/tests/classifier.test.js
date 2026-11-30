import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyComplaint, normalizeText } from '../src/services/classifier.js';

test('normalizes case and punctuation', () => {
  assert.equal(normalizeText('  Garbage!  Near Gandhi Chowk '), 'garbage near gandhi chowk');
});

test('classifies garbage sample and extracts location', () => {
  const result = classifyComplaint('Hamare gali mein pichle teen din se kachra nahi utha hai, near Gandhi Chowk.');
  assert.equal(result.category, 'Garbage');
  assert.equal(result.department, 'Sanitation Department');
  assert.equal(result.location, 'Gandhi Chowk');
  assert.deepEqual(result.missingFields, []);
});

test('does not classify a road landmark as damaged roads', () => {
  const result = classifyComplaint('There is no garbage collection near MG Road.');
  assert.equal(result.category, 'Garbage');
  assert.equal(result.location, 'MG Road');
});

test('classifies each issue type correctly when its location includes Road', () => {
  const examples = [
    ['No water supply near MG Road.', 'Water Supply'],
    ['There is garbage piling up near MG Road.', 'Garbage'],
    ['The drain is blocked near MG Road.', 'Blocked Drains'],
    ['The streetlight is broken near MG Road.', 'Streetlights'],
    ['There is a pothole near MG Road.', 'Damaged Roads'],
  ];

  for (const [description, category] of examples) {
    assert.equal(classifyComplaint(description).category, category);
  }
});

test('classifies Kannada complaints and extracts Kannada landmarks', () => {
  const result = classifyComplaint('ಗಾಂಧಿ ಚೌಕ್ ಹತ್ತಿರ ಕಸ ಸಂಗ್ರಹವಾಗುತ್ತಿಲ್ಲ');
  assert.equal(result.category, 'Garbage');
  assert.equal(result.location, 'ಗಾಂಧಿ ಚೌಕ್');
});

test('requires category clarification for unknown text', () => {
  const result = classifyComplaint('There is a public issue');
  assert.equal(result.category, 'Unclear');
  assert.equal(result.department, 'Unassigned');
});

test('does not invent a missing location', () => {
  const result = classifyComplaint('A large pothole is damaging vehicles');
  assert.equal(result.category, 'Damaged Roads');
  assert.equal(result.location, '');
  assert.ok(result.missingFields.includes('location'));
});
