# Gully Cricket Web

A responsive React spectator app for the public Gully Cricket API. Browse live, upcoming and completed matches, switch innings, inspect batting and bowling figures, expand overs, follow wickets and partnerships, and open tournament fixtures. Saved match references and theme preferences stay in this browser. Scoring, sign-in and club management remain in the Android app.

## Try it locally

Use Node.js 24 and npm. From the repository root run

```sh
npm ci
npm run demo
```

Open the printed local address with `/?demo=1` for labelled sample data. Demo mode works without the backend. Select **Use live server** to leave the demo.

## Connect the backend

Run `npm run dev` for a backend at `http://127.0.0.1:8080`. For a remote backend, put its trusted origin in an untracked `.env.local` file and restart Vite.

```dotenv
GC_BACKEND=https://your-public-gateway.example
```

Use the origin only, without credentials, a trailing slash or an API path. Vite proxies public feeds on the same origin. Live scores use WebSockets with HTTP fallback every three seconds for an open scorecard and six seconds for the live list. Hidden tabs suspend updates. The app never silently substitutes demo scores for an unavailable server.

## Test and build

```sh
npm test
npm run build
npm start
```

The last command previews the build locally. GitHub Actions runs the tests and uploads the built site as the gc-fe-web artifact.

## Hosting

Serve the contents of `dist/` at the root of an HTTPS site. The production server must forward these same-origin routes to the public gateway, preserving query strings and WebSocket upgrades.

| Method | Path |
| --- | --- |
| GET | /api/v1/public/matches |
| GET | /api/v1/public/matches/{id}/scorecard |
| GET | /api/v1/public/tournaments |
| GET | /api/v1/public/tournaments/{id} |
| WebSocket | /ws/public/live |
| WebSocket | /ws/public/matches/{id} |

Keep other backend paths private. Avoid caching live responses at the proxy. Match links use hash navigation. A static host alone can serve demo mode. The Vite proxy and GC_BACKEND setting apply only to development and preview.
