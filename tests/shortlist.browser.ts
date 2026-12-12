import { expect, test } from "@playwright/test";
import fixture from "../fixtures/dubai-chocolate-groq.json" with { type: "json" };

test.use({
  baseURL: process.env.TEST_BASE_URL ?? "http://localhost:3135",
  launchOptions: process.env.CHROME ? { executablePath: process.env.CHROME } : {},
  reducedMotion: "reduce",
});

for (const width of [1440, 390]) {
  test(`example brief shows the real ranked shortlist at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width === 1440 ? 1010 : 900 });
    await page.goto("/");
    await expect(page.getByRole("heading", { name: "Your brand has a content twin. I'll find it." })).toBeVisible();
    const crop = page.locator(".hero-network-crop");
    await expect(crop.locator("img")).toHaveAttribute("src", "/doppel-sphere.svg");
    await expect(crop.locator("img")).toHaveCSS("animation-name", "none");
    await expect(crop).toHaveCSS("overflow", "hidden");
    await expect(crop).toHaveCSS("mask-image", /^radial-gradient/);
    const [headerBox, cropBox] = await Promise.all([page.locator("header").boundingBox(), crop.boundingBox()]);
    expect(cropBox?.x).toBe(0);
    expect(cropBox?.width).toBe(width);
    expect(cropBox?.y).toBe(headerBox!.y + headerBox!.height);
    await page.locator(".wordmark-face").evaluate((face) => (face as HTMLImageElement).decode());
    const scout = page.getByRole("img", { name: /Doppel the Viewfinder/ });
    await expect(scout).toBeVisible();
    await expect(scout).toHaveCSS("animation-name", "none");
    await expect(scout.locator("image")).toHaveAttribute("href", "/brand/doppel-viewfinder.svg");
    await expect(page.getByLabel("What are you putting out into the world?")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "For a Dubai chocolate launch" })).toHaveCount(0);
    await expect(page.getByRole("link")).toHaveCount(3);
    await expect(page.getByRole("link", { name: "Start my brief" }).last()).toHaveAttribute("href", "/scout");
    if (process.env.CAPTURE || process.env.CAPTURE_HOME) {
      await crop.locator("img").evaluate((img) => (img as HTMLImageElement).decode());
      await page.screenshot({ path: `screenshots/doppel-home-${width}.png`, fullPage: true });
      if (width === 1440) await page.screenshot({ path: "screenshots/doppel-home-above-fold-1440.png" });
    }
    await page.getByRole("link", { name: "Start my brief" }).first().click();
    await expect(page).toHaveURL("/scout");
    await expect(page.getByRole("heading", { name: "Let's talk launch." })).toBeVisible();
    await expect(page.locator("#brief")).toBeInViewport();
    await expect(page.getByPlaceholder("e.g. A spicy date snack launching in Dubai for Gen Z gym-goers. Bold, funny, a little chaotic.")).toBeVisible();
    if (process.env.CAPTURE && width === 1440) {
      await page.screenshot({ path: "screenshots/doppel-scout-via-cta.png" });
    }
    await expect(page.getByRole("button", { name: "Add a product image" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Choose files" })).toBeVisible();
    await page.getByRole("button", { name: "Use example brief" }).click();
    await expect(page.getByLabel("Product image URL")).toHaveCount(0);
    await page.getByRole("button", { name: "Find my content twins" }).click();
    await expect(page.getByRole("heading", { name: "35 creators found" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Found your twins 👀" })).toBeVisible();
    const cards = page.locator(".creator-card");
    await expect(cards).toHaveCount(35);
    await expect(cards.first()).toHaveCSS("padding-inline-start", width <= 570 ? "18px" : "26px");
    await expect(cards.first()).toHaveCSS("border-top-left-radius", "20px");
    await expect(cards.first().locator(".score-value")).toHaveCount(5);
    await expect(cards.first().locator(".score-weight")).toHaveCount(0);
    await expect(cards.locator('.score-value[data-unscored="true"]').first()).toHaveText("—");
    await expect(cards.first().locator(".match-mascot image")).toHaveAttribute("href", "/brand/doppel-viewfinder.svg");
    await expect(cards.first().locator('.avatar img[data-loaded="true"]')).toBeVisible();
    await expect(page.locator(".rationale-source")).toHaveCount(10);
    await expect(page.locator(".score-note")).toHaveCount(25);
    await expect(page.locator(".score-note").first()).toContainText("Code-only score");
    await expect(cards.first().getByRole("link", { name: /Watch video 1/ })).toHaveAttribute("href", /^https:\/\/www\.(tiktok|instagram)\.com\//);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    if (process.env.CAPTURE_CREATOR_CARD && (width === 1440 || width === 390)) {
      await cards.first().locator(".proof-image img").evaluateAll((images) =>
        Promise.all(images.map((img) => (img as HTMLImageElement).decode().catch(() => undefined))));
      await cards.first().screenshot({ path: `screenshots/doppel-creator-card-${width}.png`, animations: "disabled" });
    }
    if (process.env.CAPTURE) {
      await cards.first().locator(".proof-image img").evaluateAll((images) =>
        Promise.all(images.map((img) => (img as HTMLImageElement).decode())));
      await page.screenshot({ path: `screenshots/doppel-shortlist-${width}.png` });
    }
    await cards.first().getByText("What do these scores mean?").click();
    await expect(cards.first().getByText("Each score is out of 100.", { exact: false })).toBeVisible();
    await expect(cards.first().getByText(/Style fit \([\d.]+% weight\)/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Search again" })).toBeVisible();
    await expect(page.getByLabel("What are you putting out into the world?")).toHaveValue(/pistachio-kataifi/);
  });
}

test("the creator network includes the walkthrough and responsive Doppel callouts", async ({ page }) => {
  await page.goto("/");
  const network = page.getByRole("region", { name: "The internet is one giant group chat. I read the whole thing." });
  const art = network.getByRole("img", { name: "A network of creators, videos and platforms" });
  await expect(art).toHaveAttribute("src", "/doppel-sphere.svg");
  await expect(art).toHaveAttribute("draggable", "false");
  await expect(art).toHaveJSProperty("tagName", "IMG");
  await art.evaluate((img) => (img as HTMLImageElement).decode());
  await expect(network.getByText("I follow the threads 🧵", { exact: true })).toBeVisible();
  await expect(network.locator(".network-mascot svg")).toBeVisible();
  await expect(network.locator(".network-art")).toHaveCSS("opacity", "1");
  expect(await network.evaluate((section) => section.previousElementSibling?.classList.contains("hero"))).toBe(true);
  const walkthrough = network.getByRole("region", { name: "From brief to 'that's the one.'" });
  const callouts = walkthrough.getByRole("listitem");
  await expect(callouts.locator("h3")).toHaveText(["Give me the brief", "I go scrolling", "Meet your twins", "Slide into the DMs"]);
  await expect(callouts.locator(".number")).toHaveText(["01", "02", "03", "04"]);
  await expect(callouts.locator('img[src="/brand/doppel-viewfinder-face.svg"]')).toHaveCount(4);
  for (const width of [1440, 1100, 768, 390]) {
    await page.setViewportSize({ width, height: 950 });
    const map = (await walkthrough.locator(".network-map").boundingBox())!;
    const [first, second, third, fourth] = await Promise.all([0, 1, 2, 3].map((index) => callouts.nth(index).boundingBox()));
    if (width >= 1024) {
      expect(first!.x + first!.width).toBeLessThan(map.x + map.width / 2);
      expect(second!.x).toBeGreaterThan(map.x + map.width / 2);
      expect(third!.y).toBeGreaterThan(first!.y);
      expect(fourth!.y).toBeGreaterThan(second!.y);
    } else {
      expect(first!.y).toBeGreaterThan(map.y + map.height);
      expect([first!.y, second!.y, third!.y, fourth!.y]).toEqual([first!.y, second!.y, third!.y, fourth!.y].toSorted((a, b) => a - b));
    }
    if (process.env.CAPTURE_HOME || process.env.CAPTURE && width === 768) {
      await network.screenshot({ path: `screenshots/doppel-network-${width}.png` });
    }
  }
  await expect(network.locator(".network-art")).toHaveCSS("aspect-ratio", "1 / 1");
  await page.getByRole("link", { name: "See how I work" }).click();
  await expect(page).toHaveURL(/#how-it-works$/);
  await expect(page.getByRole("heading", { name: "From brief to 'that's the one.'" })).toBeInViewport();
  await expect(page.getByText("Drop the brief. I'll do the scrolling.")).toBeVisible();
});

test("hero speech fades to the next line while the network stays static", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.locator(".hero-bubble span")).toHaveCSS("animation-name", "hero-speech");
  const art = page.locator(".network-art");
  await expect(art).toHaveCSS("opacity", "1");
  const svg = await (await page.request.get("/doppel-sphere.svg")).text();
  expect(svg).not.toMatch(/@keyframes|\banimation(?:[-:]|\s*:)|<(?:animate\w*|set)\b/i);
  await expect(page.locator(".hero-bubble")).toHaveText("Real creators. Real clips. Zero guessing.", { timeout: 6000 });
  await art.scrollIntoViewIfNeeded();
  expect(await art.evaluate((el) => el.getAnimations({ subtree: true }).length)).toBe(0);
});

test("shows loading, an unmatched brief and a retriable connection error", async ({ page }) => {
  await page.goto("/scout");
  let resume!: () => void;
  const pause = new Promise<void>((resolve) => { resume = resolve; });
  await page.route("**/api/search", async (route) => { await pause; await route.continue(); }, { times: 1 });
  await page.getByLabel("What are you putting out into the world?").fill("Creators for a new running shoe.");
  await page.getByRole("button", { name: "Find my content twins" }).click();
  await page.getByRole("button", { name: "Skip, just search" }).click();
  await expect(page.getByRole("status")).toContainText("Scrolling so you don't have to…");
  resume();
  await expect(page.getByRole("status")).toContainText("This preview runs on saved searches to save credits");
  if (process.env.CAPTURE) await page.screenshot({ path: "screenshots/doppel-empty-fixture.png" });
  const examples = page.getByRole("group", { name: "Saved search examples" });
  await expect(examples.getByRole("button")).toHaveText([
    "Dubai chocolate", "Mango hot sauce lip gloss", "Pizza-scented dog perfume",
    "Sentient sourdough starter", "Glow-in-the-dark kombucha", "Quirky pickle brand",
  ]);
  await page.route("**/api/search", (route) => route.abort(), { times: 1 });
  await examples.getByRole("button", { name: "Dubai chocolate" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Something broke on my end, not yours." })).toBeVisible();
  await expect(page.locator(".scout-message").getByText("Showing saved results", { exact: false })).toHaveCount(0);
  if (process.env.CAPTURE) await page.screenshot({ path: "screenshots/doppel-error.png" });
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { name: "35 creators found" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Search again" })).toBeVisible();
  await expect(page.getByLabel("What are you putting out into the world?")).toHaveValue(fixture.storyline);
});

test("replays saved searches for reworded pickle and Dubai briefs", async ({ page }) => {
  await page.goto("/scout");
  const brief = page.getByLabel("What are you putting out into the world?");
  for (const [storyline, label] of [
    ["Launching crunchy deli pickles for sandwich fans. Find funny TikTok taste tests.", "Quirky pickle brand"],
    ["Launching a Dubai-style pistachio bar for dessert fans. Find playful TikTok taste tests.", "Dubai chocolate"],
  ]) {
    await brief.fill(storyline);
    await page.getByRole("button", { name: /^(Find my content twins|Search again)$/ }).click();
    const skip = page.getByRole("button", { name: "Skip, just search" });
    await skip.or(page.getByRole("heading", { name: "35 creators found" })).waitFor();
    if (await skip.isVisible()) await skip.click();
    await expect(page.getByRole("heading", { name: "35 creators found" })).toBeVisible();
    await expect(page.getByText(`Saved data · ${label}`)).toBeVisible();
    if (label === "Quirky pickle brand") {
      const country = page.getByRole("combobox", { name: "Where should I look?" });
      await country.fill("US");
      const filtered = page.waitForResponse("**/api/search");
      await country.press("Enter");
      expect((await (await filtered).json()).creators).toHaveLength(35);
      await page.getByRole("button", { name: "Remove United States" }).click();
      await expect(page.getByRole("heading", { name: "35 creators found" })).toBeVisible();
    }
    await expect(brief).toHaveValue(storyline);
  }
});

test("the Viewfinder hero animates with motion enabled", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await expect(page.getByRole("img", { name: /Doppel the Viewfinder/ })).toHaveCSS("animation-name", "viewfinder-hover");
});

test("the Viewfinder and logo share dark eyes and the torso has a standalone play mark", async ({ page }) => {
  await page.goto("/");
  const assets = await page.evaluate(async () => {
    const urls = [
      document.querySelector(".hero-mascot image")?.getAttribute("href"),
      document.querySelector<HTMLImageElement>(".wordmark-face")?.src,
    ];
    return Promise.all(urls.map(async (url) => {
      const svg = new DOMParser().parseFromString(await (await fetch(url!)).text(), "image/svg+xml");
      return {
        eyes: svg.querySelectorAll('circle[fill="#4F3192"]').length,
        highlights: svg.querySelectorAll('circle[fill="#FFFFFF"]').length,
        violetPaths: svg.querySelectorAll('path[fill="#4F3192"]').length,
        badges: svg.querySelectorAll("rect").length,
      };
    }));
  });
  expect(assets).toEqual([
    { eyes: 2, highlights: 2, violetPaths: 1, badges: 0 },
    { eyes: 2, highlights: 2, violetPaths: 0, badges: 0 },
  ]);
});

test("shows the creator monogram when a profile photo fails", async ({ page }) => {
  await page.route("**/api/search", async (route) => {
    const response = await route.fetch();
    const result = await response.json();
    result.creators[0].profilePictureUrl = new URL("/unavailable-avatar", route.request().url()).href;
    await route.fulfill({ response, json: result });
  });
  await page.route("**/unavailable-avatar", (route) => route.abort());
  await page.goto("/scout");
  await page.getByRole("button", { name: "Use example brief" }).click();
  await page.getByRole("button", { name: "Find my content twins" }).click();
  const avatar = page.locator(".avatar").first();
  await expect(avatar.locator("img")).toHaveCount(0);
  await expect(avatar).toHaveText("YN");
});

test("reruns a suggested angle and distinguishes partial results from a feed failure", async ({ page }) => {
  await page.route("**/api/search", async (route) => {
    const { storyline } = route.request().postDataJSON();
    if (storyline === "asdf vibes only 🫠") {
      await route.fulfill({ json: { source: "live", notice: null, creators: [], suggestedAngles: ["Snack reviews"] } });
    } else if (storyline === "Snack reviews") {
      const response = await route.fetch({
        postData: { storyline: "Launch a pistachio-kataifi chocolate bar in Dubai with food creators who make craveable chocolate break and taste-test videos." },
      });
      const result = await response.json();
      result.creators = [{ ...result.creators[0], matchType: "partial", matchedConcepts: ["pistachio kataifi"] }];
      await route.fulfill({ response, json: result });
    } else {
      await route.fulfill({ status: 502, json: { error: "Oriane search is temporarily unavailable." } });
    }
  });
  await page.goto("/scout");
  const brief = page.getByLabel("What are you putting out into the world?");
  await brief.fill("asdf vibes only 🫠");
  await page.getByRole("button", { name: "Find my content twins" }).click();
  await page.getByRole("button", { name: "Skip, just search" }).click();
  await expect(page.getByRole("heading", { name: "Nothing matched that one. Try a broader brief?" })).toBeVisible();
  await expect(page.getByText("Brief suggestions", { exact: true })).toBeVisible();
  await expect(page.getByText("Live Oriane results", { exact: true })).toHaveCount(0);
  if (process.env.CAPTURE) await page.screenshot({ path: "screenshots/doppel-empty.png" });
  await page.getByRole("button", { name: "Snack reviews" }).click();
  await expect(page.getByRole("heading", { name: "1 partial twin found" })).toBeVisible();
  await expect(page.getByText("Partial twin", { exact: true })).toBeVisible();
  await expect(page.getByText("The clips match part of your brief: pistachio kataifi.")).toBeVisible();
  await page.getByRole("button", { name: "View clips" }).click();
  await expect(page.getByRole("heading", { name: "Meet your partial twin." })).toBeVisible();
  await page.getByRole("button", { name: "Back to shortlist" }).click();
  await brief.fill("Find creators for scented candles");
  await page.getByRole("button", { name: "Search again" }).click();
  await page.getByRole("button", { name: "Skip, just search" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "The feed glitched." })).toBeVisible();
});

test("live shortlist explains a full niche match without a product mention", async ({ page }) => {
  await page.route("**/api/search", async (route) => {
    const response = await route.fetch({ postData: { storyline: fixture.storyline } });
    const result = await response.json();
    const [account] = result.creators;
    await route.fulfill({ response, json: { ...result, source: "live", scoring: "code-only", creators: [{
      ...account, matchType: "niche", scoreMode: "hybrid", styleReason: null,
      audienceScore: { reason: "This creator makes routines your audience already watches.",
        subSearches: ["niche_spoken"],
        breakdown: { audienceFit: 80, reach: 75, performance: 65, relevance: 45, recency: 90 },
        weights: { audienceFit: 35, reach: 20, performance: 20, relevance: 15, recency: 10 } },
    }] } });
  });
  await page.goto("/scout");
  await page.getByRole("button", { name: "Use example brief" }).click();
  await page.getByRole("button", { name: "Find my content twins" }).click();
  const card = page.locator(".creator-card").first();
  await expect(card).toContainText("This creator makes routines your audience already watches.");
  await expect(card.getByText("Fits your niche", { exact: true })).toBeVisible();
  await expect(card.getByText("Audience fit", { exact: true })).toBeVisible();
  await expect(card.getByText("Partial twin", { exact: true })).toHaveCount(0);
  await card.getByText("What do these scores mean?").click();
  await expect(card.getByText("Reach (20% weight)")).toBeVisible();
  await expect(card.getByText("Audience fit (35% weight)")).toBeVisible();
});

test("product visuals and quick replies reach the saved shortlist", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1120 });
  await page.goto("/scout");
  await page.getByRole("button", { name: "Use example brief" }).click();
  await page.locator('input[type="file"]').setInputFiles([
    "tests/media/product.png", "tests/media/product.mp4",
  ]);
  const visuals = page.getByRole("region", { name: "Product visuals" });
  await expect(visuals.locator('input[type="file"]')).toBeHidden();
  await expect(visuals.getByRole("img", { name: "product.png" })).toBeVisible();
  await expect(visuals.getByText("3 frames")).toBeVisible();
  const cue = page.getByRole("textbox", { name: "Visual cue" });
  await cue.fill("Green packaging");
  await page.getByRole("button", { name: "Save cue" }).click();
  await page.getByRole("button", { name: "Green packaging" }).click();
  await expect(cue).toHaveValue("Green packaging");
  await cue.fill("Green foil packaging");
  await page.getByRole("button", { name: "Save cue" }).click();
  if (process.env.CAPTURE) await page.screenshot({ path: "screenshots/doppel-visual-banner.png" });
  if (process.env.CAPTURE) await page.locator("#brief").screenshot({ path: "screenshots/doppel-brief.png" });
  await page.getByRole("button", { name: "Find my content twins" }).click();
  const nudge = page.getByRole("region", { name: "Doppel’s follow-up" });
  await expect(nudge).toBeVisible();
  await nudge.getByRole("button", { name: "First-bite thrill seekers" }).click();
  await nudge.getByRole("button", { name: "TikTok" }).click();
  if (process.env.CAPTURE) await page.locator("#brief").screenshot({ path: "screenshots/doppel-nudge.png" });
  let resume!: () => void;
  const pause = new Promise<void>((resolve) => { resume = resolve; });
  await page.route("**/api/search", async (route) => { await pause; await route.continue(); }, { times: 1 });
  const pending = page.waitForRequest("**/api/search");
  await page.getByRole("button", { name: "Search with my answers" }).click();
  expect((await pending).postDataJSON()).toMatchObject({
    visualNotes: ["Green foil packaging"], answers: ["audience: First-bite thrill seekers", "platform: TikTok"],
  });
  await expect(page.getByRole("status")).toContainText("Scrolling so you don't have to…");
  if (process.env.CAPTURE) await page.screenshot({ path: "screenshots/doppel-loading.png" });
  resume();
  await expect(page.getByRole("heading", { name: "35 creators found" })).toBeVisible();
  if (process.env.CAPTURE) {
    await page.locator(".creator-card").first().locator(".proof-image img").evaluateAll((images) =>
      Promise.all(images.map((img) => (img as HTMLImageElement).decode())));
    await page.screenshot({ path: "screenshots/doppel-shortlist.png" });
  }
  await page.getByRole("button", { name: "Build my campaign pack" }).click();
  await expect(page.getByText("Starter template")).toBeVisible();
  await expect(page.getByRole("button", { name: "Search again" })).toBeVisible();
  await expect(visuals.getByRole("img", { name: "product.png" })).toBeVisible();
  await visuals.getByRole("button", { name: "Remove product.mp4" }).click();
  await expect(visuals.getByText("3 frames")).toHaveCount(0);
});

test("an empty brief gets an inline hint and does not submit a search", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 950 });
  await page.goto("/scout");
  const storyline = page.getByRole("textbox", { name: "What are you putting out into the world?" });
  expect(await storyline.evaluate((input) => getComputedStyle(input, "::placeholder").color))
    .not.toBe(await storyline.evaluate((input) => getComputedStyle(input).color));
  let submitted = false;
  page.on("request", (request) => { if (/\/api\/(?:search|brief-follow-up)$/.test(request.url())) submitted = true; });
  await page.getByRole("button", { name: "Find my content twins" }).click();
  await expect(storyline).toBeFocused();
  await expect(storyline).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#brief").getByRole("alert")).toHaveText("Give me a line or two first ✍️");
  if (process.env.CAPTURE_BRIEF) await page.screenshot({ path: "screenshots/doppel-brief-validation-1440.png" });
  expect(submitted).toBe(false);
  await page.getByRole("button", { name: "Use example brief" }).click();
  await expect(page.locator("#brief").getByRole("alert")).toHaveCount(0);
});

test("hand soap is an honest fixture miss, even with a product photo and a follow-up answer", async ({ page }) => {
  await page.goto("/scout");
  await expect(page.getByText("This preview runs on saved searches to save credits.")).toBeVisible();
  await page.getByRole("textbox", { name: "What are you putting out into the world?" }).fill("Imy organic hand soap brand");
  await page.locator('input[type="file"]').setInputFiles("tests/media/product.png");
  await expect(page.getByText("Previews are ready.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Find my content twins" }).click();
  await page.getByRole("button", { name: "Quick demo" }).click();
  await page.getByRole("button", { name: "Search with my answers" }).click();
  await expect(page.getByText("Saved data", { exact: true })).toBeVisible();
  await expect(page.getByText("Live Oriane results", { exact: true })).toHaveCount(0);
  await page.getByRole("group", { name: "Saved search examples" }).getByRole("button", { name: "Quirky pickle brand" }).click();
  await expect(page.getByRole("heading", { name: "35 creators found" })).toBeVisible();
});

test("country controls scope shortlist proof to one or multiple saved locations", async ({ page }) => {
  await page.goto("/scout");
  const picker = page.locator(".scout-brief-panel").getByRole("combobox", { name: "Where should I look?" });
  await expect(picker).toHaveAttribute("placeholder", "Anywhere — or type a country");
  await page.getByRole("button", { name: "Use example brief" }).click();
  await page.getByRole("button", { name: "Find my content twins" }).click();
  await expect(page.getByRole("heading", { name: "35 creators found" })).toBeVisible();
  const country = (code: string) => fixture.search.data.results.find((clip) => clip.locationCountryCode === code)!.locationCountry!;
  for (const [code, codes] of [["US", ["US"]], ["AU", ["US", "AU"]]] as const) {
    await picker.fill(code === "US" ? country(code) : code);
    const option = page.getByRole("option", { name: country(code), exact: true });
    await expect(option).toBeVisible();
    const response = page.waitForResponse("**/api/search");
    if (code === "US") await option.click();
    else await picker.press("Enter");
    const ranked = await (await response).json() as import("../lib/shortlist-client").RankedSearch;
    const proof = ranked.creators.flatMap((creator) => creator.proofVideos);
    expect(proof.length).toBeGreaterThan(0);
    const found = new Set(proof.map((video) => fixture.search.data.results.find((clip) => clip.id === video.id)?.locationCountryCode));
    expect(codes.every((code) => found.has(code))).toBe(true);
    expect([...found].every((code) => code === null || codes.some((selected) => selected === code))).toBe(true);
    await expect(page.getByRole("button", { name: `Remove ${country(code)}` })).toBeVisible();
    await expect(picker).toBeFocused();
  }
  await picker.press("Backspace");
  await expect(page.getByRole("button", { name: "Remove Australia" })).toHaveCount(0);
  await page.getByRole("button", { name: "Remove United States" }).click();
  await expect(picker).toHaveAttribute("placeholder", "Anywhere — or type a country");
  await expect(page.getByRole("heading", { name: "35 creators found" })).toBeVisible();
  await picker.fill("Japan");
  await picker.press("Enter");
  await expect(page.getByRole("heading", { name: "8 creators found" })).toBeVisible();
  await page.getByRole("button", { name: "Remove Japan" }).click();
  await expect(page.getByRole("heading", { name: "35 creators found" })).toBeVisible();
});

for (const width of [1440, 390]) {
  test(`country lookup supports name and code with selected chips at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 950 });
    await page.goto("/scout");
    const picker = page.getByRole("combobox", { name: "Where should I look?" });
    await picker.fill("AU");
    await picker.press("Enter");
    await expect(page.getByRole("button", { name: "Remove Australia" })).toBeVisible();
    await picker.fill("JP");
    await expect(page.getByRole("option", { name: "Japan" })).toBeVisible();
    await picker.press("Enter");
    await expect(page.getByRole("button", { name: "Remove Japan" })).toBeVisible();
    await picker.fill("United");
    const list = page.getByRole("listbox", { name: "Countries" });
    await expect(list).toBeVisible();
    expect((await list.boundingBox())!.width).toBeCloseTo((await page.locator(".region-control").boundingBox())!.width - 2);
    if (process.env.CAPTURE_BRIEF) await page.locator(".region-filter").screenshot({ path: `screenshots/doppel-region-typeahead-${width}.png` });
    await picker.press("Escape");
    await expect(list).toHaveCount(0);
  });
}

