
import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Express } from "express";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import { User as SelectUser, generateMidnightAlias } from "@shared/schema";
import { logger } from "./utils/logger";
import { z } from "zod";

const registerSchema = z.object({
    username: z.string().min(3, "Username must be at least 3 characters").max(30, "Username too long").regex(/^[a-zA-Z0-9_]+$/, "Username can only contain letters, numbers and underscores"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    email: z.string().email("Invalid email").optional(),
});

const loginSchema = z.object({
    username: z.string().min(1, "Username is required"),
    password: z.string().min(1, "Password is required"),
});

declare global {
    namespace Express {
        interface User extends SelectUser { }
    }
}

const scryptAsync = promisify(scrypt);

/** Strip sensitive fields (password hash, internal auth IDs) before sending user JSON to clients. */
export function toPublicUser(user: SelectUser) {
    return {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        email: user.email,
        anonymousHandle: user.anonymousHandle,
        profileImageUrl: user.profileImageUrl,
        bio: user.bio,
        location: user.location,
        hasSeenOnboarding: user.hasSeenOnboarding,
        preferences: user.preferences,
        currentStreak: user.currentStreak,
        nightStreak: user.nightStreak,
        moonPhaseLevel: user.moonPhaseLevel,
        permanentStars: user.permanentStars,
        createdAt: user.createdAt,
    };
}

async function hashPassword(password: string) {
    const salt = randomBytes(16).toString("hex");
    const buf = (await scryptAsync(password, salt, 64)) as Buffer;
    return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(supplied: string, stored: string) {
    if (!stored || typeof stored !== "string" || !stored.includes(".")) {
        return false;
    }
    const [hashed, salt] = stored.split(".");
    if (!hashed || !salt) return false;

    const hashedBuf = Buffer.from(hashed, "hex");
    const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
    return timingSafeEqual(hashedBuf, suppliedBuf);
}

export function setupAuth(app: Express) {
    const isProduction = app.get("env") === "production" || process.env.NODE_ENV === "production";

    // Validate required secrets at startup
    let sessionSecret = process.env.SESSION_SECRET;
    if (!sessionSecret) {
        if (isProduction) {
            logger.warn(
                "⚠️ [SECURITY WARNING]: SESSION_SECRET environment variable is not set in production. " +
                "Generated an ephemeral cryptographically secure secret for this session. " +
                "To persist user login sessions across restarts/deploys, set SESSION_SECRET in your environment dashboard (e.g. Render Dashboard -> Environment)."
            );
            sessionSecret = randomBytes(32).toString("hex");
        } else {
            logger.warn("SESSION_SECRET not set — using insecure default. Set it in .env for production.");
            sessionSecret = "dev_only_insecure_secret_do_not_use_in_prod";
        }
    }

    // Trust proxy for Render, Heroku, and other cloud platforms
    if (isProduction) {
        app.set("trust proxy", 1);
    }

    const sessionSettings: session.SessionOptions = {
        secret: sessionSecret,
        resave: false,
        saveUninitialized: false,
        store: storage.sessionStore,
        cookie: {
            // Secure cookies for production (HTTPS only)
            secure: isProduction,
            // HttpOnly prevents XSS attacks
            httpOnly: true,
            // SameSite prevents CSRF attacks
            // 'none' allows cross-site cookies (needed if frontend/backend on different domains)
            // 'lax' is safer if they're on the same domain
            sameSite: isProduction ? 'none' : 'lax',
            // Cookie expiration - 7 days
            maxAge: 7 * 24 * 60 * 60 * 1000,
            // Path where cookie is valid
            path: '/',
        },
    };

    // Swallow async session-store errors (e.g. DB offline) so they don't 500 all requests
    if (storage.sessionStore && typeof (storage.sessionStore as any).on === 'function') {
        (storage.sessionStore as any).on('error', (err: Error) => {
            logger.warn('[session-store] error (sessions may not persist):', err.message);
        });
    }

    app.use(session(sessionSettings));

    app.use(passport.initialize());
    app.use(passport.session());

    app.post("/api/auth/firebase", async (req, res, next) => {
        try {
            const { idToken, uid, email, displayName, photoURL } = req.body;
            if (!uid) return res.status(400).send("UID required");

            // In production, always require idToken so we verify token server-side
            // Trusting client-sent UIDs without verification is a security risk
            if (isProduction && !idToken) {
                return res.status(401).json({ error: "idToken is required in production" });
            }

            // Verify Firebase ID token server-side if possible
            let verifiedUid = uid;
            let verifiedEmail = email ? email.toLowerCase() : null; // Enforce lowercase email

            // ── Phase 1: Initialize Firebase Admin (once) ──────────────────────────
            // Separated from token verification so that a missing / bad credential
            // env-var does NOT produce a 401 — it just falls back to trusting the
            // client-side UID with a warning, matching dev-mode behaviour.
            let adminInitialised = false;
            try {
                const admin = await import("firebase-admin").then(m => m.default).catch(() => null);

                if (admin) {
                    if (!admin.apps.length) {
                        if (process.env.FIREBASE_SERVICE_ACCOUNT) {
                            const serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
                            admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
                            logger.info("Firebase Admin initialized via FIREBASE_SERVICE_ACCOUNT env var");
                        } else if (process.env.GOOGLE_APPLICATION_CREDENTIALS) {
                            admin.initializeApp({ credential: admin.credential.applicationDefault() });
                            logger.info("Firebase Admin initialized via GOOGLE_APPLICATION_CREDENTIALS file path");
                        } else if (process.env.client_email && process.env.private_key) {
                            const serviceAccount = {
                                projectId: process.env.project_id || "nocturne-web1",
                                clientEmail: process.env.client_email,
                                privateKey: process.env.private_key.replace(/\\n/g, '\n'),
                            };
                            admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
                            logger.info("Firebase Admin initialized via individual env vars in .env");
                        } else {
                            logger.warn("No Firebase Admin credentials found (FIREBASE_SERVICE_ACCOUNT / GOOGLE_APPLICATION_CREDENTIALS / client_email). Token verification skipped — trusting client UID.");
                        }
                    }
                    adminInitialised = admin.apps.length > 0;

                    // ── Phase 2: Verify ID Token ────────────────────────────────────
                    // Fail closed in production when Firebase Admin cannot verify tokens.
                    if (idToken && adminInitialised) {
                        try {
                            const decodedToken = await admin.auth().verifyIdToken(idToken);
                            verifiedUid = decodedToken.uid;
                            verifiedEmail = decodedToken.email ? decodedToken.email.toLowerCase() : verifiedEmail;
                            logger.info("Firebase ID token verified server-side");
                        } catch (verifyError: any) {
                            logger.error("Firebase token verification failed", verifyError.message);
                            return res.status(401).json({ error: "Invalid Firebase token" });
                        }
                    } else if (isProduction) {
                        logger.error("Firebase Admin not initialised in production — rejecting unverified token.");
                        return res.status(503).json({ error: "Authentication service unavailable" });
                    } else if (idToken && !adminInitialised) {
                        logger.warn("Dev mode: Firebase Admin not initialised — skipping token verification, trusting client UID.");
                    } else {
                        logger.warn("Dev mode: No idToken provided — trusting client-side Firebase UID (insecure).");
                    }
                } else if (isProduction) {
                    logger.error("firebase-admin package not available in production.");
                    return res.status(503).json({ error: "Authentication service unavailable" });
                } else {
                    logger.warn("Dev mode: firebase-admin package not available — trusting client-side Firebase UID.");
                }
            } catch (initError: any) {
                logger.error("Firebase Admin initialization error:", initError.message);
                if (isProduction) {
                    return res.status(503).json({ error: "Authentication service unavailable" });
                }
            }

            // Strategy: 
            // 1. Try to find user by 'googleId' (Firebase UID)
            // 2. Try to find user by 'email'
            // 3. If not found, create new user (handle race conditions)

            let user = await storage.getUserByGoogleId(verifiedUid);

            if (!user && verifiedEmail) {
                user = await storage.getUserByEmail(verifiedEmail);

                // If found by email, ensure googleId and firebaseUid are linked to this user
                if (user && (!user.googleId || !user.firebaseUid)) {
                    await storage.updateUser(user.id, {
                        googleId: user.googleId || verifiedUid,
                        firebaseUid: user.firebaseUid || verifiedUid
                    });
                }
            }

            if (!user) {
                // Determine username: email or uid or possibly a slugified name?
                // We use email part or uid to be safe.
                const baseUsername = (verifiedEmail ? verifiedEmail.split('@')[0] : uid).toLowerCase().replace(/[^a-z0-9]/g, '');

                // Check if username is taken (rare edge case if it differs from email lookup)
                // We'll just generate a unique one to be safe
                const randomSuffix = randomBytes(4).toString('hex');
                const safeUsername = `${baseUsername}_${randomSuffix}`;

                // Create a random password for local strategy fallback
                const randomPwd = await hashPassword(randomBytes(16).toString('hex'));

                try {
                    user = await storage.createUser({
                        username: safeUsername,
                        password: randomPwd,
                        googleId: verifiedUid,
                        firebaseUid: verifiedUid,
                        displayName: displayName || "Nocturne User",
                        email: verifiedEmail, // Use the verified, lowercased email
                        profileImageUrl: photoURL,
                        anonymousHandle: generateMidnightAlias()
                    });
                } catch (createError: any) {
                    // Handle potential race condition where user was created between lookup and insert
                    // OR unique constraint violation on email/googleId
                    logger.warn("User creation failed, checking for existing user...", createError.message);

                    // Retry lookup
                    user = await storage.getUserByGoogleId(verifiedUid);
                    if (!user && verifiedEmail) {
                        user = await storage.getUserByEmail(verifiedEmail);
                    }

                    if (!user) {
                        // If still no user, it's a genuine error
                        logger.error("Failed to recover from user creation error", createError);
                        throw createError;
                    }
                }
            }

            // Establish local session
            req.login(user, (err) => {
                if (err) return next(err);
                return res.json(toPublicUser(user));
            });

        } catch (error) {
            console.error("Auth Error:", error); // Log full error on server
            next(error); // Pass to error handler
        }
    });

    passport.use(
        new LocalStrategy(async (username, password, done) => {
            try {
                // Support login by username OR email
                let user = await storage.getUserByUsername(username);

                if (!user && username.includes('@')) {
                    // Treat as email if it contains '@'
                    user = await storage.getUserByEmail(username.toLowerCase());
                }

                if (!user || !user.password) {
                    return done(null, false, { message: "Invalid credentials" });
                }

                const passwordMatch = await comparePasswords(password, user.password);
                if (!passwordMatch) {
                    return done(null, false, { message: "Invalid credentials" });
                }

                return done(null, user);
            } catch (error) {
                return done(error);
            }
        }),
    );

    passport.serializeUser((user, done) => done(null, user.id));
    passport.deserializeUser(async (id: number, done) => {
        try {
            const user = await storage.getUser(String(id));
            done(null, user || false);
        } catch (error) {
            done(error);
        }
    });

    app.post("/api/register", async (req, res, next) => {
        try {
            // Validate request body with Zod
            const parseResult = registerSchema.safeParse(req.body);
            if (!parseResult.success) {
                return res.status(400).json({
                    success: false,
                    error: { message: "Validation failed", code: "VALIDATION_ERROR", details: parseResult.error.errors },
                });
            }

            const existingUser = await storage.getUserByUsername(parseResult.data.username);
            if (existingUser) {
                return res.status(400).json({ success: false, error: { message: "Username already exists", code: "CONFLICT" } });
            }

            const hashedPassword = await hashPassword(parseResult.data.password);
            let user;
            try {
                user = await storage.createUser({
                    username: parseResult.data.username,
                    password: hashedPassword,
                    email: parseResult.data.email ? parseResult.data.email.toLowerCase() : null,
                    anonymousHandle: generateMidnightAlias(),
                });
            } catch (err: any) {
                // If it's a unique constraint violation (e.g. from postgres)
                if (err.code === '23505' || err.message.includes('unique')) {
                    return res.status(400).json({ success: false, error: { message: "Username or email already exists", code: "CONFLICT" } });
                }
                throw err;
            }

            req.login(user, (err) => {
                if (err) return next(err);
                res.status(201).json(toPublicUser(user));
            });
        } catch (error) {
            next(error);
        }
    });

    app.post("/api/login", (req, res, next) => {
        // Validate before attempting passport auth
        const parseResult = loginSchema.safeParse(req.body);
        if (!parseResult.success) {
            return res.status(400).json({
                success: false,
                error: { message: "Validation failed", code: "VALIDATION_ERROR", details: parseResult.error.errors },
            });
        }
        passport.authenticate("local", (err: any, user: any, _info: any) => {
            if (err) return next(err);
            if (!user) return res.status(401).json({ success: false, error: { message: "Invalid credentials", code: "UNAUTHORIZED" } });
            req.login(user, (loginErr) => {
                if (loginErr) return next(loginErr);
                return res.status(200).json(toPublicUser(user));
            });
        })(req, res, next);
    });

    app.post("/api/logout", (req, res, next) => {
        req.logout((err) => {
            if (err) return next(err);
            res.sendStatus(200);
        });
    });

    app.get("/api/user", (req, res) => {
        if (!req.isAuthenticated() || !req.user) return res.sendStatus(401);

        // Serve sanitized user projection without password hash or internal auth IDs
        res.json(toPublicUser(req.user));
    });
}
