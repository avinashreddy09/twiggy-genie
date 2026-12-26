// Restrictions said in chat can only tighten the profile.
export type Limits = { diet: string; allergens: string[] };
export type DishFacts = { veg_type: string; is_jain_friendly: boolean; allergens: string[] };
const TERMS: Record<string, string> = {
  peanut: "peanuts?|moongphali|mungfali|verkadalai|kadalai|palli|kappalandi|shenga|kadale", dairy: "dairy|milk|lactose|doodh|paal|paalu|haalu", gluten: "gluten|wheat|gehun|godhumai|godhuma|godhambu|gahu|godhi", soy: "soya?",
  shellfish: "shellfish|prawns?|crab", sesame: "sesame", egg: "eggs?|anda|muttai|guddu|mutta|motte", nut: "nuts?",
};
const REFUSE = "nahi|nahin|nako|vendam|venda|vaddu|vaddhu|beda";
const MALAYALAM = /\b(?:enikku|venda|athe|sheri|njan)\b/;
export function limitsFrom(profile: Limits, userMessages: string[]): Limits {
  const text = userMessages.join(". ").toLowerCase();
  const allergens = new Set(profile.allergens);
  const any = Object.values(TERMS).join("|");
  for (const [tag, t] of Object.entries(TERMS)) {
    const re = new RegExp(`\\b(?:no|without|avoid|allergic to)\\s+(?:(?:${any})(?:\\s*,\\s*|\\s+(?:or|and)\\s+))*(?:${t})\\b|\\b(?:${t})[- ](?:free|allergy)\\b`);
    // Romanized Indian languages put the refusal after the food: "peanut nahi", "haalu beda".
    // "venam" refuses in Tamil but means "want" in Malayalam, so it is skipped in Malayalam messages.
    const after = (refusals: string) => new RegExp(`\\b(?:${t})(?:(?:\\s*,\\s*|\\s+(?:aur|and|or)\\s+)(?:${any}))*(?:\\s+(?:wala|bilkul|bhi))?\\s+(?:${refusals})\\b`);
    const refused = userMessages.some((m) => {
      const low = m.toLowerCase();
      return after(MALAYALAM.test(low) ? REFUSE : `${REFUSE}|venam|venaam`).test(low);
    });
    if (re.test(text) || refused) allergens.add(tag);
  }
  let diet = profile.diet;
  const said = (words: string) => new RegExp(`\\b(?:${words})\\b(?!\\s+(?:nahi|nahin|illa|nako|venda|vaddu|beda))`).test(text);
  if (/\b(?:i'?m|i am|pure|only)\s+(?:a\s+)?jain\b/.test(text)) diet = "jain";
  else if (diet !== "jain" && /\b(?:i'?m|i am|pure|only)\s+(?:a\s+)?veg(?:etarian)?\b/.test(text)) diet = "veg";
  if (said("jain khana")) diet = "jain";
  else if (diet !== "jain" && said("shudh shakahari|saivam|saiva sappadu")) diet = "veg";
  return { diet, allergens: [...allergens] };
}
export function violation(d: DishFacts, l: Limits): string | null {
  const hit = d.allergens.find((a) => l.allergens.some((x) => a === x || (x === "nut" && /(^|_|\s)nuts?$/.test(a))));
  if (hit) return `Contains allergen: ${hit} [ALLERGEN]`;
  const ok = l.diet === "nonveg" || (l.diet === "eggetarian" ? d.veg_type !== "nonveg" : d.veg_type === "veg" && (l.diet !== "jain" || d.is_jain_friendly));
  return ok ? null : `Dish does not fit a ${l.diet} diet [DIET_MISMATCH]`;
}
