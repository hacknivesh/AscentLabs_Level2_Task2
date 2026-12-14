const GITHUB_API = 'https://api.github.com/users';
const DONUT_RADIUS = 68;
const DONUT_CIRCUMFERENCE = 2 * Math.PI * DONUT_RADIUS;

// Official GitHub Language Colors
const LANG_COLORS = {
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  Python: '#3572A5',
  Java: '#b07219',
  HTML: '#e34c26',
  CSS: '#563d7c',
  C: '#555555',
  'C++': '#f34b7d',
  'C#': '#178600',
  Go: '#00ADD8',
  Rust: '#dea584',
  PHP: '#4F5D95',
  Ruby: '#701516',
  Swift: '#F05138',
  Kotlin: '#A97BFF',
  Dart: '#00B4AB',
  Shell: '#89e051',
  Vue: '#41b883',
  Other: '#94a3b8'
};

// State
let currentProfile = null;
let allRepos = [];
let recentUsers = JSON.parse(localStorage.getItem('devcardRecentUsers')) || [
  'torvalds',
  'gaearon',
  'sindresorhus',
  'shadcn',
  'addyosmani'
];

// DOM References
const searchForm = document.getElementById('searchForm');
const usernameInput = document.getElementById('usernameInput');
const quickChips = document.getElementById('quickChips');

const loadingState = document.getElementById('loadingState');
const errorState = document.getElementById('errorState');
const errorTitle = document.getElementById('errorTitle');
const errorMessage = document.getElementById('errorMessage');
const dashboardView = document.getElementById('dashboardView');

const holoCard = document.getElementById('holoCard');
const holoGlare = document.getElementById('holoGlare');
const sortRepoSelect = document.getElementById('sortRepoSelect');
const langFilterSelect = document.getElementById('langFilterSelect');

