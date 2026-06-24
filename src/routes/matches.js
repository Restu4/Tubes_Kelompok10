const express = require('express');
const { PrismaClient } = require('@prisma/client');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

router.get('/matches', async (req, res, next) => {
  try {
    const { phase, status } = req.query;
    const where = {};

    if (phase) where.phase = phase;
    if (status) where.status = status;

    const matches = await prisma.match.findMany({
      where,
      include: {
        teamA: { select: { name: true, code: true } },
        teamB: { select: { name: true, code: true } }
      },
      orderBy: [{ phase: 'asc' }, { group: 'asc' }, { id: 'asc' }]
    });

    const result = matches.map(m => ({
      id: m.id,
      teamA: m.teamA.name,
      teamACode: m.teamA.code,
      teamB: m.teamB.name,
      teamBCode: m.teamB.code,
      scoreA: m.scoreA,
      scoreB: m.scoreB,
      phase: m.phase,
      status: m.status,
      round: m.round,
      group: m.group
    }));

    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.put('/matches/:id/result', authMiddleware, async (req, res, next) => {
  try {
    const matchId = parseInt(req.params.id);
    const { scoreA, scoreB } = req.body;

    const match = await prisma.match.findUnique({ where: { id: matchId } });
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    if (scoreA === undefined || scoreB === undefined) {
      return res.status(400).json({ error: 'Both scores are required' });
    }

    if (!Number.isInteger(scoreA) || !Number.isInteger(scoreB) || scoreA < 0 || scoreB < 0) {
      return res.status(400).json({ error: 'Scores must be non-negative integers' });
    }

    const updated = await prisma.match.update({
      where: { id: matchId },
      data: { scoreA, scoreB, status: 'finished' },
      include: {
        teamA: { select: { name: true, code: true } },
        teamB: { select: { name: true, code: true } }
      }
    });

    res.json({
      id: updated.id,
      teamA: updated.teamA.name,
      teamACode: updated.teamA.code,
      teamB: updated.teamB.name,
      teamBCode: updated.teamB.code,
      scoreA: updated.scoreA,
      scoreB: updated.scoreB,
      phase: updated.phase,
      status: updated.status,
      round: updated.round,
      group: updated.group
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
