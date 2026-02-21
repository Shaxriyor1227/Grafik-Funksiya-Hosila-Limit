/* ════════════════════════════════════════════════════
   app.js  —  Grafik → Funksiya → Hosila → Limit
   ════════════════════════════════════════════════════ */

/* ── STATE ──────────────────────────────────────────── */
let points    = [];
let fitType   = 'linear';
let currentFn    = null;
let currentDeriv = null;
let limDir    = 'both';

/* ── TYPE SELECTOR ──────────────────────────────────── */
function setType(type, el) {
  fitType = type;
  document.querySelectorAll('.type-selector .type-btn')
    .forEach(b => b.classList.remove('active'));
  el.classList.add('active');
}

/* ── POINTS ─────────────────────────────────────────── */
function addPoint(x = '', y = '') {
  const id = Date.now() + Math.random();
  points.push({ id, x, y });
  renderPoints();
}

function removePoint(id) {
  points = points.filter(p => p.id !== id);
  renderPoints();
}

function renderPoints() {
  const list = document.getElementById('pointsList');
  list.innerHTML = '';
  points.forEach((p, i) => {
    const row = document.createElement('div');
    row.className = 'point-row';
    row.innerHTML = `
      <span class="row-num">${i + 1}</span>
      <input class="point-input" type="number" placeholder="x"
        value="${p.x}" step="any"
        oninput="points[${i}].x = this.value">
      <input class="point-input" type="number" placeholder="y"
        value="${p.y}" step="any"
        oninput="points[${i}].y = this.value">
      <button class="del-btn" onclick="removePoint(${p.id})">✕</button>
    `;
    list.appendChild(row);
  });
}

function clearAll() {
  points = [];
  currentFn = null;
  currentDeriv = null;
  renderPoints();
  document.getElementById('resultsPanel').innerHTML =
    '<div class="panel-title">// Natijalar</div>' +
    '<div class="empty-state">Nuqtalar kiriting va "Hisoblash" bosing...</div>';
  document.getElementById('probePanel').style.display  = 'none';
  document.getElementById('limitPanel').style.display  = 'none';
  drawEmpty();
}

function getValidPoints() {
  return points
    .map(p => ({ x: parseFloat(p.x), y: parseFloat(p.y) }))
    .filter(p => !isNaN(p.x) && !isNaN(p.y));
}

/* ── REGRESSION MATH ────────────────────────────────── */
function linReg(pts) {
  const n = pts.length;
  let sx = 0, sy = 0, sxy = 0, sx2 = 0;
  pts.forEach(p => { sx += p.x; sy += p.y; sxy += p.x * p.y; sx2 += p.x ** 2; });
  const m = (n * sxy - sx * sy) / (n * sx2 - sx ** 2);
  const b = (sy - m * sx) / n;
  return { m, b };
}

function polyReg(pts) {
  const n = pts.length;
  let s0 = n, s1 = 0, s2 = 0, s3 = 0, s4 = 0;
  let t0 = 0, t1 = 0, t2 = 0;
  pts.forEach(p => {
    s1 += p.x;     s2 += p.x ** 2; s3 += p.x ** 3; s4 += p.x ** 4;
    t0 += p.y;     t1 += p.x * p.y; t2 += p.x ** 2 * p.y;
  });
  return gaussSolve(
    [[s0, s1, s2], [s1, s2, s3], [s2, s3, s4]],
    [t0, t1, t2]
  );
}

function gaussSolve(A, B) {
  const n = A.length;
  const M = A.map((r, i) => [...r, B[i]]);
  for (let c = 0; c < n; c++) {
    let max = c;
    for (let r = c + 1; r < n; r++)
      if (Math.abs(M[r][c]) > Math.abs(M[max][c])) max = r;
    [M[c], M[max]] = [M[max], M[c]];
    for (let r = c + 1; r < n; r++) {
      const f = M[r][c] / M[c][c];
      for (let j = c; j <= n; j++) M[r][j] -= f * M[c][j];
    }
  }
  const x = new Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) {
    x[i] = M[i][n];
    for (let j = i + 1; j < n; j++) x[i] -= M[i][j] * x[j];
    x[i] /= M[i][i];
  }
  return x;
}

function expReg(pts) {
  const valid  = pts.filter(p => p.y > 0);
  const lnPts  = valid.map(p => ({ x: p.x, y: Math.log(p.y) }));
  const { m, b } = linReg(lnPts);
  return { a: Math.exp(b), k: m };
}

