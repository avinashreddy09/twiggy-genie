// Picks the language for the messages the server writes itself.
export type Lang = "en" | "hi" | "ta" | "te" | "ml" | "mr" | "kn";
// Order matters: Malayalam also uses "oru" and "venam", and Marathi also uses "nahi".
// Yes words shared between languages ("seri", "sari", "ha") are left out, so the earlier language is kept.
const MARKERS: [Lang, RegExp][] = [
  ["te", /\b(naaku|kavali|vaddu|vaddhu|avunu|sare|sarey|cheyandi)\b/i],
  ["ml", /\b(enikku|venda|athe|sheri|njan)\b/i],
  ["kn", /\b(nanage|beku|bekku|beda|howdu|ondu|maadi)\b/i],
  ["mr", /\b(mala|pahije|hoy|nako|aahe)\b/i],
  ["ta", /\b(venum|vendum|venam|venaam|oru|aama|aam|illa|enakku|enaku|irukka|pannunga|pannu|sollunga)\b/i],
  ["hi", /\b(mujhe|chahiye|chahie|hai|kya|karo|kardo|nahi|nahin|haan|haa|ji|kuch|mera|chahta|chahti|wala|bhai)\b/i],
];

/** Newest first. A bare "ok" or "yes" keeps the earlier language; a longer English message switches back. */
export function langOf(userMessages: string[]): Lang {
  for (const m of [...userMessages].reverse()) {
    const hit = MARKERS.find(([, re]) => re.test(m));
    if (hit) return hit[0];
    if (m.trim().split(/\s+/).length >= 3) return "en";
  }
  return "en";
}

export const TEXT = {
  en: {
    preview: (t: unknown) => `Here is your order. Total ₹${t}. Reply "yes" to place it.`,
    amount: (t: unknown) => `This order is ₹${t}, which is above ₹2000. Reply "yes" if that amount is fine; you will then see the preview.`,
    placed: (id: string, t: unknown) => `Order placed. ID ${id}, total ₹${t}.`,
    swapHint: "",
    error: "I couldn't do that:",
    invalid: "That confirmation is no longer valid. Ask for the preview again.",
  },
  hi: {
    preview: (t: unknown) => `Yeh raha aapka order. Total ₹${t}. Order confirm karne ke liye 'yes' ya 'haan' likhiye.`,
    amount: (t: unknown) => `Yeh order ₹${t} ka hai, jo ₹2000 se zyada hai. Amount theek hai toh 'yes' ya 'haan' likhiye, phir preview dikhega.`,
    placed: (id: string, t: unknown) => `Order place ho gaya. ID ${id}, total ₹${t}.`,
    swapHint: " Confirm karne ke liye 'yes' ya 'haan' likhiye.",
    error: "Yeh nahi ho paya:",
    invalid: "Yeh confirmation ab valid nahi hai. Preview dobara maangiye.",
  },
  ta: {
    preview: (t: unknown) => `Idho unga order. Total ₹${t}. Order confirm panna 'yes' or 'aama' type pannunga.`,
    amount: (t: unknown) => `Indha order ₹${t}, ₹2000-ku mela. Amount okay na 'yes' or 'aama' type pannunga, appuram preview varum.`,
    placed: (id: string, t: unknown) => `Order place aayiduchu. ID ${id}, total ₹${t}.`,
    swapHint: " Confirm panna 'yes' or 'aama' type pannunga.",
    error: "Idha panna mudiyala:",
    invalid: "Indha confirmation ippo valid illa. Preview marupadiyum kelunga.",
  },
  te: {
    preview: (t: unknown) => `Idi mee order. Total ₹${t}. Order confirm cheyadaniki 'avunu' leda 'yes' type cheyandi.`,
    amount: (t: unknown) => `Ee order ₹${t}, ₹2000 kanna ekkuva. Amount okay aithe 'avunu' leda 'yes' type cheyandi, tarvata preview vastundi.`,
    placed: (id: string, t: unknown) => `Order place ayyindi. ID ${id}, total ₹${t}.`,
    swapHint: " Confirm cheyadaniki 'avunu' leda 'yes' type cheyandi.",
    error: "Idi cheyalekapoyanu:",
    invalid: "Ee confirmation ippudu valid kaadu. Preview malli adagandi.",
  },
  ml: {
    preview: (t: unknown) => `Ithaa ningalude order. Total ₹${t}. Order confirm cheyyan 'athe' allenkil 'yes' type cheyyuka.`,
    amount: (t: unknown) => `Ee order ₹${t} aanu, ₹2000-il kooduthal. Amount okay aanenkil 'athe' allenkil 'yes' type cheyyuka, pinne preview varum.`,
    placed: (id: string, t: unknown) => `Order place aayi. ID ${id}, total ₹${t}.`,
    swapHint: " Confirm cheyyan 'athe' allenkil 'yes' type cheyyuka.",
    error: "Ithu cheyyan pattiyilla:",
    invalid: "Ee confirmation ippol valid alla. Preview veendum chodikkuka.",
  },
  mr: {
    preview: (t: unknown) => `Hi tumchi order. Total ₹${t}. Order confirm karnyasathi 'ho' kiva 'yes' type kara.`,
    amount: (t: unknown) => `Hi order ₹${t} chi aahe, ₹2000 peksha jast. Amount barobar asel tar 'ho' kiva 'yes' type kara, mag preview disel.`,
    placed: (id: string, t: unknown) => `Order place zali. ID ${id}, total ₹${t}.`,
    swapHint: " Confirm karnyasathi 'ho' kiva 'yes' type kara.",
    error: "He karta aala nahi:",
    invalid: "He confirmation aata valid nahi. Preview parat maga.",
  },
  kn: {
    preview: (t: unknown) => `Idu nimma order. Total ₹${t}. Order confirm maadalu 'howdu' athava 'yes' type maadi.`,
    amount: (t: unknown) => `Ee order ₹${t}, ₹2000 kinta hechu. Amount sari iddare 'howdu' athava 'yes' type maadi, nantara preview barutte.`,
    placed: (id: string, t: unknown) => `Order place aagide. ID ${id}, total ₹${t}.`,
    swapHint: " Confirm maadalu 'howdu' athava 'yes' type maadi.",
    error: "Idannu maadalu aagalilla:",
    invalid: "Ee confirmation eega valid alla. Preview matte keli.",
  },
};
