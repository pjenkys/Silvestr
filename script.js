(() => {
  'use strict';

  // ---- Elements ----
  const tabButtons = Array.from(document.querySelectorAll('.tab-btn'));
  const panels = {
    go: document.getElementById('panel-go'),
    stay: document.getElementById('panel-stay'),
  };
  const ctaBtn = document.getElementById('cta-btn');
  const ctaResult = document.getElementById('cta-result');
  const backBtn = document.getElementById('back-to-reason-btn');
  const shareBtn = document.getElementById('share-btn');
  const shareBtnLabel = document.getElementById('share-btn-label');
  const logLines = Array.from(document.querySelectorAll('.error-log .log-line'));

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let logTimers = [];

  // ---- Tabs ----
  function animateErrorLog() {
    logTimers.forEach((id) => clearTimeout(id));
    logTimers = [];

    if (prefersReducedMotion) {
      logLines.forEach((line) => line.classList.add('is-visible'));
      return;
    }

    logLines.forEach((line) => line.classList.remove('is-visible'));
    logLines.forEach((line) => {
      const delay = Number(line.dataset.delay || 0);
      const id = setTimeout(() => line.classList.add('is-visible'), delay);
      logTimers.push(id);
    });
  }

  function switchTab(tabName, { updateHash = true, scrollTop = false } = {}) {
    if (!panels[tabName]) return;

    tabButtons.forEach((btn) => {
      const active = btn.dataset.tab === tabName;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
      btn.tabIndex = active ? 0 : -1;
    });

    Object.entries(panels).forEach(([key, panel]) => {
      const active = key === tabName;
      panel.hidden = !active;
      panel.classList.toggle('is-active', active);
    });

    if (tabName === 'stay') {
      animateErrorLog();
    }

    if (updateHash) {
      const newHash = tabName === 'stay' ? '#nejet' : '#jet';
      if (window.location.hash !== newHash) {
        history.replaceState(null, '', newHash);
      }
    }

    if (scrollTop) {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }
  }

  tabButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      switchTab(btn.dataset.tab);
    });

    btn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const nextIdx = (idx + 1) % tabButtons.length;
        const nextBtn = tabButtons[nextIdx];
        nextBtn.focus();
        switchTab(nextBtn.dataset.tab);
      }
    });
  });

  if (backBtn) {
    backBtn.addEventListener('click', () => {
      switchTab('go', { scrollTop: true });
    });
  }

  // Initial tab from URL hash
  if (window.location.hash === '#nejet') {
    switchTab('stay', { updateHash: false });
  } else {
    switchTab('go', { updateHash: false });
  }

  // ---- Beer Clink Sound (Web Audio API) ----
  function playBeerClink() {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    try {
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      // Two short crystalline glass-like tones for a realistic pint clink
      const notes = [
        { freq: 1480, time: 0, dur: 0.28, vol: 0.14 },
        { freq: 2217, time: 0.012, dur: 0.22, vol: 0.08 },
        { freq: 1760, time: 0.11, dur: 0.34, vol: 0.12 },
        { freq: 2637, time: 0.12, dur: 0.24, vol: 0.07 },
      ];

      notes.forEach(({ freq, time, dur, vol }) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + time);
        osc.frequency.exponentialRampToValueAtTime(freq * 0.992, now + time + dur);

        gain.gain.setValueAtTime(0.0001, now + time);
        gain.gain.exponentialRampToValueAtTime(vol, now + time + 0.006);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + time + dur);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + time);
        osc.stop(now + time + dur + 0.02);
      });

      setTimeout(() => {
        ctx.close().catch(() => {});
      }, 900);
    } catch {
      // Ignore audio errors on locked mobile browsers
    }
  }

  // ---- Fireworks / Confetti Burst ----
  const celebrationCanvas = document.getElementById('celebration-canvas');
  const cCtx = celebrationCanvas.getContext('2d');
  let bursts = [];
  let celebrationRaf = null;

  function resizeCelebration() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    celebrationCanvas.width = Math.floor(window.innerWidth * dpr);
    celebrationCanvas.height = Math.floor(window.innerHeight * dpr);
    cCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resizeCelebration();
  window.addEventListener('resize', resizeCelebration, { passive: true });

  const SPARK_COLORS = ['#fbbf24', '#f59e0b', '#ea580c', '#f8f4ed', '#fde68a', '#fb923c'];

  function spawnFireworkBurst(x, y, count = 42) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const speed = 2.4 + Math.random() * 6.2;
      const isConfetti = Math.random() > 0.45;
      bursts.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - (isConfetti ? 1.8 : 0.6),
        size: isConfetti ? 4 + Math.random() * 4 : 2 + Math.random() * 2.4,
        color: SPARK_COLORS[Math.floor(Math.random() * SPARK_COLORS.length)],
        alpha: 1,
        decay: 0.011 + Math.random() * 0.012,
        gravity: isConfetti ? 0.14 : 0.09,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.2,
        isConfetti,
      });
    }
  }

  function stepCelebration() {
    cCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);

    bursts = bursts.filter((p) => p.alpha > 0.02);
    for (const p of bursts) {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += p.gravity;
      p.vx *= 0.985;
      p.rotation += p.rotSpeed;
      p.alpha -= p.decay;

      cCtx.save();
      cCtx.globalAlpha = Math.max(p.alpha, 0);
      cCtx.translate(p.x, p.y);
      cCtx.rotate(p.rotation);
      cCtx.fillStyle = p.color;

      if (p.isConfetti) {
        cCtx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.66);
      } else {
        cCtx.beginPath();
        cCtx.arc(0, 0, p.size, 0, Math.PI * 2);
        cCtx.fill();
      }
      cCtx.restore();
    }

    if (bursts.length > 0) {
      celebrationRaf = requestAnimationFrame(stepCelebration);
    } else {
      celebrationRaf = null;
      cCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  }

  function launchCelebration() {
    if (prefersReducedMotion) return;

    const w = window.innerWidth;
    const h = window.innerHeight;
    spawnFireworkBurst(w * 0.5, h * 0.42, 48);
    setTimeout(() => spawnFireworkBurst(w * 0.26, h * 0.32, 34), 190);
    setTimeout(() => spawnFireworkBurst(w * 0.74, h * 0.3, 34), 340);

    if (!celebrationRaf) {
      celebrationRaf = requestAnimationFrame(stepCelebration);
    }
  }

  // ---- CTA Interaction ----
  if (ctaBtn && ctaResult) {
    ctaBtn.addEventListener('click', () => {
      playBeerClink();
      launchCelebration();

      ctaResult.hidden = false;
      ctaBtn.classList.add('is-confirmed');
      const label = ctaBtn.querySelector('.cta-btn-text');
      if (label) {
        label.textContent = 'Jedeš 29. — cinkni znova!';
      }

      ctaResult.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'nearest' });
    });
  }

  // ---- Share / Copy Link ----
  if (shareBtn && shareBtnLabel) {
    shareBtn.addEventListener('click', async () => {
      const shareData = {
        title: '10 důvodů, proč by měl Mára jet na Silvestr už 29.',
        text: 'Mára potvrdil, že jede už 29. prosince! Pivo se chladí.',
        url: window.location.href.split('#')[0],
      };

      if (navigator.share) {
        try {
          await navigator.share(shareData);
          return;
        } catch {
          // Fallback to clipboard
        }
      }

      try {
        await navigator.clipboard.writeText(shareData.url);
        shareBtnLabel.textContent = 'Odkaz zkopírován!';
        setTimeout(() => {
          shareBtnLabel.textContent = 'Poslat do chatu';
        }, 2200);
      } catch {
        shareBtnLabel.textContent = shareData.url;
      }
    });
  }

  // ---- Ambient Beer Bubbles & Ember Sparks ----
  const ambientCanvas = document.getElementById('ambient-canvas');
  const aCtx = ambientCanvas.getContext('2d');
  let bubbles = [];
  let ambientRaf = null;

  function resizeAmbient() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ambientCanvas.width = Math.floor(window.innerWidth * dpr);
    ambientCanvas.height = Math.floor(window.innerHeight * dpr);
    aCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function createBubble(randomY = false) {
    const isEmber = Math.random() < 0.22;
    return {
      x: Math.random() * window.innerWidth,
      y: randomY ? Math.random() * window.innerHeight : window.innerHeight + 12,
      r: isEmber ? 1 + Math.random() * 1.6 : 1.5 + Math.random() * 3.4,
      speedY: isEmber ? 0.35 + Math.random() * 0.55 : 0.22 + Math.random() * 0.5,
      swayAmp: 0.3 + Math.random() * 0.65,
      swayPhase: Math.random() * Math.PI * 2,
      alpha: isEmber ? 0.25 + Math.random() * 0.35 : 0.08 + Math.random() * 0.16,
      isEmber,
    };
  }

  function initAmbient() {
    if (prefersReducedMotion) return;
    resizeAmbient();
    const count = window.innerWidth < 600 ? 22 : 34;
    bubbles = Array.from({ length: count }, () => createBubble(true));

    let t = 0;
    function tick() {
      if (document.hidden) {
        ambientRaf = null;
        return;
      }
      t += 0.016;
      aCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        b.y -= b.speedY;
        b.x += Math.sin(t * 1.2 + b.swayPhase) * b.swayAmp * 0.35;

        if (b.y < -16) {
          bubbles[i] = createBubble(false);
          continue;
        }

        aCtx.beginPath();
        aCtx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        if (b.isEmber) {
          aCtx.fillStyle = `rgba(249, 115, 22, ${b.alpha})`;
          aCtx.fill();
        } else {
          aCtx.strokeStyle = `rgba(251, 191, 36, ${b.alpha * 1.25})`;
          aCtx.lineWidth = 0.9;
          aCtx.stroke();
        }
      }

      ambientRaf = requestAnimationFrame(tick);
    }

    ambientRaf = requestAnimationFrame(tick);
  }

  window.addEventListener('resize', resizeAmbient, { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !ambientRaf && !prefersReducedMotion) {
      initAmbient();
    }
  });

  initAmbient();
})();
