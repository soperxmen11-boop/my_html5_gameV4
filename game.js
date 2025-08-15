(() => {
  // ---------- Animated Background (already in HTML/CSS) ----------
  const canvas = document.getElementById('bgCanvas');
  const ctx = canvas.getContext('2d');
  let W = canvas.width = innerWidth;
  let H = canvas.height = innerHeight;
  const stars = Array.from({length: 80}, () => ({
    x: Math.random()*W, y: Math.random()*H, r: Math.random()*1.8+0.3, s: Math.random()*0.6+0.1
  }));
  const circles = Array.from({length: 12}, () => ({
    x: Math.random()*W, y: Math.random()*H, r: Math.random()*120+40, dx: (Math.random()-0.5)*0.3, dy:(Math.random()-0.5)*0.3,
    c: `hsla(${Math.floor(Math.random()*360)}, 80%, 60%, .06)`
  }));
  function resize(){ W = canvas.width = innerWidth; H = canvas.height = innerHeight; }
  addEventListener('resize', resize);
  function drawBG(){
    ctx.clearRect(0,0,W,H);
    for(const c of circles){
      ctx.beginPath(); ctx.fillStyle = c.c;
      ctx.arc(c.x, c.y, c.r, 0, Math.PI*2); ctx.fill();
      c.x += c.dx; c.y += c.dy;
      if (c.x < -200) c.x = W+200; if (c.x > W+200) c.x = -200;
      if (c.y < -200) c.y = H+200; if (c.y > H+200) c.y = -200;
    }
    for(const s of stars){
      ctx.beginPath(); ctx.fillStyle = 'rgba(255,255,255,.8)';
      ctx.arc(s.x, s.y, s.r, 0, Math.PI*2); ctx.fill();
      s.x += s.s; if (s.x > W) s.x=0;
    }
    requestAnimationFrame(drawBG);
  }
  drawBG();

  // ---------- Audio effects ----------
  let audioCtx = null;
  let muted = false;
  const ensureAudio = () => { if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)(); };
  function tone(type='sine', freq=880, dur=0.12, gain=0.06) {
    if (muted) return;
    ensureAudio();
    const t = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(t); osc.stop(t + dur);
  }
  const sfx = {
    good: () => { tone('sine', 880, 0.08, 0.08); tone('square', 1320, 0.06, 0.05); },
    bad:  () => { tone('sawtooth', 220, 0.12, 0.09); },
    tick: () => { tone('triangle', 740, 0.02, 0.04); },
    lvl:  () => { tone('sine', 660, 0.07, 0.07); setTimeout(()=>tone('sine', 990, 0.08, 0.07), 110); },
    click:() => { tone('square', 520, 0.05, 0.05); }
  };

  // ---------- DOM refs ----------
  const el = (id) => document.getElementById(id);
  const viewMenu = el('menu');
  const viewGame = el('game');
  const wordEl = el('promptWord');
  const boxEl = el('colorBox');
  const levelEl = el('level');
  const timeEl = el('time');
  const scoreEl = el('score');
  const bestEl = el('best');
  const dialogOver = el('gameover');
  const summaryEl = el('summary');
  const comboEl = el('combo');

  const btnStart = el('btnStart');
  const btnYes = el('btnYes');
  const btnNo = el('btnNo');
  const btnPause = el('btnPause');
  const btnMenu = el('btnMenu');
  const btnRestart = el('btnRestart');
  const btnClose = el('btnClose');
  const btnInstall = el('btnInstall');
  const btnMute = el('btnMute');
  const selDuration = el('duration');
  const selDiff = el('difficulty');

  // ---------- COLORS with Arabic names ----------
  const COLORS = [
    {name:'RED', hex:'#ef4444', ar:'أحمر'},
    {name:'GREEN', hex:'#22c55e', ar:'أخضر'},
    {name:'BLUE', hex:'#3b82f6', ar:'أزرق'},
    {name:'YELLOW', hex:'#facc15', ar:'أصفر'},
    {name:'PURPLE', hex:'#a855f7', ar:'بنفسجي'},
    {name:'ORANGE', hex:'#f97316', ar:'برتقالي'},
    {name:'PINK', hex:'#fb7185', ar:'وردي'},
    {name:'CYAN', hex:'#06b6d4', ar:'سماوي'},
    {name:'LIME', hex:'#84cc16', ar:'ليموني'},
    {name:'TEAL', hex:'#14b8a6', ar:'أخضر مزرق'},
    {name:'BROWN', hex:'#92400e', ar:'بني'},
    {name:'GRAY', hex:'#9ca3af', ar:'رمادي'},
    {name:'WHITE', hex:'#ffffff', ar:'أبيض'},
    {name:'BLACK', hex:'#111827', ar:'أسود'}
  ];

  // ---------- Game state ----------
  let time = 0, baseDuration = 60, level = 1, score = 0, best = 0, combo = 0, paused = false, timerId;
  let currentPair = null, difficulty = 'normal';
  best = Number(localStorage.getItem('cm_best_v3_ar') || 0);
  bestEl.textContent = best;

  const rand = (n)=>Math.floor(Math.random()*n);
  const rcolor = ()=>COLORS[rand(COLORS.length)];

  function speakArabic(text) {
    if (!('speechSynthesis' in window)) return;
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'ar-SA';
    utter.rate = 0.9;
    window.speechSynthesis.speak(utter);
  }

  function setMuted(m){ muted = m; btnMute.textContent = muted ? '🔇' : '🔊'; }

  function nextRound() {
    const w = rcolor();
    const matchChance = { easy:0.65, normal:0.55, hard:0.45 }[difficulty];
    const c = (Math.random() < matchChance) ? w : rcolor();
    currentPair = { word: w, color: c };
    wordEl.textContent = w.name;
    wordEl.style.color = rcolor().hex;
    boxEl.style.background = c.hex;
    boxEl.style.outline = (c.name === 'WHITE' || c.name === 'YELLOW' || c.name==='CYAN') ? '2px solid rgba(0,0,0,.25)' : '2px solid rgba(255,255,255,.15)';
    // speak color in Arabic
    speakArabic(c.ar);
  }

  function levelSpeed() { return 1 + (level-1) * ({easy:0.04, normal:0.07, hard:0.1}[difficulty]); }

  function startGame() {
    ensureAudio();
    level = 1; combo = 0; score = 0;
    baseDuration = Number(selDuration.value || 60);
    difficulty = selDiff.value;
    time = baseDuration; paused = false;
    levelEl.textContent = level; scoreEl.textContent = score; timeEl.textContent = time;
    comboEl.classList.add('hidden');
    viewMenu.classList.add('hidden');
    viewGame.classList.remove('hidden');
    nextRound();
    if (timerId) clearInterval(timerId);
    timerId = setInterval(tick, 1000);
    sfx.click();
  }

  function tick() {
    if (paused) return;
    time -= levelSpeed();
    if (time < 0) time = 0;
    timeEl.textContent = Math.ceil(time);
    if (time <= 0) { gameOver(); }
    else if (time <= 10) { sfx.tick(); }
  }

  function addScore(points) {
    score += points;
    scoreEl.textContent = score;
    if (score > best) { best = score; bestEl.textContent = best; localStorage.setItem('cm_best_v3_ar', best); }
  }

  function showCombo() {
    if (combo > 1) {
      comboEl.textContent = `سلسلة ×${combo}! +${combo}`;
      comboEl.classList.remove('hidden');
      comboEl.animate([{opacity:0, transform:'translateY(6px)'},{opacity:1, transform:'translateY(0)'}], {duration:180});
    } else comboEl.classList.add('hidden');
  }

  function answer(isMatch) {
    if (time <= 0 || paused) return;
    const correct = (currentPair.word.name === currentPair.color.name);
    if (isMatch === correct) {
      combo += 1;
      const bonus = 1 + Math.floor(combo/3);
      addScore(bonus);
      time += 0.6;
      boxEl.animate([{transform:'scale(1)'},{transform:'scale(1.05)'},{transform:'scale(1)'}], {duration:180});
      sfx.good();
      showCombo();
      const nextLevelAt = level * 10;
      if (score >= nextLevelAt) { level += 1; levelEl.textContent = level; sfx.lvl(); document.body.animate([{filter:'brightness(1.0)'},{filter:'brightness(1.2)'},{filter:'brightness(1.0)'}], {duration:280}); }
    } else {
      combo = 0; showCombo();
      time = Math.max(0, time - 1.2);
      addScore(-1);
      boxEl.animate([{filter:'grayscale(0)'},{filter:'grayscale(1)'},{filter:'grayscale(0)'}], {duration:220});
      sfx.bad();
    }
    nextRound();
  }

  function gameOver() {
    clearInterval(timerId);
    summaryEl.textContent = `النقاط: ${score} — المستوى: ${level}`;
    dialogOver.showModal();
  }

  function pauseToggle(){ paused = !paused; btnPause.textContent = paused ? '▶️ متابعة' : '⏸️ إيقاف مؤقت'; }

  // Inputs
  btnStart.addEventListener('click', startGame);
  btnYes.addEventListener('click', () => answer(true));
  btnNo.addEventListener('click', () => answer(false));
  btnPause.addEventListener('click', pauseToggle);
  btnMenu.addEventListener('click', () => { viewGame.classList.add('hidden'); viewMenu.classList.remove('hidden'); clearInterval(timerId); sfx.click(); });
  btnRestart.addEventListener('click', () => { dialogOver.close(); startGame(); });
  btnClose.addEventListener('click', () => dialogOver.close());
  window.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowRight' || e.code === 'Enter') answer(true);
    if (e.code === 'ArrowLeft') answer(false);
    if (e.code === 'Space' && dialogOver.open) { dialogOver.close(); startGame(); }
    else if (e.code === 'Space') pauseToggle();
  });

  // Mute/Install
  setMuted(false);
  btnMute.addEventListener('click', ()=> setMuted(!muted));

  let deferred;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; document.getElementById('btnInstall').hidden = false; });
  document.getElementById('btnInstall').addEventListener('click', async () => {
    document.getElementById('btnInstall').hidden = true;
    if (deferred) { deferred.prompt(); await deferred.userChoice; deferred = null; }
  });

})();