import type { NichePlan, SearchPlan } from "../oriane/types.ts";

const stopWords = new Set([
  "a", "am", "an", "and", "are", "at", "be", "by", "for", "from", "i", "in", "into", "is", "it", "of", "on",
  "my", "our", "that", "the", "their", "them", "this", "to", "we", "who", "with", "you", "your",
  "brand", "campaign", "creator", "creators", "find", "launch", "launching", "product", "video", "videos", "want",
  "fun", "playful", "quirky",
]);

const foodTerms = /\b(?:bake|baking|beverage|bread|cake|candy|chocolate|coffee|cookie|dessert|dill|drink|flavor|food|fruit|ice cream|kataifi|kombucha|matcha|noodle|pickle|pistachio|recipe|sauce|snack|soda|tea|yogurt)s?\b/i;
const angles = ["recipe", "taste test", "review"];
const lifestyle = {
  label: "Lifestyle",
  queries: ["lifestyle vlog", "day in my life", "daily routine"],
  evidence: ["lifestyle", "lifestyle creator", "lifestyle vlog", "day in my life", "daily routine", "weekly vlog"],
};

export function creatorNiche(subject: string) {
  if (/\b(?:soap|(?:hand|body|face)[\s-]+wash|(?:skin|hair)[\s-]*care|candle|shampoo|lip gloss|makeup|beauty|fragrance)s?\b/i.test(subject)) return {
    label: "Lifestyle and self-care",
    queries: ["self care routine", "get ready with me", "everything shower"],
    evidence: [...lifestyle.evidence, "self care", "self care routine", "clean beauty", "home routine",
      "skincare", "skincare routine", "get ready with me", "grwm", "everything shower", "body care routine", "night routine"],
  };
  if (foodTerms.test(subject)) return {
    label: "Food and drink",
    queries: ["easy recipe", "food review", "mukbang"],
    evidence: ["recipe", "easy recipe", "food review", "mukbang", "foodie", "food creator", "taste test", "home cooking"],
  };
  if (/\b(?:dog|puppy|pet|cat)s?\b/i.test(subject)) return {
    label: "Pets",
    queries: ["dog care", "pet routine", "pet product review"],
    evidence: ["dog care", "pet routine", "pet product review", "pet care", "dog training", "cat care"],
  };
  if (/\b(?:fitness|gym|workout|running|yoga)\b/i.test(subject)) return {
    label: "Fitness",
    queries: ["workout routine", "fitness vlog", "training session"],
    evidence: ["workout routine", "fitness vlog", "training session", "running routine", "gym routine", "yoga practice"],
  };
  return lifestyle;
}

export function withNicheQueries(plan: SearchPlan, subject: string) {
  const niche = creatorNiche(subject);
  const keywords = [...new Set([...plan.spokenKeywords.slice(0, 5), ...niche.queries])].slice(0, 8);
  const broad = withKeywords({
    ...plan,
    category: niche.label,
    visualDescription: `Independent ${niche.label.toLowerCase()} creators filming routines or talking on camera, including content related to ${subject}.`.slice(0, 300),
  }, keywords);
  return { ...broad, hashtags: [...new Set([...niche.queries.map((query) => query.replaceAll(" ", "")),
    ...(niche.evidence.includes("grwm") ? ["grwm"] : []), ...broad.hashtags, ...plan.hashtags])].slice(0, 8) };
}

const scentModifier = /^(.+?)[-\s](?:scented|flavou?red)\s+/i;
const dubaiChocolate = /\bdubai(?:[\s-]+style[\s-]+|[\s-]*)chocolate\b/i;
const dubaiChocolateAlias = "Dubai chocolate";
const pistachioKataifiBar = "pistachio kataifi chocolate bar";

function isDubaiChocolateProduct(phrase: string) {
  const name = phrase.match(dubaiChocolate);
  return name?.index === 0 && ["", "bar", "bars"].includes(topicWords(phrase.slice(name[0].length)).join(" "));
}