function r2score(pts, fn) {
  const avg = pts.reduce((s, p) => s + p.y, 0) / pts.length;
  const ssTot = pts.reduce((s, p) => s + (p.y - avg) ** 2, 0);
  const ssRes = pts.reduce((s, p) => s + (p.y - fn(p.x)) ** 2, 0);
  return Math.max(0, 1 - ssRes / ssTot);
}

/* ── HELPERS ────────────────────────────────────────── */
function fmt(v, d = 3) {
  return Math.round(v * 10 ** d) / 10 ** d;
}

function sgn(v) {
  return v >= 0 ? '+' : '';
}

/* ── DERIVATIVE INFO ────────────────────────────────── */
function derivInfo(type, params) {

  /* ─ Linear ─ */
  if (type === 'linear') {
    const { m, b } = params;
    const beh = m > 0 ? 'up' : m < 0 ? 'down' : 'const';
    return {
      fTxt: `f(x) = ${fmt(m)}x ${sgn(b)} ${fmt(b)}`,
      dTxt: `f'(x) = ${fmt(m)}`,
      rule: `d/dx [mx + b] = m`,
      beh,
      behTxt: m > 0
        ? `Doim O'SADI ↑ (hosila = ${fmt(m)} > 0)`
        : m < 0
        ? `Doim KAMAYADI ↓ (hosila = ${fmt(m)} < 0)`
        : `O'ZGARMAYDI → (hosila = 0)`,
      behNote: `Chiziqli funksiyada hosila = slope (m). U doim bir xil — shuning uchun bu funksiya hamma x da bir yo'nalishda.`,
      crits: [],
      fn:    x => m * x + b,
      deriv: x => m
    };
  }

  /* ─ Polynomial (quadratic) ─ */
  if (type === 'poly') {
    const [a0, a1, a2] = params;
    // f'(x) = a1 + 2*a2*x → kritik nuqta: x = -a1 / (2*a2)
    const dA = a1;
    const dB = 2 * a2;
    const cx  = Math.abs(dB) > 1e-10 ? -dA / dB : null;
    const cy  = cx !== null ? a0 + a1 * cx + a2 * cx ** 2 : null;
    const isMin = a2 > 0;

    let behTxt = '';
    if (a2 > 0) {
      behTxt = cx !== null
        ? `x < ${fmt(cx)} → KAMAYADI ↓,  x > ${fmt(cx)} → O'SADI ↑`
        : `Doim o'sadi ↑`;
    } else if (a2 < 0) {
      behTxt = cx !== null
        ? `x < ${fmt(cx)} → O'SADI ↑,  x > ${fmt(cx)} → KAMAYADI ↓`
        : `Doim kamayadi ↓`;
    }

    return {
      fTxt: `f(x) = ${fmt(a2)}x² ${sgn(a1)}${fmt(a1)}x ${sgn(a0)}${fmt(a0)}`,
      dTxt: `f'(x) = ${fmt(dB)}x ${sgn(dA)}${fmt(dA)}`,
      rule: `d/dx [ax² + bx + c] = 2ax + b`,
      beh: a2 > 0 ? 'up' : 'down',
      behTxt,
      behNote: cx !== null
        ? `Kritik nuqta: x=${fmt(cx)}, y=${fmt(cy)} — bu ${isMin ? 'MINIMUM' : 'MAKSIMUM'} nuqta (f\'(x)=0)`
        : '',
      crits: cx !== null ? [{ x: cx, y: cy, type: isMin ? 'min' : 'max' }] : [],
      fn:    x => a0 + a1 * x + a2 * x ** 2,
      deriv: x => dA + dB * x
    };
  }

  /* ─ Exponential ─ */
  if (type === 'exp') {
    const { a, k } = params;
    const ak = a * k;
    return {
      fTxt: `f(x) = ${fmt(a)} · e^(${fmt(k)}x)`,
      dTxt: `f'(x) = ${fmt(ak)} · e^(${fmt(k)}x)`,
      rule: `d/dx [a·eᵏˣ] = a·k·eᵏˣ`,
      beh: k > 0 ? 'up' : 'down',
      behTxt: k > 0
        ? `Doim EKSPONENSIAL O'SADI ↑ (k=${fmt(k)}>0)`
        : `Doim EKSPONENSIAL KAMAYADI ↓ (k=${fmt(k)}<0)`,
      behNote: `Eksponensialning hosila ham shu ko'rinishda. eˣ ning hosila = eˣ ning o'zi!`,
      crits: [],
      fn:    x => a * Math.exp(k * x),
      deriv: x => ak * Math.exp(k * x)
    };
  }
}

