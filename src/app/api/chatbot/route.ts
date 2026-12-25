import { NextResponse } from "next/server";

const CHATBOT_API_URL =
  process.env.CHATBOT_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8000";

export async function GET() {
  try {
    const res = await fetch(`${CHATBOT_API_URL}/health`, {
      cache: "no-store",
    });
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      {
        status: "offline",
        detail:
          "Chatbot Python backend is not running. Start it with .\\chatbot_cust\\start.ps1",
      },
      { status: 503 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const query = typeof body?.query === "string" ? body.query.trim() : "";
    const topK = typeof body?.top_k === "number" ? body.top_k : 3;

    if (query.length < 2) {
      return NextResponse.json(
        { detail: "Please enter at least 2 characters." },
        { status: 400 }
      );
    }

    const res = await fetch(`${CHATBOT_API_URL}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ query, top_k: topK }),
      cache: "no-store",
    });

    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  } catch {
    return NextResponse.json(
      {
        detail:
          "Unable to reach Blackdrip RAG API at http://127.0.0.1:8000. Run .\\chatbot_cust\\start.ps1 first.",
      },
      { status: 503 }
    );
  }
}
