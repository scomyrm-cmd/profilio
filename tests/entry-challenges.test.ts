import {test} from 'node:test';
import assert from 'node:assert/strict';
import {entryChallenges, chooseEntryChallenge, matchesEntryPhrase} from '../lib/entry-challenges';

test('all twelve entry experiences are reachable without repeating the last visit', () => {
  assert.equal(new Set(entryChallenges.map(challenge => challenge.id)).size, 12);
  const reached = entryChallenges.map((_, index) => chooseEntryChallenge(null, () => (index + .1) / entryChallenges.length).id);
  assert.deepEqual(reached, entryChallenges.map(challenge => challenge.id));
  for (const previous of entryChallenges) {
    for (const sample of [0, .25, .5, .99, 1]) assert.notEqual(chooseEntryChallenge(previous.id, () => sample).id, previous.id);
  }
});

test('the phrase challenge tolerates case, whitespace, and punctuation', () => {
  for (const value of ['islam is the goat', ' Islam  IS THE goat! ', 'ISLAM\nIS\tTHE GOAT.']) assert.equal(matchesEntryPhrase(value), true);
  for (const value of ['', 'islam', 'islam is a goat', 'someone else']) assert.equal(matchesEntryPhrase(value), false);
});
