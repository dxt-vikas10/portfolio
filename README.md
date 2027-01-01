# Vikas Dixit — Portfolio

A responsive React portfolio with an interactive Three.js hero, GSAP ScrollTrigger, Lenis smooth scrolling and Motion micro-interactions. The project list can load public GitHub repositories. An optional server-side LinkedIn OpenID Connect integration syncs the authorized member's name and picture.

## Run locally

Requires Node.js 20.6 or newer.

```sh
npm ci
npm run server
```

In a second terminal run `npm run dev` and open the Vite URL printed in the terminal. The backend is optional for the public GitHub feed in development. To build and serve the production bundle, run `npm run build` then `npm run server` and open http://localhost:3001.

## Edit content

Change `src/profile.js` for the name, role, introduction, skills, LinkedIn URL and featured projects. Featured project descriptions are editable starting copy. The GitHub tab fetches up to 30 recent public non-fork repositories through the server, cached for five minutes. Without the server, the browser uses the public GitHub API. GitHub rate limits may affect availability.

## LinkedIn setup

LinkedIn does not provide unrestricted access to a member's full profile, experience or posts. The optional integration uses the official OpenID Connect `openid profile` scopes and requires a LinkedIn developer app with Sign In with LinkedIn using OpenID Connect enabled.

1. Copy `.env.example` to `.env` and enter your app's client ID and secret.
2. Register `http://localhost:3001/auth/linkedin/callback` as an authorized redirect URL in the LinkedIn developer app.
3. Start `npm run server`, sign in at http://localhost:3001/studio, and select Connect LinkedIn. Authorize your own account.
4. The token is stored locally in `.secrets/linkedin.json` with restricted permissions. Repeat authorization when it expires.

Only the returned name and picture are exposed by the profile API. Other details remain in `src/profile.js` until you supply them or obtain access to appropriate approved LinkedIn APIs. Never commit credentials or tokens. The OAuth setup routes are local-only. For deployment, use a persistent secure secret store and an HTTPS server, and keep owner authorization endpoints private. The bundled server binds to loopback for local use.

## Design

The layout uses an 8px-based spacing rhythm, a dark palette with lime accents, and a 64px background grid. The hero uses directional and rim lighting, pointer parallax and a scrolling fade. Motion respects the reduced-motion preference. WebGL has a CSS fallback.

GSAP handles scroll effects, Lenis handles scrolling, and Motion handles component interactions. Anime.js, React Spring, AutoAnimate and Rive are not included in this first version because their effects overlap with the chosen tools or require separate animation assets. They can be added when a specific interaction needs them.

## Deployment

A static host can serve `dist/` after `npm run build`. The public GitHub fallback works on static hosting, subject to API limits. LinkedIn sync requires the server and secure token storage. Do not place secrets in Vite environment variables or public files.

## Local Portfolio Studio

Run `npm ci` and `npm run server`, then open http://localhost:3001/studio.
The studio is local-only. Copy `.env.example` to `.env` and set a GitHub
fine-grained token with Contents read/write access to `dxt-vikas10/portfolio`.
Keep the token and `.secrets/` out of Git. Restart the server after changes.

Examples of supported commands

- `set tagline to Building useful AI experiences`
- `set intro to I build interactive AI and web projects.`
- `set skills to HTML, CSS, Python`
- `add project Name | Description | https://github.com/owner/repo`
- `add certificate Title | Issuer | https://example.com/verify`

Preview the resulting data and confirm to create a GitHub commit. Pages
deploys from main automatically. Commands use a small supported grammar and
do not execute shell commands. A changed remote file causes a conflict that
requires a fresh preview.

For optional public LinkedIn posts, enable OpenID Connect and Share on
LinkedIn in your developer app, set the LinkedIn client credentials and
`LINKEDIN_SHARE_ENABLED=true`, register the redirect URI from the example,
and sign in to Studio to connect LinkedIn. Reconnect after
expiry. Review and separately confirm the draft before publishing. LinkedIn
profile fields still require edits on LinkedIn. No post is published by a
GitHub commit alone. The studio has not been tested against your credentials.

## AI-assisted Portfolio Studio

Open `http://localhost:3001/studio` after running `npm run build` and
`npm run server`. Configure `GITHUB_TOKEN` for GitHub publishing and
`OPENAI_API_KEY` for optional AI drafting in your local `.env`. The API
may incur usage charges. Keep these secrets out of Git.

Describe an update in Hindi, Hinglish or English and optionally attach a
PNG, JPEG, WebP or PDF certificate up to 3 MB. Sending a draft to AI sends
the selected file and request to the OpenAI API. Review and edit the
generated command. For certificates, supply a verification URL or explicitly
select the option to publish the file. Public files can be downloaded by
anyone. Preview and confirm to commit the profile and any selected file to
GitHub. The public portfolio has a separate read-only visitor guide.

LinkedIn posting remains a separate, explicitly confirmed action with the
LinkedIn authorization described above. LinkedIn profile fields are edited
on LinkedIn itself.

## Studio security

Open `http://localhost:3001/studio` and sign in with the temporary owner key
printed in the server terminal. For a persistent key, set a long random
`STUDIO_OWNER_KEY` in the local `.env` and restart. Never share the key or
commit it. Sessions expire after one hour. Sign out when finished.

The server binds to loopback and validates the local host, request origin,
session and CSRF token. LinkedIn authorization starts from an authenticated
Studio session and uses a single-use, expiring state. The callback address
must match the Studio host and port. Certificate files use a base64 Git blob
before the profile and file are committed together.

These controls do not protect a compromised local computer. Public
repository contents and browser assets remain copyable. See LICENSE for
ownership terms. Review uploaded certificates for personal information
before publishing them.

Run security regression tests with `npm run test:security`.
