import { Request, Response, NextFunction } from 'express';
import { nightThoughtsService } from '../services/night-thoughts.service';
import { insertNightThoughtSchema, insertNightThoughtReplySchema } from '@shared/schema';
import { z } from 'zod';
import { logger } from '../utils/logger';
import { evaluateContentSafety } from '../services/content-safety.service';

const updateThoughtSchema = z.object({
    content: z.string().trim().min(1).max(5000).optional(),
    mood: z.string().max(40).optional(),
    topic: z.string().max(120).optional().nullable(),
    allowReplies: z.boolean().optional(),
    isPrivate: z.boolean().optional(),
});

function sanitizePublicThought<T extends Record<string, any>>(thought: T) {
    const { authorId, embedding, aiMetadata, ...safe } = thought;
    return safe;
}

export class NightThoughtsController {
    /**
     * GET /api/v1/thoughts
     * Get all night thoughts with optional filters
     */
    getAll = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { thoughtType, isPrivate, authorId } = req.query;
            const filters: any = {};

            if (thoughtType) filters.thoughtType = thoughtType as string;
            if (isPrivate !== undefined) filters.isPrivate = isPrivate === 'true';

            // Never allow enumerating another user's posts via ?authorId=
            if (authorId && req.user && (authorId as string) === req.user.id) {
                filters.authorId = req.user.id;
            } else {
                filters.isPrivate = false;
            }

