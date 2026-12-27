import React, { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Sun,
  Moon,
  Bookmark,
  ChevronRight,
  ChevronLeft,
  MapPin,
  CalendarDays,
  Trophy,
  Radio,
  Search,
  ArrowLeft,
  Share2,
  Check,
  Activity,
  ChevronDown,
  X,
  CalendarClock,
} from 'lucide-react'
import '@fontsource-variable/manrope'
import './style.css'
import { Overview, MatchInfo, Bracket } from './PublicDetails'
import { highlights } from './cricket'
import { demo, useFeed } from './feed'
import { date, summary, human, phase, overs, ratio, result, delivery } from './cricket'

const key = demo ? 'sample-saved' : 'gc-saved'
function load(k, fallback) {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? fallback
  } catch {
    return fallback
  }
}
function save(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v))
  } catch {}
}
function Status({ feed, empty = 'Nothing here yet.' }) {
  if (feed.missing) return <div className="blank">This page is no longer public.</div>
  if (feed.error)
    return (
      <div className="warning" role="status">
        {feed.data ? 'Updates paused · Last received data' : 'Unable to reach the cricket server.'}{' '}
        <button onClick={feed.retry}>Retry</button>
        {import.meta.env.DEV && !feed.data && <a href="?demo=1">Explore demo</a>}
      </div>
    )
  if (!feed.data)
    return (
      <div className="blank" role="status">
        Loading…
      </div>
    )
  if (Array.isArray(feed.data) && !feed.data.length) return <div className="blank">{empty}</div>
}
function crest(name) {
  const colors = ['purple', 'orange', 'pink', 'blue', 'teal', 'red']
  return (
    <span className={'crest ' + colors[Array.from(name).reduce((n, v) => n + v.charCodeAt(0), 0) % 6]}>
      {name
        .split(/\s+/)
        .map((x) => x[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()}
    </span>
  )
}
function Side({ name, score }) {
  const [total, b] = score?.split(' (') || []
  return (
    <div className="side">
      {crest(name)}
      <span>{name}</span>
      <strong>
        {total}
        {b && <small> ({b}</small>}
      </strong>
    </div>
  )
}
function Tag({ match }) {
  const kind = phase(match)
  return (
    <span className={'tag ' + kind}>
      {kind === 'Live' && <i />}
      {kind === 'Results'
        ? 'Final'
        : kind === 'Upcoming'
          ? date(match.scheduledStart)
          : match.status === 'IN_PROGRESS'
            ? 'Live'
            : human(match.status)}
    </span>
  )
}
function MatchCard({ m, selected }) {
  return (
    <a
      className={'match panel ' + (selected ? 'selected' : '')}
      href={'#match/' + m.id}
      aria-current={selected ? 'true' : undefined}
    >
      <div className="row">
        <Tag match={m} />
        <small>
          {m.format.replace('_', ' ')} · {m.overs} ov
        </small>
      </div>
      <Side name={m.home} score={m.homeScore} />
      <Side name={m.away} score={m.awayScore} />
      <div className="row sub">
        <span>{phase(m) === 'Live' ? summary(m) : m.result ? result(m.result) : m.venue}</span>
        <ChevronRight size={16} />
      </div>
    </a>
  )
}
function Stats({ innings: i, show, match, part }) {
  return (
    <>
      <Overview innings={i} show={show} match={match} part={part} />
      {show && Object.keys(i.batting || {}).length > 0 && (
        <p className="notice">Select a player for match and career stats.</p>
      )}
      {['batting', 'bowling'].map((type) => {
        const bat = type === 'batting',
          rows = Object.entries(i[type] || {})
        if (!rows.length) return null
        return (
          <div className="tablewrap" key={type}>
            <table>
              <thead>
                <tr>
                  {(bat
                    ? ['Batter', 'R', 'B', '4s', '6s', 'SR']
                    : ['Bowler', 'O', 'R', 'W', 'WD', 'Econ']
                  ).map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(([name, p]) => (
                  <tr key={name}>
                    <td>
                      {show ? (
                        <button className="player" onClick={() => show(name)}>
                          {name}
                        </button>
                      ) : (
                        name
                      )}
                      {i.striker === name && !i.complete ? ' *' : ''}
                      {bat && <small>{p.dismissal ? human(p.dismissal) : 'Not out'}</small>}
                    </td>
                    {(bat
                      ? [p.runs, p.balls, p.fours, p.sixes, ratio(p.runs * 100, p.balls)]
                      : [overs(p.balls), p.runs, p.wickets, p.wides, ratio(p.runs * 6, p.balls)]
                    ).map((v, index) => (
                      <td key={index}>{v ?? 0}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      })}
      <div className="row extras">
        <b>Extras {highlights(i, match.overs).extras}</b>
        <span>
          {i.wides} wd · {i.noBalls} nb · {i.byes} b · {i.legByes} lb
        </span>
      </div>
      <div className="row extras">
        <b>Total</b>
        <b>
          {i.runs}/{i.wickets} ({overs(i.legalBalls)} ov)
        </b>
      </div>
    </>
  )
}
function Report({ tab, part }) {
  if (!part?.[tab]?.length) return <div className="blank">No {tab} recorded for this innings.</div>
  if (tab === 'overs')
    return [...part.overs].reverse().map((o) => (
      <details key={o.number}>
        <summary>
          <div className="row">
            <b>
              Over {o.number} · {o.bowler}
            </b>
            <span>
              {o.runs} runs · <b>{o.total}</b> <ChevronDown size={14} />
            </span>
          </div>
          <div className="balls">
            {o.plays.map((p, i) => (
              <span key={i} className={p.dismissal ? 'out' : p.boundary ? 'boundary' : ''}>
                {delivery(p)}
              </span>
            ))}
          </div>
        </summary>
        {o.plays.map((p, i) => (
          <p key={i}>
            <b>{p.ball}</b> {p.bowler} to {p.striker} · {delivery(p)} {p.dismissal && human(p.dismissal)}{' '}
            {p.out}
            {p.fielder && ' · ' + p.fielder}
            {p.score != null && (
              <strong>
                {' '}
                · {p.score}/{p.wickets}
              </strong>
            )}
          </p>
        ))}
      </details>
    ))
  return part[tab].map((p, i) => (
    <div key={i} className="row extras">
      {tab === 'wickets' ? (
        <>
          <span>
            {p.name} · {human(p.how)}
          </span>
          <b>
            {p.score} ({overs(p.balls)})
          </b>
        </>
      ) : (
        <>
          <span>
            {p.first} &amp; {p.second}
          </span>
          <b>
            {p.runs} ({p.balls})
          </b>
        </>
      )}
    </div>
  ))
}
function Career({ name, data, close }) {
  const ref = React.useRef()
  useEffect(() => {
    ref.current.showModal()
  }, [])
  const p = data.playerStats?.[name]
  return (
    <dialog ref={ref} onClose={close}>
      <div className="row">
        <h2>{name}</h2>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      <h3>This match</h3>
      {data.innings.map((i) => {
        const b = i.batting?.[name],
          w = i.bowling?.[name]
        return (
          <React.Fragment key={i.number}>
            {b && (
              <p>
                Batting · {b.runs} ({b.balls}) · {b.fours} fours · {b.sixes} sixes
              </p>
            )}
            {w && (
              <p>
                Bowling · {w.wickets}/{w.runs} in {overs(w.balls)} overs
              </p>
            )}
          </React.Fragment>
        )
      })}
      <h3>Public club career</h3>
      {p ? (
        <>
          <p>
            {p.matches} matches · {p.runs} runs · {p.wickets} wickets
          </p>
          <p>
            {p.balls} balls · {p.fours} fours · {p.sixes} sixes
          </p>
          <p>
            {overs(p.deliveries)} overs · {p.conceded} conceded
          </p>
          <p>
            Strike rate {ratio(p.runs * 100, p.balls)} · Economy {ratio(p.conceded * 6, p.deliveries)}
          </p>
        </>
      ) : (
        <p>No published totals yet.</p>
      )}
      <small>Only completed public matches with player names visible count towards career totals.</small>
      <p className="notice">Career totals include completed public matches with player names visible.</p>
    </dialog>
  )
}
function Score({ id, toggle, saved, back, direct }) {
  const feed = useFeed('matches/' + id + '/scorecard?full=true', 'matches/' + id, 3000)
  const [tab, setTab] = useState('scorecard'),
    [picked, pick] = useState(null),
    [name, show] = useState(''),
    [copy, setCopy] = useState('')
  const data = feed.data,
    m = data?.match,
    innings = data?.innings || [],
    last = innings.at(-1),
    i = innings.find((x) => x.number === picked) || last
  const part = data?.breakdown?.find((x) => x.number === i?.number)
  useEffect(() => {
    if (direct)
      document.title =
        (m ? m.home + ' vs ' + m.away + ' · ' + human(tab) : 'Match scorecard') + ' | Gully Cricket'
  }, [direct, m?.home, m?.away, tab])
  async function share() {
    try {
      await navigator.clipboard.writeText(location.href.split('#')[0] + '#match/' + id)
      setCopy('Copied')
      setTimeout(() => setCopy(''), 1800)
    } catch {
      setCopy('Copy the page address')
    }
  }
  return (
    <section className="detail">
      <button className="back" onClick={back}>
        <ArrowLeft size={17} /> Back
      </button>
      {direct && <h1 className="mobileHeading">{m ? m.home + ' vs ' + m.away : 'Match scorecard'}</h1>}
      <Status feed={feed} />
      {m && (
        <>
          <div className="score">
            <div className="row scoretop">
              <Tag match={m} />
              <span>
                {m.format.replace('_', ' ')} · {m.overs} overs
              </span>
              <div className="tools">
                <button title="Copy match link" aria-label="Copy match link" onClick={share}>
                  {copy || <Share2 size={18} />}
                </button>
                <button
                  title="Save match"
                  aria-label="Save match"
                  aria-pressed={saved}
                  onClick={() => toggle(id)}
                >
                  <Bookmark fill={saved ? 'currentColor' : 'none'} size={20} />
                </button>
              </div>
            </div>
            {[m.home, m.away].map((team, j) => {
              const score = innings.find((x) => x.battingTeam === team)
              return (
                <Side
                  key={j}
                  name={team}
                  score={
                    score
                      ? score.runs + '/' + score.wickets + ' (' + overs(score.legalBalls) + ')'
                      : j
                        ? m.awayScore
                        : m.homeScore
                  }
                />
              )
            })}
            <div className="outcome" aria-live="polite">
              {summary({ ...m, result: data.result || m.result }, last)}
            </div>
            <div className="meta">
              <span>
                <MapPin />
                {m.venue}
              </span>
              <span>
                <CalendarDays />
                {date(m.scheduledStart)}
              </span>
            </div>
          </div>
          <MatchInfo match={m} />
          {i ? (
            <div className="panel figures">
              <div className="tabs">
                {['scorecard', 'overs', 'wickets', 'partnerships'].map((k) => (
                  <button key={k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>
                    {human(k)}
                  </button>
                ))}
              </div>
              <div className="innings">
                {innings.map((x) => (
                  <button
                    key={x.number}
                    className={x.number === i.number ? 'active' : ''}
                    onClick={() => pick(x.number)}
                  >
                    {x.battingTeam}{' '}
                    <span>
                      {x.runs}/{x.wickets} ({overs(x.legalBalls)})
                    </span>
                  </button>
                ))}
                <small>
                  RR <b>{ratio(i.runs * 6, i.legalBalls)}</b>
                </small>
              </div>
              {tab === 'scorecard' ? (
                <Stats match={m} part={part} innings={i} show={m.publicPlayerNames ? show : null} />
              ) : (
                <Report tab={tab} part={part} />
              )}
              {!m.publicPlayerNames && <p className="notice">Player names are hidden by the club.</p>}
            </div>
          ) : (
            <div className="panel blank">The scorecard will appear when play begins.</div>
          )}
          {name && m.publicPlayerNames && <Career name={name} data={data} close={() => show('')} />}
        </>
      )}
    </section>
  )
}
function Pager({ page, go, more }) {
  if (!page && !more) return null
  return (
    <div className="row pager">
      <button disabled={!page} onClick={() => go(page - 1)}>
        <ChevronLeft size={17} /> Previous
      </button>
      Page {page + 1}
      <button disabled={!more} onClick={() => go(page + 1)}>
        Next <ChevronRight size={17} />
      </button>
    </div>
  )
}
function Tournaments({ id }) {
  const [page, go] = useState(0),
    [query, search] = useState('')
  const [bracket, setBracket] = useState(false)
  const feed = useFeed('tournaments' + (id ? '/' + id : '') + '?limit=50&offset=' + page * 50)
  const d = feed.data,
    t = d?.tournament
  const knockout = ['KNOCKOUT', 'GROUP_KNOCKOUT'].includes(t?.competition_type)
  const events = Array.isArray(d)
    ? d.filter((x) =>
        [x.name, x.season, human(x.format), human(x.status), human(x.competition_type)]
          .join(' ')
          .toLowerCase()
          .includes(query.trim().toLowerCase()),
      )
    : []
  useEffect(() => {
    document.title =
      (t?.name ? t.name + ' · ' + (bracket ? 'Bracket' : 'Fixtures') : 'Tournaments') +
      ' | Gully Cricket'
  }, [t?.name, bracket])
  return (
    <main>
      <a className="return" href="#tournaments" hidden={!id}>
        ← Tournaments
      </a>
      <h1>{t?.name || 'Tournaments'}</h1>
      {!id && (
        <label className="search">
          <Search size={18} />
          <input
            aria-label="Search tournaments"
            placeholder="Tournament, season, format or status"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
      )}
      <Status feed={feed} empty="No tournaments have been published." />
      {t ? (
        <section className="panel event">
          <div className="row">
            <b>
              {human(t.competition_type)} · {t.overs} overs
            </b>
            <span>{t.champion ? 'Winner · ' + t.champion : human(t.status)}</span>
          </div>
          <p>
            {[t.season, human(t.format), t.team_size && t.team_size + ' per side']
              .filter(Boolean)
              .join(' · ')}
          </p>
          {knockout ? (
            <div className="tabs">
              {['Fixtures', 'Bracket'].map((label, k) => (
                <button
                  key={label}
                  className={bracket === !!k ? 'active' : ''}
                  aria-pressed={bracket === !!k}
                  onClick={() => setBracket(!!k)}
                >
                  {label}
                </button>
              ))}
            </div>
          ) : (
            <h2>Fixtures</h2>
          )}
          {bracket ? (
            <Bracket fixtures={d.bracket || []} />
          ) : (
            <>
              {!d.fixtures.length && <p>Fixtures have not been generated yet.</p>}
              {d.fixtures.map((f) => {
                const Element = f.public_match_id ? 'a' : 'div'
                return (
                  <Element
                    key={f.id}
                    className="fixture row"
                    href={f.public_match_id ? '#match/' + f.public_match_id : undefined}
                  >
                    <div>
                      <small>
                        Round {f.round_number} · {human(f.phase)} · {date(f.scheduled_start)}
                      </small>
                      <h3>
                        {f.home} vs {f.away}
                      </h3>
                      {f.outcome ? result({ ...f, marginUnit: f.margin_unit }) : human(f.match_status)}
                    </div>
                    {f.public_match_id && <ChevronRight />}
                  </Element>
                )
              })}
            </>
          )}
        </section>
      ) : (
        Array.isArray(d) && (
          <section className="grid">
            {d.length > 0 && !events.length && <p>No tournaments match your search on this page.</p>}
            {events.map((x) => (
              <a className="panel event" href={'#tournament/' + x.id} key={x.id}>
                <div className="row">
                  <Trophy />
                  <small>{human(x.status)}</small>
                </div>
                <h2>{x.name}</h2>
                {human(x.competition_type)} · {x.overs} overs · {x.season}
              </a>
            ))}
          </section>
        )
      )}
      {!bracket && (
        <Pager page={page} go={go} more={id ? d?.fixtureCount > (page + 1) * 50 : d?.length === 50} />
      )}
    </main>
  )
}
function SavedCard({ id, toggle }) {
  const f = useFeed('matches/' + id + '/scorecard')
  return (
    <div>
      <Status feed={f} />
      {f.data && <MatchCard m={f.data.match} />}
      <button className="remove" onClick={() => toggle(id)}>
        Remove from saved
      </button>
    </div>
  )
}
function App() {
  const [hash, route] = useState(location.hash),
    [query, search] = useState(''),
    [dark, theme] = useState(() => load('gc-dark', false)),
    [saved, update] = useState(() => load(key, [])),
    [page, go] = useState(0)
  const [view, raw] = hash.slice(1).split('/')
  const id = /^(?:[a-f\d-]{36}|sample-\d+|cup)$/i.test(raw) ? raw : null
  const event = view === 'tournaments' || view === 'tournament'
  const section = event ? 'tournaments' : view === 'saved' ? 'saved' : 'matches'
  const [filter, select] = useState('Live')
  const backTo = React.useRef('#matches')
  useEffect(() => {
    function change(e) {
      const prior = new URL(e.oldURL).hash
      if (location.hash.startsWith('#match/') && !prior.startsWith('#match/'))
        backTo.current = prior || '#matches'
      route(location.hash)
      if (location.hash !== '#matches' || !prior.startsWith('#match/')) search('')
      window.scrollTo(0, 0)
    }
    addEventListener('hashchange', change)
    return () => removeEventListener('hashchange', change)
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    save('gc-dark', dark)
  }, [dark])
  const toggle = (id) => {
    const next = saved.includes(id) ? saved.filter((x) => x !== id) : [id, ...saved]
    save(key, next)
    update(next)
  }
  const [wide, resize] = useState(() => matchMedia('(min-width:861px)').matches)
  useEffect(() => {
    const media = matchMedia('(min-width:861px)')
    const update = () => resize(media.matches)
    media.addEventListener('change', update)
    return () => media.removeEventListener('change', update)
  }, [])
  const live = filter === 'Live'
  const feed = useFeed(
    section === 'matches' && (wide || !id)
      ? 'matches?status=' + filter.toUpperCase() + '&limit=50&offset=' + page * 50
      : null,
    live && !page ? 'live' : null,
    live ? 6000 : 0,
  )
  useEffect(() => {
    if (!event && !(view === 'match' && id))
      document.title =
        (view === 'saved'
          ? 'Saved matches'
          : filter === 'Results'
            ? 'Match results'
            : filter + ' matches') + ' | Gully Cricket'
  }, [view, id, event, filter])
  const q = query.toLowerCase().trim()
  const rows = (feed.data || []).filter((m) =>
    [m.home, m.away, m.venue, human(m.format)].join(' ').toLowerCase().includes(q),
  )
  const focus = view === 'match' && id ? id : wide ? rows[0]?.id : null
  return (
    <>
      <header>
        <div className="bar">
          <a className="brand" href="#matches">
            <img src="./gc_logo.webp" alt="" />
            Gully<span>Cricket</span>
          </a>
          <nav>
            {[
              ['matches', Activity],
              ['tournaments', Trophy],
              ['saved', Bookmark],
            ].map(([link, Icon]) => (
              <a className={section === link ? 'active' : ''} key={link} href={'#' + link}>
                <Icon size={18} />
                {human(link)}
              </a>
            ))}
          </nav>
          <button aria-label="Switch theme" className="theme" onClick={() => theme(!dark)}>
            {dark ? <Sun /> : <Moon />}
          </button>
        </div>
      </header>
      {demo && (
        <div className="demo">
          Demo · Sample scores <a href="./">Use live server</a>
        </div>
      )}
      {event ? (
        <Tournaments id={id} key={hash} />
      ) : view === 'saved' ? (
        <main>
          <h1>Saved matches</h1>
          {!saved.length && (
            <div className="blank panel">
              Use the bookmark on a scorecard to save it on this device.{' '}
              <a href="#matches">Browse matches</a>
            </div>
          )}
          <div className="grid">
            {saved.map((id) => (
              <SavedCard key={id} id={id} toggle={toggle} />
            ))}
          </div>
        </main>
      ) : (
        <main className={view === 'match' && id ? 'focused' : ''}>
          <div className="title row">
            <h1>Match centre</h1>
            <label className="search">
              <Search size={18} />
              <input
                value={query}
                onChange={(e) => {
                  search(e.target.value)
                  if (id) location.hash = 'matches'
                }}
                placeholder="Team, venue or format"
                aria-label="Team, venue or format"
              />
              {query && (
                <button aria-label="Clear search" onClick={() => search('')}>
                  <X size={16} />
                </button>
              )}
            </label>
          </div>
          <div className="layout">
            <aside>
              <div className="switch">
                {[
                  ['Live', Radio],
                  ['Upcoming', CalendarClock],
                  ['Results', Trophy],
                ].map(([s, Icon]) => (
                  <button
                    key={s}
                    className={filter === s ? 'active' : ''}
                    onClick={() => {
                      select(s)
                      go(0)
                      search('')
                      location.hash = 'matches'
                    }}
                  >
                    <Icon size={16} />
                    {s}
                  </button>
                ))}
              </div>
              <Status
                feed={feed}
                empty={
                  live ? 'No matches are live right now.' : 'No ' + filter.toLowerCase() + ' matches.'
                }
              />
              {feed.data?.length > 0 && !rows.length && (
                <div className="blank">No matches on this page.</div>
              )}
              {rows.map((m) => (
                <MatchCard m={m} key={m.id} selected={focus === m.id} />
              ))}
              <Pager
                page={page}
                go={(p) => {
                  go(p)
                  location.hash = 'matches'
                }}
                more={feed.data?.length === 50}
              />
            </aside>
            {focus ? (
              <Score
                direct={view === 'match' && !!id}
                key={focus}
                id={focus}
                toggle={toggle}
                saved={saved.includes(focus)}
                back={() => (location.hash = backTo.current)}
              />
            ) : (
              <section className="score empty detail">
                <Radio />
                <h2>
                  {feed.error
                    ? 'Scores unavailable'
                    : feed.data
                      ? 'Follow the next match'
                      : 'Connecting to match centre…'}
                </h2>
                {feed.data && (
                  <button
                    onClick={() => {
                      select(live ? 'Upcoming' : 'Live')
                      go(0)
                      search('')
                    }}
                  >
                    {live ? 'See upcoming matches' : 'See live matches'} <ChevronRight size={18} />
                  </button>
                )}
              </section>
            )}
          </div>
        </main>
      )}
    </>
  )
}
createRoot(document.getElementById('root')).render(<App />)
