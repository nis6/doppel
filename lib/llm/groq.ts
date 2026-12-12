import "server-only";
import OpenAI from "openai";
import { zodResponseFormat } from "openai/helpers/zod";
import { z } from "zod";
import { doppelSystem } from "./persona.ts";

const largeModel = "openai/gpt-oss-120b";
const smallModel = "openai/gpt-oss-20b";
type Budget = { maxTokens: number };

async function request<T>({ maxTokens }: Budget, call: (settings: {
  client: OpenAI; model: string; max_completion_tokens: number; reasoning_effort: "low";
}) => Promise<T>): Promise<T | null> {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) return null;
  const client = new OpenAI({ apiKey, baseURL: "https://api.groq.com/openai/v1", maxRetries: 0, timeout: 10_000 });
  const model = process.env.LLM_MODEL === smallModel ? smallModel : largeModel;
  try {
    return await call({ client, model, max_completion_tokens: maxTokens, reasoning_effort: "low" });
  } catch {
    return null;
  }
}

export function structured<T extends z.ZodType>(
  name: string,
  schema: T,
  instruction: string,
  input: unknown,
  accept: (value: z.output<T>) => boolean,
  budget: Budget,
) {
  return request(budget, async ({ client, ...settings }) => {
    const response = await client.chat.completions.create({
      ...settings,
      messages: [
        { role: "system", content: doppelSystem(instruction) },
        { role: "user", content: JSON.stringify(input) },
      ],
      response_format: zodResponseFormat(schema, name),
    });
    const content = response.choices[0]?.message.content;
    if (!content) throw new Error("Groq returned no content");
    const result = schema.parse(JSON.parse(content));
    if (!accept(result)) throw new Error("Groq output did not match the request");
    return result;
  });
}

export function generateText(instruction: string, input: unknown, budget: Budget) {
  return request(budget, async ({ client, ...settings }) => {
    const response = await client.chat.completions.create({
      ...settings,
      messages: [
        { role: "system", content: doppelSystem(instruction) },
        { role: "user", content: JSON.stringify(input) },
      ],
    });
    const content = response.choices[0]?.message.content?.trim();
    if (!content || content.length > 2000 || /[\p{N}]/u.test(content)) {
      throw new Error("Groq returned an invalid draft");
    }
    return content;
  });
}
