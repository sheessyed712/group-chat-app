import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
const MODEL_NAME = "gemini-2.5-flash";

// 1. Predictive Typing: Suggest 3 short next-word / next-phrase completions
export const generatePredictiveSuggestions = async (partialText, recentUserMessages = []) => {
  const styleContext =
    recentUserMessages.length > 0
      ? `Match this user's casual/formal tone and emoji style based on their recent messages: ${JSON.stringify(recentUserMessages.slice(-5))}`
      : "Keep the tone natural, friendly, and concise.";

  const prompt = `
You are an autocomplete engine inside a real-time chat app.
Given the user's incomplete message below, predict 3 short, natural continuations (1 to 4 words each) that could immediately follow what they typed.
Do NOT repeat the words already typed. Return ONLY the continuation phrases.
${styleContext}

Incomplete message: "${partialText}"
`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        description: "3 short next-word or next-phrase continuations",
        items: { type: Type.STRING }
      },
      temperature: 0.4
    }
  });

  return JSON.parse(response.text || "[]");
};

// 2. Smart Replies: Generate 3 quick-reply buttons for an incoming message
export const generateSmartReplies = async (incomingMessage, recentUserMessages = []) => {
  const styleContext =
    recentUserMessages.length > 0
      ? `Adapt the replies to match this user's writing style and emoji usage from their past messages: ${JSON.stringify(recentUserMessages.slice(-5))}`
      : "Keep replies polite, conversational, and concise.";

  const prompt = `
You are a smart-reply assistant inside a messaging app.
Generate 3 short, natural, distinct reply options (under 8 words each) that a user could tap to reply to the incoming message below.
Ensure replies are appropriate, safe, and context-aware.
${styleContext}

Incoming message: "${incomingMessage}"
`;

  const response = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.ARRAY,
        description: "3 short smart reply suggestions",
        items: { type: Type.STRING }
      },
      temperature: 0.6
    }
  });

  return JSON.parse(response.text || "[]");
};