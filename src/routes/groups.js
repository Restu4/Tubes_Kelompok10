const express = require('express');
const { PrismaClient } = require('@prisma/client');

const router = express.Router();
const prisma = new PrismaClient();

router.get('/groups', async (req, res, next) => {
  try {
    const teams = await prisma.team.findMany({ orderBy: { name: 'asc' } });
    const groupsMap = {};

    for (const t of teams) {
      if (!groupsMap[t.group]) {
        groupsMap[t.group] = [];
      }
      groupsMap[t.group].push({ id: t.id, name: t.name, code: t.code });
    }

    const result = Object.entries(groupsMap).map(([group, teams]) => ({
      group,
      teams
    }));

    res.json(result);
  } catch (err) {
    next(err);
  }
});

router.get('/groups/:id/standings', async (req, res, next) => {
  try {
    const groupId = req.params.id.toUpperCase();
    const teams = await prisma.team.findMany({ where: { group: groupId } });

    if (teams.length === 0) {
      return res.status(404).json({ error: 'Group not found' });
    }

    const matches = await prisma.match.findMany({
      where: { group: groupId, status: 'finished' }
    });

    const standings = calculateStandings(teams, matches);

    res.json({ group: groupId, standings });
  } catch (err) {
    next(err);
  }
});

function calculateStandings(teams, matches) {
  const stats = {};

  for (const t of teams) {
    stats[t.id] = {
      teamId: t.id,
      team: t.name,
      code: t.code,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      goalDiff: 0,
      points: 0
    };
  }

  for (const m of matches) {
    if (stats[m.teamAId]) {
      stats[m.teamAId].played++;
      stats[m.teamAId].goalsFor += m.scoreA;
      stats[m.teamAId].goalsAgainst += m.scoreB;
      if (m.scoreA > m.scoreB) stats[m.teamAId].won++;
      else if (m.scoreA === m.scoreB) stats[m.teamAId].drawn++;
      else stats[m.teamAId].lost++;
    }
    if (stats[m.teamBId]) {
      stats[m.teamBId].played++;
      stats[m.teamBId].goalsFor += m.scoreB;
      stats[m.teamBId].goalsAgainst += m.scoreA;
      if (m.scoreB > m.scoreA) stats[m.teamBId].won++;
      else if (m.scoreB === m.scoreA) stats[m.teamBId].drawn++;
      else stats[m.teamBId].lost++;
    }
  }

  let result = Object.values(stats).map(s => ({
    ...s,
    goalDiff: s.goalsFor - s.goalsAgainst,
    points: s.won * 3 + s.drawn
  }));

  result.sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.goalDiff !== a.goalDiff) return b.goalDiff - a.goalDiff;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    return a.team.localeCompare(b.team);
  });

  return result.map((s, i) => ({ rank: i + 1, ...s }));
}

module.exports = router;
module.exports.calculateStandings = calculateStandings;
