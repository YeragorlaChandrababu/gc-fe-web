# Gully Cricket Web

A responsive React spectator app for the public Gully Cricket API. Browse live, upcoming and completed matches, switch innings, inspect batting and bowling figures, expand overs, follow wickets and partnerships, and open tournament fixtures and knockout brackets. Saved match references and theme preferences stay in this browser. Scoring, sign-in and club management remain in the Android app.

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

Serve the contents of `dist/` at the root of an HTTPS site or under /web/. The production server must forward these same-origin routes to the public gateway, preserving query strings and WebSocket upgrades.

| Method | Path |
| --- | --- |
| GET | /api/v1/public/matches |
| GET | /api/v1/public/matches/{id}/scorecard |
| GET | /api/v1/public/tournaments |
| GET | /api/v1/public/tournaments/{id} |
| WebSocket | /ws/public/live |
| WebSocket | /ws/public/matches/{id} |

Keep other backend paths private. Avoid caching live responses at the proxy. Match links use hash navigation. Demo mode is available only in the development server. The Vite proxy and GC_BACKEND setting apply only to development and preview.

## Same-server installation

The included Compose project serves only the spectator site. It requires Linux Docker Compose and the existing gc-public-gateway on loopback port 18084. Run these commands from the web repository on the backend host.

```sh
curl -fsS 'http://127.0.0.1:18084/api/v1/public/matches?limit=1' >/dev/null &&
sudo docker compose up -d --build --wait &&
curl -fsS http://127.0.0.1:18085/ >/dev/null &&
curl -fsS 'http://127.0.0.1:18085/api/v1/public/matches?limit=1' >/dev/null &&
echo 'Web and public match feed ready'
```

The web container listens only on 127.0.0.1:18085. Node runs during the build only. The running container serves static files and forwards spectator requests to port 18084. It needs no database password, backend environment file or access to the Docker socket. The container health check covers the site. The second curl against port 18085 checks the feed.

On a server already using Funnel 10000 for the Android gateway, add the website at a separate path. Leave the root mapping to 18084 in place. Use the trailing slash when opening the website so assets, requests and sockets resolve inside the mount.

```sh
sudo tailscale funnel --bg --https=10000 --set-path=/web/ http://127.0.0.1:18085
sudo tailscale funnel status
```

To remove only the website mapping use `sudo tailscale funnel --https=10000 --set-path=/web/ off`.

For a dedicated HTTPS listener use an unused port targeting http://127.0.0.1:18085. Inspect both `sudo tailscale serve status` and `sudo tailscale funnel status` first. Keep the existing Android gateway and private listeners unchanged. Only enable Funnel if you want a publicly accessible site.

To update, run `git pull --ff-only` and repeat the installation commands. To stop the web app, remove its web mapping first, then run `sudo docker compose down` in this directory. The backend runs in a separate Compose project. The gateway simulator in deploy/check.py is for isolated CI only.