/* ── MAIN CALCULATE ─────────────────────────────────── */
function calculate() {
  const pts = getValidPoints();
  if (pts.length < 2) { showError('Kamida 2 ta nuqta kiriting!'); return; }

  let params, info;

  if (fitType === 'linear') {
    if (pts.length === 2) {
      const [p1, p2] = pts;
      const m = (p2.y - p1.y) / (p2.x - p1.x);
      const b = p1.y - m * p1.x;
      params = { m, b };
    } else {
      params = linReg(pts);
    }
    info = derivInfo('linear', params);

  } else if (fitType === 'poly') {
    if (pts.length < 3) { showError('Kvadrat uchun kamida 3 nuqta kerak!'); return; }
    params = polyReg(pts);
    info   = derivInfo('poly', params);

  } else {
    const valid = pts.filter(p => p.y > 0);
    if (valid.length < 2) { showError("Y qiymatlari musbat bo'lishi kerak!"); return; }
    params = expReg(valid);
    info   = derivInfo('exp', params);
  }

  const R2 = r2score(pts, info.fn);
  currentFn    = info.fn;
  currentDeriv = info.deriv;

  renderResults(info, R2);
  drawGraph(pts, info.fn, info.deriv, info.crits);

  document.getElementById('probePanel').style.display = 'block';
  document.getElementById('limitPanel').style.display = 'block';
  document.getElementById('probeResult').innerHTML    = '';
  document.getElementById('limitResult').innerHTML    = '';
  document.getElementById('limitAnswer').textContent  = '?';
  document.getElementById('limitAnswer').style.color  = 'var(--green)';
}

/* ── RENDER RESULTS ─────────────────────────────────── */
function renderResults(info, R2) {
  const panel = document.getElementById('resultsPanel');
  const bc = info.beh === 'up' ? 'b-up' : info.beh === 'down' ? 'b-down' : 'b-const';
  const bi = info.beh === 'up' ? '📈'   : info.beh === 'down' ? '📉'     : '➡️';

  const critHtml = info.crits.length
    ? info.crits.map(c => `
        <div class="result-card ${c.type === 'min' ? 'rc-blue' : 'rc-orange-card'}">
          <div class="rc-label">// ${c.type === 'min' ? 'Minimum' : 'Maksimum'}</div>
          <div class="rc-value ${c.type === 'min' ? 'color-blue' : 'color-orange'}">x = ${fmt(c.x)}</div>
          <div class="rc-sub">y = ${fmt(c.y)} &nbsp;|&nbsp; f'(x) = 0</div>
        </div>`).join('')
    : '';

  panel.innerHTML = `
    <div class="panel-title">// Natijalar</div>

    <div class="result-grid">
      <div class="result-card rc-blue">
        <div class="rc-label">// Funksiya f(x)</div>
        <div class="rc-value color-blue" style="font-size:13px">${info.fTxt}</div>
      </div>
      <div class="result-card rc-green-card">
        <div class="rc-label">// Hosila f'(x)</div>
        <div class="rc-value color-green" style="font-size:13px">${info.dTxt}</div>
      </div>
    </div>

    <div class="result-card" style="margin-bottom:12px">
      <div class="rc-label">// Hosila qoidasi</div>
      <div style="font-family:'JetBrains Mono',monospace;font-size:13px;color:var(--accent2)">${info.rule}</div>
    </div>

    <div class="behavior-badge ${bc}">
      <span class="behavior-icon">${bi}</span>
      <div>
        <div class="behavior-text-main">${info.behTxt}</div>
        ${info.behNote
          ? `<div class="behavior-text-note">${info.behNote}</div>`
          : ''}
      </div>
    </div>

    ${critHtml ? `<div class="result-grid">${critHtml}</div>` : ''}

    <div class="info-box">
      <div class="info-box-title">// Hosila nima?</div>
      Hosila <span style="color:var(--accent)">f'(x)</span> = funksiya qanchalik tez o'zgaradi<br>
      <span style="color:var(--green)">f'(x) &gt; 0</span> → funksiya o'sadi ↑<br>
      <span style="color:#ef4444">f'(x) &lt; 0</span> → funksiya kamayadi ↓<br>
      <span style="color:var(--yellow)">f'(x) = 0</span> → kritik nuqta (min yoki maks)
    </div>

    <div class="r2-badge">R² = ${(R2 * 100).toFixed(2)}% moslik</div>
  `;
}

