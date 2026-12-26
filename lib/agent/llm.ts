import type { ChatMsg, Model } from "./loop";
// Gemini and Groq both accept the OpenAI chat format.
export const callModel: Model = async (messages, tools) => {
  const groq = process.env.LLM_PROVIDER === "groq";
  const url = groq ? "https://api.groq.com/openai/v1/chat/completions" : "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions";
  const key = groq ? process.env.GROQ_API_KEY : process.env.GEMINI_API_KEY;
  const model = process.env.LLM_MODEL || (groq ? "" : "gemini-3.5-flash-lite");
  if (!key) throw new Error(`Set ${groq ? "GROQ" : "GEMINI"}_API_KEY`);
  if (!model) throw new Error("Set LLM_MODEL to a Groq model that supports tool use");
  const res = await fetch(url, {
    method: "POST",
    headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
    body: JSON.stringify({ model, messages, tools }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`Model request failed (${res.status}): ${(await res.text()).slice(0, 200)}`);
  // The message is returned whole, so provider extras on tool calls are sent back unchanged.
  return (await res.json()).choices[0].message as ChatMsg;
};
