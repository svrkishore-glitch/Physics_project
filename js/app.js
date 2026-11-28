(function () {
  const { computeDepletion, sampleDopingSweep, supScript, fmtSci, fmtCm } = window.PNPhysics;

  const jCanvas = document.getElementById('junctionCanvas');
  const jCtx = jCanvas.getContext('2d');
  const gCanvas = document.getElementById('graphCanvas');
  const gCtx = gCanvas.getContext('2d');

  let animRunning = false;
  let animFrame = null;
  let carriers = [];

  function initCarriers() {
    carriers = [];
    for (let i = 0; i < 60; i++) {
      carriers.push({
        x: Math.random(),
        y: Math.random() * 0.8 + 0.1,
        vx: (Math.random() - 0.5) * 0.003,
        vy: (Math.random() - 0.5) * 0.003,
        type: i < 30 ? 'hole' : 'electron',
        alpha: Math.random() * 0.5 + 0.5
      });
    }
  }

  function getInputs() {
    return {
      naExp: parseFloat(document.getElementById('naSlider').value),
      ndExp: parseFloat(document.getElementById('ndSlider').value),
      appliedVoltage: parseFloat(document.getElementById('vSlider').value)
    };
  }

  function updateDisplay(p) {
    document.getElementById('naDisplay').textContent = fmtSci(p.Na) + ' cm⁻³';
    document.getElementById('ndDisplay').textContent = fmtSci(p.Nd) + ' cm⁻³';
    document.getElementById('vDisplay').textContent = p.V.toFixed(2) + ' V';
    document.getElementById('metW').textContent = fmtCm(p.W);
    document.getElementById('metVbi').textContent = p.Vbi.toFixed(3) + ' V';
    document.getElementById('metXp').textContent = fmtCm(p.xp);
    document.getElementById('metXn').textContent = fmtCm(p.xn);
    const clampNotice = document.getElementById('clampNotice');
    if (clampNotice) {
      clampNotice.hidden = !p.isBarrierClamped;
    }
  }

  function drawJunction(p) {
    const W_c = jCanvas.width;
    const H_c = jCanvas.height;

    jCtx.clearRect(0, 0, W_c, H_c);
    jCtx.fillStyle = '#080c18';
    jCtx.fillRect(0, 0, W_c, H_c);

    const centerX = W_c / 2;
    const totalSim = p.W * 6;
    const depFrac = p.W / totalSim;
    const depPx = depFrac * W_c * 0.8;
    const xpPx = (p.xp / p.W) * depPx;
    const xnPx = (p.xn / p.W) * depPx;

    const depLeft = centerX - xpPx;
    const depRight = centerX + xnPx;

    const pgrd = jCtx.createLinearGradient(0, 0, depLeft, 0);
    pgrd.addColorStop(0, '#0d1e3d');
    pgrd.addColorStop(1, '#1a3a6e');
    jCtx.fillStyle = pgrd;
    jCtx.fillRect(0, 0, depLeft, H_c);

    const ngrd = jCtx.createLinearGradient(depRight, 0, W_c, 0);
    ngrd.addColorStop(0, '#3d0d0d');
    ngrd.addColorStop(1, '#1a0808');
    jCtx.fillStyle = ngrd;
    jCtx.fillRect(depRight, 0, W_c - depRight, H_c);

    const dgrd = jCtx.createLinearGradient(depLeft, 0, depRight, 0);
    dgrd.addColorStop(0, 'rgba(74,158,255,0.08)');
    dgrd.addColorStop(0.5, 'rgba(240,192,64,0.12)');
    dgrd.addColorStop(1, 'rgba(255,107,107,0.08)');
    jCtx.fillStyle = dgrd;
    jCtx.fillRect(depLeft, 0, depPx, H_c);

    jCtx.strokeStyle = 'rgba(240,192,64,0.7)';
    jCtx.lineWidth = 2;
    jCtx.setLineDash([5, 4]);
    jCtx.beginPath(); jCtx.moveTo(depLeft, 0); jCtx.lineTo(depLeft, H_c); jCtx.stroke();
    jCtx.beginPath(); jCtx.moveTo(depRight, 0); jCtx.lineTo(depRight, H_c); jCtx.stroke();
    jCtx.setLineDash([]);

    jCtx.strokeStyle = 'rgba(255,255,255,0.2)';
    jCtx.lineWidth = 1;
    jCtx.beginPath(); jCtx.moveTo(centerX, 0); jCtx.lineTo(centerX, H_c); jCtx.stroke();

    jCtx.font = 'bold 13px "Exo 2", sans-serif';
    jCtx.fillStyle = 'rgba(74,158,255,0.9)';
    jCtx.textAlign = 'center';
    jCtx.fillText('P-Type', depLeft * 0.5, 22);
    jCtx.fillStyle = 'rgba(255,107,107,0.9)';
    jCtx.fillText('N-Type', (depRight + W_c) * 0.5, 22);
    jCtx.fillStyle = 'rgba(240,192,64,0.9)';
    jCtx.font = 'bold 11px "Share Tech Mono", monospace';
    jCtx.fillText('DEPLETION', centerX, 22);

    jCtx.font = '10px "Share Tech Mono", monospace';
    jCtx.fillStyle = 'rgba(74,158,255,0.7)';
    jCtx.fillText('←xp ' + fmtCm(p.xp), (depLeft + centerX) / 2, H_c - 8);
    jCtx.fillStyle = 'rgba(255,107,107,0.7)';
    jCtx.fillText('xn→ ' + fmtCm(p.xn), (depRight + centerX) / 2, H_c - 8);

    jCtx.font = '14px sans-serif';
    const nCharges = Math.min(Math.floor(xpPx / 18), 12);
    for (let i = 0; i < nCharges; i++) {
      const cx = depLeft + (i + 0.5) * (xpPx / nCharges);
      for (let row = 0; row < 3; row++) {
        jCtx.fillStyle = 'rgba(74,158,255,0.7)';
        jCtx.fillText('−', cx - 5, 40 + row * 50);
      }
    }
    const mCharges = Math.min(Math.floor(xnPx / 18), 12);
    for (let i = 0; i < mCharges; i++) {
      const cx = centerX + (i + 0.5) * (xnPx / mCharges);
      for (let row = 0; row < 3; row++) {
        jCtx.fillStyle = 'rgba(255,107,107,0.7)';
        jCtx.fillText('+', cx - 4, 40 + row * 50);
      }
    }

    if (animRunning) {
      carriers.forEach((c) => {
        const cx = c.x * W_c;
        const cy = c.y * H_c;
        let visible = false;
        if (c.type === 'hole' && cx < depLeft) visible = true;
        if (c.type === 'electron' && cx > depRight) visible = true;

        if (visible) {
          jCtx.beginPath();
          jCtx.arc(cx, cy, 4, 0, Math.PI * 2);
          jCtx.fillStyle = c.type === 'hole'
            ? `rgba(74,158,255,${c.alpha})`
            : `rgba(255,107,107,${c.alpha})`;
          jCtx.fill();
          jCtx.strokeStyle = 'rgba(255,255,255,0.3)';
          jCtx.lineWidth = 0.5;
          jCtx.stroke();
        }

        c.x += c.vx;
        c.y += c.vy;
        if (c.x < 0 || c.x > 1) c.vx *= -1;
        if (c.y < 0.05 || c.y > 0.95) c.vy *= -1;

        if (c.type === 'hole' && c.x > (depLeft / W_c) * 0.95) c.vx = -Math.abs(c.vx);
        if (c.type === 'electron' && c.x < (depRight / W_c) * 1.05) c.vx = Math.abs(c.vx);
      });
    }

    jCtx.strokeStyle = 'rgba(240,192,64,0.9)';
    jCtx.fillStyle = 'rgba(240,192,64,0.9)';
    jCtx.lineWidth = 1.5;
    jCtx.beginPath();
    jCtx.moveTo(depLeft, H_c - 30);
    jCtx.lineTo(depRight, H_c - 30);
    jCtx.stroke();

    jCtx.beginPath();
    jCtx.moveTo(depLeft, H_c - 30);
    jCtx.lineTo(depLeft + 7, H_c - 25);
    jCtx.lineTo(depLeft + 7, H_c - 35);
    jCtx.fill();

    jCtx.beginPath();
    jCtx.moveTo(depRight, H_c - 30);
    jCtx.lineTo(depRight - 7, H_c - 25);
    jCtx.lineTo(depRight - 7, H_c - 35);
    jCtx.fill();

    jCtx.fillStyle = 'rgba(240,192,64,1)';
    jCtx.font = 'bold 11px "Share Tech Mono", monospace';
    jCtx.textAlign = 'center';
    jCtx.fillText('W = ' + fmtCm(p.W), centerX, H_c - 33);
  }

  function drawGraph(inputs, p) {
    const W_c = gCanvas.width;
    const H_c = gCanvas.height;
    const pad = { t: 28, r: 20, b: 40, l: 68 };
    const pw = W_c - pad.l - pad.r;
    const ph = H_c - pad.t - pad.b;

    gCtx.clearRect(0, 0, W_c, H_c);
    gCtx.fillStyle = '#080c18';
    gCtx.fillRect(0, 0, W_c, H_c);

    gCtx.strokeStyle = '#1a2744';
    gCtx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
      const y = pad.t + (i / 5) * ph;
      gCtx.beginPath(); gCtx.moveTo(pad.l, y); gCtx.lineTo(pad.l + pw, y); gCtx.stroke();
      const x = pad.l + (i / 5) * pw;
      gCtx.beginPath(); gCtx.moveTo(x, pad.t); gCtx.lineTo(x, pad.t + ph); gCtx.stroke();
    }

    const minExp = 14;
    const maxExp = 19;
    const { naSweep, ndSweep, maxW } = sampleDopingSweep({
      naExp: inputs.naExp,
      ndExp: inputs.ndExp,
      appliedVoltage: inputs.appliedVoltage,
      minExp,
      maxExp,
      steps: 200
    });
    const yMax = maxW * 1.15;

    function plotSweep(points, color) {
      gCtx.beginPath();
      gCtx.strokeStyle = color;
      gCtx.lineWidth = 2;
      points.forEach((pt, idx) => {
        const x = pad.l + (idx / (points.length - 1)) * pw;
        const y = pad.t + ph - (pt.W / yMax) * ph;
        idx === 0 ? gCtx.moveTo(x, y) : gCtx.lineTo(x, y);
      });
      gCtx.stroke();
    }

    plotSweep(naSweep, '#f0c040');
    plotSweep(ndSweep, '#4a9eff');

    function drawMarker(expVal, color) {
      const mx = pad.l + ((expVal - minExp) / (maxExp - minExp)) * pw;
      const my = pad.t + ph - (p.W / yMax) * ph;
      gCtx.beginPath();
      gCtx.arc(mx, my, 5, 0, Math.PI * 2);
      gCtx.fillStyle = color;
      gCtx.fill();
      gCtx.strokeStyle = '#fff';
      gCtx.lineWidth = 1.5;
      gCtx.stroke();
    }

    drawMarker(inputs.naExp, '#f0c040');
    drawMarker(inputs.ndExp, '#4a9eff');

    gCtx.strokeStyle = '#475569';
    gCtx.lineWidth = 1;
    gCtx.beginPath();
    gCtx.moveTo(pad.l, pad.t);
    gCtx.lineTo(pad.l, pad.t + ph);
    gCtx.lineTo(pad.l + pw, pad.t + ph);
    gCtx.stroke();

    gCtx.font = '9px "Share Tech Mono", monospace';
    gCtx.fillStyle = '#64748b';
    gCtx.textAlign = 'center';
    for (let i = 0; i <= 5; i++) {
      const exp = minExp + (i * (maxExp - minExp)) / 5;
      const x = pad.l + (i / 5) * pw;
      gCtx.fillText('10' + supScript(Math.round(exp)), x, pad.t + ph + 14);
    }

    gCtx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const w = yMax * (1 - i / 4);
      const y = pad.t + (i / 4) * ph;
      gCtx.fillText(fmtCm(w), pad.l - 6, y + 4);
    }

    gCtx.fillStyle = '#94a3b8';
    gCtx.font = '10px "Exo 2", sans-serif';
    gCtx.textAlign = 'center';
    gCtx.fillText('Doping Concentration (cm⁻³)', pad.l + pw / 2, H_c - 4);

    gCtx.save();
    gCtx.translate(12, pad.t + ph / 2);
    gCtx.rotate(-Math.PI / 2);
    gCtx.textAlign = 'center';
    gCtx.fillText('W (μm / nm)', 0, 0);
    gCtx.restore();

    gCtx.fillStyle = '#94a3b8';
    gCtx.font = '9px "Share Tech Mono", monospace';
    gCtx.textAlign = 'left';
    gCtx.fillText(
      `W vs Doping (V = ${p.V.toFixed(2)} V, T = 300 K)`,
      pad.l,
      pad.t - 8
    );
  }

  function renderFrame() {
    const inputs = getInputs();
    const p = computeDepletion(inputs);
    updateDisplay(p);
    drawJunction(p);
    drawGraph(inputs, p);
    if (animRunning) {
      animFrame = requestAnimationFrame(renderFrame);
    }
  }

  function startAnim() {
    if (animRunning) return;
    animRunning = true;
    renderFrame();
  }

  function pauseAnim() {
    animRunning = false;
    if (animFrame) cancelAnimationFrame(animFrame);
  }

  function resetAll() {
    pauseAnim();
    document.getElementById('naSlider').value = 16;
    document.getElementById('ndSlider').value = 16;
    document.getElementById('vSlider').value = 0;
    initCarriers();
    renderFrame();
  }

  function resizeCanvases() {
    const container = jCanvas.parentElement;
    const w = container.clientWidth - 40;
    jCanvas.width = Math.max(w, 300);
    jCanvas.height = 220;
    gCanvas.width = Math.max(w, 300);
    gCanvas.height = 200;
    renderFrame();
  }

  document.getElementById('startBtn').addEventListener('click', startAnim);
  document.getElementById('pauseBtn').addEventListener('click', pauseAnim);
  document.getElementById('resetBtn').addEventListener('click', resetAll);

  ['naSlider', 'ndSlider', 'vSlider'].forEach((id) => {
    document.getElementById(id).addEventListener('input', () => {
      if (!animRunning) renderFrame();
    });
  });

  window.addEventListener('resize', resizeCanvases);
  initCarriers();
  resizeCanvases();
})();