/* ── PROBE DERIVATIVE ───────────────────────────────── */
function probeDerivative() {
  if (!currentDeriv || !currentFn) return;
  const x  = parseFloat(document.getElementById('xProbe').value);
  if (isNaN(x)) { document.getElementById('probeResult').innerHTML = ''; return; }

  const dy   = currentDeriv(x);
  const fx   = currentFn(x);
  const grow = dy >  0.0001 ? "O'SADI ↑"
             : dy < -0.0001 ? "KAMAYADI ↓"
             : "KRITIK NUQTA ●";
  const col  = dy >  0.0001 ? 'var(--green)'
             : dy < -0.0001 ? '#ef4444'
             : 'var(--yellow)';

  document.getElementById('probeResult').innerHTML = `
    <div class="result-grid">
      <div class="result-card rc-blue">
        <div class="rc-label">// f(${x})</div>
        <div class="rc-value color-blue">${fmt(fx, 4)}</div>
      </div>
      <div class="result-card rc-green-card">
        <div class="rc-label">// f'(${x})</div>
        <div class="rc-value color-green">${fmt(dy, 4)}</div>
      </div>
    </div>
    <div style="padding:10px 14px;border-radius:10px;background:rgba(0,0,0,0.3);
                border:1px solid var(--border);font-family:'JetBrains Mono',monospace;
                font-size:13px;font-weight:600;color:${col}">
      → x = ${x} da funksiya <span style="color:${col}">${grow}</span>
    </div>
  `;
}

/* ── LIMIT ──────────────────────────────────────────── */
function setLimDir(dir, el) {
  limDir = dir;
  document.querySelectorAll('.limit-dir-selector .type-btn')
    .forEach(b => b.classList.remove('active'));
  el.classList.add('active');

  const inp = document.getElementById('limitXInput');
  if (dir === 'inf') {
    inp.placeholder = '∞';
    inp.disabled    = true;
    inp.value       = '';
  } else {
    inp.placeholder = 'a';
    inp.disabled    = false;
  }
  document.getElementById('limitAnswer').textContent = '?';
  document.getElementById('limitAnswer').style.color = 'var(--green)';
}

function calcLimit() {
  if (!currentFn) return;
  const ans = document.getElementById('limitAnswer');
  const box = document.getElementById('limitResult');

  /* ─ x → +∞ ─ */
  if (limDir === 'inf') {
    const bigXs = [1e4, 1e5, 1e6, 1e7];
    const vals  = bigXs.map(x => currentFn(x));
    const allFin = vals.every(v => isFinite(v));

    if (!allFin) {
      const trend = vals[0] > 0 ? '+∞' : '-∞';
      ans.textContent = trend;
      ans.style.color = '#ef4444';
      renderLimitResult('inf', null, null, trend, vals);
      return;
    }
    const last       = vals[vals.length - 1];
    const converging = Math.abs(vals[3] - vals[2]) < 0.01;
    const trend      = converging ? fmt(last, 4) : (last > 0 ? '+∞' : '-∞');
    ans.textContent  = trend;
    ans.style.color  = converging ? 'var(--green)' : '#ef4444';
    renderLimitResult('inf', null, null, trend, vals);
    return;
  }

  /* ─ Finite a ─ */
  const aVal = parseFloat(document.getElementById('limitXInput').value);
  if (isNaN(aVal)) {
    box.innerHTML = '<div class="error-msg">x qiymatini kiriting!</div>';
    return;
  }

  const h      = 1e-7;
  const fA     = currentFn(aVal);
  const fLeft  = currentFn(aVal - h);
  const fRight = currentFn(aVal + h);
  const directOk = isFinite(fA);

  if (limDir === 'both') {
    const diff     = Math.abs(fLeft - fRight);
    const limVal   = (fLeft + fRight) / 2;
    const exists   = diff < 1e-4;
    const display  = exists ? fmt(limVal, 4) : '∄ (mavjud emas)';
    ans.textContent = display;
    ans.style.color = exists ? 'var(--green)' : '#ef4444';
    renderLimitResult('both', aVal, fA, display, null, fLeft, fRight, exists, directOk);

  } else if (limDir === 'left') {
    const lv = isFinite(fLeft) ? fmt(fLeft, 4) : '−∞';
    ans.textContent = lv;
    ans.style.color = isFinite(fLeft) ? 'var(--green)' : '#ef4444';
    renderLimitResult('left', aVal, fA, lv, null, fLeft, undefined, true, directOk);

  } else if (limDir === 'right') {
    const rv = isFinite(fRight) ? fmt(fRight, 4) : '+∞';
    ans.textContent = rv;
    ans.style.color = isFinite(fRight) ? 'var(--green)' : '#ef4444';
    renderLimitResult('right', aVal, fA, rv, null, undefined, fRight, true, directOk);
  }
}