test("campaign pack replays saved ideas and cites proof from the shortlist", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1010 });
  await page.goto("/scout");
  await page.getByRole("button", { name: "Use example brief" }).click();
  await page.getByRole("button", { name: "Find my content twins" }).click();
  await expect(page.getByRole("heading", { name: "35 creators found" })).toBeVisible();
  const proofUrls = await page.locator(".creator-card a").evaluateAll((links) => links.map((link) => (link as HTMLAnchorElement).href));
  await page.getByRole("button", { name: "Build my campaign pack" }).click();
  const pack = page.getByRole("region", { name: "Campaign pack" });
  await expect(pack.getByText("Saved data")).toBeVisible();
  await expect(pack.getByRole("heading", { name: "Content angles" })).toBeVisible();
  await expect(pack.locator("ol li")).toHaveCount(3);
  const links = pack.getByRole("link", { name: "Watch proof clip" });
  await expect(links).toHaveCount(3);
  for (const link of await links.all()) expect(proofUrls).toContain(await link.getAttribute("href"));
  if (process.env.CAPTURE) await page.screenshot({ path: "screenshots/doppel-campaign-pack.png" });
});

for (const width of [1440, 390]) {
  test(`opens the match and copies an edited, cited introduction at ${width}px`, async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.setViewportSize({ width, height: width === 1440 ? 1050 : 1220 });
    await page.goto("/scout");
    await page.getByRole("button", { name: "Use example brief" }).click();
    await page.getByRole("button", { name: "Find my content twins" }).click();
    const open = page.getByRole("button", { name: "View clips" }).first();
    await open.click();
    const drawer = page.getByRole("dialog", { name: "Creator match" });
    await expect(drawer.getByRole("heading", { name: "Meet your content twin." })).toBeFocused();
    await expect(drawer.getByText("Each score is out of 100.", { exact: false })).toBeVisible();
    await expect(drawer.getByText("Style assessment from Groq", { exact: false })).toBeVisible();
    if (process.env.CAPTURE) {
      await drawer.locator(".proof-image img").evaluateAll((images) => Promise.all(images.map((img) => (img as HTMLImageElement).decode())));
      await page.screenshot({ path: `screenshots/doppel-detail-${width}.png` });
    }
    await drawer.getByRole("button", { name: "Draft an introduction" }).click();
    const clip = drawer.getByRole("link", { name: "Watch selected clip" });
    const url = (await clip.getAttribute("href"))!;
    await drawer.getByRole("button", { name: "Write my draft" }).click();
    await expect(drawer.getByRole("heading", { name: "Your first move" })).toBeVisible();
    await expect(drawer.getByText("Saved data")).toBeVisible();
    const editor = drawer.getByLabel("Make it sound like you");
    expect(await editor.inputValue()).toContain(url);
    if (process.env.CAPTURE) await page.screenshot({ path: `screenshots/doppel-outreach-${width}.png` });
    await editor.fill("Loved your video!");
    await expect(drawer.getByRole("button", { name: "Copy DM" })).toBeDisabled();
    await drawer.getByRole("button", { name: "Restore clip link" }).click();
    await drawer.getByRole("button", { name: "Copy DM" }).click();
    await expect(drawer.getByRole("status")).toHaveText("Copied. Go get 'em.");
    await expect(drawer.getByRole("button", { name: "Copied. Go get 'em." })).toBeVisible();
    if (process.env.CAPTURE) await page.screenshot({ path: `screenshots/doppel-outreach-copied-${width}.png` });
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(url);
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("Loved your video!");
    await page.keyboard.press("Escape");
    await expect(drawer).not.toBeVisible();
    await expect(open).toBeFocused();
  });
}

