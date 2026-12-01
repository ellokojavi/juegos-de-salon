import test from 'node:test';
import assert from 'node:assert/strict';
import { leadingEmoji } from './chip-emoji.js';

test('a chip keeps its leading emoji', () => {
  assert.equal(leadingEmoji('🏆 La Copa'), '🏆');
  assert.equal(leadingEmoji(' 🪢 El Ahorcado'), '🪢');
  assert.equal(leadingEmoji('⚓ Batalla Naval'), '⚓');
});

test('a chip with no emoji keeps its text', () => {
  assert.equal(leadingEmoji('La Copa'), '');
  assert.equal(leadingEmoji(''), '');
});
