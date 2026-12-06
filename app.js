(() => {
  const $ = (id) => document.getElementById(id);

  // ==================== 1. GUEST PERSONALIZATION (?to= / ?name=) ====================
  function applyGuestFromUrl() {
    const params = new URLSearchParams(window.location.search);
    const guest = (params.get('to') || params.get('name') || params.get('guest') || '').trim();
    if (guest) {
      const el = $('guestDisplayName');
      el.textContent = guest;
      el.removeAttribute('data-gu');
      el.removeAttribute('data-en');
      $('rsvpName').value = guest;
    }
  }

  // ==================== 2. GENTLE SYNTHESIZED WEDDING CHIME MUSIC ====================
  let audioCtx = null;
  let musicPlaying = false;
  let melodyTimer = null;

  const RAGA_NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0];
  let noteStep = 0;

  function playSoftChime(freq, duration = 1.6) {
    if (!audioCtx) return;
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.045, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  function startMusic() {
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      if (musicPlaying) return;

      musicPlaying = true;
      $('musicBtn').classList.add('playing');
      playSoftChime(RAGA_NOTES[noteStep % RAGA_NOTES.length], 2.0);
      noteStep++;
      melodyTimer = setInterval(() => {
        if (!musicPlaying) return;
        playSoftChime(RAGA_NOTES[noteStep % RAGA_NOTES.length], 1.8);
        noteStep++;
      }, 950);
    } catch {
      // ignore audio autoplay restrictions
    }
  }

  function stopMusic() {
    musicPlaying = false;
    $('musicBtn').classList.remove('playing');
    if (melodyTimer) {
      clearInterval(melodyTimer);
      melodyTimer = null;
    }
  }

  // ==================== 3. DOOR + CURTAIN REVEAL ANIMATION ====================
  let doorsOpened = false;

  function openInvitationDoors() {
    if (doorsOpened) return;
    doorsOpened = true;

    startMusic();
    $('doorOverlay').classList.add('opening');
    $('curtainOverlay').classList.add('opening');

    setTimeout(() => {
      $('doorOverlay').classList.add('opened');
      $('replayBtn').classList.remove('hidden');
      startPetals();
    }, 1350);

    setTimeout(() => {
      $('curtainOverlay').classList.add('opened');
    }, 1900);
  }

  function replayDoors() {
    doorsOpened = false;
    $('doorOverlay').classList.remove('opening', 'opened');
    $('curtainOverlay').classList.remove('opening', 'opened');
    $('replayBtn').classList.add('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ==================== 4. FLOATING GOLDEN PETALS ====================
  let petalRaf = null;
  function startPetals() {
    const canvas = $('petalCanvas');
    if (!canvas || petalRaf) return;
    const ctx = canvas.getContext('2d');

    function resize() {
      canvas.width = canvas.offsetWidth || 440;
      canvas.height = canvas.offsetHeight || window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    const petals = Array.from({ length: 18 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      r: 3 + Math.random() * 4,
      vy: 0.45 + Math.random() * 0.7,
      vx: -0.35 + Math.random() * 0.7,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 0.04,
      color: Math.random() > 0.45 ? 'rgba(218, 173, 94, 0.55)' : 'rgba(232, 165, 165, 0.55)'
    }));

    function tick() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const p of petals) {
        p.x += p.vx + Math.sin(p.y * 0.015) * 0.35;
        p.y += p.vy;
        p.rot += p.vrot;
        if (p.y > canvas.height + 12) {
          p.y = -12;
          p.x = Math.random() * canvas.width;
        }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r, p.r * 0.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      petalRaf = requestAnimationFrame(tick);
    }
    tick();
  }

  // ==================== 5. INTERACTIVE SCRATCH-TO-REVEAL HEART ====================
  function initScratchHeart() {
    const canvas = $('scratchCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const w = canvas.width;
    const h = canvas.height;
    let isDrawing = false;
    let revealed = false;

    function drawHeartShape(c) {
      c.save();
      c.beginPath();
      const topCurveHeight = h * 0.32;
      c.moveTo(w / 2, h * 0.28);
      c.bezierCurveTo(w / 2, h * 0.08, w * 0.08, h * 0.08, w * 0.08, topCurveHeight);
      c.bezierCurveTo(w * 0.08, h * 0.58, w / 2, h * 0.78, w / 2, h * 0.92);
      c.bezierCurveTo(w / 2, h * 0.78, w * 0.92, h * 0.58, w * 0.92, topCurveHeight);
      c.bezierCurveTo(w * 0.92, h * 0.08, w / 2, h * 0.08, w / 2, h * 0.28);
      c.closePath();
      c.clip();

      const grad = c.createRadialGradient(w * 0.38, h * 0.32, 10, w / 2, h / 2, w * 0.55);
      grad.addColorStop(0, '#788f64');
      grad.addColorStop(0.65, '#4b5c3e');
      grad.addColorStop(1, '#36432b');
      c.fillStyle = grad;
      c.fillRect(0, 0, w, h);

      // Gold glitter flecks
      for (let i = 0; i < 160; i++) {
        c.fillStyle = i % 3 === 0 ? 'rgba(245, 224, 168, 0.65)' : 'rgba(255, 255, 255, 0.32)';
        c.beginPath();
        c.arc(Math.random() * w, Math.random() * h, 0.7 + Math.random() * 1.4, 0, Math.PI * 2);
        c.fill();
      }

      c.fillStyle = '#fff8eb';
      c.textAlign = 'center';
      c.font = '700 15px "Noto Serif Gujarati", sans-serif';
      c.fillText('તારીખ જોવા ઘસો', w / 2, h * 0.47);
      c.font = '600 12px "Cormorant Garamond", serif';
      c.fillStyle = '#e8cfa0';
      c.fillText('SCRATCH HERE', w / 2, h * 0.57);
      c.restore();
    }

    drawHeartShape(ctx);

    function scratchAt(clientX, clientY) {
      if (revealed) return;
      const rect = canvas.getBoundingClientRect();
      const x = ((clientX - rect.left) / rect.width) * w;
      const y = ((clientY - rect.top) / rect.height) * h;

      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(x, y, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      checkScratchProgress();
    }

    let checkCounter = 0;
    function checkScratchProgress() {
      checkCounter++;
      if (checkCounter % 4 !== 0 || revealed) return;
      const imgData = ctx.getImageData(0, 0, w, h).data;
      let transparent = 0;
      let sampled = 0;
      for (let i = 3; i < imgData.length; i += 32) {
        sampled++;
        if (imgData[i] < 40) transparent++;
      }
      // Heart fills ~55% of bounding box; once >52% of box is clear, reveal smoothly
      if (transparent / sampled > 0.62) {
        revealed = true;
        canvas.classList.add('done');
        showToast(currentLang === 'en' ? 'February 12, 2027 — Save the Date!' : 'તા. ૧૨/૦૨/૨૦૨૭, શુક્રવાર — શુભ લગ્ન!');
      }
    }

    canvas.addEventListener('mousedown', (e) => {
      isDrawing = true;
      scratchAt(e.clientX, e.clientY);
    });
    window.addEventListener('mousemove', (e) => {
      if (isDrawing) scratchAt(e.clientX, e.clientY);
    });
    window.addEventListener('mouseup', () => { isDrawing = false; });

    canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length === 1) {
        isDrawing = true;
        scratchAt(e.touches[0].clientX, e.touches[0].clientY);
        e.preventDefault();
      }
    }, { passive: false });
    canvas.addEventListener('touchmove', (e) => {
      if (isDrawing && e.touches.length === 1) {
        scratchAt(e.touches[0].clientX, e.touches[0].clientY);
        e.preventDefault();
      }
    }, { passive: false });
    canvas.addEventListener('touchend', () => { isDrawing = false; });
  }

  // ==================== 6. LIVE COUNTDOWN TO FEB 12, 2027 ====================
  function startCountdown() {
    const target = new Date('2027-02-12T09:00:00+05:30').getTime();
    function update() {
      const diff = Math.max(0, target - Date.now());
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const mins = Math.floor((diff / (1000 * 60)) % 60);
      const secs = Math.floor((diff / 1000) % 60);
      $('cdDays').textContent = String(days);
      $('cdHours').textContent = String(hours).padStart(2, '0');
      $('cdMins').textContent = String(mins).padStart(2, '0');
      $('cdSecs').textContent = String(secs).padStart(2, '0');
    }
    update();
    setInterval(update, 1000);
  }

  // ==================== 7. SAVE THE DATE (.ICS DOWNLOAD) ====================
  function downloadIcs() {
    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Riddhi Weds Darshan//Digital Kankotri//EN',
      'BEGIN:VEVENT',
      'UID:riddhi-darshan-20270212@parmarparivar',
      'DTSTAMP:20261206T090000Z',
      'DTSTART;TZID=Asia/Kolkata:20270212T090000',
      'DTEND;TZID=Asia/Kolkata:20270212T160000',
      'SUMMARY:Riddhi & Darshan Wedding (શુભ લગ્ન)',
      'LOCATION:Jalaram Party Plot, Junagadh Bypass, Opp. Yard, Keshod - 362220',
      'DESCRIPTION:Parmar Parivar warmly invites you & your family to bless Riddhi & Darshan.',
      'END:VEVENT',
      'END:VCALENDAR'
    ].join('\r\n');
    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Riddhi_Weds_Darshan_SaveTheDate.ics';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    showToast('Calendar invite downloaded!');
  }

  // ==================== 8. LANGUAGE TOGGLE (GUJARATI / ENGLISH) ====================
  let currentLang = 'gu';
  function toggleLanguage() {
    currentLang = currentLang === 'gu' ? 'en' : 'gu';
    document.body.classList.toggle('lang-en', currentLang === 'en');
    $('langLabel').textContent = currentLang === 'en' ? 'ગુજરાતી' : 'English';

    document.querySelectorAll('[data-gu][data-en]').forEach((el) => {
      el.textContent = currentLang === 'en' ? el.dataset.en : el.dataset.gu;
    });
  }

  // ==================== 9. SCROLL REVEAL & FAMILY TABS ====================
  function initScrollReveal() {
    const els = document.querySelectorAll('.reveal-on-scroll');
    if (!('IntersectionObserver' in window)) {
      els.forEach((e) => e.classList.add('visible'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
          }
        });
      },
      { threshold: 0.1 }
    );
    els.forEach((el) => io.observe(el));
  }

  function showToast(msg) {
    const t = $('toast');
    t.textContent = msg;
    t.classList.remove('hidden');
    clearTimeout(t._timer);
    t._timer = setTimeout(() => t.classList.add('hidden'), 3200);
  }

  // ==================== INIT ====================
  document.addEventListener('DOMContentLoaded', () => {
    applyGuestFromUrl();
    initScratchHeart();
    startCountdown();
    initScrollReveal();

    $('tapToOpenBtn').addEventListener('click', openInvitationDoors);
    $('doorOverlay').addEventListener('click', openInvitationDoors);
    $('replayBtn').addEventListener('click', replayDoors);

    $('musicBtn').addEventListener('click', () => {
      if (musicPlaying) stopMusic();
      else startMusic();
    });

    $('langToggleBtn').addEventListener('click', toggleLanguage);
    $('btnSaveDateIcs').addEventListener('click', downloadIcs);

    document.querySelectorAll('.fam-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.fam-tab').forEach((b) => b.classList.remove('active'));
        document.querySelectorAll('.fam-panel').forEach((p) => p.classList.remove('active'));
        btn.classList.add('active');
        $('fam-' + btn.dataset.fam).classList.add('active');
      });
    });

    $('rsvpForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = $('rsvpName').value.trim();
      const status = $('rsvpAttending').value;
      const note = $('rsvpMsg').value.trim();
      const lines = [
        '॥ શ્રી ગણેશાય નમઃ ॥',
        'Riddhi & Darshan — Digital Kankotri RSVP (OK)',
        `નામ: ${name}`,
        `પ્રતિસાદ: ${status}`
      ];
      if (note) lines.push(`શુભેચ્છા: ${note}`);
      const waUrl = `https://wa.me/917405905868?text=${encodeURIComponent(lines.join('\n'))}`;
      window.open(waUrl, '_blank', 'noopener');
    });

    function buildPersonalizedLink() {
      const guestName = $('customGuestInput').value.trim();
      const base = window.location.origin + window.location.pathname;
      return guestName ? `${base}?to=${encodeURIComponent(guestName)}` : base;
    }

    $('btnCopyGuestLink').addEventListener('click', async () => {
      const link = buildPersonalizedLink();
      $('generatedLinkPreview').textContent = link;
      $('generatedLinkPreview').classList.remove('hidden');
      try {
        await navigator.clipboard.writeText(link);
        showToast('Personalized guest link copied!');
      } catch {
        showToast('Link generated below.');
      }
    });

    $('btnShareGuestWa').addEventListener('click', () => {
      const guestName = $('customGuestInput').value.trim();
      const link = buildPersonalizedLink();
      const msg = [
        '॥ શ્રી ગણેશાય નમઃ ॥',
        guestName ? `સ્નેહી શ્રી ${guestName},` : 'સ્નેહી શ્રી,',
        'પરમાર પરિવારના શુભ લગ્ન પ્રસંગે (ચિ. રિદ્ધી સંગ ચિ. દર્શન • તા. ૧૨/૦૨/૨૦૨૭) આપને સહપરિવાર પધારવા ભાવભર્યું ડિઝીટલ આમંત્રણ:',
        link
      ].join('\n');
      window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank', 'noopener');
    });
  });
})();
