import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

// Порядок: найбільший RPD/RPM першим
// Джерело: Rate limits table з AI Studio
const MODELS = [
  "gemini-3.1-flash-lite",          // 15 RPM, 500 RPD
  "gemma-4-26b-it",                 // 15 RPM, 1500 RPD
  "gemma-4-26b",
  "gemma-4-31b-it",                 // 15 RPM, 1500 RPD
  "gemma-4-31b",
  "gemini-2.5-flash-lite",          // 10 RPM, 20 RPD
  "gemini-2.5-flash",               // 5 RPM, 20 RPD
  "gemini-3.5-flash",               // 5 RPM, 20 RPD
  "gemini-3-flash",                 // 5 RPM, 20 RPD
  "gemini-2.5-flash-preview-05-20", // preview alias
  "gemini-2.5-flash-latest",
];

export async function generateWithFallback(prompt: string): Promise<string> {
  let lastError: unknown;

  for (const modelName of MODELS) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent(prompt);
      console.log(`[Gemini] used model: ${modelName}`);
      return result.response.text();
    } catch (err: unknown) {
      const status = (err as { status?: number })?.status;
      if (status === 429 || status === 404) {
        console.warn(`[Gemini] ${modelName} unavailable (${status}), trying next...`);
        lastError = err;
        continue;
      }
      throw err;
    }
  }

  throw lastError ?? new Error("All Gemini models exhausted");
}
