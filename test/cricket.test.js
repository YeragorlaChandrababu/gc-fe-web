import test from 'node:test'
import assert from 'node:assert/strict'
import { overs, ratio, delivery, result, summary, phase } from '../src/cricket.js'
import { example } from '../src/demo.js'
test('legal balls use cricket notation', () => {
  assert.equal(overs(104), '17.2')
  assert.equal(overs(6), '1.0')
  assert.equal(ratio(0, 0), '—')
})
test('chase uses legal balls and the actual target', () => {
  const data = example('matches/sample-0/scorecard?full=true')
  assert.equal(summary(data.match, data.innings.at(-1)), 'Koramangala Kings need 27 runs from 16 balls')
  assert.equal(phase({ status: 'INNINGS_BREAK' }), 'Live')
  assert.equal(phase({ status: 'TOSS_COMPLETED' }), 'Upcoming')
})
test('ties, singular wickets and completed results', () => {
  assert.equal(result({ outcome: 'TIE' }), 'Match tied')
  assert.equal(result({ winner: 'Blues', margin: 1, marginUnit: 'WICKETS' }), 'Blues won by 1 wicket')
  assert.equal(summary(example('matches?status=RESULTS')[0]), 'Ravi Team won by 14 runs')
})
test('short pitch zero-run wides, wickets and dots stay distinct', () => {
  assert.equal(delivery({ type: 'WIDE', runsAdded: 0 }), 'wd')
  assert.equal(delivery({ type: 'LEGAL', runsAdded: 0 }), '0')
  assert.equal(delivery({ dismissal: 'BOWLED', runsAdded: 0 }), 'W')
})

import { highlights, knockoutRounds } from '../src/cricket.js'
test('summary uses legal balls and reports public figures', () => {
  const innings = example('matches/sample-0/scorecard').innings[1]
  const h = highlights(innings, 20)
  assert.equal(h.left, 16)
  assert.equal(h.required, '10.13')
  assert.equal(h.top[1].runs, 45)
  assert.equal(h.extras, 4)
  assert.equal(highlights({ ...innings, complete: true }, 20).required, null)
  assert.equal(highlights({ ...innings, legalBalls: 120 }, 20).required, null)
})
test('knockout rounds order fixtures and preserve unpublished matches', () => {
  const games = [
    { slot: 1, round_number: 2 },
    { slot: 2, round_number: 1 },
    { slot: 1, round_number: 1, public_match_id: 'example' },
  ]
  const rounds = knockoutRounds(games)
  assert.deepEqual(
    rounds.map((r) => r.round),
    [1, 2],
  )
  assert.equal(rounds[0].games[0].public_match_id, 'example')
  assert.equal(rounds[1].games[0].public_match_id, undefined)
})
