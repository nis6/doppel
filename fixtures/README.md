# Dubai chocolate fixture

Both files contain live Oriane default-projection search snapshots for this demo brief:

> Launch a pistachio-kataifi chocolate bar in Dubai with food creators who make craveable chocolate break and taste-test videos.

- `dubai-chocolate-groq.json` is the replay snapshot used by the API. Its `plan` is the validated Groq response used to retrieve 36 videos from 35 platform-specific accounts (26 TikTok videos, 9 Instagram, 1 YouTube). `groq.style.response.fits` preserves all ten assessments from the one batched call against that snapshot. `groq.outreach` stores the original draft and its exact creator/proof IDs; other proof selections receive a template. All three responses came from `openai/gpt-oss-120b`.
- `dubai-chocolate.json` is the original standalone UI handoff: 36 videos from 27 platform-specific accounts (29 TikTok videos, 7 Instagram), retrieved with an authored plan. It is preserved for consumers that import it directly.
- Consume the shared fields using `SearchFixture` from `lib/oriane/types.ts`. The source data is `search.data.results`, in Oriane's result order (not final app rank). View counts, timestamps, follower counts and thumbnail URLs are recorded, not current; not every account is in Dubai.
- Group by `platform + ":" + profileHandle.toLowerCase()`; the same handle can appear on more than one platform. For account cards use `profileDisplayName`, `profilePictureUrl`, `profileFollowersCount`, and `profileBio`. Use `thumbnailMediaUrl`, `viewsCount`, `publishedAt`, and `caption`/ `title` for proof tiles, and `media[].transcript` for transcript text. Other live results can have null fields; do not invent replacements.
- Oriane doesn't return a canonical post URL in this projection. Derive it from `platformId`: TikTok `https://www.tiktok.com/@{profileHandle}/video/{platformId}`; Instagram reels `https://www.instagram.com/reel/{platformId}/` (use `/p/` for other post types); YouTube `https://www.youtube.com/watch?v={platformId}`.
- `matchedQueries` contains named retrieval signals (`visual`, `transcript`, `caption`; the last includes hashtags). Numeric visual similarity and transcript relevance aren't exposed as top-level result fields in the default projection. `search.data.aggregations` describes the whole matching set, not these 36 rows.
- Direct email and fine-grained location fields were omitted from the saved response; content evidence, creator metrics, and aggregations were not modified. The bundled Python capture script is for provenance/re-capture; don't run it for local demos. It requires the server-side `ORIANE_API_KEY` and spends Oriane credits. Reading this file requires no key.

## Additional saved searches

`saved-ranked-searches.json` preserves the five nonempty, non-Dubai ranked API responses from the saved live search export `doppel-guard-final-live.json`. The original rankings, partial-match labels, proof links, dates, and metrics are replayed as recorded, not recomputed for the new brief. These exports have no clip country codes, so their clips are eligible only under **Anywhere**. The Dubai snapshot retains its original clip-location filtering.