test("selects the second clip and recovers from a draft request error", async ({ page }) => {
  await page.goto("/scout");
  await page.getByRole("button", { name: "Use example brief" }).click();
  await page.getByRole("button", { name: "Find my content twins" }).click();
  await page.locator(".creator-card").filter({ hasText: "@austineatsthings" })
    .getByRole("button", { name: "View clips" }).click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByRole("link", { name: /Watch video/ })).toHaveCount(2);
  await drawer.getByRole("button", { name: "Draft an introduction" }).click();
  const picker = drawer.getByLabel("Which clip caught your eye?");
  await picker.selectOption({ index: 1 });
  const url = (await drawer.getByRole("link", { name: "Watch selected clip" }).getAttribute("href"))!;
  let resume!: () => void;
  const pause = new Promise<void>((resolve) => { resume = resolve; });
  await page.route("**/api/campaign", async (route) => { await pause; await route.abort(); }, { times: 1 });
  await drawer.getByRole("button", { name: "Write my draft" }).click();
  await expect(drawer.getByRole("status")).toContainText("Writing a draft");
  resume();
  await expect(drawer.getByRole("alert")).toContainText("Couldn’t write the draft");
  await drawer.getByRole("button", { name: "Try again" }).click();
  await expect(drawer.getByText("Template draft")).toBeVisible();
  expect(await drawer.getByLabel("Make it sound like you").inputValue()).toContain(url);
});

