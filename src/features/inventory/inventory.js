// src/features/inventory/inventory.js — Stock CRUD, Gorilla Search & Palette
// [JS-07: STOCK SEARCH, GORILLA SHORT-CODE & BULK STOCK START]
  // =====================================================================
  function renderQuickCatalogStrip() {
    const strip = document.getElementById('quickCatalogStrip');
    if (!strip) return;
    const avail = inventory.filter(i => i && i.qty > 0).slice(0, 12);
    if (avail.length === 0) {
      strip.innerHTML = '';
      return;
    }
    strip.innerHTML = avail.map(i => `
      <span class="q-pill" onclick="selectSuggestion('${i.code}')">⚡ ${i.code} (${i.color}) • ₹${i.mrp}</span>
    `).join('');
  }

  function onScanInputType(inp) {
    const rawVal = (inp.value || '').toUpperCase().replace(/\s+/g, '');
    inp.value = rawVal;
    const box = document.getElementById('scanSuggestBox');

    const gorillaMatch = rawVal.match(/^([A-Z]{1,3})\+(\d+)$/);
    if (gorillaMatch) {
      const prefix = gorillaMatch[1];
      const rate = gorillaMatch[2];
      const mapNames = { 'S':'Daily Saree', 'F':'Fancy Saree', 'C':'Cosmetic', 'P':'Petticoat', 'B':'Blouse/Fall', 'FP':'Fall-Pico' };
      const catLabel = mapNames[prefix] || 'Quick Item';
      box.innerHTML = `
        <div class="suggest-item" style="background:#ecfdf5;" onclick="addItemToBill()">
          <span>🦍 <b>Gorilla Instant Add:</b> ${catLabel}</span>
          <span style="color:var(--green); font-weight:900;">Rate: ₹${rate} (+ Add)</span>
        </div>
      `;
      box.style.display = 'block';
      return;
    }

    const q = cleanCode(rawVal);
    if (!q) {
      const avail = inventory.filter(i => i.qty > 0).slice(0, 6);
      if (avail.length === 0) { box.style.display = 'none'; return; }
      box.innerHTML = avail.map(i => `
        <div class="suggest-item" onclick="selectSuggestion('${i.code}')">
          <span><b>${i.code}</b> — ${i.cat} (${i.color})</span>
          <span style="color:var(--maroon);font-weight:700;">₹${i.mrp} <small>[${i.qty} pcs]</small></span>
        </div>
      `).join('');
      box.style.display = 'block';
      return;
    }

    const matches = inventory.filter(i =>
      i.code.includes(q) ||
      (i.color && cleanCode(i.color).includes(q)) ||
      String(i.mrp).includes(q)
    ).slice(0, 8);

    if (matches.length === 0) {
      box.innerHTML = `<div class="suggest-item" style="color:#dc2626;">❌ "${q}" Stock mein nahi mila (Gorilla code ke liye S+${q} likhein)</div>`;
      box.style.display = 'block';
      return;
    }

    box.innerHTML = matches.map(i => `
      <div class="suggest-item" onclick="selectSuggestion('${i.code}')">
        <span><b>${i.code}</b> — ${i.cat} (${i.color})</span>
        <span style="color:${i.qty > 0 ? 'var(--maroon)' : 'red'};font-weight:700;">
          ₹${i.mrp} <small>[${i.qty > 0 ? i.qty + ' pcs' : 'Out'}]</small>
        </span>
      </div>
    `).join('');
    box.style.display = 'block';
  }

  function selectSuggestion(code) {
    document.getElementById('scanInput').value = code;
    document.getElementById('scanSuggestBox').style.display = 'none';
    addItemToBill();
  }

  document.addEventListener('click', (e) => {
    if (!e.target.closest('.suggest-wrap')) {
      document.querySelectorAll('.suggest-box').forEach(b => b.style.display = 'none');
    }
  });

  // [ANCHOR:COLOR_JS_START]
  const SAREE_COLOR_DICT = [
    { name: 'Red', hex: '#dc2626', code: 'R' },
    { name: 'Blood Red', hex: '#991b1b', code: 'BR' },
    { name: 'Maroon', hex: '#6e1423', code: 'M' },
    { name: 'Wine', hex: '#581c5c', code: 'WN' },
    { name: 'Rani Pink', hex: '#ec4899', code: 'RP' },
    { name: 'Magenta', hex: '#be185d', code: 'MG' },
    { name: 'Gajri', hex: '#f43f5e', code: 'GJ' },
    { name: 'Baby Pink', hex: '#f9a8d4', code: 'BP' },
    { name: 'Onion Pink', hex: '#c08497', code: 'OP' },
    { name: 'Peach', hex: '#fdba8c', code: 'PC' },
    { name: 'Orange', hex: '#f97316', code: 'O' },
    { name: 'Rust', hex: '#b45309', code: 'RS' },
    { name: 'Yellow', hex: '#facc15', code: 'Y' },
    { name: 'Haldi Yellow', hex: '#eab308', code: 'HL' },
    { name: 'Mustard', hex: '#ca8a04', code: 'MS' },
    { name: 'Golden', hex: '#d4af37', code: 'GD' },
    { name: 'Cream', hex: '#fef3c7', code: 'CR' },
    { name: 'Chiku', hex: '#d6bfa7', code: 'CK' },
    { name: 'Pista', hex: '#bef264', code: 'PS' },
    { name: 'Parrot', hex: '#84cc16', code: 'PT' },
    { name: 'Mehndi', hex: '#4d7c0f', code: 'MH' },
    { name: 'Green', hex: '#16a34a', code: 'G' },
    { name: 'Bottle Green', hex: '#064e3b', code: 'BG' },
    { name: 'Rama', hex: '#0891b2', code: 'RM' },
    { name: 'Firozi', hex: '#14b8a6', code: 'FZ' },
    { name: 'Sky Blue', hex: '#38bdf8', code: 'SB' },
    { name: 'Royal Blue', hex: '#1d4ed8', code: 'RB' },
    { name: 'Navy Blue', hex: '#1e3a8a', code: 'NB' },
    { name: 'Lavender', hex: '#c084fc', code: 'LV' },
    { name: 'Purple', hex: '#7e22ce', code: 'PR' },
    { name: 'Brown', hex: '#78350f', code: 'BN' },
    { name: 'Coffee', hex: '#451a03', code: 'CF' },
    { name: 'Silver', hex: '#cbd5e1', code: 'SL' },
    { name: 'Grey', hex: '#64748b', code: 'GY' },
    { name: 'Black', hex: '#0f172a', code: 'BK' },
    { name: 'White', hex: '#f8fafc', code: 'W' }
  ];

  // Register all saree codes into colorCodeMap for automatic SKU generation
  if (typeof colorCodeMap === 'object') {
    SAREE_COLOR_DICT.forEach(c => { colorCodeMap[c.name.toUpperCase()] = c.code; });
    colorCodeMap['MULTI'] = 'ML';
  }

  function hexToRgbArr(hex) {
    const n = parseInt(hex.replace('#', ''), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  // Perceptual RGB -> CIELAB conversion for accurate human-eye matching
  function rgbToLab(r, g, b) {
    let R = r / 255, G = g / 255, B = b / 255;
    R = R > 0.04045 ? Math.pow((R + 0.055) / 1.055, 2.4) : R / 12.92;
    G = G > 0.04045 ? Math.pow((G + 0.055) / 1.055, 2.4) : G / 12.92;
    B = B > 0.04045 ? Math.pow((B + 0.055) / 1.055, 2.4) : B / 12.92;
    let X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
    let Y = (R * 0.2126 + G * 0.7152 + B * 0.0722) / 1.00000;
    let Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
    X = X > 0.008856 ? Math.cbrt(X) : (7.787 * X) + 16 / 116;
    Y = Y > 0.008856 ? Math.cbrt(Y) : (7.787 * Y) + 16 / 116;
    Z = Z > 0.008856 ? Math.cbrt(Z) : (7.787 * Z) + 16 / 116;
    return [(116 * Y) - 16, 500 * (X - Y), 200 * (Y - Z)];
  }

  SAREE_COLOR_DICT.forEach(c => {
    c.rgb = hexToRgbArr(c.hex);
    c.lab = rgbToLab(c.rgb[0], c.rgb[1], c.rgb[2]);
  });

  function getTop3SareeMatches(r, g, b) {
    const targetLab = rgbToLab(r, g, b);
    const scored = SAREE_COLOR_DICT.map(c => {
      const dL = (targetLab[0] - c.lab[0]) * 0.85; // slightly forgiving on shop lighting brightness
      const da = (targetLab[1] - c.lab[1]) * 1.15; // strict on red/green hue
      const db = (targetLab[2] - c.lab[2]) * 1.15; // strict on yellow/blue hue
      return { ...c, dist: Math.sqrt(dL * dL + da * da + db * db) };
    });
    scored.sort((a, b) => a.dist - b.dist);
    return scored.slice(0, 3);
  }

  let camColorStream = null;
  let torchOn = false;

  function renderExtendedSareeGrid() {
    const grid = document.getElementById('extendedPaletteGrid');
    if (!grid || grid.dataset.built) return;
    grid.dataset.built = '1';
    const mainSet = new Set(['Red','Rani Pink','Yellow','Green','Maroon','Royal Blue','Rama','Orange','Purple','Black','White','Golden']);
    const extraShades = SAREE_COLOR_DICT.filter(c => !mainSet.has(c.name));
    let html = `<span class="color-chip" data-col="Multi" onclick="toggleColorChip('Multi')"><i class="swatch-dot" style="background:conic-gradient(#ef4444,#eab308,#22c55e,#3b82f6,#a855f7,#ef4444);"></i>Multi Print</span>`;
    extraShades.forEach(c => {
      html += `<span class="color-chip" data-col="${c.name}" onclick="toggleColorChip('${c.name}')"><i class="swatch-dot" style="background:${c.hex};"></i>${c.name}</span>`;
    });
    grid.innerHTML = html;
  }

  function updateDetectedColorPreview(r, g, b) {
    const top3 = getTop3SareeMatches(r, g, b);
    const badge = document.getElementById('liveRgbBadge');
    if (badge) {
      badge.style.color = `rgb(${r},${g},${b})`;
      badge.innerText = `● ${top3[0].name}`;
    }
    const row = document.getElementById('top3MatchesRow');
    if (!row) return;
    row.innerHTML = top3.map((m, idx) => `
      <div class="match-pill ${idx === 0 ? 'best' : ''}" onclick="toggleColorChip('${m.name}')">
        <i class="swatch-dot" style="width:13px;height:13px;border-radius:50%;background:${m.hex};border:1px solid #333;display:inline-block;"></i>
        <span>${idx === 0 ? '🎯 ' : '+ '}${m.name}</span>
      </div>
    `).join('');
  }

  function initSareeSpectrumCanvas() {
    renderExtendedSareeGrid();
    const canvas = document.getElementById('sareeSpectrumCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });

    if (!canvas.dataset.ready) {
      canvas.dataset.ready = '1';
      // Draw rich 36-tile Saree Swatch Matrix on top 65% + smooth rainbow on bottom 35%
      const cols = 9;
      const rows = 4;
      const cellW = canvas.width / cols;
      const cellH = canvas.height / rows;
      SAREE_COLOR_DICT.slice(0, 36).forEach((c, idx) => {
        const colIdx = idx % cols;
        const rowIdx = Math.floor(idx / cols);
        ctx.fillStyle = c.hex;
        ctx.fillRect(colIdx * cellW, rowIdx * cellH, cellW + 0.8, cellH + 0.8);
        ctx.strokeStyle = 'rgba(255,255,255,0.35)';
        ctx.strokeRect(colIdx * cellW, rowIdx * cellH, cellW, cellH);
      });

      function pickAtEvent(e) {
        const rect = canvas.getBoundingClientRect();
        const clientX = e.touches ? e.touches[0].clientX : e.clientX;
        const clientY = e.touches ? e.touches[0].clientY : e.clientY;
        const relX = Math.max(0, Math.min(rect.width - 1, clientX - rect.left));
        const relY = Math.max(0, Math.min(rect.height - 1, clientY - rect.top));
        const x = Math.round((relX / rect.width) * (canvas.width - 1));
        const y = Math.round((relY / rect.height) * (canvas.height - 1));
        const ptr = document.getElementById('spectrumPointer');
        if (ptr) {
          ptr.style.left = `${(relX / rect.width) * 100}%`;
          ptr.style.top = `${(relY / rect.height) * 100}%`;
        }
        const px = ctx.getImageData(x, y, 1, 1).data;
        updateDetectedColorPreview(px[0], px[1], px[2]);
      }

      canvas.addEventListener('pointerdown', pickAtEvent);
      canvas.addEventListener('pointermove', (e) => { if (e.buttons > 0) pickAtEvent(e); });
      canvas.addEventListener('touchstart', pickAtEvent, { passive: true });
      canvas.addEventListener('touchmove', pickAtEvent, { passive: true });
      updateDetectedColorPreview(236, 72, 153);
    }
  }

  async function startCameraColorMatch() {
    const wrap = document.getElementById('camColorWrap');
    const vid = document.getElementById('camColorVideo');
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert('⚠️ Camera ke liye localhost:8080 par kholein.');
      return;
    }
    try {
      camColorStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 640 }, height: { ideal: 480 } }
      });
      vid.srcObject = camColorStream;
      wrap.style.display = 'block';
    } catch (err) {
      alert('⚠️ Camera permission allow karein.');
    }
  }

  async function toggleCameraTorch() {
    if (!camColorStream) return;
    const track = camColorStream.getVideoTracks()[0];
    if (!track) return;
    try {
      torchOn = !torchOn;
      await track.applyConstraints({ advanced: [{ torch: torchOn }] });
    } catch (e) {
      alert('ℹ️ Is phone camera par direct torch support nahi hai.');
    }
  }

  function captureCameraSareeColor() {
    const vid = document.getElementById('camColorVideo');
    if (!vid || !vid.videoWidth) return;
    const sampleSize = 36;
    const c = document.createElement('canvas');
    c.width = sampleSize;
    c.height = sampleSize;
    const ctx = c.getContext('2d');
    ctx.drawImage(
      vid,
      (vid.videoWidth - sampleSize) / 2,
      (vid.videoHeight - sampleSize) / 2,
      sampleSize,
      sampleSize,
      0, 0, sampleSize, sampleSize
    );
    const data = ctx.getImageData(0, 0, sampleSize, sampleSize).data;
    let rSum = 0, gSum = 0, bSum = 0, count = 0;
    // Ignore extreme specular glare (zari reflection) and deep fold shadows
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      if (lum > 18 && lum < 245) {
        rSum += r; gSum += g; bSum += b; count++;
      }
    }
    if (count === 0) {
      rSum = data[0]; gSum = data[1]; bSum = data[2]; count = 1;
    }
    const avgR = Math.round(rSum / count);
    const avgG = Math.round(gSum / count);
    const avgB = Math.round(bSum / count);
    updateDetectedColorPreview(avgR, avgG, avgB);
    const best = getTop3SareeMatches(avgR, avgG, avgB)[0];
    if (best) toggleColorChip(best.name);
    stopCameraColorMatch();
  }

  function stopCameraColorMatch() {
    torchOn = false;
    if (camColorStream) {
      camColorStream.getTracks().forEach(t => t.stop());
      camColorStream = null;
    }
    const wrap = document.getElementById('camColorWrap');
    if (wrap) wrap.style.display = 'none';
  }

  function toggleMultiDrawer() {
    const drawer = document.getElementById('multiColorDrawer');
    if (!drawer) return;
    const isOpen = drawer.classList.toggle('open');
    if (isOpen) {
      initSareeSpectrumCanvas();
      syncColorChipsUI();
    } else {
      stopCameraColorMatch();
    }
    playPosBeep(920, 0.04);
  }

  function toggleColorChip(colName) {
    const inp = document.getElementById('sColor');
    let current = inp.value.split(',').map(s => s.trim()).filter(Boolean);
    const idx = current.findIndex(c => c.toLowerCase() === colName.toLowerCase());
    if (idx > -1) { current.splice(idx, 1); } else { current.push(colName); }
    inp.value = current.join(', ');
    syncColorChipsUI();
    playPosBeep(900, 0.04);
  }

  function applyPresetSet() {
    document.getElementById('sColor').value = 'Red, Rani Pink, Yellow, Green, Maroon, Royal Blue';
    syncColorChipsUI();
    playPosBeep(960, 0.06);
  }

  function clearColorChips() {
    document.getElementById('sColor').value = '';
    syncColorChipsUI();
  }

  function syncColorChipsUI() {
    const val = document.getElementById('sColor')?.value || '';
    const activeList = val.split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
    document.querySelectorAll('#colorPaletteGrid .color-chip[data-col], #extendedPaletteGrid .color-chip[data-col]').forEach(chip => {
      const col = (chip.getAttribute('data-col') || '').toLowerCase();
      chip.classList.toggle('selected', activeList.includes(col));
    });
  }
  // [ANCHOR:COLOR_JS_END]

  // [ANCHOR:NAKAD_SAFE_JS_START]
  function togglePaidInputLock(chk) {
    const paidInp = document.getElementById('paidInput');
    if (!paidInp) return;
    if (chk.checked) {
      paidInp.removeAttribute('readonly');
      paidInp.style.background = '#ffffff';
      paidInp.style.borderColor = 'var(--maroon)';
      paidInp.focus();
      playPosBeep(920, 0.04);
    } else {
      paidInp.setAttribute('readonly', 'true');
      paidInp.style.background = '#f1f5f9';
      paidInp.style.borderColor = '#cbd5e1';
    }
    syncNakadDueBanner();
  }

  function syncNakadDueBanner() {
    const total = parseFloat(document.getElementById('billTotalMrp')?.value) || 0;
    const paidEl = document.getElementById('paidInput');
    const dueEl = document.getElementById('dueInput');
    const banner = document.getElementById('baakiUdhaarBanner');
    const chk = document.getElementById('unlockCashChk');
    if (!paidEl || !dueEl || !banner) return;

    const paidRaw = paidEl.value.trim();
    const paidVal = parseFloat(paidRaw) || 0;

    // When bill completes or resets to 0, hide Baaki Udhaar and re-lock Mila Cash
    if (total <= 0) {
      banner.style.display = 'none';
      dueEl.value = 0;
      if (chk && chk.checked && paidRaw === '') {
        chk.checked = false;
        paidEl.setAttribute('readonly', 'true');
        paidEl.style.background = '#f1f5f9';
      }
      return;
    }

    // Show Baaki Udhaar ONLY when user entered cash less than total bill
    if (paidRaw !== '' && paidVal < total) {
      const due = Math.max(0, total - paidVal);
      dueEl.value = due;
      banner.style.display = 'flex';
    } else {
      dueEl.value = 0;
      banner.style.display = 'none';
    }
  }

  // Hook into bill changes so Due banner auto-hides the moment a bill is generated
  setInterval(syncNakadDueBanner, 300);

  // Non-destructive Auto-Suggestions for Stock Code, Customer Name, Gaon, Mobile
  function refreshBillingDatalists() {
    try {
      const billingSec = document.getElementById('billing');
      if (!billingSec) return;

      const ensureDatalist = (id) => {
        let dl = document.getElementById(id);
        if (!dl) {
          dl = document.createElement('datalist');
          dl.id = id;
          document.body.appendChild(dl);
        }
        return dl;
      };

      const dlCode = ensureDatalist('autoStockCodeList');
      const dlName = ensureDatalist('autoCustNameList');
      const dlCity = ensureDatalist('autoCustCityList');
      const dlPhone = ensureDatalist('autoCustPhoneList');

      if (typeof inventory !== 'undefined' && Array.isArray(inventory)) {
        dlCode.innerHTML = inventory
          .filter(i => (parseInt(i.qty) || 0) > 0)
          .map(i => `<option value="${i.code}">${i.cat || 'Saree'} • ${i.color || ''} • ₹${i.mrp}</option>`)
          .join('');
      }

      const names = new Set(), cities = new Set(), phones = new Set();
      if (typeof khataList !== 'undefined' && Array.isArray(khataList)) {
        khataList.forEach(k => {
          if (k.name) names.add(k.name.trim());
          if (k.city || k.gaon) cities.add((k.city || k.gaon).trim());
          if (k.phone || k.mobile) phones.add((k.phone || k.mobile).trim());
        });
      }
      if (typeof salesHistory !== 'undefined' && Array.isArray(salesHistory)) {
        salesHistory.forEach(s => {
          if (s.custName || s.customer) names.add((s.custName || s.customer).trim());
          if (s.custCity || s.gaon) cities.add((s.custCity || s.gaon).trim());
          if (s.custPhone || s.mobile) phones.add((s.custPhone || s.mobile).trim());
        });
      }

      dlName.innerHTML = Array.from(names).filter(Boolean).map(v => `<option value="${v}">`).join('');
      dlCity.innerHTML = Array.from(cities).filter(Boolean).map(v => `<option value="${v}">`).join('');
      dlPhone.innerHTML = Array.from(phones).filter(Boolean).map(v => `<option value="${v}">`).join('');

      billingSec.querySelectorAll('input').forEach(inp => {
        if (inp.getAttribute('list')) return; // Keep existing datalist if already wired
        const ph = (inp.placeholder || '').toLowerCase();
        if (ph.includes('s+450') || ph.includes('code')) inp.setAttribute('list', 'autoStockCodeList');
        else if (ph.includes('sunita')) inp.setAttribute('list', 'autoCustNameList');
        else if (ph.includes('niwari')) inp.setAttribute('list', 'autoCustCityList');
        else if (ph.includes('9876')) inp.setAttribute('list', 'autoCustPhoneList');
      });
    } catch (e) {}
  }

  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(refreshBillingDatalists, 400);
  });
  // [ANCHOR:NAKAD_SAFE_JS_END]


  // [ANCHOR:CUSTOM_SELECT_JS_START]
  let activeCustomSelectCallback = null;

  function openCustomSelect(title, options, currentVal, callback) {
    const modal = document.getElementById('customSelectModal');
    const titleEl = document.getElementById('customSelectTitle');
    const listEl = document.getElementById('customSelectOptionsList');
    if (!modal || !listEl) return;

    titleEl.innerText = title;
    activeCustomSelectCallback = callback;

    listEl.innerHTML = options.map(opt => `
      <div class="custom-select-option ${opt.value === currentVal ? 'selected' : ''}" onclick="selectCustomOption('${opt.value}')">
        <span>${opt.text}</span>
        ${opt.value === currentVal ? '<span style="color:var(--maroon); font-weight:900;">✓</span>' : ''}
      </div>
    `).join('');

    modal.style.display = 'flex';
  }

  function selectCustomOption(val) {
    if (activeCustomSelectCallback) activeCustomSelectCallback(val);
    closeCustomSelect();
  }

  function closeCustomSelect() {
    const modal = document.getElementById('customSelectModal');
    if (modal) modal.style.display = 'none';
    activeCustomSelectCallback = null;
  }

  // Intercept native selects in Printer Hub to use clean bottom sheet
  document.addEventListener('DOMContentLoaded', () => {
    ['printerBrandProfile', 'printerConnMode', 'printerPaperSize', 'printerRenderMode', 'printerFeedLines', 'fCat', 'fStatus', 'payMode', 'udhaarPayMode', 'editCat', 'sCat'].forEach(id => {
      const sel = document.getElementById(id);
      if (sel && !sel.dataset.intercepted) {
        sel.dataset.intercepted = '1';
        sel.addEventListener('mousedown', (e) => {
          e.preventDefault();
          const opts = Array.from(sel.options).map(o => ({ value: o.value, text: o.text }));
          const label = sel.previousElementSibling ? sel.previousElementSibling.innerText : 'Chunein';
          openCustomSelect(label, opts, sel.value, (val) => {
            sel.value = val;
            sel.dispatchEvent(new Event('change'));
          });
        });
        sel.addEventListener('click', (e) => { e.preventDefault(); });
      }
    });
  });
  // [ANCHOR:CUSTOM_SELECT_JS_END]


  window.switchTab = switchTab;
  function switchTab(id, el) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
    el.classList.add('active');
    document.getElementById(id).classList.add('active');
    renderStock(); renderStats(); renderCustomerSection();
    if (window.emitPosEvent) window.emitPosEvent('tab:switched', { id, el });
  }

  let scanTorchState = false;
  let scanZoomLevel = 1;
  let scanLocked = false;

  function startScanner(mode) {
    const modal = document.getElementById('scannerModal');
    modal.style.display = 'block';
    scanTorchState = false;
    scanZoomLevel = 1;
    scanLocked = false;
    const tBtn = document.getElementById('scanTorchBtn');
    const zBtn = document.getElementById('scanZoomBtn');
    if (tBtn) tBtn.innerText = '🔦 Torch: OFF';
    if (zBtn) zBtn.innerText = '🔍 Zoom: 1x';

    if (html5QrCode) {
      try { html5QrCode.clear(); } catch (e) {}
    }

    // Lock strictly to CODE_128 (your saree/bill tags) + QR_CODE + EAN_13 (cosmetics) + Hardware BarDetector
    const formats = (typeof Html5QrcodeSupportedFormats !== 'undefined')
      ? [
          Html5QrcodeSupportedFormats.CODE_128,
          Html5QrcodeSupportedFormats.QR_CODE,
          Html5QrcodeSupportedFormats.EAN_13,
          Html5QrcodeSupportedFormats.CODE_39
        ]
      : undefined;

    html5QrCode = new Html5Qrcode("reader", {
      formatsToSupport: formats,
      experimentalFeatures: { useBarCodeDetectorIfSupported: true },
      verbose: false
    });

    const scanConfig = {
      fps: 30, // 3x faster frame sampling (every 33ms)
      qrbox: (viewW, viewH) => ({
        width: Math.floor(viewW * 0.86),
        height: Math.floor(Math.min(viewH * 0.42, 135))
      }),
      aspectRatio: 1.333,
      disableFlip: true, // Saves 50% CPU per frame
      videoConstraints: {
        facingMode: { ideal: "environment" },
        width: { ideal: 1280 },
        height: { ideal: 720 },
        advanced: [{ focusMode: "continuous" }]
      }
    };

    html5QrCode.start(
      { facingMode: "environment" },
      scanConfig,
      (decodedText) => {
        if (scanLocked) return;
        scanLocked = true;
        playPosBeep(1150, 0.06);
        if (navigator.vibrate) navigator.vibrate(40);
        stopScanner();
        if (mode === 'BILL') {
          document.getElementById('scanInput').value = cleanCode(decodedText);
          addItemToBill();
        } else if (mode === 'DECODE') {
          document.getElementById('decodeInput').value = decodedText.toUpperCase();
          decodeAcc(decodedText, true);
        }
      },
      () => {}
    ).then(() => {
      // Auto-apply slight 1.4x zoom if supported so phone focuses faster on small barcode stickers
      try {
        const caps = html5QrCode.getRunningTrackCameraCapabilities();
        if (caps && caps.zoomFeature && caps.zoomFeature().isSupported()) {
          const z = caps.zoomFeature();
          const defaultZoom = Math.min(z.max(), Math.max(z.min(), 1.4));
          z.apply(defaultZoom);
        }
      } catch (e) {}
    }).catch(() => {
      stopScanner();
      showInlineMsg('billMsg', '📷 Camera permission allow karein.', 'error');
    });
  }

  function toggleScannerTorch() {
    if (!html5QrCode) return;
    try {
      const caps = html5QrCode.getRunningTrackCameraCapabilities();
      if (caps && caps.torchFeature && caps.torchFeature().isSupported()) {
        scanTorchState = !scanTorchState;
        caps.torchFeature().apply(scanTorchState);
        document.getElementById('scanTorchBtn').innerText = scanTorchState ? '🔦 Torch: ON' : '🔦 Torch: OFF';
      } else {
        alert('ℹ️ Is phone camera par Torch support nahi hai.');
      }
    } catch (e) {}
  }

  function toggleScannerZoom() {
    if (!html5QrCode) return;
    try {
      const caps = html5QrCode.getRunningTrackCameraCapabilities();
      if (caps && caps.zoomFeature && caps.zoomFeature().isSupported()) {
        const z = caps.zoomFeature();
        scanZoomLevel = scanZoomLevel === 1 ? Math.min(z.max(), 2.2) : 1;
        z.apply(scanZoomLevel);
        document.getElementById('scanZoomBtn').innerText = scanZoomLevel > 1 ? '🔍 Zoom: 2x' : '🔍 Zoom: 1x';
      } else {
        alert('ℹ️ Is phone par camera zoom support nahi hai.');
      }
    } catch (e) {}
  }

  function stopScanner() {
    const modal = document.getElementById('scannerModal');
    if (html5QrCode) {
      const instance = html5QrCode;
      html5QrCode = null;
      instance.stop().then(() => {
        instance.clear();
        modal.style.display = 'none';
      }).catch(() => {
        modal.style.display = 'none';
      });
    } else {
      modal.style.display = 'none';
    }
  }

  // BONUS: Instant Hardware USB / Bluetooth Laser Barcode Gun Listener (0.001s Speed)
  (function() {
    let gunBuf = '';
    let lastKeyTime = 0;
    document.addEventListener('keydown', (e) => {
      const activeTag = document.activeElement ? document.activeElement.tagName : '';
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;
      const now = performance.now();
      if (now - lastKeyTime > 65) gunBuf = '';
      lastKeyTime = now;
      if (e.key === 'Enter' && gunBuf.length >= 3) {
        e.preventDefault();
        const code = cleanCode(gunBuf);
        gunBuf = '';
        playPosBeep(1200, 0.05);
        const activeSec = document.querySelector('.section.active')?.id;
        if (activeSec === 'stats') {
          document.getElementById('decodeInput').value = code;
          decodeAcc(code, true);
        } else {
          document.getElementById('scanInput').value = code;
          addItemToBill();
        }
      } else if (e.key.length === 1) {
        gunBuf += e.key;
      }
    });
  })();

  function openBulkStockModal() {
    const tbody = document.getElementById('bulkStockRows');
    tbody.innerHTML = '';
    addMoreBulkRows(5);
    document.getElementById('bulkStockModal').style.display = 'flex';
  }

  function closeBulkStockModal() {
    document.getElementById('bulkStockModal').style.display = 'none';
  }

  function addMoreBulkRows(count = 3) {
    const tbody = document.getElementById('bulkStockRows');
    for (let i = 0; i < count; i++) {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><input type="text" class="b-code" placeholder="SC201" oninput="this.value=cleanCode(this.value)"></td>
        <td>
          <select class="b-cat">
            <option value="Daily Saree">Daily</option>
            <option value="Fancy Saree">Fancy</option>
            <option value="Petticoat">Petticoat</option>
            <option value="Blouse/Fall">Blouse/Fall</option>
            <option value="Cosmetic">Cosmetic</option>
          </select>
        </td>
        <td><input type="text" class="b-col" placeholder="Red"></td>
        <td><input type="number" class="b-qty" value="1"></td>
        <td><input type="number" class="b-cost" placeholder="200"></td>
        <td><input type="number" class="b-mrp" placeholder="350"></td>
      `;
      tbody.appendChild(tr);
    }
  }

  function saveBulkStockRows() {
    const rows = Array.from(document.querySelectorAll('#bulkStockRows tr'));
    let addedCount = 0;
    rows.forEach(tr => {
      const baseCode = cleanCode(tr.querySelector('.b-code').value);
      const cat = tr.querySelector('.b-cat').value;
      const color = tr.querySelector('.b-col').value.trim() || 'Standard';
      const qty = parseInt(tr.querySelector('.b-qty').value, 10);
      const cost = parseFloat(tr.querySelector('.b-cost').value) || 0;
      const mrp = parseFloat(tr.querySelector('.b-mrp').value) || 0;

      if (!baseCode || !Number.isInteger(qty) || qty <= 0 || !mrp) return;
      const upperCol = color.toUpperCase();
      const suffix = color !== 'Standard' ? (colorCodeMap[upperCol] || cleanCode(upperCol).slice(0, 2)) : '';
      const finalCode = (suffix && !baseCode.endsWith(suffix)) ? `${baseCode}${suffix}` : baseCode;

      const existing = inventory.find(i => i.code === finalCode);
      if (existing) {
        existing.qty += qty;
        if (cost > 0) existing.cost = cost;
        existing.mrp = mrp;
      } else {
        inventory.push({ code: finalCode, cat, color, qty, cost: cost || Math.round(mrp * 0.65), mrp });
      }
      addedCount++;
    });

    if (addedCount === 0) {
      alert('⚠️ Kam se kam 1 row mein Code, Qty (>0) aur MRP zaroor bharein!');
      return;
    }
    playPosBeep(950, 0.09);
    syncToCloud();
    closeBulkStockModal();
    renderStock();
    showInlineMsg('stockMsg', `✅ Excel Bulk Entry se ${addedCount} items stock mein jud gaye!`, 'success');
  }

  // =====================================================================
  // SAREE MARKET FABRIC QUALITIES, AUTO-ASCENDING CODE & GROUPED STOCK
  // =====================================================================
  const SAREE_FABRIC_GROUPS = [
    {
      group: '🥻 Daily & Printed Synthetic (सूरत डेली वियर)',
      items: [
        'Weightless', 'Georgette', 'Chiffon', 'Dani Georgette',
        '60 Gram', 'Moss Chiffon', 'Crepe', 'Marble Chiffon',
        'Renie / Lycra', 'Poonam / Brasso', 'Turky / Malai'
      ]
    },
    {
      group: '✨ Silk & Traditional (सिल्क एवं बनारसी)',
      items: [
        'Banarasi Silk', 'Kanjivaram Silk', 'Dola Silk',
        'Vichitra Silk', 'Sana Silk', 'Art Silk', 'Lichi Silk',
        'Paithani Silk', 'Chanderi Silk', 'Maheshwari Silk',
        'Tussar Silk', 'Raw / Dupion Silk', 'Muga / Kota Silk'
      ]
    },
    {
      group: '💎 Fancy, Party & Bridal (फैंसी / पार्टी वियर)',
      items: [
        'Organza', 'Jimmy Choo / Space Silk', 'Tissue Silk',
        'Net / Bridal', 'Shimmer / Glitter', 'Satin / Japan Satin',
        'Velvet / Patch', 'Sequence / Mirror Work', 'Heavy Embroidery'
      ]
    },
    {
      group: '🌿 Cotton & Summer (सूती एवं गर्मी विशेष)',
      items: [
        'Pure Cotton', 'Malmal / Mulmul Cotton', 'Kota Doria',
        'Linen Cotton', 'Khadi Cotton', 'Tant / Bengal Cotton',
        'Slub / Mercerised Cotton', 'Cotton Silk'
      ]
    },
    {
      group: '🧵 Petticoat, Blouse & Fall (पेटीकोट / ब्लाउज कपड़ा)',
      items: [
        'Poplin Cotton', 'Vimal / Lizzy Bizzy', 'Satin Petticoat',
        'Rubia / 2x2 Blouse', 'Brocade / Velvet Blouse', 'Cotton Fall'
      ]
    }
  ];
  window.SAREE_FABRIC_GROUPS = SAREE_FABRIC_GROUPS;

  const CATEGORY_CODE_CONFIG = {
    'Daily Saree': { prefix: 'SC', start: 100 },
    'Fancy Saree': { prefix: 'FS', start: 100 },
    'Petticoat':   { prefix: 'PT', start: 0 },
    'Blouse/Fall': { prefix: 'BF', start: 0 },
    'Cosmetic':    { prefix: 'CS', start: 0 }
  };
  window.CATEGORY_CODE_CONFIG = CATEGORY_CODE_CONFIG;

  const KNOWN_COLOR_SUFFIXES = (() => {
    const set = new Set([
      'R','BR','M','WN','RP','MG','GJ','BP','OP','PC','O','RS','Y','HL',
      'MS','GD','CR','CK','PS','PT','MH','G','BG','RM','FZ','SB','RB',
      'NB','LV','PR','BN','CF','SL','GY','BK','W','ML','P','BL'
    ]);
    if (typeof SAREE_COLOR_DICT !== 'undefined') {
      SAREE_COLOR_DICT.forEach(c => { if (c && c.code) set.add(c.code); });
    }
    if (typeof colorCodeMap === 'object' && colorCodeMap) {
      Object.values(colorCodeMap).forEach(v => { if (v) set.add(v); });
    }
    return Array.from(set).sort((a, b) => b.length - a.length);
  })();

  function getItemDesignBaseCode(item) {
    if (!item) return '';
    if (item.baseCode) return cleanCode(item.baseCode);
    const raw = cleanCode(item.code || '');
    const m = raw.match(/^([A-Z]+\d+)([A-Z]{1,3})$/);
    if (m) {
      const baseCandidate = m[1];
      const sufCandidate = m[2];
      if (KNOWN_COLOR_SUFFIXES.includes(sufCandidate)) {
        return baseCandidate;
      }
      if (item.color && item.color !== 'Standard') {
        const up = String(item.color).toUpperCase();
        const colSuf = (typeof colorCodeMap === 'object' && colorCodeMap[up]) ||
                       cleanCode(up).slice(0, 2);
        if (sufCandidate === colSuf) return baseCandidate;
      }
    }
    return raw;
  }
  window.getItemDesignBaseCode = getItemDesignBaseCode;

  function getNextCategoryBaseCode(catName) {
    const cat = catName || (document.getElementById('sCat')?.value) || 'Daily Saree';
    const cfg = CATEGORY_CODE_CONFIG[cat] || { prefix: 'SC', start: 100 };
    const pref = cfg.prefix;
    let maxNum = cfg.start;
    let padLen = cfg.start >= 100 ? 3 : 2;

    const list = (typeof getLiveInventory === 'function')
      ? getLiveInventory() : (Array.isArray(inventory) ? inventory : []);

    list.forEach(it => {
      if (!it || !it.code) return;
      const bCode = getItemDesignBaseCode(it);
      const re = new RegExp('^' + pref + '(\d+)$');
      const m = bCode.match(re);
      if (m) {
        const n = parseInt(m[1], 10);
        if (n > maxNum) maxNum = n;
        if (m[1].length > padLen) padLen = m[1].length;
      } else if (cat === 'Daily Saree' || cat === 'Fancy Saree') {
        const mSc = bCode.match(/^SC(\d+)$/);
        if (mSc && pref === 'SC') {
          const n = parseInt(mSc[1], 10);
          if (n > maxNum) maxNum = n;
        }
      }
    });

    const nextNum = maxNum + 1;
    return pref + String(nextNum).padStart(padLen, '0');
  }
  window.getNextCategoryBaseCode = getNextCategoryBaseCode;

  function autoAssignCategoryCode(forceOverwrite) {
    const sCodeEl = document.getElementById('sCode');
    const sCatEl = document.getElementById('sCat');
    if (!sCodeEl || !sCatEl) return;
    const curVal = cleanCode(sCodeEl.value || '');
    const isAutoOrEmpty = !curVal || sCodeEl.dataset.autoAssigned === '1' ||
      /^(SC|FS|PT|BF|CS)\d+$/.test(curVal);
    if (forceOverwrite || isAutoOrEmpty) {
      const nextCode = getNextCategoryBaseCode(sCatEl.value);
      sCodeEl.value = nextCode;
      sCodeEl.dataset.autoAssigned = '1';
    }
  }
  window.autoAssignCategoryCode = autoAssignCategoryCode;

  function injectFabricAndStockEnhancementsDOM() {
    // 1. Add ⚡ Auto next code button beside #sCode & hook #sCat onchange
    const sCodeEl = document.getElementById('sCode');
    const sCatEl = document.getElementById('sCat');
    if (sCodeEl && !document.getElementById('btnAutoNextCode')) {
      const lbl = sCodeEl.previousElementSibling;
      if (lbl && lbl.tagName === 'LABEL') {
        lbl.style.display = 'flex';
        lbl.style.justifyContent = 'space-between';
        lbl.style.alignItems = 'center';
        lbl.innerHTML = `<span>Base Design Code</span>` +
          `<span id="btnAutoNextCode" onclick="autoAssignCategoryCode(true);playPosBeep(950,0.05);" ` +
          `style="color:var(--maroon);font-weight:900;font-size:10.5px;cursor:pointer;background:#fef3c7;padding:1px 6px;border-radius:4px;border:1px solid #f59e0b;">⚡ Auto Next</span>`;
      }
      sCodeEl.addEventListener('input', () => {
        sCodeEl.dataset.autoAssigned = '0';
      });
    }
    if (sCatEl && !sCatEl._autoCodeHooked) {
      sCatEl._autoCodeHooked = true;
      sCatEl.addEventListener('change', () => {
        autoAssignCategoryCode(true);
      });
    }
    if (sCodeEl && !sCodeEl.value) {
      autoAssignCategoryCode(true);
    }

    // 2. Inject Fabric Quality input + Collapsible All-Market Saree Fabric Drawer in #stock form
    const sCatRow = sCatEl ? sCatEl.closest('.row') : null;
    if (sCatRow && !document.getElementById('sFabricWrap')) {
      const fabWrap = document.createElement('div');
      fabWrap.id = 'sFabricWrap';
      fabWrap.className = 'sh-fabric-box';
      const quickFabrics = [
        'Weightless', 'Georgette', 'Chiffon', 'Banarasi Silk',
        'Dola Silk', 'Organza', 'Pure Cotton', 'Vichitra Silk',
        'Kanjivaram Silk', 'Jimmy Choo / Space Silk'
      ];
      fabWrap.innerHTML = `
        <div class="row" style="align-items:flex-end; margin-top:4px;">
          <div style="flex:1.7;">
            <label style="display:flex;justify-content:space-between;align-items:center;">
              <span>🧶 Fabric / कपड़ा क्वालिटी (Optional)</span>
              <span onclick="clearStockFabric()" style="font-size:10px;color:#dc2626;cursor:pointer;font-weight:800;">✕ Clear</span>
            </label>
            <input type="text" id="sFabric" placeholder="Ex: Weightless, Banarasi Silk, Organza..." style="margin-top:2px;">
          </div>
          <div style="flex:1.1;">
            <button type="button" class="gold small" style="width:100%;margin:0;height:35px;font-size:11px;font-weight:900;" onclick="toggleSareeFabricDrawer('sFabricDrawer')">
              🧶 All Fabrics ▾
            </button>
          </div>
        </div>
        <div class="chip-wrap" id="sQuickFabricChips" style="margin-top:5px;">
          ${quickFabrics.map(f => `<span class="sh-fabric-chip" data-fab="${f}" onclick="pickSareeFabric('${f}','sFabric','sFabricDrawer')">🧶 ${f}</span>`).join('')}
        </div>
        <div id="sFabricDrawer" class="multi-drawer" style="margin-top:6px;">
          <div class="multi-drawer-head">
            <span>🧶 Saree Market All Fabric Qualities (Tap to Select):</span>
            <span class="clear-link" onclick="toggleSareeFabricDrawer('sFabricDrawer')">✕ Close</span>
          </div>
          <div id="sFabricGroupsContainer"></div>
        </div>
      `;
      sCatRow.parentElement.insertBefore(fabWrap, sCatRow.nextSibling);
      renderFabricGroupsInside('sFabricGroupsContainer', 'sFabric', 'sFabricDrawer');
    }

    // 3. Inject Fabric Quality input + Collapsible Drawer inside #editStockModal
    const editCatEl = document.getElementById('editCat');
    const editCatRow = editCatEl ? editCatEl.closest('.row') : null;
    if (editCatRow && !document.getElementById('editFabricWrap')) {
      const eWrap = document.createElement('div');
      eWrap.id = 'editFabricWrap';
      eWrap.style.marginTop = '6px';
      eWrap.innerHTML = `
        <div class="row" style="align-items:flex-end;">
          <div style="flex:1.8;">
            <label>🧶 Fabric Quality (कपड़ा क्वालिटी)</label>
            <input type="text" id="editFabric" placeholder="Ex: Georgette, Banarasi Silk, Organza">
          </div>
          <div style="flex:1;">
            <button type="button" class="gold small" style="width:100%;margin:0;height:35px;font-size:11px;" onclick="toggleSareeFabricDrawer('editFabricDrawer')">
              🧶 Fabrics ▾
            </button>
          </div>
        </div>
        <div id="editFabricDrawer" class="edit-drawer" style="margin-top:5px;">
          <div id="editFabricGroupsContainer" style="max-height:165px;overflow-y:auto;"></div>
        </div>
      `;
      editCatRow.parentElement.insertBefore(eWrap, editCatRow.nextSibling);
      renderFabricGroupsInside('editFabricGroupsContainer', 'editFabric', 'editFabricDrawer');
    }

    // 4. Inject Fabric Filter dropdown (#fFabric) inside #stock .filter-box
    const filterBox = document.querySelector('#stock .filter-box');
    if (filterBox && !document.getElementById('fFabric')) {
      const fCatEl = document.getElementById('fCat');
      const firstRow = fCatEl ? fCatEl.closest('.row') : null;
      if (firstRow) {
        const fabCol = document.createElement('div');
        fabCol.style.flex = '1';
        fabCol.innerHTML = `
          <select id="fFabric" onchange="renderStock()" style="margin-top:0; padding:7px; font-size:12px;">
            <option value="ALL">🧶 All Fabrics</option>
          </select>
        `;
        firstRow.appendChild(fabCol);
      }
    }
    refreshFabricFilterDropdown();

    // 5. Inject Design Colour Variants Modal (#designVariantsModal)
    if (!document.getElementById('designVariantsModal')) {
      const mod = document.createElement('div');
      mod.id = 'designVariantsModal';
      mod.className = 'sh-variants-modal';
      mod.style.display = 'none';
      mod.innerHTML = `
        <div class="dialog-box sh-variants-dialog">
          <div class="sh-var-head">
            <div>
              <div id="dvmTitle" class="sh-var-title">📦 SC101 — All Colours</div>
              <div id="dvmSub" class="sh-var-sub">Daily Saree • Weightless</div>
            </div>
            <button type="button" class="small dark" style="margin:0;padding:4px 9px;" onclick="closeDesignVariantsModal()">✕ Band</button>
          </div>
          <div id="dvmSummaryStrip" class="sh-var-summary"></div>
          <div id="dvmAddColorBar" class="sh-var-add-bar"></div>
          <div class="sh-var-table-wrap">
            <table class="sh-var-table">
              <thead>
                <tr>
                  <th style="width:42%;">Colour & SKU</th>
                  <th style="width:20%;text-align:right;">MRP / Cost</th>
                  <th style="width:14%;text-align:center;">Qty</th>
                  <th style="width:24%;text-align:right;">Action</th>
                </tr>
              </thead>
              <tbody id="dvmTableBody"></tbody>
            </table>
          </div>
          <div class="row" style="margin-top:10px;gap:6px;">
            <div style="flex:1.2;">
              <button type="button" class="gold small" id="dvmPrintAllTagsBtn" style="width:100%;margin:0;padding:8px;">🖨️ Print All Colour Tags</button>
            </div>
            <div style="flex:1;">
              <button type="button" class="dark small" style="width:100%;margin:0;padding:8px;" onclick="closeDesignVariantsModal()">✅ Done</button>
            </div>
          </div>
        </div>
      `;
      document.body.appendChild(mod);
    }
  }
  window.injectFabricAndStockEnhancementsDOM = injectFabricAndStockEnhancementsDOM;

  function renderFabricGroupsInside(containerId, targetInputId, drawerId) {
    const box = document.getElementById(containerId);
    if (!box) return;
    box.innerHTML = SAREE_FABRIC_GROUPS.map((g, idx) => `
      <details class="sh-fab-details" ${idx === 0 ? 'open' : ''}>
        <summary class="sh-fab-summary">${g.group} <small>(${g.items.length})</small></summary>
        <div class="chip-wrap" style="padding:5px 2px 6px 2px;">
          ${g.items.map(f => `<span class="sh-fabric-chip" data-fab="${f}" onclick="pickSareeFabric('${f}','${targetInputId}','${drawerId}')">${f}</span>`).join('')}
        </div>
      </details>
    `).join('');
  }

  function toggleSareeFabricDrawer(drawerId) {
    const dr = document.getElementById(drawerId || 'sFabricDrawer');
    if (dr) dr.classList.toggle('open');
  }
  window.toggleSareeFabricDrawer = toggleSareeFabricDrawer;

  function pickSareeFabric(fabName, inputId, drawerId) {
    const inp = document.getElementById(inputId || 'sFabric');
    if (inp) inp.value = fabName;
    if (inputId === 'sFabric' || !inputId) {
      document.querySelectorAll('#sFabricWrap .sh-fabric-chip').forEach(c => {
        c.classList.toggle('active', c.getAttribute('data-fab') === fabName);
      });
    }
    const dr = document.getElementById(drawerId || 'sFabricDrawer');
    if (dr && drawerId === 'editFabricDrawer') dr.classList.remove('open');
    if (typeof playPosBeep === 'function') playPosBeep(920, 0.04);
  }
  window.pickSareeFabric = pickSareeFabric;

  function clearStockFabric() {
    const inp = document.getElementById('sFabric');
    if (inp) inp.value = '';
    document.querySelectorAll('#sFabricWrap .sh-fabric-chip').forEach(c => c.classList.remove('active'));
  }
  window.clearStockFabric = clearStockFabric;

  function refreshFabricFilterDropdown() {
    const sel = document.getElementById('fFabric');
    if (!sel) return;
    const cur = sel.value || 'ALL';
    const fabs = new Set();
    if (Array.isArray(inventory)) {
      inventory.forEach(i => {
        if (i && i.fabric) fabs.add(String(i.fabric).trim());
      });
    }
    SAREE_FABRIC_GROUPS.forEach(g => g.items.slice(0, 4).forEach(f => fabs.add(f)));
    const sorted = Array.from(fabs).filter(Boolean).sort();
    sel.innerHTML = `<option value="ALL">🧶 All Fabrics</option>` +
      sorted.map(f => `<option value="${f}">🧶 ${f}</option>`).join('');
    if (cur === 'ALL' || sorted.includes(cur)) sel.value = cur;
  }
  window.refreshFabricFilterDropdown = refreshFabricFilterDropdown;

  function saveStockItem() {
    if (!ownerUnlocked &&
        typeof window.requireOwnerPermission === 'function') {
      window.requireOwnerPermission(
        'Add / Update Stock Item', () => saveStockItem()
      );
      return;
    }
    injectFabricAndStockEnhancementsDOM();
    const sCodeEl = document.getElementById('sCode');
    const cat = document.getElementById('sCat').value;
    let baseCode = cleanCode(sCodeEl.value);
    if (!baseCode) {
      baseCode = getNextCategoryBaseCode(cat);
      sCodeEl.value = baseCode;
    }
    const fabric = (document.getElementById('sFabric')?.value || '').trim();
    const colorRaw = document.getElementById('sColor').value.trim();
    const qty = parseInt(document.getElementById('sQty').value, 10);
    const cost = parseFloat(document.getElementById('sCost').value) || 0;
    const mrp = parseFloat(document.getElementById('sMrp').value) || 0;

    if (!baseCode || !Number.isInteger(qty) || qty <= 0 || cost <= 0 || !mrp) {
      showInlineMsg('stockMsg', '⚠️ Kripya sahi Base Code, Qty (>0), Cost aur MRP bharein!', 'error');
      return;
    }

    const colors = colorRaw ? colorRaw.split(',').map(c => c.trim()).filter(Boolean) : ['Standard'];
    let addedCodes = [];

    colors.forEach(color => {
      let finalCode = baseCode;
      if (colorRaw) {
        const upperCol = color.toUpperCase();
        const suffix = colorCodeMap[upperCol] || cleanCode(upperCol).slice(0, 2);
        if (!baseCode.endsWith(suffix)) {
          finalCode = `${baseCode}${suffix}`;
        }
      }

      const existing = inventory.find(i => i.code === finalCode);
      if (existing) {
        existing.qty += qty;
        existing.cost = cost;
        existing.mrp = mrp;
        existing.cat = cat || existing.cat;
        existing.baseCode = baseCode;
        existing.color = color || existing.color;
        if (fabric) existing.fabric = fabric;
      } else {
        inventory.push({
          code: finalCode,
          baseCode: baseCode,
          cat,
          fabric: fabric || '',
          color,
          qty,
          cost,
          mrp
        });
      }
      addedCodes.push(`${finalCode} (${color})`);
    });

    if (window.emitPosEvent) window.emitPosEvent('stock:itemSaved', { baseCode, colorRaw, fabric });
    playPosBeep(880, 0.07);
    syncToCloud();
    renderStock();
    document.getElementById('sColor').value = '';
    if (typeof syncColorChipsUI === 'function') syncColorChipsUI();
    autoAssignCategoryCode(true);
    const fabTxt = fabric ? ` [${fabric}]` : '';
    showInlineMsg('stockMsg', `✅ Design ${baseCode}${fabTxt} jud gaya (${colors.length} Colour): ` + addedCodes.join(', '), 'success');
  }

  function renderEditPaletteGrid() {
    const grid = document.getElementById('editPaletteGrid');
    if (!grid || grid.dataset.built) return;
    grid.dataset.built = '1';
    let html = '';
    if (typeof SAREE_COLOR_DICT !== 'undefined') {
      SAREE_COLOR_DICT.forEach(c => {
        html += `<span class="color-chip" style="font-size:10px; padding:4px 6px;" onclick="selectEditColor('${c.name}')"><i class="swatch-dot" style="width:10px;height:10px;background:${c.hex};"></i>${c.name}</span>`;
      });
    }
    grid.innerHTML = html;
  }

  function toggleEditColorDrawer() {
    renderEditPaletteGrid();
    const drawer = document.getElementById('editColorDrawer');
    if (drawer) drawer.classList.toggle('open');
  }

  function selectEditColor(colName) {
    document.getElementById('editColor').value = colName;
    const drawer = document.getElementById('editColorDrawer');
    if (drawer) drawer.classList.remove('open');
    playPosBeep(920, 0.05);
  }

  function openEditStockModal(code) {
    if (!ownerUnlocked &&
        typeof window.requireOwnerPermission === 'function') {
      window.requireOwnerPermission(
        'Edit Stock Item (' + code + ')',
        () => openEditStockModal(code)
      );
      return;
    }
    injectFabricAndStockEnhancementsDOM();
    const item = inventory.find(i => i.code === code);
    if (!item) return;
    document.getElementById('editOrigCode').value = item.code;
    document.getElementById('editCode').value = item.code;
    document.getElementById('editCat').value = item.cat || 'Daily Saree';
    const ef = document.getElementById('editFabric');
    if (ef) ef.value = item.fabric || '';
    document.getElementById('editColor').value = item.color || 'Standard';
    document.getElementById('editQty').value = item.qty;
    document.getElementById('editCost').value = item.cost;
    document.getElementById('editMrp').value = item.mrp;
    const drawer = document.getElementById('editColorDrawer');
    if (drawer) drawer.classList.remove('open');
    const fDrawer = document.getElementById('editFabricDrawer');
    if (fDrawer) fDrawer.classList.remove('open');
    document.getElementById('editStockModal').style.display = 'flex';
    if (window.emitPosEvent) window.emitPosEvent('stock:editModalOpened', { code, item });
  }

  function closeEditStockModal() {
    document.getElementById('editStockModal').style.display = 'none';
  }

  function saveEditedStock() {
    if (!ownerUnlocked &&
        typeof window.requireOwnerPermission === 'function') {
      window.requireOwnerPermission(
        'Save Stock Changes', () => saveEditedStock()
      );
      return;
    }
    const origCode = document.getElementById('editOrigCode').value;
    const newCode = cleanCode(document.getElementById('editCode').value);
    const cat = document.getElementById('editCat').value;
    const fabric = (document.getElementById('editFabric')?.value || '').trim();
    const color = document.getElementById('editColor').value.trim() || 'Standard';
    const qty = parseInt(document.getElementById('editQty').value, 10);
    const cost = parseFloat(document.getElementById('editCost').value) || 0;
    const mrp = parseFloat(document.getElementById('editMrp').value) || 0;

    if (!newCode || !Number.isInteger(qty) || qty < 0 || !mrp) return;
    if (newCode !== origCode && inventory.some(i => i.code === newCode)) {
      showInlineMsg('stockMsg', '⚠️ Ye stock code pehle se maujood hai!', 'error');
      return;
    }

    const item = inventory.find(i => i.code === origCode);
    if (item) {
      item.code = newCode;
      item.cat = cat;
      item.fabric = fabric;
      item.color = color;
      item.qty = qty;
      if (ownerUnlocked && cost >= 0) item.cost = cost;
      item.mrp = mrp;
    }

    if (window.emitPosEvent) window.emitPosEvent('stock:itemEdited', { origCode, newCode, item });
    syncToCloud();
    closeEditStockModal();
    renderStock();
    refreshActiveVariantsModalIfOpen();
    showInlineMsg('stockMsg', `✅ ${newCode} safaltapoorvak update ho gaya!`, 'success');
  }

  function deleteStockItem(code, btnEl) {
    if (!ownerUnlocked &&
        typeof window.requireOwnerPermission === 'function') {
      window.requireOwnerPermission(
        'Delete Stock Item (' + code + ')',
        () => deleteStockItem(code, null)
      );
      return;
    }
    if (btnEl && !btnEl.classList.contains('confirming')) {
      btnEl.classList.add('confirming');
      btnEl.innerText = 'Sure?';
      setTimeout(() => {
        if (btnEl) { btnEl.classList.remove('confirming'); btnEl.innerText = '✕'; }
      }, 2500);
      return;
    }
    if (window.emitPosEvent) {
      window.emitPosEvent('stock:itemDeleted', { code });
    } else if (typeof markTombstone === 'function') {
      markTombstone('inventory', code);
    }
    inventory = inventory.filter(i => i.code !== code);
    syncToCloud();
    renderStock();
    refreshActiveVariantsModalIfOpen();
  }

  function deleteDesignGroup(baseCode, btnEl) {
    if (!ownerUnlocked &&
        typeof window.requireOwnerPermission === 'function') {
      window.requireOwnerPermission(
        'Delete Design Group (' + baseCode + ')',
        () => deleteDesignGroup(baseCode, null)
      );
      return;
    }
    if (btnEl && !btnEl.classList.contains('confirming')) {
      btnEl.classList.add('confirming');
      btnEl.innerText = 'Sure?';
      setTimeout(() => {
        if (btnEl) { btnEl.classList.remove('confirming'); btnEl.innerText = '✕'; }
      }, 2500);
      return;
    }
    const variants = inventory.filter(i => i && getItemDesignBaseCode(i) === baseCode);
    variants.forEach(v => {
      if (window.emitPosEvent) {
        window.emitPosEvent('stock:itemDeleted', { code: v.code });
      } else if (typeof markTombstone === 'function') {
        markTombstone('inventory', v.code);
      }
    });
    const removeSet = new Set(variants.map(v => v.code));
    inventory = inventory.filter(i => !removeSet.has(i.code));
    syncToCloud();
    renderStock();
    closeDesignVariantsModal();
  }
  window.deleteDesignGroup = deleteDesignGroup;

  function printDesignGroupTags(baseCode) {
    const variants = inventory.filter(i => i && getItemDesignBaseCode(i) === baseCode);
    if (variants.length === 0) return;
    if (variants.length === 1 && typeof printSareeTag === 'function') {
      printSareeTag(variants[0].code);
      return;
    }
    document.querySelectorAll('.tab')[0].click();
    const zone = document.getElementById('printZone');
    document.getElementById('printCard').style.display = 'block';
    let totalStickers = 0;
    let cardsHtml = '';
    variants.forEach(item => {
      const pcsCount = Math.max(1, Math.min(30, parseInt(item.qty, 10) || 1));
      for (let p = 1; p <= pcsCount; p++) {
        totalStickers++;
        if (typeof buildSinglePieceTagCardHTML === 'function') {
          cardsHtml += buildSinglePieceTagCardHTML(item, p, pcsCount, 2);
        }
      }
    });
    zone.innerHTML = `
      <h3 style="margin:0 0 8px 0;color:#000;font-size:12px;">
        दीदी की दुकान • Design ${baseCode} (${variants.length} Colours • ${totalStickers} Unique QR Tags)
      </h3>
      <div class="batch-tag-container">${cardsHtml}</div>
    `;
  }
  window.printDesignGroupTags = printDesignGroupTags;

  let activeVariantsBaseCode = '';

  function openDesignVariantsModal(baseCode) {
    injectFabricAndStockEnhancementsDOM();
    activeVariantsBaseCode = cleanCode(baseCode);
    const variants = inventory.filter(i => i && getItemDesignBaseCode(i) === activeVariantsBaseCode);
    if (variants.length === 0) return;

    const head = variants[0];
    const totalQty = variants.reduce((s, v) => s + Math.max(0, Number(v.qty) || 0), 0);
    const totalCost = variants.reduce((s, v) => s + (Math.max(0, Number(v.qty) || 0) * (Number(v.cost) || 0)), 0);

    const titleEl = document.getElementById('dvmTitle');
    const subEl = document.getElementById('dvmSub');
    const sumEl = document.getElementById('dvmSummaryStrip');
    const addBarEl = document.getElementById('dvmAddColorBar');
    const tbody = document.getElementById('dvmTableBody');
    const printAllBtn = document.getElementById('dvmPrintAllTagsBtn');

    if (titleEl) {
      titleEl.innerHTML = `📦 Design <span style="background:#0f172a;color:#fde047;padding:2px 7px;border-radius:5px;">${activeVariantsBaseCode}</span> (${variants.length} Colours)`;
    }
    if (subEl) {
      const fabBadge = head.fabric ? ` • 🧶 <b>${head.fabric}</b>` : '';
      const rkBadge = head.rack ? ` • 🗄️ Rack: <b>${head.rack}</b>` : '';
      subEl.innerHTML = `${head.cat || 'Saree'}${fabBadge}${rkBadge}`;
    }
    if (sumEl) {
      const costStr = ownerUnlocked ? ('₹' + totalCost) : ('🔒 ' + encodeSecretCost(head.cost));
      sumEl.innerHTML = `
        <span>🎨 Colours: <b>${variants.length}</b></span>
        <span>📦 Kul Pcs: <b>${totalQty}</b></span>
        <span>🏷️ MRP: <b>₹${head.mrp}</b></span>
        <span>💰 Cost: <b>${costStr}</b></span>
      `;
    }
    if (addBarEl) {
      addBarEl.innerHTML = `
        <div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap;">
          <input type="text" id="dvmNewColorInp" placeholder="+ Naya Colour (Ex: Yellow, Green)" style="flex:1.6;margin:0;padding:6px 8px;font-size:12px;height:32px;">
          <input type="number" id="dvmNewQtyInp" value="1" min="1" style="width:54px;margin:0;padding:6px;font-size:12px;height:32px;text-align:center;">
          <button type="button" class="gold small" style="margin:0;height:32px;padding:0 10px;font-size:11.5px;" onclick="quickAddColorVariantToDesign('${activeVariantsBaseCode}')">+ Add Colour</button>
        </div>
      `;
    }
    if (printAllBtn) {
      printAllBtn.onclick = () => {
        closeDesignVariantsModal();
        printDesignGroupTags(activeVariantsBaseCode);
      };
    }

    if (tbody) {
      tbody.innerHTML = variants.map(v => {
        const swatchObj = (typeof SAREE_COLOR_DICT !== 'undefined')
          ? SAREE_COLOR_DICT.find(c => c.name.toLowerCase() === String(v.color || '').toLowerCase())
          : null;
        const dotColor = swatchObj ? swatchObj.hex : '#9f1239';
        const costHtml = ownerUnlocked ? ('₹' + v.cost) : ('🔒 ' + encodeSecretCost(v.cost));
        const qtyCls = v.qty <= 0 ? 'stock-qty-badge out' : (v.qty <= 2 ? 'stock-qty-badge low' : 'stock-qty-badge ok');
        return `
          <tr>
            <td style="padding:7px 4px;">
              <div style="display:flex;align-items:center;gap:5px;font-weight:900;font-size:12px;color:#0f172a;">
                <i style="width:12px;height:12px;border-radius:50%;background:${dotColor};border:1px solid #333;display:inline-block;flex-shrink:0;"></i>
                <span>${v.color || 'Standard'}</span>
              </div>
              <div style="margin-top:2px;display:flex;align-items:center;gap:4px;flex-wrap:wrap;">
                <span style="background:#0f172a;color:#fde047;font-size:9.5px;font-weight:900;padding:1px 5px;border-radius:4px;">${v.code}</span>
                ${v.fabric ? `<span style="font-size:9.5px;color:#0369a1;background:#e0f2fe;padding:1px 5px;border-radius:4px;font-weight:800;">🧶 ${v.fabric}</span>` : ''}
                ${v.rack ? `<span style="font-size:9.5px;color:#b45309;background:#fef3c7;padding:1px 5px;border-radius:4px;font-weight:800;">🗄️ ${v.rack}</span>` : ''}
              </div>
            </td>
            <td style="text-align:right;padding:7px 4px;">
              <div style="font-weight:900;font-size:12.5px;color:#0f172a;">₹${v.mrp}</div>
              <span class="stock-cost-pill">${costHtml}</span>
            </td>
            <td style="text-align:center;padding:7px 4px;">
              <div style="display:inline-flex;align-items:center;gap:3px;">
                <button type="button" class="sh-var-qbtn" onclick="adjustVariantQty('${v.code}', -1)">−</button>
                <span class="${qtyCls}" style="min-width:24px;">${v.qty}</span>
                <button type="button" class="sh-var-qbtn" onclick="adjustVariantQty('${v.code}', 1)">+</button>
              </div>
            </td>
            <td style="text-align:right;padding:7px 4px;">
              <div class="stock-action-grid" style="margin-left:auto;">
                <button class="btn-action btn-bill" onclick="closeDesignVariantsModal();quickAdd('${v.code}')">+Bill</button>
                <button class="btn-action btn-tag" onclick="closeDesignVariantsModal();printSareeTag('${v.code}')">Tag</button>
                <button class="btn-action btn-edit" onclick="openEditStockModal('${v.code}')">✏️</button>
                <button class="btn-action btn-del" onclick="deleteStockItem('${v.code}',this)">✕</button>
              </div>
            </td>
          </tr>
        `;
      }).join('');
    }

    const mod = document.getElementById('designVariantsModal');
    if (mod) mod.style.display = 'flex';
  }
  window.openDesignVariantsModal = openDesignVariantsModal;

  function closeDesignVariantsModal() {
    const mod = document.getElementById('designVariantsModal');
    if (mod) mod.style.display = 'none';
    activeVariantsBaseCode = '';
  }
  window.closeDesignVariantsModal = closeDesignVariantsModal;

  function refreshActiveVariantsModalIfOpen() {
    const mod = document.getElementById('designVariantsModal');
    if (mod && mod.style.display === 'flex' && activeVariantsBaseCode) {
      const stillHas = inventory.some(i => i && getItemDesignBaseCode(i) === activeVariantsBaseCode);
      if (stillHas) openDesignVariantsModal(activeVariantsBaseCode);
      else closeDesignVariantsModal();
    }
  }

  function adjustVariantQty(code, delta) {
    if (!ownerUnlocked &&
        typeof window.requireOwnerPermission === 'function') {
      window.requireOwnerPermission(
        'Adjust Colour Stock Qty (' + code + ')',
        () => adjustVariantQty(code, delta)
      );
      return;
    }
    const item = inventory.find(i => i && i.code === code);
    if (!item) return;
    item.qty = Math.max(0, (Number(item.qty) || 0) + delta);
    playPosBeep(delta > 0 ? 940 : 720, 0.05);
    syncToCloud();
    renderStock();
    refreshActiveVariantsModalIfOpen();
  }
  window.adjustVariantQty = adjustVariantQty;

  function quickAddColorVariantToDesign(baseCode) {
    if (!ownerUnlocked &&
        typeof window.requireOwnerPermission === 'function') {
      window.requireOwnerPermission(
        'Add Colour Variant to ' + baseCode,
        () => quickAddColorVariantToDesign(baseCode)
      );
      return;
    }
    const colInp = document.getElementById('dvmNewColorInp');
    const qtyInp = document.getElementById('dvmNewQtyInp');
    const rawColors = (colInp?.value || '').trim();
    const addQty = Math.max(1, parseInt(qtyInp?.value || '1', 10) || 1);
    if (!rawColors) {
      alert('⚠️ Naya colour naam likhein (Ex: Yellow, Green)!');
      return;
    }
    const variants = inventory.filter(i => i && getItemDesignBaseCode(i) === baseCode);
    const ref = variants[0];
    if (!ref) return;

    rawColors.split(',').map(c => c.trim()).filter(Boolean).forEach(color => {
      const upperCol = color.toUpperCase();
      const suffix = colorCodeMap[upperCol] || cleanCode(upperCol).slice(0, 2);
      const finalCode = (!baseCode.endsWith(suffix)) ? `${baseCode}${suffix}` : baseCode;
      const existing = inventory.find(i => i && i.code === finalCode);
      if (existing) {
        existing.qty += addQty;
      } else {
        inventory.push({
          code: finalCode,
          baseCode: baseCode,
          cat: ref.cat || 'Daily Saree',
          fabric: ref.fabric || '',
          color: color,
          qty: addQty,
          cost: ref.cost || 0,
          mrp: ref.mrp || 0,
          rack: ref.rack || '',
          supplier: ref.supplier || '',
          supplierCity: ref.supplierCity || '',
          mandiBillNo: ref.mandiBillNo || '',
          mandiBillId: ref.mandiBillId || ''
        });
      }
    });

    if (colInp) colInp.value = '';
    playPosBeep(960, 0.07);
    syncToCloud();
    renderStock();
    openDesignVariantsModal(baseCode);
  }
  window.quickAddColorVariantToDesign = quickAddColorVariantToDesign;

  function shareLowStockMandiList() {
    const lowItems = inventory.filter(i => i.qty <= 2);
    if (lowItems.length === 0) {
      showInlineMsg('stockMsg', '✅ Sabhi items paryapt stock mein hain!', 'success');
      return;
    }
    const text = '📝 *दीदी की दुकान (SHAKYA COSMETIC) - MANDI KHARIDARI LIST*\n' +
      lowItems.map(i => {
        const fab = i.fabric ? (' • ' + i.fabric) : '';
        return '• *' + i.code + '* (' + i.cat + fab + ' - ' + i.color + ') — Bacha Qty: *' + i.qty + '*';
      }).join('\n');
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank');
  }

  function getSoldCodesSet() {
    const soldSet = new Set();
    sales.forEach(s => {
      if (!s || s.exchanged) return;
      (s.items || []).forEach(it => {
        if (it && !it.returned) soldSet.add(cleanCode(it.code));
      });
    });
    return soldSet;
  }

  function getFilteredInventory() {
    const q = (document.getElementById('fSearch')?.value || '').trim().toUpperCase();
    const cat = document.getElementById('fCat')?.value || 'ALL';
    const fabFilter = document.getElementById('fFabric')?.value || 'ALL';
    const status = document.getElementById('fStatus')?.value || 'ALL';
    const fMahajanVal = document.getElementById('fMahajan')?.value || 'ALL';
    const fRackVal = document.getElementById('fRack')?.value || 'ALL';
    const soldCodes = status === 'DEAD' ? getSoldCodesSet() : null;

    return inventory.filter(item => {
      if (!item) return false;
      const bCode = getItemDesignBaseCode(item);
      const matchQuery = !q ||
        item.code.toUpperCase().includes(q) ||
        bCode.toUpperCase().includes(q) ||
        (item.color && item.color.toUpperCase().includes(q)) ||
        (item.fabric && item.fabric.toUpperCase().includes(q)) ||
        (item.cat && item.cat.toUpperCase().includes(q)) ||
        (item.rack && item.rack.toUpperCase().includes(q)) ||
        (item.supplier && item.supplier.toUpperCase().includes(q)) ||
        String(item.mrp).includes(q) ||
        (ownerUnlocked && String(item.cost).includes(q));

      const matchCat = (cat === 'ALL') || (item.cat === cat);
      const matchFab = (fabFilter === 'ALL') ||
        (item.fabric && item.fabric.toUpperCase() === fabFilter.toUpperCase());

      let matchStatus = true;
      if (status === 'INSTOCK') matchStatus = item.qty > 0;
      else if (status === 'LOW') matchStatus = item.qty > 0 && item.qty <= 2;
      else if (status === 'DEAD') matchStatus = item.qty > 0 && !soldCodes.has(cleanCode(item.code));
      else if (status === 'OUT') matchStatus = item.qty <= 0;

      const matchMahajan = (fMahajanVal === 'ALL') ||
        (item.supplier && item.supplier.toUpperCase().includes(fMahajanVal.toUpperCase()));

      let matchRack = true;
      if (fRackVal === 'UNSET') matchRack = !item.rack;
      else if (fRackVal !== 'ALL') {
        const rClean = window.cleanRackStr ? window.cleanRackStr(item.rack) : (item.rack || '');
        matchRack = (rClean === fRackVal);
      }
      return matchQuery && matchCat && matchFab && matchStatus && matchMahajan && matchRack;
    });
  }

  function resetStockFilters() {
    ['fSearch','fCat','fFabric','fStatus','fMahajan','fRack'].forEach(
      (id, idx) => {
      const el = document.getElementById(id);
      if (el) el.value = idx === 0 ? '' : 'ALL';
    });
    renderStock();
  }

  function renderStock() {
    injectFabricAndStockEnhancementsDOM();
    renderQuickCatalogStrip();
    const filtered = getFilteredInventory();
    const tbody = document.getElementById('stockTableBody');
    const soldCodes = getSoldCodesSet();

    const lowCount = inventory.filter(i => i && i.qty <= 2).length;
    const lowBadge = document.getElementById('lowStockBadge');
    if (lowBadge) {
      lowBadge.style.display = lowCount > 0 ? 'inline-block' : 'none';
      lowBadge.innerText = lowCount;
    }

    let totalPcs = 0, totalCostVal = 0;
    filtered.forEach(i => {
      const q = Math.max(0, i.qty);
      totalPcs += q;
      totalCostVal += (q * i.cost);
    });

    // Group filtered items by Design Base Code so same code is NEVER repeated in list
    const designMap = new Map();
    const designGroups = [];
    filtered.forEach(item => {
      const bCode = getItemDesignBaseCode(item);
      if (!designMap.has(bCode)) {
        const grp = {
          baseCode: bCode,
          primaryItem: item,
          variants: [item],
          totalQty: Math.max(0, Number(item.qty) || 0)
        };
        designMap.set(bCode, grp);
        designGroups.push(grp);
      } else {
        const grp = designMap.get(bCode);
        grp.variants.push(item);
        grp.totalQty += Math.max(0, Number(item.qty) || 0);
      }
    });

    const sumBar = document.getElementById('stockSummaryBar');
    if (sumBar) {
      sumBar.innerHTML = `
        <span>👗 Designs: <b>${designGroups.length}</b> <small>(${filtered.length} SKU)</small></span>
        <span>📦 Kul Pcs: <b>${totalPcs}</b></span>
        <span>💰 Kharid: <b>${ownerUnlocked ? '₹' + totalCostVal : '🔒 ***'}</b></span>
      `;
    }

    if (designGroups.length === 0) {
      tbody.innerHTML = `<tr><td colspan="4" style="text-align:center; padding:14px; color:#888;">Is filter mein koi item nahi mila.</td></tr>`;
      if (window.emitPosEvent) window.emitPosEvent('stock:rendered', { filtered: [] });
      return;
    }

    const rowRepresentatives = designGroups.map(g => g.primaryItem);

    tbody.innerHTML = designGroups.map(grp => {
      const item = grp.primaryItem;
      const bCode = grp.baseCode;
      const vCount = grp.variants.length;
      const isUnsold = grp.totalQty > 0 &&
        grp.variants.every(v => !soldCodes.has(cleanCode(v.code)));
      const costHtml = ownerUnlocked
        ? ('₹' + item.cost)
        : ('🔒 ' + encodeSecretCost(item.cost));
      const qtyCls = grp.totalQty <= 0
        ? 'stock-qty-badge out'
        : (grp.totalQty <= 2 ? 'stock-qty-badge low'
                             : 'stock-qty-badge ok');

      const colorSummaryHtml = vCount > 1
        ? `<div class="stock-color-sub" style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;">` +
            `<span class="sh-col-count-pill">🎨 ${vCount} Colours ▾</span>` +
            `<span style="font-size:10px;color:#475569;font-weight:700;">${grp.variants.slice(0, 3).map(v => v.color + '(' + v.qty + ')').join(', ')}${vCount > 3 ? '...' : ''}</span>` +
          `</div>`
        : `<div class="stock-color-sub">${item.color} <span class="sh-col-count-pill" style="font-size:9px;">🔍 View/Add Colour</span></div>`;

      const fabricBadgeHtml = item.fabric
        ? `<span class="sh-fabric-pill">🧶 ${item.fabric}</span>`
        : '';

      return `
        <tr class="sh-design-group-row" onclick="openDesignVariantsModal('${bCode}')" title="Tap to view all colours & quantities of ${bCode}">
          <td class="stock-item-cell">
            <div class="stock-top-line">
              <span class="code-cell">${bCode}</span>
              ${isUnsold ? '<span>🐢</span>' : ''}
              <span class="stock-cat-title">${item.cat}</span>
            </div>
            ${colorSummaryHtml}
            <div class="stock-meta-badges">${fabricBadgeHtml}</div>
          </td>
          <td class="stock-price-cell">
            <div class="stock-mrp-val">₹${item.mrp}</div>
            <span class="stock-cost-pill">${costHtml}</span>
          </td>
          <td class="stock-qty-cell">
            <span class="${qtyCls}">${grp.totalQty}</span>
          </td>
          <td class="stock-action-cell" onclick="event.stopPropagation()">
            <div class="stock-action-grid">
              <button class="btn-action btn-bill"
                onclick="${vCount > 1 ? `openDesignVariantsModal('${bCode}')` : `quickAdd('${item.code}')`}">
                ${vCount > 1 ? '🎨Bill' : '+Bill'}</button>
              <button class="btn-action btn-tag"
                onclick="printDesignGroupTags('${bCode}')">
                Tag</button>
              <button class="btn-action btn-edit"
                onclick="openDesignVariantsModal('${bCode}')">
                🎨${vCount}</button>
              <button class="btn-action btn-del"
                onclick="${vCount > 1 ? `deleteDesignGroup('${bCode}',this)` : `deleteStockItem('${item.code}',this)`}">
                ✕</button>
            </div>
          </td>
        </tr>
      `;
    }).join('');
    if (window.emitPosEvent) window.emitPosEvent('stock:rendered', { filtered: rowRepresentatives });
  }
  // [JS-07: STOCK SEARCH, GORILLA SHORT-CODE & BULK STOCK END]
