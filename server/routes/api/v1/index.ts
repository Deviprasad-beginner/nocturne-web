/**
 * API v1 Routes Index
 * Aggregates all v1 API routes
 */

import { Router } from "express";
import nightCirclesRoutes from "./night-circles.routes";
import mindMazeRoutes from "./mind-maze.routes";
import musicRoutes from "./music.routes";
import starlitSpeakerRoutes from "./starlit-speaker.routes";
import moonMessengerRoutes from "./moon-messenger.routes";
import userRoutes from "./user.routes";
import onboardingRoutes from "./onboarding.routes";
import trendingRoutes from "./trending.routes";
import activityRoutes from "./activity.routes";
import profileRoutes from "./profile.routes";
import nightThoughtsRoutes from "./night-thoughts.routes";
import readsRoutes from "./reads.routes";
import reflectionRoutes from "./reflections.routes"; // Import from local v1 routes dir
import consciousnessRoutes from "./consciousness.routes";
import playlistsRoutes from "./playlists.routes";
import booksRoutes from "./books.routes";
import booksSocialRoutes from "./books-social.routes";
import authMobileRoutes from "./auth.routes";
import userBooksRoutes from "./user-books.routes";
import midnightCafeRoutes from "./midnight-cafe.routes";
import bridgesRoutes from "./bridges.routes";
import nightcapStudioRoutes from "./nightcap-studio.routes";
import resonanceRoutes from "./resonance.routes";
import whispersRoutes from "./whispers.routes";
import practiceRoutes from "./practice.routes";
import { requireAuth } from "../../../middleware/auth.middleware";
import { storage } from "../../../storage";


const router = Router();

// Mobile JWT auth routes (login, register, refresh)
router.use("/auth", authMobileRoutes);

/**
 * GET /api/v1/user
 * Returns the currently authenticated user.
 * Supports both Passport session (web) and JWT Bearer token (mobile).
 * Mobile app calls this on startup to validate a stored JWT.
 */
router.get("/user", requireAuth, async (req, res) => {
    const user = (req as any).user;
    res.json({
        success: true,
        data: {
            id: user.id,
            username: user.username,
            displayName: user.displayName,
            email: user.email ?? null,
        },
    });
});

// Mount feature routes
router.use("/consciousness", consciousnessRoutes);
router.use("/circles", nightCirclesRoutes);
router.use("/mind-maze", mindMazeRoutes);
router.use("/music", musicRoutes);
router.use("/speaker", starlitSpeakerRoutes);
router.use("/messenger", moonMessengerRoutes);
router.use("/users", userRoutes);
router.use("/onboarding", onboardingRoutes);
router.use("/trending", trendingRoutes);
router.use("/activity", activityRoutes);
router.use("/profile", profileRoutes);
router.use("/thoughts", nightThoughtsRoutes);
router.use("/reads", readsRoutes);
router.use("/reflections", reflectionRoutes); // Use the existing reflection routes file
router.use("/playlists", playlistsRoutes);
router.use("/books", booksRoutes);
router.use("/books-social", booksSocialRoutes);
router.use("/user-books", userBooksRoutes);
router.use("/midnight-cafe", midnightCafeRoutes);
router.use("/bridges", bridgesRoutes);
router.use("/nightcap", nightcapStudioRoutes);
router.use("/resonance", resonanceRoutes);
// Dedicated whispers routes (used by whisper-connect mobile app and web client)
router.use("/whispers", whispersRoutes);
// Book-to-Practice Engine (Money & Wellbeing guided exercises)
router.use("/practice", practiceRoutes);

// --- LEGACY COMPATIBILITY ROUTES ---
// /diaries still proxied into /thoughts for web client backward compat
router.use("/diaries", (req, res, next) => {
    req.query.thoughtType = 'diary';
    nightThoughtsRoutes(req, res, next);
});
// -----------------------------------

// Health check endpoint
router.get("/health", (req, res) => {
    res.json({
        success: true,
        data: {
            status: "healthy",
            timestamp: new Date().toISOString(),
            version: "1.0.0",
        },
    });
});

export default router;
