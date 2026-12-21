import { describe, it, expect, afterEach, vi } from "vitest";
import express from "express";
import type { AddressInfo } from "node:net";
import {
  PRACTICE_CATALOG,
  findCatalogBook,
  findCatalogExercise,
  findMatchingPracticeBook,
  interpretPracticeSchema,
} from "@shared/practice";

const { generateContentMock } = vi.hoisted(() => ({
  generateContentMock: vi.fn(),
}));

vi.mock("@google/generative-ai", async () => {
  const actual = await vi.importActual<typeof import("@google/generative-ai")>(
    "@google/generative-ai"
  );
  return {
    ...actual,
    GoogleGenerativeAI: vi.fn().mockImplementation(function () {
      return {
        getGenerativeModel: () => ({
          generateContent: generateContentMock,
        }),
      };
    }),
  };
});

import {
  buildLocalPracticeInterpretation,
  PracticeService,
} from "../../../server/services/practice.service";
import practiceRoutes from "../../../server/routes/api/v1/practice.routes";

describe("Practice Catalog & Helpers", () => {
  it("contains curated books for both money and wellbeing", () => {
    const moneyBooks = PRACTICE_CATALOG.filter((b) => b.domain === "money");
    const wellbeingBooks = PRACTICE_CATALOG.filter((b) => b.domain === "wellbeing");

    expect(moneyBooks.length).toBeGreaterThanOrEqual(4);
    expect(wellbeingBooks.length).toBeGreaterThanOrEqual(4);

    const bookIds = new Set<string>();
    const exerciseIds = new Set<string>();

    for (const book of PRACTICE_CATALOG) {
      expect(bookIds.has(book.id)).toBe(false);
      bookIds.add(book.id);
      expect(book.title.trim().length).toBeGreaterThan(0);
      expect(book.author.trim().length).toBeGreaterThan(0);
      expect(book.corePrinciple.trim().length).toBeGreaterThan(20);
      expect(book.exercises.length).toBeGreaterThanOrEqual(1);

      for (const ex of book.exercises) {
        expect(exerciseIds.has(ex.id)).toBe(false);
        exerciseIds.add(ex.id);
        expect(ex.bookId).toBe(book.id);
        expect(ex.durationMinutes).toBeGreaterThan(0);
        expect(ex.bookContext?.trim().length).toBeGreaterThan(40);
        expect(ex.whatToAimFor?.trim().length).toBeGreaterThan(15);
        expect(ex.steps.length).toBeGreaterThanOrEqual(2);
        for (const step of ex.steps) {
          expect(step.prompt.trim().length).toBeGreaterThan(10);
          expect(step.placeholder.trim().length).toBeGreaterThan(5);
          expect(step.helperText?.trim().length).toBeGreaterThan(10);
        }
      }
    }
  });

  it("looks up catalog books and exercises safely", () => {
    expect(findCatalogBook("psychology-of-money")?.author).toBe("Morgan Housel");
    expect(findCatalogBook("missing-id")).toBeUndefined();
    expect(findCatalogBook(undefined)).toBeUndefined();

    expect(
      findCatalogExercise("psychology-of-money", "pom-defining-enough")?.title
    ).toBe("Defining Your Enough");
    expect(findCatalogExercise("psychology-of-money")?.id).toBe("pom-defining-enough");
    expect(findCatalogExercise("psychology-of-money", "nonexistent")).toBeUndefined();
  });

  it("matches titles and authors across Library, Book Hub, and Story Vault", () => {
    expect(findMatchingPracticeBook("The Psychology of Money")?.id).toBe(
      "psychology-of-money"
    );
    expect(findMatchingPracticeBook("Meditations: A New Translation", "Marcus Aurelius")?.id).toBe(
      "meditations"
    );
    expect(findMatchingPracticeBook("Atomic Habits", "James Clear")?.id).toBe(
      "atomic-habits"
    );
    expect(findMatchingPracticeBook("Unknown Obscure Novel", "Someone Else")).toBeUndefined();
  });
});

