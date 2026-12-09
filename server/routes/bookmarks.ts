import { Router, Response } from 'express';
import { prisma } from '../db';
import { logger } from '../lib/logger';
import { AuthRequest, authenticate } from '../middleware/auth';

const router = Router();

// GET /api/bookmarks - list all saved questions for user
router.get('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;

    const bookmarks = await prisma.bookmark.findMany({
      where: { userId },
      take: 1000,
      include: {
        question: {
          include: {
            options: true,
            subject: { select: { name: true } },
            topic: { select: { name: true } },
            exam: { select: { name: true } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    const formatted = bookmarks.map((b) => ({
      id: b.id,
      questionId: b.questionId,
      createdAt: b.createdAt,
      questionText: b.question.questionText,
      subjectName: b.question.subject.name,
      topicName: b.question.topic?.name || 'General',
      examName: b.question.exam.name,
      difficulty: b.question.difficulty,
      marks: b.question.marks,
      negativeMarks: b.question.negativeMarks,
      explanation: b.question.explanation,
      options: b.question.options.map((o) => ({
        optionKey: o.optionKey,
        optionText: o.optionText,
        isCorrect: o.isCorrect,
      })),
    }));

    return res.json({ bookmarks: formatted });
  } catch (error) {
    logger.error('Error fetching bookmarks:', error);
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to load bookmarks.' } });
  }
});

// POST /api/bookmarks - toggle or add bookmark
router.post('/', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { questionId } = req.body;

    if (!questionId) {
      return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Question ID is required.' } });
    }

    const question = await prisma.question.findUnique({
      where: { id: questionId },
      select: { id: true },
    });
    if (!question) {
      return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Question not found.' } });
    }

    // Atomic toggle inside a transaction; unique-constraint races are treated
    // as already-in-desired-state instead of surfacing a 500.
    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.bookmark.findUnique({
        where: { userId_questionId: { userId, questionId } },
      });
      if (existing) {
        try {
          await tx.bookmark.delete({ where: { id: existing.id } });
        } catch (e: any) {
          if (e?.code !== 'P2025') throw e;
        }
        return { bookmarked: false as const };
      }
      try {
        const created = await tx.bookmark.create({ data: { userId, questionId } });
        return { bookmarked: true as const, id: created.id };
      } catch (e: any) {
        if (e?.code === 'P2002') return { bookmarked: true as const };
        throw e;
      }
    });

    if (!result.bookmarked) {
      return res.json({ bookmarked: false, message: 'Question removed from bookmarks.' });
    }
    return res.json({ bookmarked: true, id: (result as any).id, message: 'Question bookmarked for revision.' });
  } catch (error) {
    logger.error('Error toggling bookmark:', error);
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to update bookmark.' } });
  }
});

// DELETE /api/bookmarks/:id
router.delete('/:id', authenticate, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id;
    const { id } = req.params;

    // Target can be bookmark ID or question ID
    await prisma.bookmark.deleteMany({
      where: {
        userId,
        OR: [{ id }, { questionId: id }],
      },
    });

    return res.json({ success: true, message: 'Bookmark removed.' });
  } catch (error) {
    logger.error('Error deleting bookmark:', error);
    return res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Failed to remove bookmark.' } });
  }
});

export default router;
