export function overs(balls) {
  return Math.floor(balls / 6) + '.' + (balls % 6)
}
export const ratio = (n, d) => (d ? (n / d).toFixed(2) : '—')
export const human = (x) =>
  (x || '')
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/^./, (a) => a.toUpperCase())
export const phase = (m) =>
  ['COMPLETED', 'CORRECTED_FINALIZED'].includes(m.status)
    ? 'Results'
    : ['SCHEDULED', 'READY', 'TOSS_COMPLETED'].includes(m.status)
      ? 'Upcoming'
      : 'Live'
export function result(r) {
  if (!r) return ''
  if (r.outcome === 'TIE') return 'Match tied'
  if (!r.winner) return human(r.outcome)
  const unit = human(r.marginUnit).toLowerCase().replace(/s$/, '')
  return (
    r.winner +
    ' won' +
    (r.margin && unit ? ' by ' + r.margin + ' ' + unit + (r.margin === 1 ? '' : 's') : '')
  )
}
export function summary(m, i) {
  if (m.result) return result(m.result)
  if (m.status === 'IN_PROGRESS' && i?.target) {
    const need = i.target - i.runs,
      left = Math.max(0, m.overs * 6 - i.legalBalls)
    if (need <= 0) return 'Target reached'
    if (!i.complete && left)
      return (
        i.battingTeam +
        ' need ' +
        need +
        ' run' +
        (need === 1 ? '' : 's') +
        ' from ' +
        left +
        ' ball' +
        (left === 1 ? '' : 's')
      )
  }
  if (m.status !== 'IN_PROGRESS' && m.status !== 'TOSS_COMPLETED') return human(m.status)
  return m.tossWinner
    ? m.tossWinner + ' won the toss and chose to ' + (m.tossDecision === 'BAT' ? 'bat' : 'field')
    : human(m.status)
}
export const date = (s) =>
  s
    ? new Date(s).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        hour: 'numeric',
        minute: '2-digit',
      })
    : 'To be scheduled'
export function delivery(p) {
  const extra =
    { WIDE: 'wd', NO_BALL: 'nb', BYE: 'b', LEG_BYE: 'lb' }[p.type] ||
    { BYE: 'b', LEG_BYE: 'lb' }[p.runKind] ||
    ''
  return (p.dismissal ? 'W' : '') + (p.runsAdded || (!p.dismissal && !extra) ? p.runsAdded : '') + extra
}

export function highlights(i, limit) {
  const batters = Object.entries(i.batting || {})
  const bowlers = Object.entries(i.bowling || {})
  const count = (key) => i[key] ?? batters.reduce((sum, [, p]) => sum + (p[key] || 0), 0)
  const left = Math.max(0, limit * 6 - i.legalBalls)
  const needed = i.target - i.runs
  return {
    left,
    required: !i.complete && left && needed > 0 ? ratio(needed * 6, left) : null,
    fours: count('fours'),
    sixes: count('sixes'),
    extras: ['wides', 'noBalls', 'byes', 'legByes'].reduce((sum, k) => sum + (i[k] || 0), 0),
    top: batters.sort(([, a], [, b]) => b.runs - a.runs || a.balls - b.balls)[0],
    best: bowlers.sort(([, a], [, b]) => b.wickets - a.wickets || a.runs - b.runs)[0],
  }
}
export function knockoutRounds(fixtures = []) {
  const rounds = new Map()
  for (const fixture of fixtures) {
    const key = fixture.round_number
    if (!rounds.has(key)) rounds.set(key, [])
    rounds.get(key).push(fixture)
  }
  return [...rounds]
    .sort(([a], [b]) => a - b)
    .map(([round, games]) => ({ round, games: games.sort((a, b) => a.slot - b.slot) }))
}
