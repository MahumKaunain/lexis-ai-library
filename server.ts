import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini SDK with telemetry header
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not defined");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
};

// 1. Natural Language Search / Recommendation Endpoint
app.post("/api/search", async (req, res) => {
  try {
    const { query, mood, goal, readingLevel } = req.body;
    const ai = getGeminiClient();

    const systemInstruction = `You are a world-class academic advisor and literary mentor.
Your task is to recommend exactly 4 books that perfectly match the user's natural language search query, their current mood/mindset, their reading goal, and their reading level.
For each recommended book, provide highly detailed and structured information including a deep explanation of WHY this book matches them, key themes, the estimated difficulty of reading, and main key takeaway.
Do not recommend books that don't exist. Ensure the recommendations are rich, diverse, and directly address the user's situation.`;

    const modelPrompt = `
Recommend 4 books for:
- User Search Query: "${query || 'Any interesting books'}"
- Current Mood/Mindset: "${mood || 'Curious'}"
- Reading goal or focus: "${goal || 'Grow intellectually'}"
- Suggested Reading Level: "${readingLevel || 'Intermediate'}"
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: modelPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          description: "List of 4 highly accurate matched books.",
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              author: { type: Type.STRING },
              genre: { type: Type.STRING },
              matchPercentage: { type: Type.INTEGER, description: "A percentage from 75 to 100 based on core affinity." },
              matchExplanation: { type: Type.STRING, description: "Detailed summary explaining why this book matches their mood, goal, or query." },
              difficulty: { type: Type.STRING, description: "Difficulty level: 'Gentle', 'Moderate', or 'Rigorous'." },
              keyThemes: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "3 key concepts or themes."
              },
              keyTakeaway: { type: Type.STRING, description: "The single most impactful concept they will learn from this book." }
            },
            required: ["title", "author", "genre", "matchPercentage", "matchExplanation", "difficulty", "keyThemes", "keyTakeaway"]
          }
        }
      }
    });

    const resultsText = response.text;
    res.json(JSON.parse(resultsText || "[]"));
  } catch (error: any) {
    console.error("Error in /api/search:", error);
    res.status(500).json({ error: error.message || "Failed to search books using AI." });
  }
});

// 2. Summary & Deeper Reading Insights Generation Endpoint
app.post("/api/summary", async (req, res) => {
  try {
    const { title, author } = req.body;
    if (!title) {
      return res.status(400).json({ error: "Book title is required." });
    }
    const ai = getGeminiClient();

    const systemInstruction = `You are an expert reading guide, summarizing books for students to maximize retention and active understanding.
Summarize the book comprehensively but concisely.
Provide 4 main key insights, practical advice on HOW to read this book (active reading strategy), and 3 deep theoretical questions/reflection prompts that would help the user understand the thesis better.`;

    const modelPrompt = `Provide a comprehensive guide, key insights, and deep reflection prompts for the book: "${title}" by ${author || 'unknown author'}.`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: modelPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            mainConceptSummary: { type: Type.STRING, description: "A beautiful, rich 2-3 sentence overview of the core thesis of the book." },
            insights: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Exactly 4 high-value key structural insights or summaries of major arguments."
            },
            readingStrategy: { type: Type.STRING, description: "Practical instructions on how a student should approach reading this books (e.g. speed, highlighting, specific frameworks)." },
            reflectionPrompts: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "3 deep, personalized, challenging questions/prompts that inspire critical thinking and active reflection."
            }
          },
          required: ["mainConceptSummary", "insights", "readingStrategy", "reflectionPrompts"]
        }
      }
    });

    const resultsText = response.text;
    res.json(JSON.parse(resultsText || "{}"));
  } catch (error: any) {
    console.error("Error in /api/summary:", error);
    res.status(500).json({ error: error.message || "Failed to generate AI insights." });
  }
});

// 3. Guided Review Assistant draft Endpoint
app.post("/api/review-guide", async (req, res) => {
  try {
    const { bookTitle, bookAuthor, userThoughts, tone } = req.body;
    if (!bookTitle) {
      return res.status(400).json({ error: "Book title is required." });
    }
    const ai = getGeminiClient();

    const systemInstruction = `You are a writing assistant specialized in helping scholars draft deep, high-quality, structured reviews.
Do not invent facts about the book but translate and expand the user's raw, unstructured thoughts into a cohesive, structured review draft based on the selected tone.
Tones can be:
- Academic: Analytical, robust vocabulary, focusing on argumentative structure, paradigms, and contribution to the field.
- Thoughtful/Reflective: Warm, personal, examining how the concepts applied to practical life or changed perspectives.
- Critical: Analytical, questioning assumptions, focusing on gaps, counter-arguments, or contradictions.
- Casual/Conversational: Accessible, direct, friendly, focusing on key takeaways and simple reactions.

Provide the response in structured JSON with distinct sections so the client can edit or select pieces easily.`;

    const modelPrompt = `
Draft a book review draft for:
- Book: "${bookTitle}" by ${bookAuthor || 'unknown'}
- Raw thoughts from reader: "${userThoughts || 'Extremely interesting book, taught me a lot about active focus and personal resilience.'}"
- Intended Tone: "${tone || 'Thoughtful/Reflective'}"
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: modelPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            titleSuggestion: { type: Type.STRING, description: "An elegant, captivating title for the review." },
            sectionSummary: { type: Type.STRING, description: "1-2 sentences summarizing the book's core premise in a polished way." },
            sectionAnalysis: { type: Type.STRING, description: "A detailed paragraph expanding the reader's thoughts into a structured analysis." },
            sectionPersonalReflection: { type: Type.STRING, description: "A deep personal connection reflecting the reader's goal and level." },
            sectionConclusion: { type: Type.STRING, description: "A strong closing paragraph with recommendation rating guidance." }
          },
          required: ["titleSuggestion", "sectionSummary", "sectionAnalysis", "sectionPersonalReflection", "sectionConclusion"]
        }
      }
    });

    const resultsText = response.text;
    res.json(JSON.parse(resultsText || "{}"));
  } catch (error: any) {
    console.error("Error in /api/review-guide:", error);
    res.status(500).json({ error: error.message || "Failed to generate review draft." });
  }
});

// Configure Vite or Static Assets serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Lexis Server] Running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});
