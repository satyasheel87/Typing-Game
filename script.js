 // ── API Config ──────────────────────────────────────────────────────────────
  const API_URL    = 'https://random-words-api.kushcreates.com/api';
  const CACHE_SIZE = 20;   // kitne words pehle se fetch karke rakhne hain
  let   wordCache  = [];   // pre-fetched words ka pool
  let   fetchingCache = false;

  // ── Game State ───────────────────────────────────────────────────────────────
  let score = 0, timeLeft = 60, interval = null;
  let currentWord = '', gameActive = false, wordsCompleted = 0;

  // ── DOM Refs ─────────────────────────────────────────────────────────────────
  const scoreEl      = document.getElementById('score');
  const timerEl      = document.getElementById('timer');
  const wcountEl     = document.getElementById('wcount');
  const wordDisplay  = document.getElementById('wordDisplay');
  const progressBar  = document.getElementById('progressBar');
  const input        = document.getElementById('typingInput');
  const mainBtn      = document.getElementById('mainBtn');
  const overlay      = document.getElementById('overlay');
  const overlayTitle = document.getElementById('overlayTitle');
  const overlayScore = document.getElementById('overlayScore');
  const overlaySub   = document.getElementById('overlaySub');
  const overlayBtn   = document.getElementById('overlayBtn');
  const wordHistory  = document.getElementById('wordHistory');
  const tipText      = document.getElementById('tipText');

  // ── API: Batch fetch words into cache ────────────────────────────────────────
  async function refillCache() {
    if (fetchingCache) return;
    fetchingCache = true;
    try {
      const res  = await fetch(API_URL);
      const data = await res.json();
      // API returns an array of word objects; extract .word strings
      const words = data
        .map(w => w.word.toLowerCase())
        .filter(w => /^[a-z]+$/.test(w));   // sirf pure alpha words
      wordCache.push(...words);
    } catch (err) {
      console.warn('API fetch failed, using fallback words', err);
      // Fallback: thoda sa local pool taaki game ruke na
      const fallback = ['about','angel','beach','bread','charm','dance','eight','flame','grace','happy','ivory','joker','knife','lemon','maple','night','ocean','peace','queen','river','solar','tiger','ultra','vivid','water','xenon','youth','zebra','adore','blaze'];
      wordCache.push(...fallback);
    } finally {
      fetchingCache = false;
    }
  }

  // ── Get next word from cache (and refill if low) ─────────────────────────────
  async function fetchNextWord() {
    if (wordCache.length < 5) await refillCache();
    if (wordCache.length === 0) return 'error';
    // Random word nikaalo cache se
    const idx  = Math.floor(Math.random() * wordCache.length);
    const word = wordCache[idx];
    wordCache.splice(idx, 1);
    if (wordCache.length < 10) refillCache(); // background mein refill
    return word;
  }

  // ── Render word with per-char coloring ──────────────────────────────────────
  function renderWord(typed) {
    let html = '';
    for (let i = 0; i < currentWord.length; i++) {
      let cls = 'pending';
      if (i < typed.length) cls = typed[i] === currentWord[i] ? 'correct' : 'wrong';
      html += `<span class="ft-char ${cls}">${currentWord[i].toUpperCase()}</span>`;
    }
    wordDisplay.innerHTML = html;
    progressBar.style.width = ((typed.length / currentWord.length) * 100) + '%';
    // Dynamically update input maxlength to match word length
    input.maxLength = currentWord.length;
  }

  // ── Show loading dots while fetching ────────────────────────────────────────
  function showLoading() {
    wordDisplay.innerHTML = '<span class="ft-char pending">.</span><span class="ft-char pending">.</span><span class="ft-char pending">.</span>';
    input.disabled = true;
  }

  // ── Load new word from API ───────────────────────────────────────────────────
  async function newWord() {
    showLoading();
    currentWord = await fetchNextWord();
    renderWord('');
    input.value = '';
    input.disabled = !gameActive;
    if (gameActive) input.focus();
    progressBar.style.width = '0%';
    progressBar.style.background = 'linear-gradient(90deg, #00e5c8, #00ff88)';
  }

  // ── History tag ──────────────────────────────────────────────────────────────
  function addToHistory(word) {
    const tag = document.createElement('div');
    tag.className = 'ft-tag';
    tag.textContent = word;
    wordHistory.insertBefore(tag, wordHistory.firstChild);
    if (wordHistory.children.length > 14) wordHistory.removeChild(wordHistory.lastChild);
  }

  // ── Start Game ───────────────────────────────────────────────────────────────
  async function startGame() {
    score = 0; timeLeft = 60; wordsCompleted = 0;
    scoreEl.textContent = '0';
    timerEl.textContent = '60';
    timerEl.className = 'ft-stat-value';
    wcountEl.textContent = '0';
    wordHistory.innerHTML = '';
    gameActive = true;
    overlay.style.display = 'none';
    input.value = '';

    await newWord();   // pehla word fetch karo

    clearInterval(interval);
    interval = setInterval(() => {
      timeLeft--;
      timerEl.textContent = timeLeft;
      if (timeLeft <= 10)      timerEl.className = 'ft-stat-value danger';
      else if (timeLeft <= 20) timerEl.className = 'ft-stat-value warning';
      if (timeLeft <= 0) endGame();
    }, 1000);
  }

  // ── End Game ─────────────────────────────────────────────────────────────────
  function endGame() {
    clearInterval(interval);
    gameActive = false;
    input.disabled = true;
    overlay.style.display = 'flex';
    overlayTitle.textContent = 'Game Over!';
    overlayScore.style.display = 'block';
    overlayScore.textContent = score;
    overlaySub.textContent = wordsCompleted + ' word' + (wordsCompleted !== 1 ? 's' : '') + ' in 60 seconds';
    overlayBtn.textContent = '▶ Play Again';
  }

  // ── Typing Input Handler ──────────────────────────────────────────────────────
  input.addEventListener('input', (e) => {
    if (!gameActive) return;
    const val = e.target.value.toLowerCase().replace(/[^a-z]/g, '').slice(0, currentWord.length);
    input.value = val;
    renderWord(val);

    // Check for any wrong letter
    for (let i = 0; i < val.length; i++) {
      if (val[i] !== currentWord[i]) {
        input.classList.add('shake');
        progressBar.style.background = 'linear-gradient(90deg, #ff4d6d, #ff8888)';
        setTimeout(() => {
          input.classList.remove('shake');
          input.value = '';
          renderWord('');
          progressBar.style.background = 'linear-gradient(90deg, #00e5c8, #00ff88)';
          progressBar.style.width = '0%';
        }, 300);
        return;
      }
    }

    // Word complete!
    if (val === currentWord) {
      const pts = 10 + Math.floor(timeLeft / 2);
      score += pts;
      wordsCompleted++;
      scoreEl.textContent = score;
      wcountEl.textContent = wordsCompleted;
      addToHistory(currentWord);
      newWord();   // async — next word API se aayega
    }
  });

  // ── Button Listeners ─────────────────────────────────────────────────────────
  mainBtn.addEventListener('click', startGame);
  overlayBtn.addEventListener('click', startGame);

  // ── Pre-warm cache on page load ───────────────────────────────────────────────
  refillCache();