// =========================================
// HELPERS
// =========================================
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function formatCompact(num) {
  if (num >= 1000000) return (num / 1000000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
  return String(num);
}

function showToast(msg) {
  const box = document.getElementById('toastBox');
  box.textContent = msg;
  box.classList.remove('hidden');
  clearTimeout(box._timer);
  box._timer = setTimeout(() => box.classList.add('hidden'), 2600);
}

function saveRecentUser(username) {
  const clean = username.trim();
  recentUsers = [clean, ...recentUsers.filter(u => u.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
  localStorage.setItem('devcardRecentUsers', JSON.stringify(recentUsers));
  renderQuickChips();
}

function renderQuickChips() {
  quickChips.innerHTML = recentUsers.map(u =>
    `<button type="button" class="dev-chip" data-user="${escapeHtml(u)}">@${escapeHtml(u)}</button>`
  ).join('');

  quickChips.querySelectorAll('.dev-chip').forEach(btn => {
    btn.addEventListener('click', () => {
      usernameInput.value = btn.dataset.user;
      fetchDeveloper(btn.dataset.user);
    });
  });
}

// =========================================
// VIEW STATE SWITCHER (LOADING / ERROR / LIVE)
// =========================================
function setViewState(state) {
  loadingState.classList.toggle('hidden', state !== 'loading');
  errorState.classList.toggle('hidden', state !== 'error');
  dashboardView.classList.toggle('hidden', state !== 'ready');
}

// =========================================
// ASYNC GITHUB REST API INTEGRATION
// =========================================
async function fetchDeveloper(rawUsername) {
  const username = rawUsername.trim().replace(/^@/, '');
  if (!username) return;

  setViewState('loading');

  try {
    const encoded = encodeURIComponent(username);
    const [userRes, reposRes] = await Promise.all([
      fetch(`${GITHUB_API}/${encoded}`),
      fetch(`${GITHUB_API}/${encoded}/repos?per_page=100&sort=updated`)
    ]);

    if (!userRes.ok) {
      if (userRes.status === 404) {
        throw new Error(`NOT_FOUND:No GitHub developer found with handle "@${username}".`);
      }
      if (userRes.status === 403) {
        throw new Error('RATE_LIMIT:GitHub public API rate limit reached (60 requests/hour). Please wait a few minutes and retry.');
      }
      throw new Error(`API_ERR:GitHub API returned status ${userRes.status}.`);
    }

    const userData = await userRes.json();
    const reposData = reposRes.ok ? await reposRes.json() : [];

    currentProfile = userData;
    allRepos = Array.isArray(reposData) ? reposData : [];

    saveRecentUser(userData.login);
    renderProfileCard(userData);
    renderLanguageChart(allRepos);
    populateLanguageFilter(allRepos);
    renderRepositories();

    setViewState('ready');
  } catch (err) {
    const rawMsg = err.message || 'Unable to connect to GitHub API.';
    if (rawMsg.startsWith('NOT_FOUND:')) {
      errorTitle.textContent = 'Developer Handle Not Found (404)';
      errorMessage.textContent = rawMsg.replace('NOT_FOUND:', '');
    } else if (rawMsg.startsWith('RATE_LIMIT:')) {
      errorTitle.textContent = 'GitHub API Rate Limit Reached (403)';
      errorMessage.textContent = rawMsg.replace('RATE_LIMIT:', '');
    } else {
      errorTitle.textContent = 'Connection Interrupted';
      errorMessage.textContent = 'Could not reach api.github.com. Verify your internet connection and try again.';
    }
    setViewState('error');
  }
}

// =========================================
// RENDER: DEVELOPER HOLOGRAPHIC CARD
// =========================================
function renderProfileCard(user) {
  const joinedYear = new Date(user.created_at).getFullYear();
  document.getElementById('devIdTag').textContent = `ID #${user.id}`;
  document.getElementById('devJoined').textContent = `SINCE ${joinedYear}`;
  document.getElementById('devAvatar').src = user.avatar_url;
  document.getElementById('devAvatar').alt = `${user.login} avatar`;

  document.getElementById('devName').textContent = user.name || user.login;
  const handleEl = document.getElementById('devHandle');
  handleEl.textContent = `@${user.login} ↗`;
  handleEl.href = user.html_url;

  document.getElementById('devBio').textContent = user.bio || 'Building software in public on GitHub.';

  // Metadata rows
  const metaRows = [];
  if (user.company) metaRows.push(`<div class="meta-row">🏢 <span>${escapeHtml(user.company)}</span></div>`);
  if (user.location) metaRows.push(`<div class="meta-row">📍 <span>${escapeHtml(user.location)}</span></div>`);
  if (user.blog) {
    const url = user.blog.startsWith('http') ? user.blog : `https://${user.blog}`;
    metaRows.push(`<div class="meta-row">🔗 <a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(user.blog)}</a></div>`);
  }
  if (user.twitter_username) {
    metaRows.push(`<div class="meta-row">𝕏 <a href="https://x.com/${escapeHtml(user.twitter_username)}" target="_blank" rel="noopener noreferrer">@${escapeHtml(user.twitter_username)}</a></div>`);
  }

  document.getElementById('devMetaList').innerHTML = metaRows.length > 0
    ? metaRows.join('')
    : `<div class="meta-row">✨ <span>Open-Source Contributor</span></div>`;

  document.getElementById('statFollowers').textContent = formatCompact(user.followers);
  document.getElementById('statFollowing').textContent = formatCompact(user.following);
  document.getElementById('statRepos').textContent = formatCompact(user.public_repos);
  document.getElementById('visitGithubBtn').href = user.html_url;
}

// =========================================
// RENDER: LANGUAGE BREAKDOWN CHART (LEVEL UP)
// =========================================
function renderLanguageChart(repos) {
  const totalStars = repos.reduce((sum, r) => sum + (r.stargazers_count || 0), 0);
  document.getElementById('totalStarsPill').textContent = `★ ${formatCompact(totalStars)} TOTAL STARS`;

  const counts = {};
  let totalTagged = 0;

  repos.forEach(repo => {
    if (repo.language) {
      counts[repo.language] = (counts[repo.language] || 0) + 1;
      totalTagged++;
    }
  });

  const segmentsGroup = document.getElementById('donutSegments');
  const barsList = document.getElementById('langBarsList');
  const topLangName = document.getElementById('topLangName');
  const topLangPct = document.getElementById('topLangPct');

  if (totalTagged === 0) {
    segmentsGroup.innerHTML = '';
    topLangName.textContent = 'N/A';
    topLangPct.textContent = 'NO CODE REPOS';
    barsList.innerHTML = `<p style="color:var(--text-muted);font-size:0.86rem;">No primary programming languages detected across public repositories.</p>`;
    return;
  }

  const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const topFive = sorted.slice(0, 5);
  const restCount = sorted.slice(5).reduce((acc, [, c]) => acc + c, 0);
  if (restCount > 0) topFive.push(['Other', restCount]);

  // Top language center callout
  const [leadLang, leadCount] = topFive[0];
  const leadPercent = Math.round((leadCount / totalTagged) * 100);
  topLangName.textContent = leadLang;
  topLangPct.textContent = `${leadPercent}% OF STACK`;

  // Render SVG Donut Segments
  let cumulativeFraction = 0;
  segmentsGroup.innerHTML = topFive.map(([lang, count]) => {
    const fraction = count / totalTagged;
    const strokeLen = fraction * DONUT_CIRCUMFERENCE;
    const gap = topFive.length > 1 ? 3 : 0;
    const dashArray = `${Math.max(0, strokeLen - gap)} ${DONUT_CIRCUMFERENCE}`;
    const dashOffset = -cumulativeFraction * DONUT_CIRCUMFERENCE;
    cumulativeFraction += fraction;
    const color = LANG_COLORS[lang] || '#6366f1';

    return `
      <circle
        class="donut-seg"
        cx="90"
        cy="90"
        r="${DONUT_RADIUS}"
        stroke="${color}"
        stroke-dasharray="${dashArray}"
        stroke-dashoffset="${dashOffset}"
      >
        <title>${lang}: ${count} repos (${Math.round(fraction * 100)}%)</title>
      </circle>
    `;
  }).join('');

  // Render Horizontal Progress Bars
  barsList.innerHTML = topFive.map(([lang, count]) => {
    const pct = ((count / totalTagged) * 100).toFixed(1);
    const color = LANG_COLORS[lang] || '#6366f1';
    return `
      <div class="lang-row">
        <div class="lang-row-top">
          <span class="lang-name-wrap">
            <span class="lang-dot" style="background:${color}"></span>
            <span>${escapeHtml(lang)}</span>
          </span>
          <span class="lang-pct-label">${count} ${count === 1 ? 'repo' : 'repos'} • ${pct}%</span>
        </div>
        <div class="lang-track">
          <div class="lang-fill" style="width:${pct}%; background:${color}"></div>
        </div>
      </div>
    `;
  }).join('');
}

// =========================================
// RENDER: REPOSITORY CARDS (SORT + FILTER)
// =========================================
function populateLanguageFilter(repos) {
  const langs = [...new Set(repos.map(r => r.language).filter(Boolean))].sort();
  langFilterSelect.innerHTML = `<option value="all">All Languages (${repos.length})</option>` +
    langs.map(l => `<option value="${escapeHtml(l)}">${escapeHtml(l)}</option>`).join('');
}

function renderRepositories() {
  const grid = document.getElementById('repoGrid');
  const sortBy = sortRepoSelect.value;
  const langFilter = langFilterSelect.value;

  let filtered = [...allRepos];
  if (langFilter !== 'all') {
    filtered = filtered.filter(r => r.language === langFilter);
  }

  filtered.sort((a, b) => {
    if (sortBy === 'stars') return (b.stargazers_count || 0) - (a.stargazers_count || 0);
    if (sortBy === 'forks') return (b.forks_count || 0) - (a.forks_count || 0);
    return new Date(b.pushed_at) - new Date(a.pushed_at);
  });

  const topEight = filtered.slice(0, 8);

  if (topEight.length === 0) {
    grid.innerHTML = `<div class="empty-repos">No public repositories match this filter.</div>`;
    return;
  }

  grid.innerHTML = topEight.map((repo, idx) => {
    const lang = repo.language || 'Markdown';
    const dotColor = LANG_COLORS[repo.language] || '#94a3b8';
    const updatedDate = new Date(repo.pushed_at).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });

    return `
      <a href="${repo.html_url}" target="_blank" rel="noopener noreferrer" class="repo-card" style="animation-delay: ${idx * 0.05}s">
        <div>
          <div class="repo-top">
            <h4 class="repo-title">${escapeHtml(repo.name)}</h4>
            <span class="repo-arrow">↗</span>
          </div>
          <p class="repo-desc">${escapeHtml(repo.description || 'No repository description provided.')}</p>
        </div>

        <div class="repo-foot">
          <span class="repo-lang">
            <span class="lang-dot" style="background:${dotColor}"></span>
            ${escapeHtml(lang)}
          </span>
          <div class="repo-metrics">
            <span class="star-badge">★ ${formatCompact(repo.stargazers_count)}</span>
            <span>⑂ ${formatCompact(repo.forks_count)}</span>
            <span>${updatedDate}</span>
          </div>
        </div>
      </a>
    `;
  }).join('');
}

// =========================================
// 3D MOUSE-TILT EFFECT ON HOLOGRAPHIC CARD
// =========================================
holoCard.addEventListener('mousemove', e => {
  const rect = holoCard.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const centerX = rect.width / 2;
  const centerY = rect.height / 2;

  const rotateX = ((y - centerY) / centerY) * -6;
  const rotateY = ((x - centerX) / centerX) * 6;

  holoCard.style.transform = `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
  holoGlare.style.setProperty('--gx', `${x}px`);
  holoGlare.style.setProperty('--gy', `${y}px`);
});

holoCard.addEventListener('mouseleave', () => {
  holoCard.style.transform = 'rotateX(0deg) rotateY(0deg)';
});

// =========================================
// EVENT LISTENERS
// =========================================
searchForm.addEventListener('submit', e => {
  e.preventDefault();
  fetchDeveloper(usernameInput.value);
});

sortRepoSelect.addEventListener('change', renderRepositories);
langFilterSelect.addEventListener('change', renderRepositories);

document.querySelectorAll('.btn-retry').forEach(btn => {
  btn.addEventListener('click', () => {
    usernameInput.value = btn.dataset.user;
    fetchDeveloper(btn.dataset.user);
  });
});

document.getElementById('copyCardBtn').addEventListener('click', () => {
  if (!currentProfile) return;
  const summary = [
    `DEVCARD Snapshot — ${currentProfile.name || currentProfile.login} (@${currentProfile.login})`,
    `Followers: ${currentProfile.followers} | Public Repos: ${currentProfile.public_repos}`,
    `GitHub: ${currentProfile.html_url}`
  ].join('\n');

  navigator.clipboard.writeText(summary)
    .then(() => showToast('📋 Copied developer profile card to clipboard!'))
    .catch(() => showToast('Unable to copy to clipboard.'));
});

// Boot up with initial scan
renderQuickChips();
usernameInput.value = 'torvalds';
fetchDeveloper('torvalds');