function renderLimitResult(dir, a, fA, result, infVals, fLeft, fRight, exists = true, directOk = true) {
  const box = document.getElementById('limitResult');
  const dirLabel =
    dir === 'both'  ? `x → ${a}`    :
    dir === 'left'  ? `x → ${a}⁻`   :
    dir === 'right' ? `x → ${a}⁺`   : 'x → +∞';

  const existsColor = exists ? 'var(--green)' : '#ef4444';

  /* Approach table for finite a */
  let tableHtml = '';
  if (dir !== 'inf' && a !== null) {
    const eps  = [0.1, 0.01, 0.001, 0.0001];
    const rows = eps.map(e => {
      const xl = fmt(a - e, 4), xr = fmt(a + e, 4);
      const yl = fmt(currentFn(a - e), 4), yr = fmt(currentFn(a + e), 4);
      return `
        <tr>
          <td style="color:var(--accent2)">x = ${xl}</td>
          <td style="color:var(--accent)">f(x) ≈ ${yl}</td>
          <td style="color:var(--accent2)">x = ${xr}</td>
          <td style="color:var(--accent)">f(x) ≈ ${yr}</td>
        </tr>`;
    });
    tableHtml = `
      <p class="table-section-label">// x → ${a} ga yaqinlashish jadvali:</p>
      <div class="table-scroll">
        <table class="limit-table">
          <thead><tr>
            <th>Chap (x⁻)</th><th>f(x⁻)</th>
            <th>O'ng (x⁺)</th><th>f(x⁺)</th>
          </tr></thead>
          <tbody>${rows.join('')}</tbody>
        </table>
      </div>`;
  }

  /* Infinity table */
  let infTableHtml = '';
  if (dir === 'inf' && infVals) {
    const xs = [10000, 100000, 1000000, 10000000];
    const rows = xs.map((x, i) => {
      const y = infVals[i];
      const yStr = isFinite(y) ? fmt(y, 4) : y > 0 ? '+∞' : '-∞';
      return `
        <tr>
          <td style="color:var(--accent2)">${x.toLocaleString()}</td>
          <td style="color:var(--accent)">${yStr}</td>
        </tr>`;
    });
    infTableHtml = `
      <p class="table-section-label">// x → +∞ ga yaqinlashish:</p>
      <table class="limit-table">
        <thead><tr><th>x</th><th>f(x)</th></tr></thead>
        <tbody>${rows.join('')}</tbody>
      </table>`;
  }

  const directHtml = (directOk && a !== null)
    ? `<div class="limit-sub-info">f(${a}) = <span style="color:var(--accent)">${fmt(fA, 4)}</span> (to'g'ridan-to'g'ri qo'yilganda)</div>`
    : '';

  const sidesHtml = (fLeft !== undefined && fRight !== undefined && exists)
    ? `<div class="limit-sub-info">
         Chap ≈ <span style="color:var(--accent)">${fmt(fLeft, 4)}</span>
         &nbsp;|&nbsp;
         O'ng ≈ <span style="color:var(--accent)">${fmt(fRight, 4)}</span>
       </div>`
    : '';

  const warnHtml = !exists
    ? `<div class="limit-warn">⚠ Chap va o'ng limitlar teng emas — limit mavjud emas!</div>`
    : '';

  box.innerHTML = `
    <div class="limit-result-box" style="border:1px solid ${existsColor}33">
      <div class="limit-result-label">// Limit natija</div>
      <div class="limit-result-value" style="color:${existsColor}">
        lim<sub style="font-size:10px">${dirLabel}</sub> f(x)
        = <span style="font-size:18px">${result}</span>
      </div>
      ${directHtml}
      ${sidesHtml}
      ${warnHtml}
    </div>

    ${tableHtml}
    ${infTableHtml}

    <div class="info-box" style="margin-top:10px">
      <div class="info-box-title">// Bu nima degani?</div>
      <span style="color:var(--accent2)">lim f(x) = ${result}</span>
      — bu x = <strong>${dir === 'inf' ? '∞' : a}</strong> ga intilganda,<br>
      funksiya <span style="color:var(--green)">y ≈ ${result}</span> qiymatiga yaqinlashadi.<br>
      ${dir === 'inf'
        ? `<span style="color:var(--muted)">Ya'ni juda katta x uchun kelajakdagi y = ${result}</span>`
        : `<span style="color:var(--muted)">Ya'ni x = ${a} atrofida funksiya y = ${result} ga yaqinlashadi</span>`}
    </div>
  `;
}

function showError(msg) {
  document.getElementById('resultsPanel').innerHTML =
    `<div class="panel-title">// Xato</div><div class="error-msg">${msg}</div>`;
}

