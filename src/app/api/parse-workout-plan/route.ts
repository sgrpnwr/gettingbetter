import { auth } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

const PROMPT = `You are a fitness assistant. The user has uploaded a photo of a handwritten workout plan.

Extract the workout schedule and return it as a JSON object. The schedule should map each day of the week to a plan with a name and list of exercises.

Return ONLY valid JSON with no markdown, no explanation. The format must be exactly:
{
  "monday":    { "name": "<day name or empty string>", "exercises": ["<exercise>", ...] },
  "tuesday":   { "name": "<day name or empty string>", "exercises": ["<exercise>", ...] },
  "wednesday": { "name": "<day name or empty string>", "exercises": ["<exercise>", ...] },
  "thursday":  { "name": "<day name or empty string>", "exercises": ["<exercise>", ...] },
  "friday":    { "name": "<day name or empty string>", "exercises": ["<exercise>", ...] },
  "saturday":  { "name": "<day name or empty string>", "exercises": ["<exercise>", ...] },
  "sunday":    { "name": "<day name or empty string>", "exercises": ["<exercise>", ...] }
}

Rules:
- If a day is a rest day, set name to "Rest Day" and exercises to [].
- If a day is not mentioned, set name to "" and exercises to [].
- Capitalize exercise names properly (e.g. "Bench Press", "Squat").
- Day name examples: "Push Day", "Pull Day", "Leg Day", "Upper Body", "Rest Day", etc.
- Only include actual exercises (e.g. "Bench Press", "Deadlift"), not sets/reps info.`;

export async function POST(request: Request) {
  const { userId } = await auth();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return NextResponse.json({ error: "Gemini API key not configured" }, { status: 500 });

  const body = await request.json();
  const { imageBase64, mimeType } = body as { imageBase64: string; mimeType: string };

  if (!imageBase64 || !mimeType) {
    return NextResponse.json({ error: "Missing image data" }, { status: 400 });
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

  const result = await model.generateContent([
    { text: PROMPT },
    { inlineData: { mimeType, data: imageBase64 } },
  ]);

  const text = result.response.text().trim();

  // Strip markdown code fences if present
  const cleaned = text.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim();

  let parsed: Record<string, { name: string; exercises: string[] }>;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    return NextResponse.json({ error: "Failed to parse Gemini response", raw: text }, { status: 422 });
  }

  return NextResponse.json({ plan: parsed });
}
