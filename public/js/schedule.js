async function loadSchedule() {
  const container = document.getElementById('schedule-container');
  container.innerHTML = '<p>Loading...</p>';

  const phase = document.getElementById('filter-phase').value;
  const status = document.getElementById('filter-status').value;
  let url = '/matches';
  const params = [];
  if (phase) params.push(`phase=${phase}`);
  if (status) params.push(`status=${status}`);
  if (params.length) url += '?' + params.join('&');

  try {
    const data = await apiGet(url);
    container.innerHTML = '';

    if (!data || data.length === 0) {
      container.innerHTML = '<p>No matches found. Setup the tournament first in the Admin panel.</p>';
      return;
    }

    const groupMatches = data.filter(m => m.phase === 'group');
    const knockoutMatches = data.filter(m => m.phase === 'knockout');

    if (groupMatches.length > 0) {
      const groups = {};
      for (const m of groupMatches) {
        if (!groups[m.group]) groups[m.group] = [];
        groups[m.group].push(m);
      }

      const groupHeader = document.createElement('h2');
      groupHeader.textContent = 'Group Stage';
      container.appendChild(groupHeader);

      for (const [grp, matches] of Object.entries(groups)) {
        const grpDiv = document.createElement('div');
        grpDiv.innerHTML = `<h3 class="group-title">Group ${grp}</h3>`;
        for (const m of matches) {
          grpDiv.appendChild(createMatchElement(m));
        }
        container.appendChild(grpDiv);
      }
    }

    if (knockoutMatches.length > 0) {
      const koHeader = document.createElement('h2');
      koHeader.textContent = 'Knockout Stage';
      koHeader.style.marginTop = '2rem';
      container.appendChild(koHeader);

      for (const m of knockoutMatches) {
        container.appendChild(createMatchElement(m));
      }
    }
  } catch (err) {
    container.innerHTML = `<p class="message error">Error: ${err.message}</p>`;
  }
}

function createMatchElement(m) {
  const div = document.createElement('div');
  div.className = 'match-item';

  const statusClass = m.status === 'finished' ? 'status-finished' : 'status-scheduled';

  div.innerHTML = `
    <div class="match-teams">
      <span class="match-team">${m.teamA}</span>
      ${m.status === 'finished'
        ? `<span class="match-score">${m.scoreA} - ${m.scoreB}</span>`
        : `<span class="match-vs">vs</span>`
      }
      <span class="match-team">${m.teamB}</span>
    </div>
    <span class="match-status ${statusClass}">${m.status}</span>
  `;
  return div;
}

document.addEventListener('DOMContentLoaded', loadSchedule);