function namesDubaiChocolate(heads: string[], brief: string) {
  const sentences = brief.split(/[.!?\n]+/u).map((sentence) => sentence.trim());
  const explicitNames = sentences.map((sentence) =>
    sentence.match(/^it(?:['’]s| is)\s+(?:(?:a|an|the)\s+)?(.+)$/i)?.[1] ?? "");
  if ([...heads, ...explicitNames].some(isDubaiChocolateProduct)) return true;

  return heads.some((head) => topicWords(head).join(" ") === pistachioKataifiBar)
    && sentences.some((sentence) => /\blaunch(?:es|ing)? in Dubai\b/i.test(sentence)
      || ` ${topicWords(sentence).join(" ")} `.includes(` ${pistachioKataifiBar} in dubai `));
}

export function codeNichePlan(baseline: SearchPlan, subject: string, brief: string, additionalHeads: string[] = []): NichePlan {
  const head = subject.replace(scentModifier, "");
  const fitness = /\b(?:protein|gym|workout|fitness)\b/i.test(brief);
  const niche = creatorNiche(fitness ? "fitness" : head);
  const selfCare = niche.label === "Lifestyle and self-care";
  const nicheTerms = selfCare
    ? ["self care", "home reset", "skincare routine", "get ready with me", "bathroom refresh", "everything shower"]
    : [...new Set([...niche.queries, ...niche.evidence])].slice(0, 6);
  const nicheHashtags = [...new Set([...nicheTerms, ...(selfCare ? ["grwm", "clean girl aesthetic"] : niche.evidence)]
    .map((term) => term.replace(/[^a-z0-9]/gi, "").toLowerCase()))].slice(0, 8);
  const normalizedHead = ` ${topicWords(head).join(" ")} `;
  const heads = [head, ...additionalHeads];
  const establishedNames = namesDubaiChocolate(heads, brief) ? [dubaiChocolateAlias] : [];
  const productKeywords = productCategory(head)?.queries ?? baseline.spokenKeywords.filter((term) =>
    ` ${topicWords(term).join(" ")} `.includes(normalizedHead));
  const variants = heads.map(joinProductWords).filter((term, index) => term !== heads[index]);
  const productTerms = [...new Set([...heads, ...establishedNames, ...variants, ...productKeywords.filter((term) => !/\b(?:recipe|taste test|review)$/i.test(term)),
    `${head} review`].map((term) => term.slice(0, 66)))].slice(0, 4);
  return {
    productTerms, nicheTerms, nicheHashtags,
    visualDescription: selfCare ? "An aesthetic morning routine in a bright bathroom, filmed by a lifestyle creator."
      : niche.label === "Fitness" ? "A fitness creator films a gym routine and what they eat around their workout."
      : `A creator films a typical ${niche.label.toLowerCase()} video: ${niche.queries.join(", ")}.`,
  };
}

export function mergeNichePlans(baseline: NichePlan, refined: NichePlan | null, subject: string, modifiers: string[]): NichePlan {
  if (!refined) return baseline;
  const modifierOnly = new Set([...modifiers, subject.match(scentModifier)?.[1] ?? ""]
    .filter(Boolean).map((term) => topicWords(term).join(" ")));
  const productTerms = new Map<string, string>();
  const allowsDubaiChocolate = baseline.productTerms.includes(dubaiChocolateAlias);
  for (const term of [...baseline.productTerms, ...refined.productTerms]) {
    const key = term.toLowerCase();
    const literal = topicWords(term).join(" ").replace(/\s+(?:recipes?|reviews?|taste tests?)$/i, "");
    const isBaselineTerm = baseline.productTerms.includes(term);
    if (!modifierOnly.has(literal) && !productTerms.has(key) && (isBaselineTerm || allowsDubaiChocolate || !dubaiChocolate.test(term))) {
      productTerms.set(key, term);
    }
  }
  return { ...refined, productTerms: [...productTerms.values()] };
}

export function topicWords(text: string) {
  return text.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.map((word) =>
    word.length > 4 ? word.replace(/(?:ies|(?<!s)s)$/u, (ending) => ending === "ies" ? "y" : "") : word) ?? [];
}

export function cleanBriefLead(text: string) {
  return text.trimStart().replace(/^(?:imy|i\s+my)\s+/i, "");
}

const joinedProducts = {
  handsoap: "hand soap", bodywash: "body wash", facewash: "face wash",
  lipgloss: "lip gloss", haircare: "hair care", skincare: "skin care",
} as const;

export function normalizeProductWords(text: string) {
  return text.replace(/\b(?:handsoap|bodywash|facewash|lipgloss|haircare|skincare)\b/gi,
    (word) => joinedProducts[word.toLowerCase() as keyof typeof joinedProducts]);
}

function joinProductWords(term: string) {
  return Object.entries(joinedProducts).reduce((phrase, [joined, split]) =>
    phrase.replace(new RegExp(`\\b${split}\\b`, "gi"), joined), term);
}

export function productCategory(subject: string) {
  if (/\b(?:hand[\s-]+(?:soap|wash)|(?:organic|handmade)\s+soaps?)\b/i.test(subject)) {
    return {
      evidence: ["hand soap", "hand wash", "organic soap", "handmade soap"],
      queries: ["hand soap", "hand wash", "organic soap", "handmade soap", "organic soap review"],
    };
  }
}

export function withKeywords(plan: Omit<SearchPlan, "spokenKeywords" | "hashtags">, spokenKeywords: string[]): SearchPlan {
  return {
    ...plan, spokenKeywords,
    hashtags: [...new Set(spokenKeywords.map((phrase) => phrase.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "")))]
      .filter((tag) => tag.length > 2),
  };
}

export function briefSubject(storyline: string) {
  const intro = cleanBriefLead(storyline).split(/\s+(?:with|for|who|where)\b|[.!?]/iu, 1)[0];
  const phrases = (intro.toLowerCase().match(/[\p{L}\p{N}-]+/gu) ?? [])
    .map((word) => stopWords.has(word) ? "|" : word).join(" ").split("|").map((phrase) => phrase.trim()).filter(Boolean);
  return (phrases.find((phrase) => foodTerms.test(phrase)) ?? phrases[0] ?? "").slice(0, 66);
}

export function fallbackPlan(storyline: string): SearchPlan {
  storyline = cleanBriefLead(storyline);
  const quoted = Array.from(storyline.matchAll(/["“]([^"”]{2,66})["”]/gu), ([, phrase]) => phrase);
  const runs = storyline
    .toLowerCase()
    .split(/[^\p{L}\p{N}-]+/u)
    .reduce<string[][]>((phrases, token) => {
      if (!token || stopWords.has(token)) {
        if (phrases[phrases.length - 1].length) phrases.push([]);
      } else {
        phrases[phrases.length - 1].push(token);
      }
      return phrases;
    }, [[]])
    .flatMap((tokens) => {
      if (tokens.length <= 3) return tokens.length ? [tokens.join(" ")] : [];
      return tokens.slice(0, -1).map((_, i) => tokens.slice(i, i + 2).join(" "));
    });
  const phrases = [...new Set([...quoted, ...runs].map((phrase) => phrase.trim().slice(0, 66)))].slice(0, 5);
  const subject = briefSubject(storyline);
  const category = productCategory(subject);
  const food = foodTerms.test(subject) || foodTerms.test(storyline);
  const core = subject.replace(/-/g, " ");
  const foodParts = core.split(" ");
  const product = foodParts.length > 2 ? foodParts.slice(0, 2).join(" ") : core;
  const location = storyline.match(/\bin ((?:[A-Z][\p{L}-]*\s*){1,3})/u)?.[1].trim().toLowerCase();
  const ingredient = foodParts.findLast((word) => foodTerms.test(word));
  const foodKeywords = [
    product,
    ...(location && ingredient ? [location + " " + ingredient]
      : core !== product ? [core] : foodParts.length === 1 && !core.endsWith("s") ? [core + "s"] : []),
    ...angles.map((angle) => product + " " + angle),
  ].filter((phrase) => phrase.length <= 66);
  const spokenKeywords = category ? [...new Set([subject, ...category.queries])].slice(0, 5)
    : food && subject ? [...new Set([...quoted, ...foodKeywords])].slice(0, 5)
    : phrases.length ? phrases : [storyline.slice(0, 66)];

  return withKeywords({
    category: food ? "Food and drink" : "Unspecified",
    audience: "Unspecified",
    tone: "Unspecified",
    visualDescription: category ? `An independent creator showing, testing or reviewing ${core} on camera.`
      : food && subject
      ? `A food creator making, tasting or reviewing ${core} on camera. Close-ups of the food and the creator trying it.`
      : storyline.slice(0, 300),
    followerRange: { min: 1000, max: 10_000_000 },
  }, spokenKeywords);
}

export function anchorPlan(plan: SearchPlan, baseline: SearchPlan, subject: string): SearchPlan {
  const anchors = topicWords(subject);
  if (!anchors.length) return plan;
  const onTopic = (text: string) => {
    const words = topicWords(text);
    return anchors.some((word) => words.includes(word));
  };
  const reserved = baseline.category === "Food and drink" || productCategory(subject) ? 2 : 1;
  const keywords = [...new Set([...baseline.spokenKeywords.slice(0, reserved),
    ...plan.spokenKeywords.filter(onTopic), ...baseline.spokenKeywords])].slice(0, 5);
  const tags = [...new Set([...baseline.hashtags, ...plan.hashtags.filter((tag) =>
    anchors.some((word) => tag.toLowerCase().includes(word)))])].slice(0, 8);
  return {
    ...plan,
    spokenKeywords: keywords,
    hashtags: tags,
    visualDescription: onTopic(plan.visualDescription) ? plan.visualDescription : baseline.visualDescription,
  };
}
