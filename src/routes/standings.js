const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { calculateStandings } = require('./groups');

const router = express.Router();
const prisma = new PrismaClient();

router.get('/standings', async (req, res, next) => {
  try {
    const teams = await prisma.team.findMany({ orderBy: { group: 'asc' } });
    const groupNames = [...new Set(teams.map(t => t.group))].sort();

    const result = [];

    for (const gn of groupNames) {
      const groupTeams = teams.filter(t => t.group === gn);
      const matches = await prisma.match.findMany({
        where: { group: gn, status: 'finished' }
      });

      const standings = calculateStandings(groupTeams, matches);
      result.push({ group: gn, standings });
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
