import type { OrianeContent } from "../oriane/types.ts";
import { briefSubject, cleanBriefLead, creatorNiche, fallbackPlan, productCategory, topicWords } from "./plan.ts";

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
  const crossoverMatch = intro.match(crossover);
  const pair = intro.match(mashup) ?? crossoverMatch;
  const isProductPair = Boolean(pair && !crossoverMatch && !/\s(?:that\s+(?:smells?|tastes?|looks?)\s+like|(?:scented|flavou?red)\s+with)\s/i.test(pair[0]));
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
    return { concepts, isMashup, suggestions, primaryOnly: false, related: [], directTerms: [], niche: creatorNiche(concepts[0] ?? ""),
      productHead: crossoverMatch?.[2] ?? concepts[0],
      additionalProductHeads: isProductPair ? concepts.slice(1) : [],
      productModifiers: isProductPair ? [] : [clean(crossoverMatch ? pair[1] : pair[2])], plan: {
      ...baseline, spokenKeywords: keywords,
      hashtags: suggestions.map((term) => term.replace(/[^\p{L}\p{N}]/gu, "")),
      visualDescription: `Independent creators making or reviewing ${suggestions.join(" or ")}.`.slice(0, 300),
    } };
  }
  const plan = fallbackPlan(feature && product ? product : storyline);
  return { concepts, isMashup, suggestions, primaryOnly: Boolean(feature), plan, niche: creatorNiche(product), productHead: product,
    additionalProductHeads: [], productModifiers: feature ? [feature[1]] : [],
    directTerms: category ? ["hand soap", "hand wash"] : [],
    related: category?.evidence ?? [] };
}

export function matchBrief(brief: ReturnType<typeof analyzeBrief>, clip: OrianeContent) {
  const caption = topicWords([clip.title, clip.caption].filter(Boolean).join(" ")).join(" ");
  const transcript = topicWords(clip.media.flatMap((item) => item.transcript ?? []).join(" ")).join(" ");
  const screenText = clip.media.flatMap((item) => [...(item.onScreenText ?? []), item.caption ?? ""]).map((text) => topicWords(text).join(" "));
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
    if (concepts.length === brief.concepts.length) return { matchType: "full" as const, matchedConcepts: concepts, productMention: true };
    const related = brief.niche.evidence.filter(includesPhrase);
    if (related.length) return { matchType: "full" as const, matchedConcepts: related, productMention: false };
    if (concepts.length && (!brief.primaryOnly || concepts.includes(brief.concepts[0]))) {
      return { matchType: "partial" as const, matchedConcepts: concepts, productMention: false };
    }
    return null;
  }
  const alternates = brief.plan.category === "Food and drink" ? brief.plan.spokenKeywords.slice(0, 2) : [];
  const direct = concepts.length ? concepts : [...brief.directTerms, ...alternates].filter(includesPhrase);
  if (direct.length) {
    return { matchType: "full" as const, matchedConcepts: direct, productMention: true };
  }
  const related = [...new Set([...brief.related, ...brief.niche.evidence])].filter(includesPhrase);
  return related.length ? { matchType: "full" as const, matchedConcepts: related, productMention: false } : null;
}
