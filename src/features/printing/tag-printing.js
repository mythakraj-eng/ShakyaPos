// src/features/printing/tag-printing.js — Unique Per-Piece QR Saree Tag Print
// [JS-08: PRINTED TAGS WITH SECRET COST CIPHER START]
  function makeTagQrSvg(payloadStr, cell, margin) {
    if (typeof window.createFastQrSvg === 'function') {
      return window.createFastQrSvg(payloadStr, cell, margin);
    }
    try {
      if (typeof qrcode === 'function') {
        const qr = qrcode(0, 'M');
        qr.addData(String(payloadStr || '').trim());
        qr.make();
        return qr.createSvgTag(cell || 3, margin ?? 1);
      }
    } catch (e) {}
    return '';
  }

  // Extract base SKU and optional piece serial from 'SC101R#P2'
  window.parseQrSkuAndSerial = function(rawText) {
    const str = String(rawText || '').trim().toUpperCase();
    if (!str) return { baseCode: '', pieceId: '', fullToken: '' };
    const hashIdx = str.indexOf('#');
    if (hashIdx !== -1) {
      const baseRaw = str.slice(0, hashIdx);
      const pieceRaw = str.slice(hashIdx + 1).replace(/[^A-Z0-9_-]/g, '');
      const bCode = typeof cleanCode === 'function'
        ? cleanCode(baseRaw)
        : baseRaw.replace(/[^A-Z0-9+]/g, '');
      const fullTok = pieceRaw ? (bCode + '#' + pieceRaw) : bCode;
      return { baseCode: bCode, pieceId: pieceRaw, fullToken: fullTok };
    }
    const bCode = typeof cleanCode === 'function'
      ? cleanCode(str)
      : str.replace(/[^A-Z0-9+]/g, '');
    return { baseCode: bCode, pieceId: '', fullToken: bCode };
  };

  function buildSinglePieceTagCardHTML(item, pieceNum, totalPcs, cellSize) {
    const secretCostStr = typeof encodeSecretCost === 'function'
      ? encodeSecretCost(item.cost) : '';
    const uniquePayload = item.code + '#P' + pieceNum;
    const qrSvg = makeTagQrSvg(uniquePayload, cellSize || 2, 1);
    const rackBanner = item.rack
      ? `<div class="batch-rack-hero">
           <span class="batch-rack-hero-lbl">RACK</span>
           <span class="batch-rack-hero-val">${item.rack}</span>
         </div>`
      : '';
    return `
      <div class="single-tag">
        <h4>दीदी की दुकान</h4>
        <p style="font-weight:bold;">SHAKYA COSMETIC</p>
        <p>${item.cat}${item.fabric ? ' (' + item.fabric + ')' : ''} - ${item.color} | ${secretCostStr}</p>
        ${rackBanner}
        <div class="tag-mrp">MRP: ₹${item.mrp}</div>
        <div class="sh-batch-qr-row">
          <div class="sh-batch-qr-box">${qrSvg}</div>
          <div style="text-align:left;">
            <div class="sh-batch-sku">${item.code}</div>
            <div style="font-size:8.5px;font-weight:900;color:#b45309;">
              🏷️ Piece #P${pieceNum} of ${totalPcs}
            </div>
            <div style="font-size:8px;font-weight:800;color:#059669;">
              🛡️ Unique QR (No Double Scan)
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function printSareeTag(code) {
    const list = (typeof getLiveInventory === 'function')
      ? getLiveInventory() : inventory;
    const item = list.find(i => i && i.code === code);
    if (!item) return;
    document.querySelectorAll('.tab')[0].click();
    const zone = document.getElementById('printZone');
    document.getElementById('printCard').style.display = 'block';

    const pcsCount = Math.max(1, Math.min(50, parseInt(item.qty, 10) || 1));
    const secretCostStr = typeof encodeSecretCost === 'function'
      ? encodeSecretCost(item.cost) : '';

    const rackTopControl = item.rack
      ? `<div class="tag-rack-hero"
           onclick="if(window.quickPromptItemRack){
             quickPromptItemRack('${item.code}');
             printSareeTag('${item.code}');
           }" title="Tap to change Rack No.">
           <div class="tag-rack-hero-left">
             <span class="rk-sub">ख़ाना / जगह</span>
             <strong class="rk-lbl">RACK</strong>
           </div>
           <div class="tag-rack-hero-right">${item.rack}</div>
         </div>`
      : `<div style="margin:5px 0;">
           <span onclick="if(window.quickPromptItemRack){
             quickPromptItemRack('${item.code}');
             printSareeTag('${item.code}');
           }" style="display:inline-block;font-size:11.5px;
             font-weight:900;color:#b45309;background:#fef3c7;
             border:2px dashed #f59e0b;padding:3px 10px;
             border-radius:6px;cursor:pointer;">
             🗄️ + Tap kar ke BADA RACK NO. Jodein
           </span>
         </div>`;

    if (pcsCount === 1) {
      const uniquePayload = item.code + '#P1';
      const qrSvg = makeTagQrSvg(uniquePayload, 3, 1);
      zone.innerHTML = `
        <p class="receipt-didi">✨ दीदी की दुकान ✨</p>
        <h2>SHAKYA COSMETIC</h2>
        <p style="font-weight:700;font-size:12px;margin:2px 0;">
          ${item.cat}${item.fabric ? ' (' + item.fabric + ')' : ''} - ${item.color} | Code: ${secretCostStr}
        </p>
        ${rackTopControl}
        <div class="receipt-total" style="margin:4px 0;font-size:16px;">
          MRP: ₹${item.mrp}
        </div>
        <div class="sh-qr-tag-wrap">
          <div class="sh-qr-svg-box">${qrSvg}</div>
          <div class="sh-qr-meta-col">
            <div class="sh-qr-sku-code">${item.code} <small style="font-size:10px;color:#b45309;">#P1</small></div>
            <div style="font-size:10px;font-weight:800;color:#334155;margin-top:1px;">${item.color}</div>
            <span class="sh-qr-fast-badge">🛡️ UNIQUE QR #P1</span>
          </div>
        </div>
      `;
      return;
    }

    // Multiple pieces of the same code+color: generate a distinct QR tag (#P1..#PN) for EACH piece!
    let cardsHtml = '';
    for (let p = 1; p <= pcsCount; p++) {
      cardsHtml += buildSinglePieceTagCardHTML(item, p, pcsCount, 2);
    }
    zone.innerHTML = `
      <div style="margin-bottom:6px;text-align:center;">
        <b style="font-size:12px;color:#0f172a;">
          🏷️ ${item.code} (${item.color}) — ${pcsCount} Unique Piece QR Tags (#P1 to #P${pcsCount})
        </b>
        ${rackTopControl}
      </div>
      <div class="batch-tag-container">${cardsHtml}</div>
    `;
  }
  window.printSareeTag = printSareeTag;

  function printAllStockTags() {
    const listToPrint = typeof getFilteredInventory === 'function'
      ? getFilteredInventory() : inventory;
    if (listToPrint.length === 0) {
      showInlineMsg(
        'stockMsg',
        '⚠️ Print karne ke liye koi item nahi hai!', 'error'
      );
      return;
    }
    document.querySelectorAll('.tab')[0].click();
    const zone = document.getElementById('printZone');
    document.getElementById('printCard').style.display = 'block';

    let totalStickers = 0;
    let cardsHtml = '';
    listToPrint.forEach((item) => {
      if (!item) return;
      const pcsCount = Math.max(1, Math.min(30, parseInt(item.qty, 10) || 1));
      for (let p = 1; p <= pcsCount; p++) {
        totalStickers++;
        cardsHtml += buildSinglePieceTagCardHTML(item, p, pcsCount, 2);
      }
    });

    zone.innerHTML = `
      <h3 style="margin:0 0 8px 0;color:#000;font-size:12px;">
        दीदी की दुकान • SHAKYA COSMETIC (${totalStickers} Unique Piece QR Tags)
      </h3>
      <div class="batch-tag-container">${cardsHtml}</div>
    `;
    window.print();
  }
  window.printAllStockTags = printAllStockTags;
// [JS-08: PRINTED TAGS WITH SECRET COST CIPHER END]