describe("interpretPracticeSchema validation", () => {
  const validPayload = {
    bookId: "psychology-of-money",
    exerciseId: "pom-defining-enough",
    domain: "money" as const,
    bookTitle: "The Psychology of Money",
    bookAuthor: "Morgan Housel",
    bookPrinciple: "Real wealth is autonomy and having a clear definition of enough.",
    exerciseTitle: "Defining Your Enough",
    answers: [
      {
        stepId: "goalpost",
        label: "The Moving Goalpost",
        prompt: "What milestone did you think would feel enough?",
        answer: "I thought hitting a steady salary would make me feel safe.",
      },
    ],
  };

  it("accepts a valid submission", () => {
    const result = interpretPracticeSchema.safeParse(validPayload);
    expect(result.success).toBe(true);
  });

  it("rejects empty answers array", () => {
    const result = interpretPracticeSchema.safeParse({ ...validPayload, answers: [] });
    expect(result.success).toBe(false);
  });

  it("rejects whitespace-only answer text", () => {
    const result = interpretPracticeSchema.safeParse({
      ...validPayload,
      answers: [{ ...validPayload.answers[0], answer: "   \n\t  " }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects oversized answer text over 2000 chars", () => {
    const result = interpretPracticeSchema.safeParse({
      ...validPayload,
      answers: [{ ...validPayload.answers[0], answer: "a".repeat(2001) }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects invalid domain values", () => {
    const result = interpretPracticeSchema.safeParse({
      ...validPayload,
      domain: "fitness",
    });
    expect(result.success).toBe(false);
  });
});

describe("PracticeService & Local Book Lens", () => {
  const originalKey = process.env.GEMINI_API_KEY;

  afterEach(() => {
    if (originalKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalKey;
    }
  });

  it("interprets a money exercise through the book lens with detected themes", () => {
    const res = buildLocalPracticeInterpretation({
      bookId: "psychology-of-money",
      exerciseId: "pom-defining-enough",
      domain: "money",
      bookTitle: "The Psychology of Money",
      bookAuthor: "Morgan Housel",
      bookPrinciple: "Placeholder",
      exerciseTitle: "Defining Your Enough",
      exerciseIntention: "",
      answers: [
        {
          stepId: "goalpost",
          label: "The Moving Goalpost",
          prompt: "What milestone?",
          answer:
            "I keep comparing myself to everyone else even though my savings make me feel safe.",
        },
        {
          stepId: "enough-line",
          label: "Quiet Enough",
          prompt: "What is enough?",
          answer: "Having calm weekends and time to rest without panic.",
        },
      ],
    });

    expect(res.source).toBe("local-lens");
    expect(res.interpretation).toContain("The Psychology of Money");
    expect(res.interpretation).toContain("Morgan Housel");
    expect(res.bookLens).toContain("enough");
    expect(res.patterns.length).toBeGreaterThanOrEqual(2);
    expect(res.patterns.some((p) => p.toLowerCase().includes("comparison"))).toBe(true);
    expect(res.followUpQuestions.length).toBe(3);
    expect(res.reflectionPrompt).toContain("The Moving Goalpost");
  });

  it("handles a custom single-step book exercise and short input cleanly", () => {
    const res = buildLocalPracticeInterpretation({
      domain: "custom",
      bookTitle: "Essentialism",
      bookAuthor: "Greg McKeown",
      bookPrinciple: "Less but better protects energy for what truly matters.",
      exerciseTitle: "Saying No Gracefully",
      exerciseIntention: "",
      answers: [
        {
          stepId: "custom-1",
          label: "One No",
          prompt: "What are you ready to drop?",
          answer: "Late extra calls",
        },
      ],
    });

    expect(res.source).toBe("local-lens");
    expect(res.interpretation).toContain("Essentialism");
    expect(res.bookLens).toContain("short, spare answer");
    expect(res.patterns.length).toBeGreaterThanOrEqual(2);
    expect(res.followUpQuestions.length).toBe(3);
    expect(res.reflectionPrompt.length).toBeGreaterThan(10);
  });

  it("falls back to local-lens in PracticeService when GEMINI_API_KEY is unset", async () => {
    delete process.env.GEMINI_API_KEY;
    const service = new PracticeService();
    const res = await service.interpretPractice({
      bookId: "meditations",
      exerciseId: "med-control-map",
      domain: "wellbeing",
      bookTitle: "Meditations",
      bookAuthor: "Marcus Aurelius",
      bookPrinciple: "Focus only on what is up to you.",
      exerciseTitle: "Dichotomy of Control",
      exerciseIntention: "",
      answers: [
        {
          stepId: "situation",
          label: "What's Weighing on You",
          prompt: "Describe it",
          answer: "I am anxious waiting for someone else to reply to my message tomorrow.",
        },
      ],
    });

    expect(res.source).toBe("local-lens");
    expect(res.interpretation).toContain("Meditations");
    expect(res.patterns.some((p) => p.toLowerCase().includes("agency") || p.toLowerCase().includes("looping"))).toBe(true);
  });

  it("returns source 'gemini' when Gemini returns valid structured JSON", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    generateContentMock.mockResolvedValueOnce({
      response: {
        text: () =>
          JSON.stringify({
            interpretation: "You are separating genuine safety from social comparison.",
            bookLens: "Through The Psychology of Money, autonomy outweighs visible status.",
            patterns: ["Comparison fatigue", "Desire for calm margin"],
            followUpQuestions: [
              "What would feel enough if nobody checked your progress?",
              "Which bill or buffer brings the deepest relief?",
            ],
            reflectionPrompt: "Name one quiet financial boundary you are keeping this week.",
          }),
      },
    });

    const service = new PracticeService();
    const res = await service.interpretPractice({
      bookId: "psychology-of-money",
      exerciseId: "pom-defining-enough",
      domain: "money",
      bookTitle: "The Psychology of Money",
      bookAuthor: "Morgan Housel",
      bookPrinciple: "Placeholder",
      exerciseTitle: "Defining Your Enough",
      exerciseIntention: "",
      answers: [
        {
          stepId: "goalpost",
          label: "The Moving Goalpost",
          prompt: "What milestone?",
          answer: "A bigger title felt good for two weeks, then comparison returned.",
        },
      ],
    });

    expect(res.source).toBe("gemini");
    expect(res.interpretation).toBe("You are separating genuine safety from social comparison.");
    expect(res.patterns).toEqual(["Comparison fatigue", "Desire for calm margin"]);
    expect(res.followUpQuestions.length).toBe(2);
    expect(res.reflectionPrompt).toContain("quiet financial boundary");
  });

  it("falls back to local-lens when Gemini returns blank required text fields", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    generateContentMock.mockResolvedValueOnce({
      response: {
        text: () =>
          JSON.stringify({
            interpretation: "   ",
            bookLens: "Valid lens",
            patterns: ["Pattern A"],
            followUpQuestions: ["Question A?"],
            reflectionPrompt: "Prompt A",
          }),
      },
    });

    const service = new PracticeService();
    const res = await service.interpretPractice({
      bookId: "atomic-habits",
      exerciseId: "ah-identity-cue",
      domain: "wellbeing",
      bookTitle: "Atomic Habits",
      bookAuthor: "James Clear",
      bookPrinciple: "Placeholder",
      exerciseTitle: "Identity-Based Habit Cue",
      exerciseIntention: "",
      answers: [
        {
          stepId: "identity",
          label: "Who You Are Becoming",
          prompt: "Who?",
          answer: "Someone who protects sleep and reads two pages at night.",
        },
      ],
    });

    expect(res.source).toBe("local-lens");
    expect(res.interpretation).toContain("Atomic Habits");
  });

  it("fills empty Gemini arrays from local book lens instead of returning empty arrays", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    generateContentMock.mockResolvedValueOnce({
      response: {
        text: () =>
          JSON.stringify({
            interpretation: "Grounded insight from Gemini.",
            bookLens: "Tied directly to the book principle.",
            patterns: ["   "],
            followUpQuestions: [],
            reflectionPrompt: "What feels truest right now?",
          }),
      },
    });

    const service = new PracticeService();
    const res = await service.interpretPractice({
      bookId: "meditations",
      exerciseId: "med-control-map",
      domain: "wellbeing",
      bookTitle: "Meditations",
      bookAuthor: "Marcus Aurelius",
      bookPrinciple: "Placeholder",
      exerciseTitle: "Dichotomy of Control",
      exerciseIntention: "",
      answers: [
        {
          stepId: "situation",
          label: "What's Weighing on You",
          prompt: "What?",
          answer: "Waiting on a message and feeling anxious about the outcome.",
        },
      ],
    });

    expect(res.source).toBe("gemini");
    expect(res.patterns.length).toBeGreaterThanOrEqual(1);
    expect(res.followUpQuestions.length).toBe(3);
  });

  it("falls back to local-lens when Gemini throws an error", async () => {
    process.env.GEMINI_API_KEY = "test-key";
    generateContentMock.mockRejectedValueOnce(new Error("API quota exceeded"));

    const service = new PracticeService();
    const res = await service.interpretPractice({
      bookId: "your-money-or-your-life",
      exerciseId: "ymoyl-life-energy",
      domain: "money",
      bookTitle: "Your Money or Your Life",
      bookAuthor: "Vicki Robin & Joe Dominguez",
      bookPrinciple: "Placeholder",
      exerciseTitle: "Life Energy Audit",
      exerciseIntention: "",
      answers: [
        {
          stepId: "trade",
          label: "The Recent Trade",
          prompt: "Expense?",
          answer: "Impulse food delivery after 10 hours of exhausting work.",
        },
      ],
    });

    expect(res.source).toBe("local-lens");
    expect(res.interpretation).toContain("Your Money or Your Life");
  });
});

describe("Practice Express routes", () => {
  async function withTestServer<T>(fn: (baseUrl: string) => Promise<T>): Promise<T> {
    const app = express();
    app.use(express.json());
    app.use("/api/v1/practice", practiceRoutes);
    const server = app.listen(0);
    await new Promise<void>((resolve) => server.once("listening", resolve));
    const { port } = server.address() as AddressInfo;
    try {
      return await fn(`http://127.0.0.1:${port}`);
    } finally {
      await new Promise<void>((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve()))
      );
    }
  }

  it("serves full and domain-filtered catalogs", async () => {
    await withTestServer(async (baseUrl) => {
      const allRes = await fetch(`${baseUrl}/api/v1/practice/catalog`);
      expect(allRes.status).toBe(200);
      const allJson = await allRes.json();
      expect(allJson.success).toBe(true);
      expect(allJson.data.books.length).toBe(PRACTICE_CATALOG.length);

      const moneyRes = await fetch(`${baseUrl}/api/v1/practice/catalog?domain=money`);
      const moneyJson = await moneyRes.json();
      expect(moneyJson.data.books.every((b: any) => b.domain === "money")).toBe(true);

      const wellbeingRes = await fetch(`${baseUrl}/api/v1/practice/catalog?domain=wellbeing`);
      const wellbeingJson = await wellbeingRes.json();
      expect(wellbeingJson.data.books.every((b: any) => b.domain === "wellbeing")).toBe(true);
    });
  });

  it("validates and interprets POST /api/v1/practice/interpret", async () => {
    delete process.env.GEMINI_API_KEY;
    await withTestServer(async (baseUrl) => {
      const badRes = await fetch(`${baseUrl}/api/v1/practice/interpret`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain: "money", answers: [] }),
      });
      expect(badRes.status).toBe(400);
      const badJson = await badRes.json();
      expect(badJson.success).toBe(false);
      expect(badJson.details).toBeDefined();

      const okRes = await fetch(`${baseUrl}/api/v1/practice/interpret`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bookId: "psychology-of-money",
          exerciseId: "pom-defining-enough",
          domain: "money",
          bookTitle: "The Psychology of Money",
          bookAuthor: "Morgan Housel",
          bookPrinciple: "Real wealth is autonomy.",
          exerciseTitle: "Defining Your Enough",
          answers: [
            {
              stepId: "goalpost",
              label: "The Moving Goalpost",
              prompt: "What milestone?",
              answer: "A quiet buffer so my weekends feel steady and free.",
            },
          ],
        }),
      });
      expect(okRes.status).toBe(200);
      const okJson = await okRes.json();
      expect(okJson.success).toBe(true);
      expect(okJson.data.source).toBe("local-lens");
      expect(okJson.data.followUpQuestions.length).toBe(3);
    });
  });
});
