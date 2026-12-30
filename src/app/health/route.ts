import { connection } from "next/server";

export async function GET() {
  await connection();
  return Response.json({
    status: "ok",
    aiConfigured: Boolean(process.env.GEMINI_API_KEY),
    model: process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  });
}
