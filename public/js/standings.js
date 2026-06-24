async function loadStandings() {
  const container = document.getElementById('standings-container');
  container.innerHTML = '<p>Loading...</p>';

  try {
    const data = await apiGet('/standings');
    container.innerHTML = '';

    if (!data || data.length === 0) {
      container.innerHTML = '<p>No standings available. Add teams and input results first.</p>';
      return;
    }

    for (const grp of data) {
      const groupDiv = document.createElement('div');
      groupDiv.innerHTML = `<h2 class="group-title">Group ${grp.group}</h2>`;

      const table = document.createElement('table');
      const thead = document.createElement('thead');
      thead.innerHTML = `
        <tr>
          <th>Rank</th>
          <th>Team</th>
          <th>Pld</th>
          <th>W</th>
          <th>D</th>
          <th>L</th>
          <th>GF</th>
          <th>GA</th>
          <th>GD</th>
          <th>Pts</th>
        </tr>
      `;
      table.appendChild(thead);

      const tbody = document.createElement('tbody');
      for (const s of grp.standings) {
        const tr = document.createElement('tr');
        const rankClass = s.rank <= 2 ? 'rank-' + s.rank : '';
        tr.innerHTML = `
          <td class="${rankClass}">${s.rank}</td>
          <td><strong>${s.team}</strong> (${s.code})</td>
          <td>${s.played}</td>
          <td>${s.won}</td>
          <td>${s.drawn}</td>
          <td>${s.lost}</td>
          <td>${s.goalsFor}</td>
          <td>${s.goalsAgainst}</td>
          <td>${s.goalDiff}</td>
          <td><strong>${s.points}</strong></td>
        `;
        tbody.appendChild(tr);
      }
      table.appendChild(tbody);
      groupDiv.appendChild(table);
      container.appendChild(groupDiv);
    }
  } catch (err) {
    container.innerHTML = `<p class="message error">Error: ${err.message}</p>`;
  }
}

document.addEventListener('DOMContentLoaded', loadStandings);
