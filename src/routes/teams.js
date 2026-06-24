const express = require('express');
const { PrismaClient } = require('@prisma/client');
const authMiddleware = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

router.get('/teams', async (req, res, next) => {
  try {
    const teams = await prisma.team.findMany({
      orderBy: [{ group: 'asc' }, { name: 'asc' }]
    });
    res.json(teams);
  } catch (err) {
    next(err);
  }
});

router.post('/teams', authMiddleware, async (req, res, next) => {
  try {
    const { name, code, group } = req.body;

    if (!name || !code || !group) {
      return res.status(400).json({ error: 'name, code, and group are required' });
    }

    const existing = await prisma.team.findUnique({ where: { code } });
    if (existing) {
      return res.status(400).json({ error: 'Team code already exists' });
    }

    const team = await prisma.team.create({
      data: { name, code: code.toUpperCase(), group: group.toUpperCase() }
    });

    res.status(201).json(team);
  } catch (err) {
    next(err);
  }
});

router.get('/teams/:id/stats', async (req, res, next) => {
  try {
    const teamId = parseInt(req.params.id);
    const team = await prisma.team.findUnique({ where: { id: teamId } });
    if (!team) {
      return res.status(404).json({ error: 'Team not found' });
    }

    const matches = await prisma.match.findMany({
      where: {
        OR: [{ teamAId: teamId }, { teamBId: teamId }],
        status: 'finished'
      }
    });

    let played = 0, won = 0, drawn = 0, lost = 0;
    let goalsFor = 0, goalsAgainst = 0;

    for (const m of matches) {
      played++;
      if (m.teamAId === teamId) {
        goalsFor += m.scoreA;
        goalsAgainst += m.scoreB;
        if (m.scoreA > m.scoreB) won++;
        else if (m.scoreA === m.scoreB) drawn++;
        else lost++;
      } else {
        goalsFor += m.scoreB;
        goalsAgainst += m.scoreA;
        if (m.scoreB > m.scoreA) won++;
        else if (m.scoreB === m.scoreA) drawn++;
        else lost++;
      }
    }

    res.json({
      team: team.name,
      code: team.code,
      group: team.group,
      played,
      won,
      drawn,
      lost,
      goalsFor,
      goalsAgainst,
      goalDiff: goalsFor - goalsAgainst,
      points: won * 3 + drawn
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
