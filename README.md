# Agent Experience

Use Node 22.13+ and npm install, npm run build, npm run validate and npm run dev. Open http://127.0.0.1:4173. The local preview runs on loopback. Deploy dist/server/index.js as a private Cloudflare Worker with public internet egress only and no private network bindings. Do not expose the local development server. Keep authentication and rate limits in front of the scan endpoint.

The URL scan uses HTTPS server HTML, internal links, robots rules and a sitemap. Each scan reviews up to six public pages. It does not execute site scripts. Only scan sites you manage. Review the proposed markup, then export individual HTML or self-host the path-scoped script on the original site. Test in staging first. Remove the script tag to undo the runtime changes. JavaScript-free clients require server-side edits.

Documents and catalogues are processed locally. PDF.js is installed at setup. No OCR. The checks do not measure real AI task completion.

## Vercel

Import the repository root with preset Other. vercel.json serves public and Node functions under api. Configure GEMINI_API_KEY as a sensitive server variable, with optional GEMINI_MODEL. Redeploy on changes. Each manual Gemini analysis sends public website excerpts to Google for three calls. The index is exported separately. Review evidence before use. Protect deployments and set provider quotas before sharing. In-memory limits are per instance only. The Cloudflare build does not include Gemini.

Run node indexer.test.mjs to verify pricing, source scoping and coverage. The index-only comparison excludes the original corpus in the second validation call and reports preparation separately.
