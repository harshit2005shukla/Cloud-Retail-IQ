import { NextResponse } from "next/server";

// Stopwords set (Portuguese + English)
const STOPWORDS = new Set([
  "a", "o", "os", "as", "um", "uma", "de", "do", "da", "dos", "das", "em", "no", "na",
  "por", "para", "com", "sem", "e", "ou", "mas", "que", "se", "eu", "voce", "meu", "minha",
  "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for", "with", "is", "was"
]);

// Topic keywords dictionary
const TOPIC_RULES: Record<string, { name: string; keywords: string[] }> = {
  delivery_delay: {
    name: "Delivery Delay & Logistics",
    keywords: ["atraso", "demorou", "prazo", "entrega", "dias", "correios", "transportadora", "chegou", "demora", "late", "delay", "shipping"],
  },
  product_defect: {
    name: "Defective & Low Quality Product",
    keywords: ["defeito", "quebrado", "qualidade", "fraco", "estragou", "quebrou", "ruim", "plastico", "funcionou", "broken", "defect", "flaw"],
  },
  wrong_item: {
    name: "Incorrect Item Delivered",
    keywords: ["errado", "modelo", "veio", "diferente", "foto", "trocado", "anuncio", "propaganda", "wrong", "incorrect", "mismatch"],
  },
  packaging_damage: {
    name: "Damaged Packaging & Shipping",
    keywords: ["embalagem", "caixa", "amassada", "danificada", "rasgada", "aberta", "riscado", "damaged", "box", "package"],
  },
  seller_service: {
    name: "Poor Seller Communication & Support",
    keywords: ["vendedor", "suporte", "contato", "responde", "atendimento", "reembolso", "devolucao", "seller", "refund", "support"],
  },
  missing_parts: {
    name: "Missing Parts & Documentation",
    keywords: ["faltando", "pecas", "manual", "nota", "fiscal", "incompleto", "acessorios", "missing", "invoice", "parts"],
  },
};

const POSITIVE_KEYWORDS = new Set([
  "excelente", "otimo", "bom", "recomendo", "rapido", "perfeito", "parabens", "adorei",
  "maravilhoso", "impecavel", "satisfacao", "great", "excellent", "fast", "perfect", "love", "good", "satisfied"
]);

const NEGATIVE_KEYWORDS = new Set([
  "pessimo", "ruim", "horrivel", "atraso", "quebrado", "defeito", "errado", "enganosa",
  "propaganda", "estragado", "terrible", "bad", "broken", "horrible", "delay", "defect", "worst"
]);

function cleanText(raw: string): string {
  return raw
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // strip accents
    .replace(/[^a-zA-Z\s]/g, " ")     // keep alpha
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !STOPWORDS.has(w))
    .join(" ");
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const rawText = body.text;

    if (!rawText || typeof rawText !== "string" || rawText.trim().length === 0) {
      return NextResponse.json({ error: "Text is required" }, { status: 400 });
    }

    const cleaned = cleanText(rawText);
    const tokens = cleaned.split(" ").filter(Boolean);

    // Calculate keyword scores
    let posScore = 0;
    let negScore = 0;

    for (const t of tokens) {
      if (POSITIVE_KEYWORDS.has(t)) posScore += 1;
      if (NEGATIVE_KEYWORDS.has(t)) negScore += 1;
    }

    // Determine predicted sentiment
    let sentiment: "positive" | "neutral" | "negative" = "neutral";
    let confidence = 0.65;
    let probPositive = 0.20;
    let probNeutral = 0.60;
    let probNegative = 0.20;

    if (posScore > negScore) {
      sentiment = "positive";
      const margin = posScore - negScore;
      confidence = Math.min(0.98, 0.75 + margin * 0.08);
      probPositive = confidence;
      probNegative = Math.max(0.02, (1 - confidence) * 0.3);
      probNeutral = Math.max(0.02, 1 - probPositive - probNegative);
    } else if (negScore > posScore) {
      sentiment = "negative";
      const margin = negScore - posScore;
      confidence = Math.min(0.98, 0.78 + margin * 0.08);
      probNegative = confidence;
      probPositive = Math.max(0.02, (1 - confidence) * 0.3);
      probNeutral = Math.max(0.02, 1 - probNegative - probPositive);
    } else {
      sentiment = "neutral";
      confidence = 0.60;
      probNeutral = 0.60;
      probPositive = 0.20;
      probNegative = 0.20;
    }

    // Determine detected topic if negative or neutral
    let detectedTopic: string | null = null;
    let detectedTopicId: string | null = null;
    let highestMatches = 0;

    for (const [tid, defn] of Object.entries(TOPIC_RULES)) {
      const matchCount = tokens.filter((t) => defn.keywords.includes(t)).length;
      if (matchCount > highestMatches) {
        highestMatches = matchCount;
        detectedTopic = defn.name;
        detectedTopicId = tid;
      }
    }

    if (!detectedTopic && sentiment === "negative") {
      detectedTopic = "General Quality Issue";
      detectedTopicId = "general_quality";
    }

    return NextResponse.json({
      text: rawText,
      cleanedText: cleaned,
      sentiment,
      confidence: Math.round(confidence * 100) / 100,
      probabilities: {
        positive: Math.round(probPositive * 100) / 100,
        neutral: Math.round(probNeutral * 100) / 100,
        negative: Math.round(probNegative * 100) / 100,
      },
      detectedTopic,
      detectedTopicId,
      keyTokens: tokens.filter((t) => POSITIVE_KEYWORDS.has(t) || NEGATIVE_KEYWORDS.has(t)),
    });
  } catch (error: any) {
    console.error("NLP sentiment error:", error);
    return NextResponse.json({ error: "Sentiment analysis failed", details: error.message }, { status: 500 });
  }
}