/* ── CANVAS DRAWING ─────────────────────────────────── */
function drawEmpty() {
  const canvas = document.getElementById('graph');
  const W = canvas.offsetWidth;
  const H = 360;
  canvas.width  = W * devicePixelRatio;
  canvas.height = H * devicePixelRatio;
  const ctx = canvas.getContext('2d');
  ctx.scale(devicePixelRatio, devicePixelRatio);
  drawAxes(ctx, W, H, -5, 5, -5, 5);
}

function drawGraph(pts, fn, deriv, crits = []) {
  const canvas = document.getElementById('graph');
  const W = canvas.offsetWidth;
  const H = 360;
  canvas.width  = W * devicePixelRatio;
  canvas.height = H * devicePixelRatio;
  const ctx = canvas.getContext('2d');
  ctx.scale(devicePixelRatio, devicePixelRatio);

  /* Determine axis range */
  const xs = pts.map(p => p.x);
  const ys = pts.map(p => p.y);
  let xMin = Math.min(...xs), xMax = Math.max(...xs);
  let yMin = Math.min(...ys), yMax = Math.max(...ys);

  const STEPS = 300;
  const xRange = xMax - xMin || 2;
  for (let i = 0; i <= STEPS; i++) {
    const x = xMin - xRange * 0.4 + xRange * 1.8 * i / STEPS;
    const dy = deriv(x);
    const fy = fn(x);
    if (isFinite(dy)) { yMin = Math.min(yMin, dy); yMax = Math.max(yMax, dy); }
    if (isFinite(fy)) { yMin = Math.min(yMin, fy); yMax = Math.max(yMax, fy); }
  }

  const xPad = (xMax - xMin) * 0.35 + 1;
  const yPad = (yMax - yMin) * 0.35 + 1;
  xMin -= xPad; xMax += xPad;
  yMin -= yPad; yMax += yPad;

  drawAxes(ctx, W, H, xMin, xMax, yMin, yMax);

  const toX = x => ((x - xMin) / (xMax - xMin)) * W;
  const toY = y => H - ((y - yMin) / (yMax - yMin)) * H;

  /* Derivative — dashed green */
  ctx.save();
  ctx.setLineDash([6, 4]);
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth   = 2;
  ctx.shadowColor = '#10b981';
  ctx.shadowBlur  = 6;
  ctx.beginPath();
  let first = true;
  for (let i = 0; i <= STEPS * 2; i++) {
    const x = xMin + (xMax - xMin) * i / (STEPS * 2);
    const y = deriv(x);
    if (!isFinite(y) || y < yMin - 200 || y > yMax + 200) { first = true; continue; }
    first ? ctx.moveTo(toX(x), toY(y)) : ctx.lineTo(toX(x), toY(y));
    first = false;
  }
  ctx.stroke();
  ctx.restore();

  /* Function — solid orange-red */
  ctx.save();
  ctx.strokeStyle = '#ff6b35';
  ctx.lineWidth   = 2.5;
  ctx.shadowColor = '#ff6b35';
  ctx.shadowBlur  = 8;
  ctx.beginPath();
  first = true;
  for (let i = 0; i <= STEPS * 2; i++) {
    const x = xMin + (xMax - xMin) * i / (STEPS * 2);
    const y = fn(x);
    if (!isFinite(y) || y < yMin - 200 || y > yMax + 200) { first = true; continue; }
    first ? ctx.moveTo(toX(x), toY(y)) : ctx.lineTo(toX(x), toY(y));
    first = false;
  }
  ctx.stroke();
  ctx.restore();

  /* Critical points */
  crits.forEach(c => {
    const cx = toX(c.x), cy = toY(c.y);
    ctx.save();
    ctx.setLineDash([3, 3]);
    ctx.strokeStyle = 'rgba(245,158,11,0.4)';
    ctx.lineWidth   = 1;
    ctx.beginPath(); ctx.moveTo(cx, 0); ctx.lineTo(cx, H); ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fillStyle   = '#f59e0b';
    ctx.shadowColor = '#f59e0b';
    ctx.shadowBlur  = 14;
    ctx.fill();
    ctx.strokeStyle = 'white';
    ctx.lineWidth   = 2;
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = 'rgba(245,158,11,0.9)';
    ctx.font      = '10px JetBrains Mono, monospace';
    ctx.fillText(`${c.type}(${fmt(c.x, 2)},${fmt(c.y, 2)})`, cx + 9, cy - 8);
  });

  /* Data points */
  pts.forEach(p => {
    const cx = toX(p.x), cy = toY(p.y);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 5, 0, Math.PI * 2);
    ctx.fillStyle   = '#00d4ff';
    ctx.shadowColor = '#00d4ff';
    ctx.shadowBlur  = 10;
    ctx.fill();
    ctx.strokeStyle = 'white';
    ctx.lineWidth   = 1.5;
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = 'rgba(0,212,255,0.85)';
    ctx.font      = '10px JetBrains Mono, monospace';
    ctx.fillText(`(${p.x}, ${p.y})`, cx + 7, cy - 5);
  });
}

