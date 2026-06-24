async function loadBracket() {
  const container = document.getElementById('bracket-container');
  container.innerHTML = '<p>Loading...</p>';

  try {
    const data = await apiGet('/bracket');
    container.innerHTML = '';

    if (!data || Object.keys(data).length === 0) {
      container.innerHTML = '<p>No knockout bracket available. Advance the tournament in the Admin panel.</p>';
      return;
    }

    const roundLabels = {
      'round_of_16': 'Round of 16',
      'quarterfinal': 'Quarter-Finals',
      'semifinal': 'Semi-Finals',
      'final': 'Final'
    };

    const roundOrder = ['round_of_16', 'quarterfinal', 'semifinal', 'final'];

    for (const round of roundOrder) {
      if (!data[round]) continue;

      const roundDiv = document.createElement('div');
      roundDiv.className = 'bracket-round';

      const h3 = document.createElement('h3');
      h3.textContent = roundLabels[round] || round;
      roundDiv.appendChild(h3);

      for (const m of data[round]) {
        const matchDiv = document.createElement('div');
        matchDiv.className = 'bracket-match';

        const teamA = m.teamA || 'TBD';
        const teamB = m.teamB || 'TBD';
        const isFinished = m.status === 'finished';

        matchDiv.innerHTML = `
          <div class="match-teams" style="flex:1">
            <span class="match-team ${!m.teamA ? 'tbd' : ''}">${teamA}</span>
            ${isFinished
              ? `<span class="match-score">${m.scoreA} - ${m.scoreB}</span>`
              : `<span class="match-vs">vs</span>`
            }
            <span class="match-team ${!m.teamB ? 'tbd' : ''}">${teamB}</span>
          </div>
          <span class="match-status ${isFinished ? 'status-finished' : 'status-scheduled'}">
            ${isFinished ? 'Finished' : 'Scheduled'}
          </span>
        `;
        roundDiv.appendChild(matchDiv);
      }

      container.appendChild(roundDiv);
    }
  } catch (err) {
    container.innerHTML = `<p class="message error">Error: ${err.message}</p>`;
  }
}

document.addEventListener('DOMContentLoaded', loadBracket);
