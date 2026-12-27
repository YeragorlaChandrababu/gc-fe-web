import React from 'react'
import { Trophy } from 'lucide-react'
import { date, human, highlights, knockoutRounds, overs, result, delivery } from './cricket'

export function MatchInfo({ match: m }) {
  const rules = [
    m.sixOut && 'Six is out',
    m.oneTip && 'One-tip catch',
    m.lastBatter && 'Last batter stands',
    m.consecutiveOvers && 'Consecutive overs allowed',
    m.maxBowlerOvers > 0 && 'Bowler limit · ' + m.maxBowlerOvers + ' ov',
    m.retireAt > 0 && 'Retire at ' + m.retireAt,
    ...[
      ['wideRun', 'Wide'],
      ['noBallRun', 'No-ball'],
    ].map(([key, label]) => typeof m[key] === 'boolean' && label + ' +' + Number(m[key])),
    typeof m.freeHitEnabled === 'boolean' && 'Free hit ' + (m.freeHitEnabled ? 'on' : 'off'),
  ].filter(Boolean)
  if (!rules.length && !m.tossWinner) return null
  return (
    <details className="matchinfo panel">
      <summary>Match information &amp; rules</summary>
      {m.tossWinner && (
        <p>
          {m.tossWinner} won the toss
          {m.tossDecision ? ' and chose to ' + (m.tossDecision === 'BAT' ? 'bat' : 'field') : ''}.
        </p>
      )}
      <div className="rules">
        {rules.map((r) => (
          <span key={r}>{r}</span>
        ))}
      </div>
    </details>
  )
}

export function Overview({ innings: i, match, part, show }) {
  const { left, required, fours, sixes, top, best } = highlights(i, match.overs)
  const recent = (part?.overs || []).flatMap((o) => o.plays || []).slice(-6)
  const player = (name) =>
    show ? (
      <button className="player" onClick={() => show(name)}>
        {name}
      </button>
    ) : (
      name
    )
  return (
    <section className="overview" aria-label="Innings summary">
      <div className="row">
        <strong>
          Innings {i.number} · {i.runs}/{i.wickets}
        </strong>
        <span>{i.complete ? 'Complete' : overs(left) + ' ov left'}</span>
      </div>
      <progress aria-label="Balls bowled" max={match.overs * 6} value={i.legalBalls} />
      <div className="rules">
        {i.target > 0 && <span>Target {i.target}</span>}
        {required && <span>Required RR {required}</span>}
        <span>{fours} fours</span>
        <span>{sixes} sixes</span>
        <span>{4 * fours + 6 * sixes} boundary runs</span>
      </div>
      {top && (
        <div>
          Top scorer · {player(top[0])}{' '}
          <b>
            {top[1].runs} ({top[1].balls})
          </b>
        </div>
      )}
      {best && (
        <div>
          Best bowling · {player(best[0])}{' '}
          <b>
            {best[1].wickets}/{best[1].runs} ({overs(best[1].balls)} ov)
          </b>
        </div>
      )}
      {recent.length > 0 && (
        <div className="balls">
          Recent{' '}
          {recent.map((p, n) => (
            <span
              key={n}
              title={String(p.ball)}
              className={p.dismissal ? 'out' : p.boundary ? 'boundary' : ''}
            >
              {delivery(p)}
            </span>
          ))}
        </div>
      )}
    </section>
  )
}

export function Bracket({ fixtures }) {
  const rounds = knockoutRounds(fixtures)
  if (!rounds.length) return <p>Knockout fixtures haven’t been published yet.</p>
  return (
    <div className="bracket" aria-label="Knockout bracket">
      {rounds.map(({ round, games }) => (
        <section key={round}>
          <h3>Round {round}</h3>
          <div>
            {games.map((f) => {
              const Tag = f.public_match_id ? 'a' : 'div'
              return (
                <Tag
                  key={f.id}
                  className="pair"
                  href={f.public_match_id ? '#match/' + f.public_match_id : undefined}
                >
                  <small>{f.scheduled_start ? date(f.scheduled_start) : 'Fixture ' + f.slot}</small>
                  {['home', 'away'].map((side) => (
                    <div
                      key={side}
                      className={'row ' + (f.winner_side === side.toUpperCase() ? 'winner' : '')}
                    >
                      {f[side]}
                      {f.winner_side === side.toUpperCase() && <Trophy size={16} />}
                    </div>
                  ))}
                  <small>
                    {f.outcome
                      ? result({ ...f, marginUnit: f.margin_unit })
                      : human(f.match_status) || 'No public scorecard'}
                  </small>
                </Tag>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