function drawAxes(ctx, W, H, xMin, xMax, yMin, yMax) {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#0d1626';
  ctx.fillRect(0, 0, W, H);

  const toX = x => ((x - xMin) / (xMax - xMin)) * W;
  const toY = y => H - ((y - yMin) / (yMax - yMin)) * H;

  /* Grid */
  ctx.strokeStyle = '#1a2a40';
  ctx.lineWidth   = 1;
  const xStep = niceStep(xMax - xMin, 8);
  const yStep = niceStep(yMax - yMin, 8);

  for (let x = Math.ceil(xMin / xStep) * xStep; x <= xMax; x += xStep) {
    ctx.beginPath(); ctx.moveTo(toX(x), 0); ctx.lineTo(toX(x), H); ctx.stroke();
  }
  for (let y = Math.ceil(yMin / yStep) * yStep; y <= yMax; y += yStep) {
    ctx.beginPath(); ctx.moveTo(0, toY(y)); ctx.lineTo(W, toY(y)); ctx.stroke();
  }

  /* Axes */
  ctx.strokeStyle = '#2a3f5f';
  ctx.lineWidth   = 1.5;
  if (yMin <= 0 && yMax >= 0) {
    ctx.beginPath(); ctx.moveTo(0, toY(0)); ctx.lineTo(W, toY(0)); ctx.stroke();
  }
  if (xMin <= 0 && xMax >= 0) {
    ctx.beginPath(); ctx.moveTo(toX(0), 0); ctx.lineTo(toX(0), H); ctx.stroke();
  }

  /* Labels */
  ctx.fillStyle = '#3a5070';
  ctx.font      = '9px JetBrains Mono, monospace';
  for (let x = Math.ceil(xMin / xStep) * xStep; x <= xMax; x += xStep) {
    if (Math.abs(x) > 0.001)
      ctx.fillText(fmt(x, 1), toX(x) + 2, Math.min(toY(0) + 12, H - 3));
  }
  for (let y = Math.ceil(yMin / yStep) * yStep; y <= yMax; y += yStep) {
    if (Math.abs(y) > 0.001)
      ctx.fillText(fmt(y, 1), Math.max(toX(0) + 3, 3), toY(y) - 3);
  }
}

function niceStep(range, n) {
  const rough = range / n;
  const p     = Math.pow(10, Math.floor(Math.log10(rough)));
  const f     = rough / p;
  if (f < 1.5) return p;
  if (f < 3)   return 2 * p;
  if (f < 7)   return 5 * p;
  return 10 * p;
}

/* ── INIT ───────────────────────────────────────────── */
addPoint(0, 4);
addPoint(2, 6);
addPoint(4, 8);
drawEmpty();

window.addEventListener('resize', () => {
  if (getValidPoints().length < 2) drawEmpty();
});