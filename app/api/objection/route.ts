import { NextRequest, NextResponse } from "next/server";
import {
  dealInitialHands,
  evaluateCardLocally,
  OBJECTION_TOPICS,
  ObjectionCard,
  ObjectionTopic,
  pickRandomTopic,
} from "@/lib/objection-ai";

async function tryGeminiJson<T>(prompt: string): Promise<T | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
        apiKey
      )}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.85,
          },
        }),
      }
    );

    if (!res.ok) return null;
    const data = await res.json();
    const rawText: string | undefined =
      data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) return null;
    return JSON.parse(rawText) as T;
  } catch {
    return null;
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const action = body?.action as "roll" | "judge";

    if (action === "roll") {
      const excludeId =
        typeof body?.excludeId === "string" ? body.excludeId : undefined;

      // Coba gunakan Gemini AI jika GEMINI_API_KEY tersedia di .env.local
      const aiTopic = await tryGeminiJson<{
        category: string;
        title: string;
        openingStatement: string;
        cards: Array<{
          title: string;
          argument: string;
          points: number;
          strength: "strong" | "weak";
          judgeReply: string;
          followUp: string;
          tag: string;
        }>;
      }>(
        `Buat 1 topik debat edukasi seru & ramah anak SD (usia 7-12 tahun) dalam Bahasa Indonesia, beserta tepat 6 kartu sanggahan (4 strong, 2 weak) dengan poin 20, 25, atau 30.
Format JSON wajib:
{
  "category": "Lingkungan | Teknologi | Pancasila | Sekolah",
  "title": "pertanyaan topik singkat",
  "openingStatement": "1 kalimat pembuka hakim",
  "cards": [
    {
      "title": "maks 3 kata",
      "argument": "1 kalimat sanggahan jelas",
      "points": 25,
      "strength": "strong",
      "judgeReply": "1 kalimat komentar hakim",
      "followUp": "1 kalimat lanjutan diskusi hakim",
      "tag": "Fakta | Solusi | Nilai | Opini | Risiko"
    }
  ]
}`
      );

      if (aiTopic && Array.isArray(aiTopic.cards) && aiTopic.cards.length >= 6) {
        const topic: ObjectionTopic = {
          id: `ai-${Date.now()}`,
          category: aiTopic.category || "Edukasi",
          title: aiTopic.title,
          openingStatement: aiTopic.openingStatement,
          cards: aiTopic.cards.map((c, idx) => ({
            id: `ai-card-${Date.now()}-${idx}`,
            title: c.title,
            argument: c.argument,
            points: [20, 25, 30].includes(Number(c.points))
              ? Number(c.points)
              : 25,
            strength: c.strength === "weak" ? "weak" : "strong",
            judgeReply: c.judgeReply,
            followUp: c.followUp,
            tag: c.tag || (c.strength === "weak" ? "Opini" : "Fakta"),
          })),
        };
        const { p1Hand, p2Hand } = dealInitialHands(topic);
        return NextResponse.json({
          source: "ai",
          topic,
          p1Hand,
          p2Hand,
        });
      }

      // Fallback lokal kaya & instan jika tanpa GEMINI_API_KEY
      const topic = pickRandomTopic(excludeId);
      const { p1Hand, p2Hand } = dealInitialHands(topic);
      return NextResponse.json({
        source: "local",
        topic,
        p1Hand,
        p2Hand,
      });
    }

    if (action === "judge") {
      const topicId = String(body?.topicId ?? "");
      const card = body?.card as ObjectionCard | undefined;
      const existingTitles = Array.isArray(body?.existingTitles)
        ? (body.existingTitles as string[])
        : [];
      const topic: ObjectionTopic =
        (body?.topic as ObjectionTopic | undefined) ??
        OBJECTION_TOPICS.find((t) => t.id === topicId) ??
        OBJECTION_TOPICS[0];

      if (!card) {
        return NextResponse.json(
          { error: "Kartu tidak ditemukan" },
          { status: 400 }
        );
      }

      const verdict = evaluateCardLocally(topic, card, existingTitles);
      return NextResponse.json({ verdict });
    }

    return NextResponse.json({ error: "Aksi tidak dikenal" }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses data permainan" },
      { status: 500 }
    );
  }
}