test("shows the evidence empty states when no proof is available", async ({ page }) => {
  await page.route("**/api/search", async (route) => {
    const response = await route.fetch();
    const result = await response.json();
    result.creators[0].proofVideos = [];
    await route.fulfill({ response, json: result });
  });
  await page.goto("/scout");
  await page.getByRole("button", { name: "Use example brief" }).click();
  await page.getByRole("button", { name: "Find my content twins" }).click();
  await page.getByRole("button", { name: "View clips" }).first().click();
  const drawer = page.getByRole("dialog");
  await expect(drawer.getByText("No proof clips are available for this creator.")).toBeVisible();
  await drawer.getByRole("button", { name: "Draft an introduction" }).click();
  await expect(drawer.getByText("No clip to cite yet")).toBeVisible();
  await expect(drawer.getByRole("button", { name: "Write my draft" })).toHaveCount(0);
});

for (const width of [1440, 768]) {
  test(`editorial workspace keeps the brief and opens both drawers at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/scout");
    const form = page.locator(".scout-brief-panel");
    const shortlist = page.locator(".scout-shortlist");
    const brief = page.getByLabel("What are you putting out into the world?");
    const capture = async (state: string) => {
      if (process.env.CAPTURE) await page.screenshot({ path: `screenshots/doppel-editorial-${state}-${width}.png`, fullPage: state === "empty" });
    };
    const [left, right] = await Promise.all([form.boundingBox(), shortlist.boundingBox()]);
    expect(left!.width).toBe(width === 1440 ? 440 : 768);
    if (width === 1440) expect(right!.x).toBe(440);
    else expect(right!.y).toBeGreaterThanOrEqual(left!.y + left!.height);
    await expect(shortlist.locator(".shortlist-skeleton-row")).toHaveCount(3);
    await expect(form.getByText("Creator and video data from Oriane")).toBeVisible();
    await capture("empty");

    let resume!: () => void;
    const pause = new Promise<void>((resolve) => { resume = resolve; });
    await page.route("**/api/search", async (route) => { await pause; await route.continue(); }, { times: 1 });
    await form.getByRole("button", { name: "Use example brief" }).click();
    await form.getByRole("button", { name: "Find my content twins" }).click();
    await expect(shortlist.getByRole("status")).toContainText("Scrolling so you don't have to…");
    await expect(shortlist.locator(".shortlist-skeleton-row")).toHaveCount(5);
    await expect(shortlist.locator(".shortlist-skeleton-row i").first()).toHaveCSS("animation-name", "none");
    await expect(shortlist.getByRole("heading", { name: "02 — The shortlist" })).toBeInViewport();
    await capture("loading");
    resume();
    await expect(shortlist.getByRole("heading", { name: "Found your twins 👀" })).toBeVisible();
    await expect(form.getByText("Last search just now")).toBeVisible();
    await expect(brief).toHaveValue(fixture.storyline);
    await expect(brief).toBeEditable();
    const first = shortlist.locator(".creator-card").first();
    for (const label of ["Style fit", "Relevance", "Performance", "Consistency", "Recency"]) {
      await expect(first.getByText(label, { exact: true }).first()).toBeVisible();
    }
    await expect(first.locator(".overall-score-track > span")).toHaveCSS("animation-name", "none");
    await first.locator(".proof-image img").evaluateAll((images) => Promise.all(images.map((img) => (img as HTMLImageElement).decode().catch(() => undefined))));
    await capture("results");

    const open = first.getByRole("button", { name: "View clips" });
    await open.click();
    const drawer = page.getByRole("dialog");
    await expect(drawer).toHaveCSS("width", "560px");
    await expect(drawer.getByRole("heading", { name: "Meet your content twin." })).toBeFocused();
    await page.keyboard.press("Tab");
    expect(await drawer.evaluate((el) => el.contains(document.activeElement))).toBe(true);
    await capture("detail");
    await page.keyboard.press("Escape");
    await expect(drawer).not.toBeVisible();
    await expect(open).toBeFocused();
    await first.getByRole("button", { name: "Draft DM" }).click();
    await expect(drawer.getByRole("heading", { name: "Your first move" })).toBeFocused();
    await drawer.getByRole("button", { name: "Write my draft" }).click();
    await expect(drawer.getByRole("button", { name: "Copy DM" })).toBeVisible();
    await capture("outreach");
    await drawer.getByRole("button", { name: "Close creator match" }).click();
    await expect(drawer).not.toBeVisible();

    await brief.fill("Creators for a new running shoe.");
    await form.getByRole("button", { name: "Search again" }).click();
    await form.getByRole("button", { name: "Skip, just search" }).click();
    await expect(shortlist.getByRole("heading", { name: "Nothing matched that one. Try a broader brief?" })).toBeVisible();
    await capture("empty-results");
    await shortlist.getByRole("button", { name: "Edit my brief" }).click();
    await expect(brief).toBeFocused();
  });
}
