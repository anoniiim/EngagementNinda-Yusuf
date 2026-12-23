(() => {
  'use strict';

  const STORAGE_KEY_PASS = 'engagement_ninda_yusuf_pass_v1';
  const STORAGE_KEY_WISHES = 'engagement_ninda_yusuf_wishes_v1';
  // Event starts 31 January 2027 at 11.00 AM WIB (+07:00)
  const EVENT_ISO = '2027-01-31T11:00:00+07:00';
  // Tempel URL Web App Google Apps Script di sini agar semua RSVP & Doa/Ucapan tersimpan otomatis di Google Sheets.
  // Panduan lengkap ada di file google-apps-script/Code.gs dan README.md.
  const GOOGLE_SHEET_URL = 'https://script.google.com/macros/s/AKfycbx3vbH-iOHTKhvgg9cXPPl3o1yPw86Bf5ViYEXmBby9YntGrufik0zZitt2nkd78uDp/exec';

  const coverGate = document.getElementById('coverGate');
  const openBtn = document.getElementById('openInvitationBtn');
  const coverGuestWrap = document.getElementById('coverGuestWrap');
  const coverGuestName = document.getElementById('coverGuestName');

  const bgMusic = document.getElementById('bgMusic');
  const audioToggleBtn = document.getElementById('audioToggleBtn');
  const audioIconPlay = document.getElementById('audioIconPlay');
  const audioIconPause = document.getElementById('audioIconPause');

  const bottomNavBtns = Array.from(document.querySelectorAll('.bnav-btn'));
  const viewButtons = Array.from(document.querySelectorAll('[data-go-view]'));
  const appViews = Array.from(document.querySelectorAll('.app-view'));

  const cdDays = document.getElementById('cdDays');
  const cdHours = document.getElementById('cdHours');
  const cdMinutes = document.getElementById('cdMinutes');
  const cdSeconds = document.getElementById('cdSeconds');

  const coverCdDays = document.getElementById('coverCdDays');
  const coverCdHours = document.getElementById('coverCdHours');
  const coverCdMinutes = document.getElementById('coverCdMinutes');
  const coverCdSeconds = document.getElementById('coverCdSeconds');

  const downloadIcsBtn = document.getElementById('downloadIcsBtn');

  const rsvpFormCard = document.getElementById('rsvpFormCard');
  const rsvpPassCard = document.getElementById('rsvpPassCard');
  const rsvpForm = document.getElementById('rsvpForm');
  const guestNameInput = document.getElementById('guestName');
  const nameError = document.getElementById('nameError');
  const attendanceInputs = Array.from(document.querySelectorAll('input[name="attendance"]'));
  const guestCountGroup = document.getElementById('guestCountGroup');
  const guestCountInput = document.getElementById('guestCount');
  const decGuestBtn = document.getElementById('decGuestBtn');
  const incGuestBtn = document.getElementById('incGuestBtn');
  const guestMessageInput = document.getElementById('guestMessage');

  const passAttending = document.getElementById('passAttending');
  const passDeclined = document.getElementById('passDeclined');
  const passGuestName = document.getElementById('passGuestName');
  const passGuestCount = document.getElementById('passGuestCount');
  const passCode = document.getElementById('passCode');
  const passQrImage = document.getElementById('passQrImage');
  const passQrFallback = document.getElementById('passQrFallback');
  const declinedGuestName = document.getElementById('declinedGuestName');
  const copyCodeBtn = document.getElementById('copyCodeBtn');
  const copyFeedback = document.getElementById('copyFeedback');
  const rsvpSyncStatus = document.getElementById('rsvpSyncStatus');
  const editRsvpBtn = document.getElementById('editRsvpBtn');
  const newRsvpBtn = document.getElementById('newRsvpBtn');

  const wishesEmpty = document.getElementById('wishesEmpty');
  const wishesList = document.getElementById('wishesList');

  let isEditingExisting = false;
  let lastSubmittedRecord = null;
  let remoteWishes = [];

  /* -----------------------------------------------------------------------
     1. Optional ?to= Guest Name Greeting (safely rendered via textContent)
     ----------------------------------------------------------------------- */
  const params = new URLSearchParams(window.location.search);
  const invitedName = (params.get('to') || '').trim();
  if (invitedName) {
    coverGuestName.textContent = invitedName.slice(0, 80);
    coverGuestWrap.hidden = false;
    guestNameInput.value = invitedName.slice(0, 80);
  }

  /* -----------------------------------------------------------------------
     2. Mobile View Switcher (Awal · Lokasi · Rundown · RSVP)
     ----------------------------------------------------------------------- */
  function showView(viewId) {
    const validId = ['awal', 'lokasi', 'rundown', 'rsvp'].includes(viewId) ? viewId : 'awal';

    appViews.forEach((sec) => {
      const isMatch = sec.id === `view-${validId}`;
      sec.hidden = !isMatch;
      sec.classList.toggle('is-active', isMatch);
    });

    bottomNavBtns.forEach((btn) => {
      const isMatch = btn.dataset.view === validId;
      btn.classList.toggle('is-active', isMatch);
      btn.setAttribute('aria-selected', isMatch ? 'true' : 'false');
    });

    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  bottomNavBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      showView(btn.dataset.view || 'awal');
    });
  });

  viewButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      showView(btn.dataset.goView || 'awal');
    });
  });

  /* -----------------------------------------------------------------------
     3. Background Audio Control
     ----------------------------------------------------------------------- */
  let isPlaying = false;
  let fadeTimer = null;

  function syncAudioUI(playing) {
    isPlaying = playing;
    audioToggleBtn.setAttribute('aria-pressed', playing ? 'true' : 'false');
    audioToggleBtn.setAttribute('aria-label', playing ? 'Jeda musik latar' : 'Putar musik latar');
    audioIconPlay.hidden = playing;
    audioIconPause.hidden = !playing;
  }

  function fadeVolume(targetVolume, durationMs = 700, onComplete) {
    if (fadeTimer) {
      window.clearInterval(fadeTimer);
      fadeTimer = null;
    }
    const startVolume = bgMusic.volume;
    const steps = 14;
    const stepMs = Math.max(20, Math.round(durationMs / steps));
    let current = 0;

    fadeTimer = window.setInterval(() => {
      current += 1;
      const ratio = Math.min(1, current / steps);
      bgMusic.volume = Math.max(0, Math.min(1, startVolume + (targetVolume - startVolume) * ratio));
      if (current >= steps) {
        window.clearInterval(fadeTimer);
        fadeTimer = null;
        if (typeof onComplete === 'function') onComplete();
      }
    }, stepMs);
  }

  async function startMusic() {
    if (!bgMusic) return;
    try {
      bgMusic.volume = 0.05;
      await bgMusic.play();
      syncAudioUI(true);
      fadeVolume(0.55, 900);
    } catch {
      syncAudioUI(false);
    }
  }

  function pauseMusic() {
    if (!bgMusic) return;
    fadeVolume(0.02, 300, () => {
      bgMusic.pause();
      syncAudioUI(false);
    });
  }

  audioToggleBtn.addEventListener('click', () => {
    if (isPlaying && !bgMusic.paused) {
      pauseMusic();
    } else {
      startMusic();
    }
  });

  /* -----------------------------------------------------------------------
     4. Opening Parting Doors & Golden Moon-Gate Sequence -> Lands on AWAL
     ----------------------------------------------------------------------- */
  let gateStarted = false;
  openBtn.addEventListener('click', () => {
    if (gateStarted) return;
    gateStarted = true;

    // Always land on Halaman Awal (top), never straight into RSVP
    showView('awal');
    startMusic();

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      coverGate.classList.add('is-open');
      coverGate.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('cover-locked');
      document.body.classList.add('cover-opened');
      return;
    }

    coverGate.classList.add('is-sparking');

    window.setTimeout(() => {
      coverGate.classList.add('is-parting');
    }, 340);

    window.setTimeout(() => {
      coverGate.classList.add('is-zooming');
    }, 1180);

    window.setTimeout(() => {
      coverGate.classList.add('is-open');
      coverGate.setAttribute('aria-hidden', 'true');
      document.body.classList.remove('cover-locked');
      document.body.classList.add('cover-opened');
      window.scrollTo({ top: 0, behavior: 'auto' });
    }, 1620);
  });

  /* -----------------------------------------------------------------------
     5. Ambient Gold Dust & Plum Blossom Petals
     ----------------------------------------------------------------------- */
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const canvas = document.getElementById('goldMotes');
  if (canvas && !prefersReducedMotion) {
    const ctx = canvas.getContext('2d');
    if (ctx) {
      let width = 0;
      let height = 0;
      let motes = [];
      let petals = [];

      const createParticles = () => {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
        const moteCount = Math.min(34, Math.max(16, Math.floor(width / 38)));
        const petalCount = Math.min(14, Math.max(7, Math.floor(width / 96)));

        motes = Array.from({ length: moteCount }, () => ({
          x: Math.random() * width,
          y: Math.random() * height,
          r: Math.random() * 1.6 + 0.6,
          vx: (Math.random() - 0.5) * 0.22,
          vy: (Math.random() - 0.5) * 0.14 - 0.08,
          alpha: Math.random() * 0.55 + 0.22,
          phase: Math.random() * Math.PI * 2,
          speed: Math.random() * 0.025 + 0.01,
        }));

        const petalColors = [
          'rgba(242, 200, 204, 0.72)',
          'rgba(222, 148, 156, 0.64)',
          'rgba(176, 56, 68, 0.58)',
          'rgba(250, 232, 224, 0.66)',
        ];

        petals = Array.from({ length: petalCount }, () => ({
          x: Math.random() * width,
          y: Math.random() * height,
          size: Math.random() * 5 + 3.5,
          vx: Math.random() * 0.48 + 0.16,
          vy: Math.random() * 0.6 + 0.28,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.022,
          sway: Math.random() * Math.PI * 2,
          swaySpeed: Math.random() * 0.02 + 0.01,
          color: petalColors[Math.floor(Math.random() * petalColors.length)],
        }));
      };

      const drawPetal = (p) => {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.moveTo(0, -p.size);
        ctx.bezierCurveTo(p.size * 0.85, -p.size * 0.4, p.size * 0.65, p.size * 0.75, 0, p.size * 0.9);
        ctx.bezierCurveTo(-p.size * 0.65, p.size * 0.75, -p.size * 0.85, -p.size * 0.4, 0, -p.size);
        ctx.fill();
        ctx.restore();
      };

      const tick = () => {
        ctx.clearRect(0, 0, width, height);
        for (const m of motes) {
          m.x += m.vx;
          m.y += m.vy;
          m.phase += m.speed;
          if (m.y < -12) m.y = height + 12;
          if (m.x < -12) m.x = width + 12;
          if (m.x > width + 12) m.x = -12;
          ctx.fillStyle = `rgba(235, 200, 128, ${m.alpha * (0.65 + 0.35 * Math.sin(m.phase))})`;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fill();
        }
        for (const p of petals) {
          p.sway += p.swaySpeed;
          p.x += p.vx + Math.sin(p.sway) * 0.4;
          p.y += p.vy;
          p.angle += p.spin;
          if (p.y > height + 20) {
            p.y = -20;
            p.x = Math.random() * width;
          }
          if (p.x > width + 20) p.x = -20;
          drawPetal(p);
        }
        window.requestAnimationFrame(tick);
      };

      createParticles();
      window.addEventListener('resize', createParticles, { passive: true });
      window.requestAnimationFrame(tick);
    }
  }

  /* -----------------------------------------------------------------------
     6. Scroll-triggered Lattice Draw & Unrolling Imperial Scroll
     ----------------------------------------------------------------------- */
  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const animatedScenes = Array.from(document.querySelectorAll('[data-animate-on-view]'));
    const sceneObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.remove('is-pre-view');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.2 }
    );

    animatedScenes.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.85) {
        el.classList.add('is-pre-view');
        sceneObserver.observe(el);
      }
    });
  }

  /* -----------------------------------------------------------------------
     7. Live Countdown to 31 Januari 2027, 11.00 AM WIB
     ----------------------------------------------------------------------- */
  const targetTime = new Date(EVENT_ISO).getTime();

  function pad(num) {
    return String(num).padStart(2, '0');
  }

  function updateCountdown() {
    const diff = targetTime - Date.now();
    let d = '00';
    let h = '00';
    let m = '00';
    let s = '00';

    if (diff > 0) {
      d = pad(Math.floor(diff / (1000 * 60 * 60 * 24)));
      h = pad(Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)));
      m = pad(Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)));
      s = pad(Math.floor((diff % (1000 * 60)) / 1000));
    }

    if (cdDays) cdDays.textContent = d;
    if (cdHours) cdHours.textContent = h;
    if (cdMinutes) cdMinutes.textContent = m;
    if (cdSeconds) cdSeconds.textContent = s;

    if (coverCdDays) coverCdDays.textContent = d;
    if (coverCdHours) coverCdHours.textContent = h;
    if (coverCdMinutes) coverCdMinutes.textContent = m;
    if (coverCdSeconds) coverCdSeconds.textContent = s;
  }

  updateCountdown();
  window.setInterval(updateCountdown, 1000);

  /* -----------------------------------------------------------------------
     8. Download .ics Calendar Invite (11.00 AM WIB = 04:00 UTC)
     ----------------------------------------------------------------------- */
  downloadIcsBtn.addEventListener('click', () => {
    const icsLines = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//Engagement Day//Ninda and Yusuf//ID',
      'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT',
      'UID:engagement-ninda-yusuf-2027@arunaya-surabaya',
      'DTSTAMP:20261223T040000Z',
      'DTSTART:20270131T040000Z',
      'DTEND:20270131T073000Z',
      'SUMMARY:The Engagement of Aninnda Yunishinta & Yusuf Wijaya',
      'DESCRIPTION:Engagement Day Ninda & Yusuf di Hall Arunaya Resto & Cafe Surabaya.',
      'LOCATION:Hall Arunaya Resto, Arunaya Resto & Cafe, Jl. Bengawan No. 57, Darmo, Kec. Wonokromo, Surabaya, Jawa Timur 60241',
      'END:VEVENT',
      'END:VCALENDAR',
    ];
    const blob = new Blob([icsLines.join('\r\n')], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'engagement-ninda-yusuf.ics';
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  /* -----------------------------------------------------------------------
     9. RSVP, Local Pass & Wishes Persistence
     ----------------------------------------------------------------------- */
  function readJson(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Ignore storage quota errors
    }
  }

  function generateCode() {
    return `ENG-2027-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  function getSelectedAttendance() {
    const checked = attendanceInputs.find((i) => i.checked);
    return checked ? checked.value : 'Hadir';
  }

  function syncGuestCountVisibility() {
    guestCountGroup.hidden = getSelectedAttendance() !== 'Hadir';
  }

  attendanceInputs.forEach((input) => input.addEventListener('change', syncGuestCountVisibility));

  decGuestBtn.addEventListener('click', () => {
    guestCountInput.value = String(Math.max(1, (Number(guestCountInput.value) || 1) - 1));
  });

  incGuestBtn.addEventListener('click', () => {
    guestCountInput.value = String(Math.min(5, (Number(guestCountInput.value) || 1) + 1));
  });

  function renderQr(code) {
    passQrImage.hidden = true;
    passQrFallback.hidden = false;
    passQrFallback.textContent = code.slice(-4);
    passQrImage.onload = () => {
      passQrImage.hidden = false;
      passQrFallback.hidden = true;
    };
    passQrImage.onerror = () => {
      passQrImage.hidden = true;
      passQrFallback.hidden = false;
    };

    if (window.InvitationQR && typeof window.InvitationQR.toDataURL === 'function') {
      window.InvitationQR.toDataURL(
        code.toUpperCase(),
        {
          width: 240,
          margin: 1,
          color: {
            dark: '#2B090C',
            light: '#F7F1E6',
          },
        },
        (err, url) => {
          if (err || !url) {
            passQrImage.src = `/api/qr?code=${encodeURIComponent(code)}`;
            return;
          }
          passQrImage.src = url;
        }
      );
      return;
    }

    passQrImage.src = `/api/qr?code=${encodeURIComponent(code)}`;
  }

  function showPass(record) {
    rsvpFormCard.hidden = true;
    rsvpPassCard.hidden = false;
    copyFeedback.textContent = '';

    if (record.attendance === 'Hadir') {
      passAttending.hidden = false;
      passDeclined.hidden = true;
      passGuestName.textContent = record.name;
      passGuestCount.textContent = String(record.guests || 1);
      passCode.textContent = record.code;
      renderQr(record.code);
    } else {
      passAttending.hidden = true;
      passDeclined.hidden = false;
      declinedGuestName.textContent = record.name;
    }
  }

  function setSyncStatus(text, isError = false) {
    if (!rsvpSyncStatus) return;
    if (!text) {
      rsvpSyncStatus.textContent = '';
      rsvpSyncStatus.hidden = true;
      rsvpSyncStatus.classList.remove('is-error');
      return;
    }
    rsvpSyncStatus.textContent = text;
    rsvpSyncStatus.hidden = false;
    rsvpSyncStatus.classList.toggle('is-error', isError);
  }

  function mergeWishes(primary, secondary) {
    const map = new Map();
    [...primary, ...secondary].forEach((wish) => {
      if (!wish || !wish.name || !wish.message) return;
      const key = wish.code || `${wish.name}|${wish.message}|${wish.createdAt || ''}`;
      if (!map.has(key)) {
        map.set(key, wish);
      }
    });
    return Array.from(map.values())
      .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
      .slice(0, 100);
  }

  function renderWishes() {
    const localWishes = readJson(STORAGE_KEY_WISHES, []);
    const wishes = mergeWishes(remoteWishes, Array.isArray(localWishes) ? localWishes : []);
    if (wishes.length === 0) {
      wishesEmpty.hidden = false;
      wishesList.hidden = true;
      wishesList.replaceChildren();
      return;
    }

    wishesEmpty.hidden = true;
    wishesList.hidden = false;
    const fragment = document.createDocumentFragment();

    wishes.forEach((wish) => {
      const li = document.createElement('li');
      li.className = 'wish-item';

      const head = document.createElement('div');
      head.className = 'wish-head';

      const author = document.createElement('span');
      author.className = 'wish-author';
      author.textContent = wish.name;

      const parsedDate = wish.createdAt ? new Date(wish.createdAt) : null;
      const dateStr =
        parsedDate && !Number.isNaN(parsedDate.getTime())
          ? parsedDate.toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })
          : '';

      if (dateStr) {
        const meta = document.createElement('span');
        meta.className = 'wish-meta';
        meta.textContent = dateStr;
        head.append(author, meta);
      } else {
        head.append(author);
      }

      const text = document.createElement('p');
      text.className = 'wish-text';
      text.textContent = wish.message;

      li.append(head, text);
      fragment.appendChild(li);
    });

    wishesList.replaceChildren(fragment);
  }

  async function fetchWishesFromSheet() {
    if (!GOOGLE_SHEET_URL) return;
    try {
      const res = await fetch(`${GOOGLE_SHEET_URL}?action=list`, {
        method: 'GET',
        redirect: 'follow',
      });
      if (!res.ok) return;
      const rawText = await res.text();
      const data = JSON.parse(rawText);
      if (data && data.ok !== false && Array.isArray(data.wishes)) {
        remoteWishes = data.wishes;
        renderWishes();
      }
    } catch {
      // Tetap tampilkan ucapan lokal jika sedang offline atau skrip belum siap
    }
  }

  async function syncToSheet(record, mode) {
    if (!GOOGLE_SHEET_URL) {
      setSyncStatus('Tersimpan di perangkat ini. Hubungkan URL Google Spreadsheet di public/app.js agar data terkumpul online.');
      return;
    }
    setSyncStatus('Menyimpan ke Spreadsheet...');
    try {
      const res = await fetch(GOOGLE_SHEET_URL, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({
          timestamp: record.updatedAt,
          code: record.code,
          name: record.name,
          attendance: record.attendance,
          guests: record.guests,
          message: record.message,
          mode,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const rawText = await res.text();
      let data = null;
      try {
        data = JSON.parse(rawText);
      } catch {
        throw new Error('INVALID_JSON');
      }
      if (!data || data.ok !== true) {
        throw new Error((data && data.error) ? String(data.error) : 'SYNC_REJECTED');
      }
      if (Array.isArray(data.wishes)) {
        remoteWishes = data.wishes;
        renderWishes();
      }
      setSyncStatus('Data RSVP & ucapan berhasil tersimpan di Google Spreadsheet.');
    } catch (err) {
      const isBadScript = err && err.message === 'INVALID_JSON';
      setSyncStatus(
        isBadScript
          ? 'Gagal menyimpan ke Spreadsheet: skrip Apps Script belum terpasang atau belum di-deploy versi baru. Data tetap tersimpan di perangkat ini.'
          : 'Gagal terhubung ke Spreadsheet saat ini. Data tetap tersimpan aman di perangkat ini.',
        true
      );
    }
  }

  rsvpForm.addEventListener('submit', (event) => {
    event.preventDefault();
    const name = guestNameInput.value.trim();
    if (!name) {
      nameError.textContent = 'Mohon tuliskan nama lengkap Anda terlebih dahulu.';
      guestNameInput.focus();
      return;
    }
    nameError.textContent = '';

    const attendance = getSelectedAttendance();
    const guests = attendance === 'Hadir' ? Math.min(5, Math.max(1, Number(guestCountInput.value) || 1)) : 0;
    const message = guestMessageInput.value.trim();

    const mode = isEditingExisting && lastSubmittedRecord && lastSubmittedRecord.code ? 'edit' : 'new';
    const code = mode === 'edit' ? lastSubmittedRecord.code : generateCode();

    const record = { name, attendance, guests, message, code, updatedAt: new Date().toISOString() };
    lastSubmittedRecord = record;

    if (message) {
      const wishes = readJson(STORAGE_KEY_WISHES, []);
      const safeWishes = Array.isArray(wishes) ? wishes : [];
      const nextWishes =
        mode === 'edit'
          ? safeWishes.filter((w) => !(w.code && w.code === code))
          : safeWishes;
      nextWishes.unshift({ code, name, message, createdAt: record.updatedAt });
      writeJson(STORAGE_KEY_WISHES, nextWishes.slice(0, 100));
      renderWishes();
    }

    isEditingExisting = false;
    showPass(record);
    syncToSheet(record, mode);
    rsvpPassCard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });

  editRsvpBtn.addEventListener('click', () => {
    if (lastSubmittedRecord) {
      guestNameInput.value = lastSubmittedRecord.name || '';
      guestCountInput.value = String(lastSubmittedRecord.guests || 1);
      guestMessageInput.value = lastSubmittedRecord.message || '';
      attendanceInputs.forEach((input) => {
        input.checked = input.value === lastSubmittedRecord.attendance;
      });
      syncGuestCountVisibility();
    }
    isEditingExisting = Boolean(lastSubmittedRecord && lastSubmittedRecord.code);
    setSyncStatus('');
    rsvpPassCard.hidden = true;
    rsvpFormCard.hidden = false;
  });

  if (newRsvpBtn) {
    newRsvpBtn.addEventListener('click', () => {
      guestNameInput.value = '';
      guestCountInput.value = '1';
      guestMessageInput.value = '';
      attendanceInputs.forEach((input) => {
        input.checked = input.value === 'Hadir';
      });
      nameError.textContent = '';
      syncGuestCountVisibility();
      isEditingExisting = false;
      lastSubmittedRecord = null;
      setSyncStatus('');
      rsvpPassCard.hidden = true;
      rsvpFormCard.hidden = false;
      guestNameInput.focus();
    });
  }

  copyCodeBtn.addEventListener('click', async () => {
    const codeText = passCode.textContent || '';
    try {
      await navigator.clipboard.writeText(codeText);
      copyFeedback.textContent = 'Kode undangan berhasil disalin.';
    } catch {
      copyFeedback.textContent = `Kode Anda: ${codeText}`;
    }
  });

  /* Hydrate initial state: always show a fresh RSVP form when reopening the site */
  try {
    localStorage.removeItem(STORAGE_KEY_PASS);
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }
  syncGuestCountVisibility();
  isEditingExisting = false;
  lastSubmittedRecord = null;
  rsvpFormCard.hidden = false;
  rsvpPassCard.hidden = true;
  renderWishes();
  fetchWishesFromSheet();
})();
