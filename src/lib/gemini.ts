import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

// Ordered by RPM/RPD — highest quota first
const MODELS = [
  "gemini-2.0-flash",               // 15 RPM, 1500 RPD
  "gemini-2.0-flash-lite",          // 30 RPM, 1500 RPD
  "gemini-1.5-flash",               // 15 RPM, 1500 RPD
  "gemini-1.5-flash-8b",            // 15 RPM, 1500 RPD
  "gemini-2.5-flash-preview-05-20", // 10 RPM, 500 RPD
  "gemini-2.5-flash",               // 10 RPM, 500 RPD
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
      if (status === 400 || status === 404 || status === 429 || status === 503) {
        console.warn(`[Gemini] ${modelName} unavailable (${status}), trying next...`);
        lastError = err;
        continue;
      }
      throw err;
    }
  }

  throw lastError ?? new Error("All Gemini models exhausted");
}
