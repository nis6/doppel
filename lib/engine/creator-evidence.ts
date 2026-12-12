import type { OrianeContent } from "../oriane/types.ts";
import { briefSubject, fallbackPlan, topicWords } from "./plan.ts";

const official = /(?:^|[\s._-])official\b|official$|\b(?:official (?:account|page)|find us (?:\w+['’]? ){0,2}(?:in|at)|available at participating|company|corporation|inc|nonprofit|501c3)\b/iu;
const paid = /#(?:ad|sponsored|paidpartnership)\b|\b(?:paid partnership|sponsored by)\b/iu;
const promotion = /\b(?:shop now|order now|pre[ -]?order|use (?:my |our )?code|link in bio|available (?:now|in stores|nationwide)|now available|we(?:'ve| have) launched|our new|introducing our)\b/iu;
const creatorFormat = /\b(?:how to make|recipe|ingredients|taste[ -]?test|food review|first bite|i (?:made|tried|ate|went|love|turned)|let['’]s (?:make|try|taste)|trying|mukbang|foodie|foodtiktok|food blogger|food releases & reviews)\b/iu;

export function isOfficialAccount(clip: OrianeContent) {
  return official.test([clip.profileHandle, clip.profileDisplayName, clip.profileBio].filter(Boolean).join(" "));
}

export function briefEvidence(storyline: string) {
  const plan = fallbackPlan(storyline);
  const subject = topicWords(briefSubject(storyline)).filter((word) => word.length > 2);
  const food = plan.category === "Food and drink";
  const keywords = (food ? plan.spokenKeywords.slice(0, 2) : []).map(topicWords);
  const tags = keywords.map((words) => words.join(""));
  return (clip: OrianeContent) => {
    const caption = [clip.caption, clip.title].filter(Boolean).join(" ");
    const transcript = clip.media.flatMap((item) => item.transcript ?? []).join(" ");
    const profile = [clip.profileHandle, clip.profileDisplayName, clip.profileBio].filter(Boolean).join(" ");
    const capWords = new Set(topicWords(caption));
    const textWords = new Set([...capWords, ...topicWords(transcript)]);
    const matches = (words: Set<string>) => keywords.some((terms) => terms.every((term) => words.has(term)))
      || subject.filter((term) => words.has(term)).length >= Math.min(subject.length, 2);
    const markedTopic = matches(capWords)
      || clip.hashtags.some((tag) => tags.some((topic) => topic && tag.toLowerCase().includes(topic)));
    const creator = creatorFormat.test([caption, transcript, profile].join(" "));
    const brand = isOfficialAccount(clip);
    const promo = promotion.test(caption);
    const sponsored = paid.test(caption);
    let factor = 1;
    if (food && subject.length) {
      const spokenTopic = matches(textWords);
      if (!markedTopic && !spokenTopic) factor = clip.matchedQueries.includes("visual") ? 0.40 : 0.15;
      else if (!markedTopic && !creator) factor = clip.matchedQueries.includes("visual") ? 0.60 : 0.25;
      else if (!creator) factor = 0.78;
    }
    if (brand) factor *= 0.30;
    if (promo || sponsored) factor *= creator ? 0.85 : 0.55;
    return factor;
  };
}
