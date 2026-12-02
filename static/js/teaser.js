// Animated teaser (illustrative example, not a dataset case).
//
// Part 1: the same fault in a system where the cause stands out (like injected
// microservice faults) and one where the cause stays quiet (like many industrial
// faults), ranked by deviation magnitude. Visible cause: it comes first. Quiet
// cause: it ends up below its own effects.
//
// Part 2: zoom in on the quiet-cause fault with two cases side by side, each
// with a two-check scorecard (Retrieval, Reranking).
//
// Drawn like a paper figure: lettered panels, an ink scale for deviation, a
// ranked list with hairline rules and deviation bars, and a caption with step
// ticks that narrates.
//   A: magnitude-only retriever. The cause never enters the pool:
//      retrieval failure, reranking never reached.
//   B: retriever adds onset. The cause enters the pool, but reranking by
//      loudness drops it to 4th: reranking failure.
(function () {
  'use strict';

  var W = 500, H = 400;
  var COLX = [45, 110, 175, 240], ROWY = [150, 220, 290];
  var LISTX = 322, ROWS = [150, 200, 250, 300], RESULT_Y = 352;
  var CAUSE = 'n00';
  var EDGES = [['n00', 'n10'], ['n00', 'n11'], ['n01', 'n11'], ['n02', 'n12'],
    ['n10', 'n20'], ['n11', 'n21'], ['n12', 'n22'],
    ['n20', 'n30'], ['n21', 'n30'], ['n21', 'n31'], ['n22', 'n32']];
  var LABELS = {
    services: [['payment', 'auth', 'catalog'], ['checkout', 'orders', 'search'], ['cart', 'gateway', 'recs'], ['frontend', 'web', 'ads']],
    plant: [['MV101', 'P101', 'AIT101'], ['LIT201', 'FIT201', 'AIT201'], ['LIT301', 'P301', 'DPIT301'], ['LIT401', 'FIT401', 'P401']]
  };
  var DEV = {
    // strongest at the origin, fading as it spreads
    direct: { n00: 1.0, n10: 0.55, n11: 0.45, n20: 0.32, n21: 0.28, n30: 0.18, n31: 0.14 },
    // quiet at the origin, visible downstream
    prop: { n00: 0.2, n10: 0.4, n11: 0.45, n20: 0.68, n21: 0.62, n30: 1.0, n31: 0.9 }
  };
  // Part 1 scenes
  var DIRECT = { letter: '(a)', title: 'Cause stands out', sub: 'like injected microservice faults', cls: '',
    labels: 'services', dev: 'direct', pool: ['n00', 'n10', 'n11', 'n20'] };
  var PROP = { letter: '(b)', title: 'Cause stays hidden', sub: 'like many industrial faults', cls: '',
    labels: 'plant', dev: 'prop', pool: ['n30', 'n31', 'n20', 'n21'] };
  // Part 2 cases (pool = arrival order during retrieval, rank = order after reranking by loudness)
  var CASE_A = { letter: 'A', title: 'Magnitude-only retriever', sub: 'pool: the 4 largest deviations', cls: '',
    endTitle: 'Retrieval failure', endCls: 'retr',
    labels: 'plant', dev: 'prop', pool: ['n30', 'n31', 'n20', 'n21'], rank: ['n30', 'n31', 'n20', 'n21'],
    ret: false, end: { text: 'top@1 = 0 × n/a = 0', cls: 'f miss' } };
  var CASE_B = { letter: 'B', title: 'Magnitude + onset retriever', sub: 'pool: earliest onset + 3 largest deviations', cls: '',
    endTitle: 'Reranking failure', endCls: 'rerank',
    labels: 'plant', dev: 'prop', pool: ['n00', 'n30', 'n31', 'n20'], rank: ['n30', 'n31', 'n20', 'n00'],
    ret: true, end: { text: 'top@1 = 1 × 0 = 0', cls: 'f rerank' } };

  // Timeline (ms from start)
  var T = { start: 400, cols: [3200, 4300, 5400], list: 7800, pick0: 8100, pickStep: 500, result: 11800,
    zoom: 16000, retr: 19500, retrPick0: 19900, retrPickStep: 550, retrCheck: 23000,
    rerank: 25000, rerankMove: 25500, rerankCheck: 27300, takeaway: 29500, next: 38500 };
  // Stretch the whole timeline (viewers can click to skip ahead).
  var SLOW = 1.45;
  Object.keys(T).forEach(function (k) {
    T[k] = Array.isArray(T[k]) ? T[k].map(function (v) { return Math.round(v * SLOW); }) : Math.round(T[k] * SLOW);
  });

  // [time, run-in title, tone, copy, equation]. The copy may contain <mark>
  // emphasis: plain = key idea, .ok = what works, .retr = retrieval (red),
  // .rr = reranking (amber).
  var NARR = [
    [T.start, 'Fault starts', 'step', 'The <mark>same fault</mark> starts at one component in two different systems.'],
    [T.cols[0], 'Fault spreads', 'step', 'On the left, the cause deviates most and the effects <mark>weaken</mark> as the fault spreads. On the right, the faulty component\'s own signal <mark>does not rise above its baseline</mark>, and the fault shows up in its <mark>effects downstream</mark>.'],
    [T.list, 'Rank by magnitude', 'step', 'Both systems are analysed the same way: rank all sensors by <mark>how far they deviate</mark> and keep the top 4.'],
    [T.result, 'Result', 'hit', 'The results differ. Magnitude <mark class="ok">finds the visible cause</mark>, but the hidden cause <mark class="retr">ends up below its own effects</mark>.'],
    [T.zoom, 'Two ways to fail', 'step', 'Now take the hidden cause. An RCA method first <mark class="retr">retrieves</mark> a pool of candidates and then <mark class="rr">ranks</mark> it. Cases A and B use different retrievers.'],
    [T.retr, 'Stage 1: retrieval', 'retr', '<mark class="retr">Is the true cause in the pool?</mark> A uses magnitude only and <mark class="retr">misses the hidden cause</mark>. B also uses onset and <mark class="ok">picks it up</mark>.'],
    [T.rerank, 'Stage 2: reranking', 'rerank', '<mark class="rr">Is it ranked first?</mark> B sorts its pool by magnitude, and the cause <mark class="rr">drops to 4th</mark>. A never reaches this step because the cause is not in its pool.'],
    [T.takeaway, 'Takeaway', 'hit', 'Both cases end at <mark>top@1 = 0</mark>, but A failed at <mark class="retr">retrieval</mark> and B at <mark class="rr">reranking</mark>. They need different fixes, and top@k alone does not say which.',
      '<span class="u-out">top@k</span> = <span class="u-ret">Retrieval@K</span> × <span class="u-rr">Rerank@k</span>']
  ];

  // ---------- helpers ----------
  var NS = 'http://www.w3.org/2000/svg';
  function svgEl(t, a, p) { var e = document.createElementNS(NS, t); for (var k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; }
  function place(el, x, y) { el.style.left = (x / W * 100) + '%'; el.style.top = (y / H * 100) + '%'; }
  function nodeXY(id) { return [COLX[+id[1]], ROWY[+id[2]]]; }
  function eachNode(fn) { for (var c = 0; c < 4; c++) for (var r = 0; r < 3; r++) fn('n' + c + r, c, r); }
  function lerp(a, b, t) { return Math.round(a + (b - a) * t); }
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var root = document.querySelector('.demo[data-demo="regime"]');
  if (!root) return;
  var grid = root.querySelector('.fp-grid');
  grid.setAttribute('role', 'button');
  grid.setAttribute('tabindex', '0');
  grid.setAttribute('aria-label', 'Animation in two parts. First, the same fault in a system where the cause stands out and one where the cause\'s own signal does not rise above its baseline: ranking by deviation magnitude puts the visible cause first but places the hidden cause below its own effects. Second, two cases of the hidden-cause fault. In case A the retriever uses magnitude only and the cause never enters the candidate pool, a retrieval failure. In case B the retriever adds onset, so the cause enters the pool, but reranking by loudness drops it to fourth, a reranking failure. Activate to skip to the next step.');

  // Ranked list geometry: hairline rules span the rank numbers, dots, labels
  // and the deviation bars at the right.
  var LIST_L = LISTX - 42, LIST_R = LISTX + 156;
  var BAR_X = LISTX + 108, BAR_MAX = LIST_R - BAR_X, BAR_H = 6;
  var AXIS_Y = 100;
  var ICONS = {
    pending: '<circle cx="8" cy="8" r="3"/>',
    pass: '<polyline points="3,8.5 6.5,12 13,4.5"/>',
    fail: '<line x1="4" y1="4" x2="12" y2="12"/><line x1="12" y1="4" x2="4" y2="12"/>',
    na: '<line x1="5" y1="8" x2="11" y2="8"/>'
  };

  function buildPanel(el) {
    var P = { el: el, edges: {}, tokens: {}, rankNums: [], bars: [] };
    P.head = document.createElement('div');
    P.head.className = 'fp-head';
    P.head.innerHTML = '<span class="fp-letter"></span><span class="fp-title"></span><span class="fp-sub"></span>';
    el.appendChild(P.head);
    P.headParts = { letter: P.head.children[0], title: P.head.children[1], sub: P.head.children[2] };
    var svg = svgEl('svg', { viewBox: '0 0 ' + W + ' ' + H, 'aria-hidden': 'true', 'class': 'fp-svg' });
    el.appendChild(svg);
    // Flow direction of the plant: upstream -> downstream
    var ax = svgEl('g', { 'class': 'axis' }, svg);
    var a0 = COLX[0], a1 = COLX[3];
    svgEl('text', { x: a0, y: AXIS_Y + 3.5 }, ax).textContent = 'upstream';
    svgEl('text', { x: a1, y: AXIS_Y + 3.5, 'text-anchor': 'end' }, ax).textContent = 'downstream';
    svgEl('line', { x1: a0 + 54, y1: AXIS_Y, x2: a1 - 76, y2: AXIS_Y }, ax);
    svgEl('path', { d: 'M' + (a1 - 69) + ',' + AXIS_Y + ' l-8,-3.5 l0,7 z' }, ax);
    EDGES.forEach(function (e) {
      var a = nodeXY(e[0]), b = nodeXY(e[1]);
      P.edges[e[0] + e[1]] = svgEl('line', { x1: a[0], y1: a[1], x2: b[0], y2: b[1], pathLength: 1, 'class': 'edge' }, svg);
    });
    eachNode(function (id) {
      var p = nodeXY(id);
      var g = svgEl('circle', { cx: p[0], cy: p[1], r: 9, 'class': 'ghost' }, svg);
      if (id === CAUSE) P.causeGhost = g;
    });
    var cp = nodeXY(CAUSE);
    P.causeTag = svgEl('text', { x: cp[0] - 16, y: cp[1] - 26, 'class': 'cause-tag' }, svg);
    P.listTitle = svgEl('text', { x: LIST_L, y: ROWS[0] - 34, 'class': 'zone-title' }, svg);
    var gap = (ROWS[1] - ROWS[0]) / 2;
    svgEl('line', { x1: LIST_L, y1: ROWS[0] - gap, x2: LIST_R, y2: ROWS[0] - gap, 'class': 'rule top' }, svg);
    ROWS.forEach(function (y, i) {
      svgEl('line', { x1: LIST_L, y1: y + gap, x2: LIST_R, y2: y + gap, 'class': 'rule' }, svg);
      var n = svgEl('text', { x: LISTX - 30, y: y + 5, 'text-anchor': 'end', 'class': 'rank-num' }, svg);
      n.textContent = i + 1;
      P.rankNums.push(n);
      P.bars.push(svgEl('rect', { x: BAR_X, y: y - BAR_H / 2, width: BAR_MAX, height: BAR_H, 'class': 'dev-bar' }, svg));
    });
    eachNode(function (id) {
      var t = document.createElement('div');
      t.innerHTML = '<span class="tk-dot"></span><span class="tk-lab"></span>';
      el.appendChild(t);
      P.tokens[id] = t;
    });
    P.result = document.createElement('div');
    el.appendChild(P.result);
    place(P.result, LIST_L, RESULT_Y);
    P.card = document.createElement('div');
    P.card.className = 'scorecard';
    P.card.innerHTML = ['ret', 'rr'].map(function (k) {
      return '<span class="sc" data-k="' + k + '"><svg viewBox="0 0 16 16" aria-hidden="true"></svg>' +
        '<span>' + (k === 'ret' ? 'Retrieval' : 'Reranking') + '</span><em></em></span>';
    }).join('');
    el.appendChild(P.card);
    place(P.card, 30, 360);
    P.sc = { ret: P.card.querySelector('[data-k="ret"]'), rr: P.card.querySelector('[data-k="rr"]') };
    return P;
  }
  var panelEls = grid.querySelectorAll('.fp');
  var left = buildPanel(panelEls[0]);
  var right = buildPanel(panelEls[1]);
  var panels = [left, right];

  var narr = root.querySelector('.teaser-narration');
  var narrStep = narr.querySelector('.narr-step');
  var narrCopy = narr.querySelector('.narr-copy');
  var narrEq = narr.querySelector('.narr-eq');
  var narrTicks = narr.querySelector('.narr-ticks');
  var playBtn = root.querySelector('.play-btn');
  var replayBtn = root.querySelector('.replay-btn');
  var ticks = NARR.map(function (n, i) {
    var li = document.createElement('li');
    var b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('aria-label', 'Step ' + (i + 1) + ': ' + n[1]);
    b.title = n[1];
    b.addEventListener('click', function (e) { e.stopPropagation(); goTo(n[0]); });
    li.appendChild(b);
    narrTicks.appendChild(li);
    return b;
  });

  // ---------- state helpers ----------
  function setDev(P, id, d) {
    var dot = P.tokens[id].querySelector('.tk-dot');
    dot.style.transform = 'scale(' + (1 + d * 0.7) + ')';
    // ink scale: #cbd5e1 (normal) -> #1e293b (largest deviation)
    dot.style.background = d > 0 ? 'rgb(' + lerp(203, 30, d) + ',' + lerp(213, 41, d) + ',' + lerp(225, 59, d) + ')' : '';
  }
  var TONES = { retr: 'retr', rerank: 'rerank' };
  function narrate(n) {
    var idx = NARR.indexOf(n);
    narrStep.textContent = n[1] + '.';
    narrCopy.innerHTML = n[3];
    narrEq.innerHTML = n[4] || '';
    narrEq.hidden = !n[4];
    if (TONES[n[2]]) narr.dataset.tone = TONES[n[2]]; else delete narr.dataset.tone;
    ticks.forEach(function (b, i) {
      b.classList.toggle('done', i < idx);
      if (i === idx) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    narr.classList.remove('in'); void narr.offsetWidth; narr.classList.add('in');
  }
  function setHead(P, letter, title, sub, cls) {
    P.headParts.letter.textContent = letter;
    P.headParts.title.textContent = title;
    P.headParts.sub.textContent = sub || '';
    P.head.className = 'fp-head' + (cls ? ' ' + cls : '');
  }
  // Deviation bar of a list row: its length is the deviation of the sensor in that row.
  function setBar(P, row, id) {
    var bar = P.bars[row], d = id ? P.dev[id] || 0 : 0;
    bar.style.transform = 'scaleX(' + d + ')';
    bar.classList.toggle('is-cause', id === CAUSE);
    if (id !== CAUSE) bar.classList.remove('rerank');
  }
  function place2row(P, id, row) {
    place(P.tokens[id], LISTX, ROWS[row]);
    setBar(P, row, id);
  }
  function pick(P, id, row) {
    var t = P.tokens[id];
    t.classList.remove('in-plant');
    t.classList.add('picked');
    place2row(P, id, row);
  }
  function result(P, text, cls) { P.result.textContent = text; P.result.className = 'fp-result show' + (cls ? ' ' + cls : ''); }
  function missed(P, on, text) {
    P.causeGhost.classList.toggle('missed', on);
    P.causeGhost.setAttribute('r', on ? 17 : 9);
    P.causeTag.classList.toggle('missed', on);
    P.causeTag.textContent = text;
  }
  function check(P, k, state, note) {
    P.sc[k].className = 'sc ' + state + (k === 'rr' && state === 'fail' ? ' amber' : '');
    P.sc[k].querySelector('svg').innerHTML = ICONS[state];
    P.sc[k].querySelector('em').textContent = note || '';
  }
  function showNums(P, on) { P.rankNums.forEach(function (n) { n.style.opacity = on ? 1 : 0; }); }

  // Put a panel into a fresh scene: labels, heading, all tokens back in the plant.
  // spread=true applies the scene's full deviation pattern at once (Part 2).
  function scene(P, cfg, spread) {
    P.cfg = cfg;
    P.dev = DEV[cfg.dev];
    setHead(P, cfg.letter, cfg.title, cfg.sub, cfg.cls);
    eachNode(function (id, c, r) {
      var t = P.tokens[id], p = nodeXY(id);
      place(t, p[0], p[1]);
      t.className = 'tk in-plant' + (id === CAUSE ? ' is-cause' : '');
      t.querySelector('.tk-lab').textContent = LABELS[cfg.labels][c][r];
      setDev(P, id, spread && P.dev[id] ? P.dev[id] : 0);
    });
    EDGES.forEach(function (e) {
      P.edges[e[0] + e[1]].classList.toggle('hot', !!(spread && P.dev[e[0]] && P.dev[e[1]]));
    });
    ROWS.forEach(function (_, i) { setBar(P, i, null); });
    missed(P, false, 'true cause');
    P.listTitle.textContent = spread ? 'Candidate pool (K=4)' : 'Top 4 by magnitude';
    showNums(P, !spread);
    P.result.className = 'fp-result';
    P.result.textContent = '';
    P.card.classList.toggle('show', !!spread);
    if (spread) { check(P, 'ret', 'pending'); check(P, 'rr', 'pending'); }
    P.el.classList.remove('fade');
  }

  function reset() {
    grid.classList.add('no-anim');
    scene(left, DIRECT, false);
    scene(right, PROP, false);
    void grid.offsetWidth;
    grid.classList.remove('no-anim');
  }

  function steps() {
    var L = [];
    NARR.forEach(function (n) { L.push([n[0], function () { narrate(n); }]); });

    // ---- Part 1: fault starts, spreads, gets ranked by magnitude ----
    L.push([T.start, function () {
      panels.forEach(function (P) { setDev(P, CAUSE, P.dev[CAUSE]); P.tokens[CAUSE].classList.add('pulse'); });
    }]);
    T.cols.forEach(function (t, k) {
      var col = k + 1;
      L.push([t, function () {
        panels.forEach(function (P) {
          EDGES.forEach(function (e) {
            if (+e[1][1] === col && P.dev[e[0]] && P.dev[e[1]]) P.edges[e[0] + e[1]].classList.add('hot');
          });
          Object.keys(P.dev).forEach(function (id) { if (+id[1] === col) setDev(P, id, P.dev[id]); });
        });
      }]);
    });
    L.push([T.list, function () { panels.forEach(function (P) { P.tokens[CAUSE].classList.remove('pulse'); }); }]);
    ROWS.forEach(function (_, i) {
      L.push([T.pick0 + i * T.pickStep, function () { panels.forEach(function (P) { pick(P, P.cfg.pool[i], i); }); }]);
    });
    L.push([T.result, function () {
      left.tokens[CAUSE].classList.add('ring-hit');
      result(left, 'True cause ranked 1st', '');
      missed(right, true, 'true cause: 7th');
      result(right, 'True cause ranked 7th: missed', 'miss');
    }]);

    // ---- Part 2: two cases of the quiet-cause fault ----
    L.push([T.zoom, function () { panels.forEach(function (P) { P.el.classList.add('fade'); }); }]);
    L.push([T.zoom + 700, function () {
      grid.classList.add('no-anim');
      scene(left, CASE_A, true);
      scene(right, CASE_B, true);
      panels.forEach(function (P) { P.el.classList.add('fade'); });
      void grid.offsetWidth;
      grid.classList.remove('no-anim');
      panels.forEach(function (P) { P.el.classList.remove('fade'); });
    }]);
    // Stage 1: retrieval fills each pool (unnumbered: a pool is a set)
    ROWS.forEach(function (_, i) {
      L.push([T.retrPick0 + i * T.retrPickStep, function () { panels.forEach(function (P) { pick(P, P.cfg.pool[i], i); }); }]);
    });
    L.push([T.retrCheck, function () {
      check(left, 'ret', 'fail', 'not in pool');
      missed(left, true, 'never retrieved');
      check(right, 'ret', 'pass', 'cause in pool');
    }]);
    // Stage 2: reranking orders each pool by loudness
    L.push([T.rerank, function () {
      panels.forEach(function (P) { P.listTitle.textContent = 'Ranking'; showNums(P, true); });
    }]);
    L.push([T.rerankMove, function () {
      panels.forEach(function (P) { P.cfg.rank.forEach(function (id, i) { place2row(P, id, i); }); });
    }]);
    L.push([T.rerankCheck, function () {
      check(left, 'rr', 'na', 'not reached');
      check(right, 'rr', 'fail', 'ranked 4th');
      right.tokens[CAUSE].classList.add('ring-rerank');
      right.bars[right.cfg.rank.indexOf(CAUSE)].classList.add('rerank');
    }]);
    L.push([T.takeaway, function () {
      panels.forEach(function (P) {
        setHead(P, P.cfg.letter, P.cfg.endTitle, P.cfg.sub, P.cfg.endCls);
        result(P, P.cfg.end.text, P.cfg.end.cls);
      });
    }]);
    return L.sort(function (a, b) { return a[0] - b[0]; });
  }

  // ---------- playback ----------
  // Each run is a list of timed events. Playing: unfired events sit on timers.
  // Pause freezes everything in place: timers are cleared and every running
  // CSS transition/animation is paused via getAnimations(); resume picks up
  // from the same moment. Clicking the animation (or Next step) jumps to the
  // start of the next narration step, playing or paused.
  var BOUNDS = NARR.map(function (n) { return n[0]; });
  var nextBtn = root.querySelector('.next-btn');
  var events = [], timers = [], playing = !reduce, startedAt = 0, pausedAt = 0;
  function clear() { timers.forEach(clearTimeout); timers = []; }
  function anims() { return root.getAnimations ? root.getAnimations({ subtree: true }) : []; }
  // Freeze motion in place, but let the narration fade-in and the edge draw-in
  // finish, so a paused frame shows readable text and fully drawn edges.
  var FINISH = { 'narr-in': 1, 'edge-draw': 1 };
  function freeze() {
    anims().forEach(function (a) { if (FINISH[a.animationName]) a.finish(); else a.pause(); });
  }
  function markPlay() {
    playBtn.setAttribute('aria-label', playing ? 'Pause animation' : 'Play animation');
    playBtn.innerHTML = playing ? '<i class="fas fa-pause"></i>' : '<i class="fas fa-play"></i>';
  }
  function fire(ev) { if (!ev.done) { ev.done = true; ev.fn(); } }
  function runInstant(list) {
    grid.classList.add('no-anim');
    list.forEach(fire);
    void grid.offsetWidth;
    grid.classList.remove('no-anim');
  }
  // Fire the unfired events from time t onward on timers.
  function schedule(t) {
    clear();
    events.forEach(function (ev) {
      if (!ev.done) timers.push(setTimeout(function () { fire(ev); }, Math.max(0, ev.t - t)));
    });
    timers.push(setTimeout(function () { if (playing) jump(0, true); }, Math.max(0, T.next - t)));
    startedAt = Date.now() - t;
  }
  // Rebuild the state at time t: events before t (or up to t when `include`)
  // happen at once. Then either play on from t or stay paused there.
  function jump(t, play, include) {
    clear(); reset();
    events = steps().map(function (st) { return { t: st[0], fn: st[1], done: false }; });
    runInstant(events.filter(function (ev) { return include ? ev.t <= t : ev.t < t; }));
    playing = play;
    pausedAt = t;
    if (play) schedule(t);
    else freeze();
    markPlay();
  }
  function now() { return playing ? Date.now() - startedAt : pausedAt; }
  function pause() {
    pausedAt = now();
    clear();
    playing = false;
    freeze();
    markPlay();
  }
  function resume() {
    if (pausedAt >= T.next) { jump(0, true); return; }
    playing = true;
    anims().forEach(function (a) { if (a.playState === 'paused') a.play(); });
    schedule(pausedAt);
    markPlay();
  }
  function nextStep() {
    var t = now(), nb = null;
    for (var i = 0; i < BOUNDS.length; i++) if (BOUNDS[i] > t + 50) { nb = BOUNDS[i]; break; }
    if (nb === null) nb = playing ? 0 : BOUNDS[0];  // past the last step: start over
    if (playing) jump(nb, true);
    else jump(nb, false, true);  // paused: show the start of the next step, still paused
  }
  playBtn.addEventListener('click', function () { if (playing) pause(); else resume(); });
  replayBtn.addEventListener('click', function () { jump(0, true); });
  // Step ticks under the figure: go to the start of that step, playing or paused.
  function goTo(t) { if (playing) jump(t, true); else jump(t, false, true); }
  if (nextBtn) nextBtn.addEventListener('click', nextStep);
  grid.addEventListener('click', nextStep);
  grid.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); nextStep(); }
  });

  // Reduced motion: open paused on the finished takeaway.
  if (playing) jump(0, true); else jump(T.next, false, true);
})();
