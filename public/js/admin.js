let token = localStorage.getItem('admin_token');

function showMessage(el, msg, type) {
  el.textContent = msg;
  el.className = 'message' + (type ? ' ' + type : '');
  setTimeout(() => { el.textContent = ''; el.className = 'message'; }, 5000);
}

function login() {
  const password = document.getElementById('password-input').value;
  const msg = document.getElementById('login-message');

  if (!password) {
    showMessage(msg, 'Please enter a password', 'error');
    return;
  }

  apiPost('/login', { password })
    .then(data => {
      token = data.token;
      localStorage.setItem('admin_token', token);
      showMessage(msg, 'Login successful!', 'success');
      document.getElementById('login-section').style.display = 'none';
      document.getElementById('admin-controls').style.display = 'block';
      loadMatchesForResult();
    })
    .catch(err => {
      showMessage(msg, 'Login failed: ' + err.message, 'error');
    });
}

function checkToken() {
  if (token) {
    document.getElementById('login-section').style.display = 'none';
    document.getElementById('admin-controls').style.display = 'block';
    loadMatchesForResult();
  }
}

function addTeam() {
  const name = document.getElementById('team-name').value;
  const code = document.getElementById('team-code').value;
  const group = document.getElementById('team-group').value;
  const msg = document.getElementById('team-message');

  if (!name || !code || !group) {
    showMessage(msg, 'All fields are required', 'error');
    return;
  }

  apiPost('/teams', { name, code, group }, token)
    .then(data => {
      showMessage(msg, `Team ${data.name} (${data.code}) added to Group ${data.group}`, 'success');
      document.getElementById('team-name').value = '';
      document.getElementById('team-code').value = '';
      document.getElementById('team-group').value = '';
    })
    .catch(err => showMessage(msg, 'Error: ' + err.message, 'error'));
}

async function setupTournament() {
  const msg = document.getElementById('setup-message');
  showMessage(msg, 'Generating group matches...', '');

  try {
    const data = await apiPost('/tournament/setup', {}, token);
    showMessage(msg, data.message + ' (' + data.matchesCreated + ' matches)', 'success');
    loadMatchesForResult();
  } catch (err) {
    showMessage(msg, 'Error: ' + err.message, 'error');
  }
}

async function loadMatchesForResult() {
  const select = document.getElementById('match-select');
  if (!select) return;

  try {
    const data = await apiGet('/matches?status=scheduled');
    select.innerHTML = '<option value="">-- Select a scheduled match --</option>';

    for (const m of data) {
      const opt = document.createElement('option');
      opt.value = m.id;
      opt.textContent = `${m.teamA} vs ${m.teamB} (${m.phase}${m.group ? ' - ' + m.group : ''})`;
      select.appendChild(opt);
    }
  } catch (err) {
    console.error('Failed to load matches:', err);
  }
}

function inputResult() {
  const matchId = document.getElementById('match-select').value;
  const scoreA = parseInt(document.getElementById('score-a').value);
  const scoreB = parseInt(document.getElementById('score-b').value);
  const msg = document.getElementById('result-message');

  if (!matchId) {
    showMessage(msg, 'Please select a match', 'error');
    return;
  }

  if (isNaN(scoreA) || isNaN(scoreB) || scoreA < 0 || scoreB < 0) {
    showMessage(msg, 'Please enter valid non-negative scores', 'error');
    return;
  }

  apiPut(`/matches/${matchId}/result`, { scoreA, scoreB }, token)
    .then(data => {
      showMessage(msg, `Result updated: ${data.teamA} ${data.scoreA} - ${data.scoreB} ${data.teamB}`, 'success');
      document.getElementById('score-a').value = '';
      document.getElementById('score-b').value = '';
      loadMatchesForResult();
    })
    .catch(err => showMessage(msg, 'Error: ' + err.message, 'error'));
}

function advanceKnockout() {
  const msg = document.getElementById('advance-message');
  showMessage(msg, 'Generating knockout bracket...', '');

  apiPost('/tournament/advance', {}, token)
    .then(data => {
      showMessage(msg, data.message, 'success');
    })
    .catch(err => showMessage(msg, 'Error: ' + err.message, 'error'));
}

function resetTournament() {
  const msg = document.getElementById('reset-message');
  if (!confirm('Are you sure you want to reset all match results? This cannot be undone.')) return;

  apiDelete('/tournament/reset', token)
    .then(data => {
      showMessage(msg, data.message, 'success');
      loadMatchesForResult();
    })
    .catch(err => showMessage(msg, 'Error: ' + err.message, 'error'));
}

document.addEventListener('DOMContentLoaded', checkToken);
