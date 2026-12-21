import { Router, Request, Response } from "express";
import {
  PRACTICE_CATALOG,
  interpretPracticeSchema,
  type PracticeDomain,
} from "@shared/practice";
import { practiceService } from "../../../services/practice.service";
import { asyncHandler } from "../../../middleware/error.middleware";
import { practiceInterpretLimiter } from "../../../middleware/rateLimiter";

const router = Router();

/**
 * GET /api/v1/practice/catalog
 * Returns the curated Money & Wellbeing book-to-practice catalog.
 * Optional query param: ?domain=money|wellbeing
 */
router.get("/catalog", (req: Request, res: Response) => {
  const domainParam = req.query.domain;
  if (domainParam === "money" || domainParam === "wellbeing") {
    const filtered = PRACTICE_CATALOG.filter(
      (book) => book.domain === (domainParam as PracticeDomain)
    );
    return res.json({ success: true, data: { books: filtered } });
  }

  return res.json({ success: true, data: { books: PRACTICE_CATALOG } });
});

/**
 * POST /api/v1/practice/interpret
 * Interprets a user's guided exercise answers in the context of the book's
 * core principles and returns structured patterns + follow-up questions.
 * Works for both authenticated users and guests.
 */
router.post(
  "/interpret",
  practiceInterpretLimiter,
  asyncHandler(async (req: Request, res: Response) => {
    const parsed = interpretPracticeSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: "Invalid practice submission",
        details: parsed.error.flatten().fieldErrors,
      });
    }

    const result = await practiceService.interpretPractice(parsed.data);
    return res.json({ success: true, data: result });
  })
);

export default router;
