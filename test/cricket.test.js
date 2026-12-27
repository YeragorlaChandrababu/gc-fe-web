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
