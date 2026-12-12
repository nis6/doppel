import type { OrianeContent, OrianeSearchResponse, SearchPlan } from "../oriane/types.ts";
import { briefSubject, cleanBriefLead, fallbackPlan, productCategory, topicWords, withKeywords } from "./plan.ts";

const filler = /^(?:a|an|the|luxury|premium|quirky|fun|playful|vibes?|only|please|asdf\w*|qwerty\w*)\b[\s-]*/i;
const descriptors = /^(glow[- ]in[- ]the[- ]dark|sentient|talking|invisible)\s+(.+)$/i;
const mashup = /^(.+?)\s+(?:that\s+(?:smells?|tastes?|looks?)\s+like|(?:scented|flavou?red)\s+with|(?:meets|crossed with)|x|\+)\s+(.+)$/i;
const crossover = /^(.+?\b(?:hot sauce|sauce|drink|snack|candy|soda|coffee))\s+((?:lip gloss|lip balm|perfume|cologne|soap|shampoo|candle)s?)$/i;
const obscure = /^(?:ok(?:ay)?|hello|hi|anything|something|whatever|random|help|idk|lol|test|untitled)$/i;

function clean(text: string) {
  let phrase = text.trim().replace(/[^\p{L}\p{N}]+$/gu, "");
  while (filler.test(phrase)) phrase = phrase.replace(filler, "");
  return phrase.trim();
}

export function analyzeBrief(storyline: string) {
  const intro = clean(cleanBriefLead(storyline).split(/\s+(?:for|who|where)\b|[.!?]/iu, 1)[0]
    .replace(/^(?:(?:i am|i'm|we are|we're)\s+)?(?:launch(?:ing)?|introduc(?:e|ing)|sell(?:ing)?)\s+/i, ""));
  const pair = intro.match(mashup) ?? intro.match(crossover);
  const feature = intro.match(descriptors);
  const primary = clean(briefSubject(storyline)).replace(/\s+(?:reviews?|recipes?|taste tests?|creators?)$/i, "");
  const product = feature ? clean(feature[2].replace(/\s+(?:subscription|service|brand)$/iu, "")) : primary;
  const concepts = (pair ? pair.slice(1).map(clean) : feature ? [product, feature[1].replaceAll("-", " ")] : [product])
    .filter((concept) => /\p{L}/u.test(concept) && !obscure.test(concept));
  const isMashup = concepts.length > 1;
  const category = concepts.length === 1 ? productCategory(concepts[0]) : undefined;
  const suggestions = concepts.length ? concepts.slice(0, pair ? 2 : 1).map((concept) => concept.toLowerCase())
    : ["Snack reviews", "Skincare routines", "Pet product demos"];
  if (category) suggestions.push(...category.evidence.filter((term) => !suggestions.includes(term)).slice(0, 2));
  else if (concepts.length === 1 || feature) suggestions.push(`${suggestions[0]} reviews`);
  if (pair) {
    const baseline = fallbackPlan(storyline);
    const keywords = suggestions.flatMap((concept) => [concept, `${concept} review`]).filter((term) => term.length <= 66);
    return { concepts, isMashup, suggestions, primaryOnly: false, related: [], broaderPlan: null, plan: {
      ...baseline, spokenKeywords: keywords,
      hashtags: suggestions.map((term) => term.replace(/[^\p{L}\p{N}]/gu, "")),
      visualDescription: `Independent creators making or reviewing ${suggestions.join(" or ")}.`.slice(0, 300),
    } };
  }
  const plan = fallbackPlan(feature && product ? product : storyline);
  return { concepts, isMashup, suggestions, primaryOnly: Boolean(feature), plan,
    related: category?.evidence ?? [], broaderPlan: category ? withKeywords(plan, category.queries) : null };
}

export function matchBrief(brief: ReturnType<typeof analyzeBrief>, clip: OrianeContent) {
  const caption = topicWords([clip.title, clip.caption].filter(Boolean).join(" ")).join(" ");
  const transcript = topicWords(clip.media.flatMap((item) => item.transcript ?? []).join(" ")).join(" ");
  const screenText = clip.media.flatMap((item) => item.onScreenText ?? []).map((text) => topicWords(text).join(" "));
  const tags = clip.hashtags.map((tag) => topicWords(tag).join(""));
  function includesPhrase(phrase: string) {
    const tokens = topicWords(phrase);
    if (!tokens.length) return false;
    const words = tokens.join(" ");
    const query = ` ${words} `;
    return [caption, transcript, ...screenText].some((text) => ` ${text} `.includes(query)) || tags.includes(tokens.join(""));
  }
  const concepts = brief.concepts.filter(includesPhrase);
  if (brief.isMashup) {
    if (concepts.length === brief.concepts.length) return { matchType: "full" as const, matchedConcepts: concepts };
    if (concepts.length && (!brief.primaryOnly || concepts.includes(brief.concepts[0]))) {
      return { matchType: "partial" as const, matchedConcepts: concepts };
    }
    return null;
  }
  const alternates = brief.plan.category === "Food and drink" ? brief.plan.spokenKeywords.slice(0, 2) : [];
  if (concepts.length || alternates.some(includesPhrase)) {
    return { matchType: "full" as const, matchedConcepts: concepts.length ? concepts : alternates.filter(includesPhrase) };
  }
  const related = brief.related.filter(includesPhrase);
  return related.length ? { matchType: "partial" as const, matchedConcepts: related } : null;
}

export async function broadenEmptySearch(brief: ReturnType<typeof analyzeBrief>, plan: SearchPlan,
  search: OrianeSearchResponse, retrieveText: (plan: SearchPlan) => Promise<OrianeSearchResponse>) {
  if (!brief.broaderPlan || search.data.results.some((clip) => matchBrief(brief, clip))) return { plan, search };
  const broader = { ...brief.broaderPlan, followerRange: plan.followerRange };
  try {
    return { plan: broader, search: await retrieveText(broader) };
  } catch {
    return { plan, search };
  }
}
