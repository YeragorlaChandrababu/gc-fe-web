const games = [
  [
    'Indiranagar XI',
    'Koramangala Kings',
    'Chinnaswamy Ground',
    '168/5 (20.0)',
    '142/4 (17.2)',
    'IN_PROGRESS',
  ],
  ['HSR Hawks', 'Whitefield CC', 'HSR Layout Ground', '86/2 (9.4)', null, 'IN_PROGRESS'],
  ['Jayanagar Stars', 'Cubbon Strikers', 'National College Ground', '115/3 (14.0)', null, 'IN_PROGRESS'],
  ['Green Park', 'City Rangers', 'Central Oval', null, null, 'SCHEDULED'],
  ['Ravi Team', 'Suri Team', 'Ramachandrapura Ground', '49/0 (2.0)', '35/0 (2.0)', 'COMPLETED'],
]
export const matches = games.map(([home, away, venue, homeScore, awayScore, status], index) => ({
  id: 'sample-' + index,
  home,
  away,
  venue,
  homeScore,
  awayScore,
  status,
  overs: index === 4 ? 2 : 20,
  format: index === 4 ? 'SHORT_PITCH' : 'T20',
  revision: 1,
  scheduledStart: new Date(Date.now() + [-100, -48, -70, 1440, -1440][index] * 60000).toISOString(),
  publicPlayerNames: true,
  tossWinner: homeScore ? home : null,
  tossDecision: 'BAT',
  result: index === 4 ? { winner: home, margin: 14, marginUnit: 'RUNS' } : null,
}))
const tournament = {
  id: 'cup',
  name: 'Bengaluru Weekend Cup',
  season: '2026',
  status: 'IN_PROGRESS',
  competition_type: 'GROUP_KNOCKOUT',
  overs: 20,
  format: 'T20',
}
const fixtures = matches.slice(0, 4).map((m, k) => ({
  ...m,
  public_match_id: m.id,
  round_number: 1,
  slot: k + 1,
  scheduled_start: m.scheduledStart,
  match_status: m.status,
}))
export function example(path) {
  const [route, query] = path.split('?')
  if (route === 'tournaments') return [tournament]
  if (route === 'tournaments/cup')
    return {
      tournament,
      fixtures,
      fixtureCount: fixtures.length,
      bracket: fixtures.slice(0, 2).map((f) => ({ ...f, phase: 'KNOCKOUT' })),
    }
  if (route === 'matches') {
    const status = new URLSearchParams(query).get('status')
    return matches.filter((m) =>
      status === 'LIVE'
        ? m.status === 'IN_PROGRESS'
        : status === 'UPCOMING'
          ? m.status === 'SCHEDULED'
          : m.status === 'COMPLETED',
    )
  }
  const match = matches.find((m) => route === 'matches/' + m.id + '/scorecard')
  if (!match) return null
  const innings = [match.homeScore, match.awayScore].flatMap((score, index) => {
    if (!score) return []
    const [runs, wickets, o, b] = score.match(/\d+/g).map(Number)
    const i = {
      number: index + 1,
      battingTeam: index ? match.away : match.home,
      runs,
      wickets,
      legalBalls: o * 6 + b,
      complete: o === match.overs,
      target: index ? parseInt(match.homeScore) + 1 : null,
      wides: 0,
      byes: 0,
      noBalls: 0,
      legByes: 0,
      batting: {},
      bowling: {},
    }
    if (index === 1 && match.id === 'sample-0') {
      const names = [
        'Rahul Nair (C)',
        'Aman Shah',
        'Vikram Rao',
        'Aditya Kumar',
        'Dev Singh',
        'Kiran Das',
      ]
      const figures = [
        [45, 31, 6, 1, 'CAUGHT'],
        [26, 20, 3, 0, 'BOWLED'],
        [18, 15, 1, 1, 'RUN_OUT'],
        [33, 22, 4, 1],
        [6, 9, 0, 0, 'CAUGHT'],
        [10, 7, 1, 0],
      ]
      names.forEach((n, k) => {
        const [runs, balls, fours, sixes, dismissal] = figures[k]
        i.batting[n] = { runs, balls, fours, sixes, dismissal }
      })
      Object.assign(i, {
        wides: 4,
        striker: names[3],
        nonStriker: names[5],
        bowling: {
          'Arjun Patel': { balls: 20, runs: 24, wickets: 2 },
          'Manoj R': { balls: 24, runs: 33, wickets: 1 },
          'Harish V': { balls: 24, runs: 32, wickets: 0 },
          'Sid Jain': { balls: 24, runs: 36, wickets: 0 },
          'Rohan B': { balls: 12, runs: 17, wickets: 0 },
        },
      })
    }
    return [i]
  })
  const breakdown =
    match.id === 'sample-0'
      ? [
          {
            number: 2,
            overs: [
              {
                number: 18,
                total: '142/4',
                bowler: 'Arjun Patel',
                runs: 5,
                plays: [
                  { ball: '17.1', striker: 'Kiran Das', bowler: 'Arjun Patel', runsAdded: 1 },
                  {
                    ball: '17.2',
                    striker: 'Aditya Kumar',
                    bowler: 'Arjun Patel',
                    runsAdded: 4,
                    boundary: true,
                  },
                ],
              },
            ],
          },
        ]
      : []
  return { match, innings, breakdown }
}
