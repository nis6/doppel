# Doppel

**Let's find your brand's content twin.**

Doppel is a creator scout for brands that want a shortlist they can actually use. Start at `/scout` with a launch brief and, optionally, a product photo or short clip. Answer Doppel’s follow-up nudges or skip them. Visual uploads can inform the search through visual cues; you can add those cues manually without a model key.

Live search uses Oriane to find videos across TikTok, Instagram, and YouTube. Doppel searches for the product and adjacent creator niches, so a creator can be a full match without mentioning the product. Open **View clips** for creator details and the real videos behind a match, or **Draft DM** to edit and copy a message citing one of those clips. Doppel never sends the message. When there’s a full match with proof, you can build a campaign pack with creative angles and cited clips. The region picker prioritizes clip location tags and relevant place mentions, keeps untagged clips as fallbacks, and excludes clips tagged in other countries. A place mention does not establish where a creator lives.

Social metrics, dates, and clip metadata come from Oriane (live or saved). Missing metrics aren’t invented. Live scores combine **Audience fit** (35%), **Reach** (20%, follower percentile), **Performance** (20%, median views per follower percentile), **Relevance** (15%), and **Recency** (10%). When audience fit isn’t available, the other weights are renormalized. Saved replays retain their original scoring breakdowns.

## Run locally

Use **Node.js 22.18 or later**.

```sh
npm ci
cp .env.example .env.local
npm run dev
```

Open [localhost:3000](http://localhost:3000), then click **Start my brief**. For a keyless demo, leave the defaults in place and select **Use example brief**, then **Find my content twins**.

| Environment variable | What it does |
| --- | --- |
| `USE_FIXTURES` | Defaults to `true` in `.env.example`: replay saved searches without calling Oriane. Set it to `false` for live search. |
| `ORIANE_API_KEY` | Required for live Oriane retrieval. Not needed for saved searches. |
| `GROQ_API_KEY` | Optional. In live mode it enables model-assisted search planning, audience fit assessment, and outreach. Without it, Doppel uses code-based planning, scoring, and template fallbacks. |
| `LLM_MODEL` | Text model override: `openai/gpt-oss-120b` is the default; set `openai/gpt-oss-20b` to use the smaller model. |

Keep keys in your local, gitignored `.env.local`. Leave `ENABLE_FIXTURE_GROQ` unset for a keyless demo; setting it to `true` with a Groq key enables live visual-cue and follow-up generation in fixture mode.

## Six saved searches

Fixture mode matches product terms in the brief and its added context, not exact sentences. These counts are creator accounts **before** a region filter. Unmatched briefs show clickable saved examples rather than unrelated creators. Only the Dubai snapshot has stored clip locations; other replays can still appear with **Location unknown**.

| Saved brief | Matching terms | Accounts |
| --- | --- | ---: |
| Launch a pistachio-kataifi chocolate bar in Dubai with food creators who make craveable chocolate break and taste-test videos. | Dubai, chocolate, pistachio, kataifi | 35 |
| I am launching a quirky pickle brand | Pickle or pickles | 35 |
| glow-in-the-dark kombucha for goth cats | Kombucha | 34 partial |
| luxury dog perfume that smells like pizza | Dog or pet terms paired with perfume, fragrance, cologne, or scent | 22 partial |
| a sentient sourdough starter subscription for lonely millennials | Sourdough | 19 partial |
| spicy mango hot sauce lip gloss | Lip gloss | 36 partial |

## API

All routes accept JSON via `POST`. Search and scoring accept a storyline, optional visual cues, follow-up answers, and country codes. API callers can also supply a public HTTPS `productImageUrl` for live visual retrieval.

| Route | Purpose |
| --- | --- |
| `/api/brief-follow-up` | Suggest focused questions for the brief. |
| `/api/visual-context` | Convert uploaded image or clip frames into editable cues when vision is enabled. |
| `/api/search` | Retrieve and rank creator accounts with supporting clips and score breakdowns. |
| `/api/score` | Return the same ranked response as search. |
| `/api/campaign` | Draft outreach for a shortlisted creator citing a real clip. |
| `/api/campaign-pack` | Build a campaign concept and angles around shortlisted creators with proof. |

## Checks

```sh
npm test
npm run lint
npm run typecheck
npm run build
```

With the keyless fixture app running on port 3000 in another terminal:

```sh
npm run test:routes
npx playwright install chromium
TEST_BASE_URL=http://localhost:3000 npm run test:browser
```

**Stack:** Next.js App Router, React, TypeScript, CSS, Zod, and Playwright.

**Credits:** [Oriane](https://oriane.xyz/) for creator and video data, [Groq](https://groq.com/) for optional model assistance, and [Microillustrations](https://microillustrations.com/) for the Viewfinder mascot artwork.
