import { GoogleGenAI } from "@google/genai";
import { env } from "./env.js";

const geminiClient = new GoogleGenAI({
  apiKey: env.geminiApiKey,
});

export default geminiClient;

