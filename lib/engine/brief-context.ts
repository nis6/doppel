import { briefSubject } from "./plan.ts";

export interface BriefQuestion {
  field: "product" | "audience" | "vibe" | "platform";
  question: string;
  options: string[];
}

export interface BriefNudge {
  reaction: string;
  questions: BriefQuestion[];
}

const audienceChips = {
  pet: ["Pup spa regulars", "Dog park crew", "Dog birthday planners"],
  beauty: ["Gloss collectors", "One-swipe makeup crew", "Bold lip regulars"],
  food: ["First-bite thrill seekers", "Pantry remixers", "Snack-gift people"],
  pickle: ["Snack girlies", "BBQ dads", "Pickle-on-everything people"],
  other: ["Early adopters", "Already-in-the-know regulars", "Friends buying it as a gift"],
};
const pet = /\b(?:dogs?|cats?|pets?|pupp(?:y|ies))\b/i;
const beauty = /\b(?:lip gloss|lipstick|makeup|perfume|skincare|serum|mascara|beauty)\b/i;
const food = /\b(?:chocolate|coffee|cookie|kombucha|matcha|pickle|sauce|snack|sourdough|soda|tea|yogurt)s?\b/i;
const platformOptions = ["TikTok", "Instagram", "YouTube"];
const stockCopy = /\b(?:foodies|snack enthusiasts|health[\s\p{Pd}\u00ad]+conscious|high[\s\p{Pd}\u00ad]+end dog lovers|beauty enthusiasts|target demographic|target audience|facebook)\b/iu;

export function refineNudge(generated: BriefNudge, fallback: BriefNudge): BriefNudge {
  if (stockCopy.test(generated.reaction) || generated.questions.some(({ field, question, options }) =>
    field !== "platform" && [question, ...options].some((part) => stockCopy.test(part)))) return fallback;
  const platform = fallback.questions.find(({ field }) => field === "platform");
  return { ...generated, questions: generated.questions.map((question) =>
    question.field === "platform" && platform ? platform : question) };
}

export function briefNudge(storyline: string, visualNotes: string[] = []): BriefNudge {
  const style = /\b(?:quirky|playful|funny|calm|minimal|luxury|luxurious|cozy|craveable|retro|neon|gritty|sleek|pastel|bold|taste.tests?|reviews?|recipes?|demos?|tutorials?)\b/i;
  const context = visualNotes.join("; ");
  const found = briefSubject(storyline);
  const product = /^(?:(?:asdf|idk|new|vibes?|only|something|stuff|help|looking|cool|launch|go|viral)\s*)+$/i.test(found) || !found ? "" : found;
  const category = pet.test(product) ? "pet" : beauty.test(product) ? "beauty"
    : /\bpickles?\b/i.test(product) ? "pickle" : food.test(product) ? "food" : "other";
  const name = product.length > 40 ? product.slice(0, 40).replace(/\s+\S*$/, "") : product;
  const subject = name || "your launch";
  const questions: BriefQuestion[] = [];
  if (!product) {
    questions.push({ field: "product", question: context ? "What product should I focus on in those visuals?" : "What are we launching? Give me the product in a few words.", options: [] });
  }
  if (!/\b(?:aimed at|target(?:ing)?|(?:customers|audience|people)\s*(?:are\b|who\b|:))|\bfor\s+(?!(?:[\w-]+\s+)?creators?\b|videos?\b|content\b|(?:[\w-]+\s+)?launch\b|(?:a|an|my|our|the)\s+(?:new\s+)?\w+\s*(?:\.|$))\w+/i.test(storyline)) {
    questions.push({ field: "audience", question: category === "pickle" ? "Who’s crunching these first?"
      : category === "pet" ? `Who’s treating their pet to ${subject}?`
        : category === "beauty" ? `Who’s putting ${subject} straight in their makeup bag?`
          : `Who should see ${subject} and think, “That’s for me”?`, options: audienceChips[category] });
  }
  if (!style.test(storyline) && !style.test(context)) {
    questions.push({ field: "vibe", question: `How should creators show off ${subject}?`, options: category === "beauty"
      ? ["Gloss swatches", "Get ready with me", "Wear test"] : category === "pet"
        ? ["Grooming routine", "First sniff", "Day-in-the-life"] : category === "food" || category === "pickle"
          ? category === "pickle" ? ["Crunchy ASMR", "Chaotic taste tests", "Fridge-raid recipes"]
            : ["First-bite reactions", "Pantry remix", "Snack reviews"] : ["Quick demo", "First impressions", "Day-in-the-life"] });
  }
  if (!/\b(?:tiktok|instagram|reels|youtube|shorts)\b/i.test(storyline)) {
    questions.push({ field: "platform", question: category === "pickle" ? "Which feed gets the first crunch?"
      : category === "beauty" ? "Which feed gets the first swipe?" : "Which feed gets the first look?", options: platformOptions });
  }
  return { reaction: category === "pickle" ? `A ${name} launch? This needs a good crunch on camera.`
    : name ? `Okay, ${name}. I’m already picturing the first clip.`
    : "I’m in. Give me a little more to go on and I’ll find the right twins.", questions: questions.slice(0, 3) };
}

export function combineBrief(storyline: string, notes: string[] = [], answers: string[] = []) {
  return [storyline, notes.length && `Product visual context: ${notes.join("; ")}.`,
    answers.length && `Follow-up context: ${answers.join("; ")}.`].filter(Boolean).join("\n");
}
