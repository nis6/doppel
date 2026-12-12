# Doppel

Turn a brand storyline into a ranked shortlist grounded in real Oriane videos. Open **See the match** to review all matching clips and **Draft an introduction** to write, edit, and copy an outreach message that cites one. Doppel does not send messages.

## Run without keys

Use Node 22.18 or later:

```sh
npm ci
USE_FIXTURES=true npm run dev
```

The saved demo brief is:

> Launch a pistachio-kataifi chocolate bar in Dubai with food creators who make craveable chocolate break and taste-test videos.

Select **Use example brief** and **Find my content twins**. Fixture mode never calls Oriane or Groq. It replays the matching Oriane snapshot, ten Groq style assessments, and one saved outreach draft. Other briefs and product images return an empty result instead of unrelated evidence. See [the fixture schema](fixtures/README.md).

## API routes

All routes are JSON `POST` requests. The base input is `{ storyline: string, productImageUrl?: string }`; an image, if provided in live mode, must be a public HTTPS URL supported by Oriane.

| Route | Additional body fields | Successful response |
| --- | --- | --- |
| `/api/search` | None | `{ source, notice, plan, creators, scoring, asOf }`. Sorted highest-first; creator rows include `id`, profile fields, `score`, `scoreMode`, `scoreBreakdown`, `appliedWeights`, optional style reason (nullable), and all matching `proofVideos` from this search. The shortlist previews up to three per creator. |
| `/api/score` | None | Same ranked contract as search, backed by the same pipeline and cache. It does not accept client-supplied metrics or evidence. |
| `/api/campaign` | `creatorId`, optional `proofVideoId`, optional `kind: "outreach"` | `{ draft, mode, proof: { id, url } }`, with mode `groq`, `fixture`, or `template`. Omit the proof ID to use the first proof video. This drafts a message; it does not send it or build a campaign pack. |

Read [the response types](lib/engine/types.ts). Proof metrics can be null; do not substitute invented numbers. `id` identifies a platform account (for example, `tiktok:handle`); proof video IDs are Oriane content IDs. Blank or invalid input returns 400, an unavailable creator or proof returns 404, and live errors without a matching fixture return 502 or 503. An empty fixture result is 200 with `notice: "fixture-no-match"`; a saved brief used after a live failure has `notice: "fixture-live-fallback"`.

The browser-facing [shortlist client](lib/shortlist-client.ts) exposes `searchShortlist`, `scoreShortlist`, and `requestOutreach`. Each accepts an optional `AbortSignal` and reports non-2xx responses as `ShortlistApiError`. Search already includes the score; call it once when submitting a brief, rather than following it with a second request to score.

## Live data and scoring

Set `USE_FIXTURES=false` and provide `ORIANE_API_KEY` and, optionally, `GROQ_API_KEY` as server-side environment variables. No calls or secrets are sent through the browser. Groq uses `openai/gpt-oss-120b` by default and falls back to `openai/gpt-oss-20b`; set `LLM_MODEL=openai/gpt-oss-20b` to use that model directly. Groq generates a validated search plan and scores style once for up to ten candidates in one batch. If it isn't available, keywords are selected deterministically and the app uses code-only scores. No model generates view counts, follower counts or dates.

Oriane turns the image or text description into a visual asset, then runs a default-projection search with follower bounds and OR-ed visual, transcript and caption/hashtag queries. Live results and validated style fits are cached for fifteen minutes in each running process. Configurable [weights](lib/engine/config.ts) combine style fit, named retrieval matches and Oriane result order (numeric relevance isn't in the default projection), median views per follower as a cohort percentile, matching video count capped at five, and 90-day recency decay. Rows with no style fit renormalize the other weights and are labeled `code-only`.

## Verification

```sh
npm test
USE_FIXTURES=true npm run build
USE_FIXTURES=true npm run start
# From another terminal:
npm run test:routes
```
