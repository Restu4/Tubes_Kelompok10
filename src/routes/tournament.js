const express = require('express');
const { PrismaClient } = require('@prisma/client');
const authMiddleware = require('../middleware/auth');
const { calculateStandings } = require('./groups');

const router = express.Router();
const prisma = new PrismaClient();

router.post('/tournament/setup', authMiddleware, async (req, res, next) => {
  try {
    const existing = await prisma.match.findFirst({ where: { phase: 'group' } });
    if (existing) {
      return res.json({ message: 'Group stage already set up', matchesCreated: 0 });
    }

    const teams = await prisma.team.findMany();
    const groupMap = {};
    for (const t of teams) {
      if (!groupMap[t.group]) groupMap[t.group] = [];
      groupMap[t.group].push(t);
    }

    let matchesCreated = 0;

    for (const [groupName, groupTeams] of Object.entries(groupMap)) {
      const n = groupTeams.length;
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          await prisma.match.create({
            data: {
              teamAId: groupTeams[i].id,
              teamBId: groupTeams[j].id,
              phase: 'group',
              status: 'scheduled',
              group: groupName
            }
          });
          matchesCreated++;
        }
      }
    }

    res.json({ message: 'Group stage schedule created', matchesCreated });
  } catch (err) {
    next(err);
  }
});

router.post('/tournament/advance', authMiddleware, async (req, res, next) => {
  try {
    const groupMatches = await prisma.match.findMany({
      where: { phase: 'group' }
    });

    const unfinished = groupMatches.filter(m => m.status !== 'finished');
    if (unfinished.length > 0) {
      return res.status(400).json({
        error: `There are ${unfinished.length} unfinished group matches. Complete all group matches first.`
      });
    }

    const existingKnockout = await prisma.match.findFirst({
      where: { phase: 'knockout' }
    });
    if (existingKnockout) {
      await prisma.match.deleteMany({ where: { phase: 'knockout' } });
    }

    const teams = await prisma.team.findMany();
    const groupNames = [...new Set(teams.map(t => t.group))].sort();
    const qualified = [];

    for (const gn of groupNames) {
      const groupTeams = teams.filter(t => t.group === gn);
      const matches = await prisma.match.findMany({
        where: { group: gn, status: 'finished' }
      });
      const standings = calculateStandings(groupTeams, matches);
      qualified.push(standings[0]);
      qualified.push(standings[1]);
    }

    const numQualified = qualified.length;
    if (numQualified < 2 || (numQualified & (numQualified - 1)) !== 0) {
      return res.status(400).json({ error: 'Number of qualified teams must be a power of 2' });
    }

    const knockoutMatches = [];

    for (let i = 0; i < numQualified / 2; i++) {
      knockoutMatches.push({
        teamAId: qualified[i].teamId,
        teamBId: qualified[numQualified - 1 - i].teamId,
        phase: 'knockout',
        status: 'scheduled',
        round: 'quarterfinal'
      });
    }

    let roundName = 'quarterfinal';
    if (numQualified === 8) roundName = 'quarterfinal';
    else if (numQualified === 16) roundName = 'round_of_16';
    else if (numQualified === 4) roundName = 'semifinal';
    else if (numQualified === 2) roundName = 'final';

    for (let i = 0; i < knockoutMatches.length; i++) {
      knockoutMatches[i].round = roundName;
      await prisma.match.create({ data: knockoutMatches[i] });
    }

    res.json({
      message: `Knockout bracket created with ${numQualified} teams`,
      round: roundName,
      matchesCreated: knockoutMatches.length
    });
  } catch (err) {
    next(err);
  }
});

router.get('/bracket', async (req, res, next) => {
  try {
    const matches = await prisma.match.findMany({
      where: { phase: 'knockout' },
      include: {
        teamA: { select: { name: true, code: true } },
        teamB: { select: { name: true, code: true } }
      },
      orderBy: { id: 'asc' }
    });

    const bracket = matches.map(m => ({
      id: m.id,
      teamA: m.teamA.name,
      teamACode: m.teamA.code,
      teamB: m.teamB.name,
      teamBCode: m.teamB.code,
      scoreA: m.scoreA,
      scoreB: m.scoreB,
      round: m.round || 'knockout',
      status: m.status
    }));

    const rounds = {};
    for (const m of bracket) {
      if (!rounds[m.round]) rounds[m.round] = [];
      rounds[m.round].push(m);
    }

    res.json(rounds);
  } catch (err) {
    next(err);
  }
});

router.delete('/tournament/reset', authMiddleware, async (req, res, next) => {
  try {
    const allMatches = await prisma.match.findMany();

    for (const m of allMatches) {
      await prisma.match.update({
        where: { id: m.id },
        data: { scoreA: null, scoreB: null, status: 'scheduled' }
      });
    }

    res.json({ message: 'Tournament has been reset. All match results cleared.' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