            const thoughts = await nightThoughtsService.getAll(filters);
            res.json(thoughts.map((t) => sanitizePublicThought(t)));
        } catch (error) {
            logger.error('Error fetching thoughts:', error);
            next(error);
        }
    };

    /**
     * GET /api/v1/thoughts/trending
     * Get trending topics based on recent whispers
     */
    getTrending = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const trending = await nightThoughtsService.getTrending();
            res.json(trending);
        } catch (error) {
            logger.error('Error fetching trending topics:', error);
            next(error);
        }
    };

    /**
     * GET /api/v1/thoughts/:id
     * Get a single thought by ID
     */
    getById = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const id = parseInt(req.params.id);
            const thought = await nightThoughtsService.getById(id);

            if (!thought) {
                return res.status(404).json({ error: 'Thought not found' });
            }

            // Check privacy
            if (thought.isPrivate && (!req.user || thought.authorId !== req.user.id)) {
                return res.status(403).json({ error: 'This thought is private' });
            }

            res.json(sanitizePublicThought(thought));
        } catch (error) {
            logger.error('Error fetching thought:', error);
            next(error);
        }
    };

    /**
     * POST /api/v1/thoughts
     * Create a new night thought
     */
    create = async (req: Request, res: Response, next: NextFunction) => {
        try {
            // Note: If thoughtType is whisper, we allow anonymous. Otherwise we could restrict, but for now we allow null author.
            const validatedData = insertNightThoughtSchema.parse({
                ...req.body,
                authorId: req.user?.id || null
            });

            const safety = evaluateContentSafety(validatedData.content);
            if (!safety.isSafe) {
                return res.status(safety.flag === 'self_harm' ? 422 : 400).json({
                    error: safety.reason || 'Content violates community guidelines.',
                    ...(safety.crisisResources ? { crisisResources: safety.crisisResources } : {}),
                });
            }

            const thought = await nightThoughtsService.create(validatedData);
            res.status(201).json(sanitizePublicThought(thought));
        } catch (error) {
            if (error instanceof z.ZodError) {
                return res.status(400).json({ error: 'Validation error', details: error.errors });
            }
            logger.error('Error creating thought:', error);
            next(error);
        }
    };

    /**
     * PATCH /api/v1/thoughts/:id
     * Update a thought
     */
    update = async (req: Request, res: Response, next: NextFunction) => {
        try {
            if (!req.user) {
                return res.status(401).json({ error: 'Authentication required' });
            }

            const id = parseInt(req.params.id);
            const existing = await nightThoughtsService.getById(id);

            if (!existing) {
                return res.status(404).json({ error: 'Thought not found' });
            }

            if (existing.authorId !== req.user.id) {
                return res.status(403).json({ error: 'You can only edit your own thoughts' });
            }

            const parsed = updateThoughtSchema.parse(req.body);
            if (parsed.content) {
                const safety = evaluateContentSafety(parsed.content);
                if (!safety.isSafe) {
                    return res.status(safety.flag === 'self_harm' ? 422 : 400).json({
                        error: safety.reason || 'Content violates community guidelines.',
                        ...(safety.crisisResources ? { crisisResources: safety.crisisResources } : {}),
                    });
                }
            }

            const updated = await nightThoughtsService.update(id, parsed);
            res.json(sanitizePublicThought(updated));
        } catch (error) {
            logger.error('Error updating thought:', error);
            next(error);
        }
    };

    /**
     * DELETE /api/v1/thoughts/:id
     * Delete a thought
     */
    delete = async (req: Request, res: Response, next: NextFunction) => {
        try {
            if (!req.user) {
                return res.status(401).json({ error: 'Authentication required' });
            }

            const id = parseInt(req.params.id);
            const existing = await nightThoughtsService.getById(id);

            if (!existing) {
                return res.status(404).json({ error: 'Thought not found' });
            }

            if (existing.authorId !== req.user.id) {
                return res.status(403).json({ error: 'You can only delete your own thoughts' });
            }

            await nightThoughtsService.delete(id);
            res.json({ message: 'Thought deleted successfully' });
        } catch (error) {
            logger.error('Error deleting thought:', error);
            next(error);
        }
    };

    /**
     * POST /api/v1/thoughts/:id/heart
     * Add a heart to a thought
     */
    addHeart = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const id = parseInt(req.params.id);
            const thought = await nightThoughtsService.addHeart(id);
            res.json(sanitizePublicThought(thought));
        } catch (error) {
            logger.error('Error adding heart:', error);
            next(error);
        }
    };

    /**
     * GET /api/v1/thoughts/:id/replies
     * Fetch all replies for a thought
     */
    getReplies = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const id = parseInt(req.params.id);
            const thought = await nightThoughtsService.getById(id);

            if (!thought) {
                return res.status(404).json({ error: 'Thought not found' });
            }

            if (thought.isPrivate && (!req.user || thought.authorId !== req.user.id)) {
                return res.status(403).json({ error: 'This thought is private' });
            }

            const replies = await nightThoughtsService.getReplies(id);
            res.json(replies);
        } catch (error) {
            logger.error('Error fetching replies:', error);
            next(error);
        }
    };

    /**
     * POST /api/v1/thoughts/:id/replies
     * Post a new reply to a thought
     */
    addReply = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const id = parseInt(req.params.id);
            const thought = await nightThoughtsService.getById(id);

            if (!thought) {
                return res.status(404).json({ error: 'Thought not found' });
            }

            if (!thought.allowReplies) {
                return res.status(403).json({ error: 'Replies are disabled for this thought' });
            }

            if (thought.isPrivate && (!req.user || thought.authorId !== req.user.id)) {
                return res.status(403).json({ error: 'This thought is private' });
            }

            const validated = insertNightThoughtReplySchema.parse({
                thoughtId: id,
                content: req.body.content,
                authorId: req.user?.id ?? null,
            });

            const reply = await nightThoughtsService.addReply(validated);
            res.status(201).json(reply);
        } catch (error) {
            if (error instanceof z.ZodError) {
                return res.status(400).json({ error: 'Validation error', details: error.errors });
            }
            logger.error('Error posting reply:', error);
            next(error);
        }
    };

    /**
     * POST /api/v1/thoughts/resonate
     * Get semantic recommendations based on a whisper's text and mood
     */
    getRecommendations = async (req: Request, res: Response, next: NextFunction) => {
        try {
            const { text, mood } = req.body;
            if (!text && !mood) {
                return res.status(400).json({ error: 'Text or mood is required for recommendations' });
            }
            const recommendations = await nightThoughtsService.getRecommendations(text || '', mood);
            res.json(recommendations);
        } catch (error) {
            logger.error('Error getting recommendations:', error);
            next(error);
        }
    };
}

export const nightThoughtsController = new NightThoughtsController();
