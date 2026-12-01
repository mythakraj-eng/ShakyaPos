  window.DEFAULT_OTA_GITHUB_REPO = 'mythakraj-eng/ShakyaPos';
// src/features/backup/backup.js — Canonical CSV, v4 Full JSON Backup & GitHub Cloud Robot
// [JS-14: EXCEL CSV & CLOUD/LOCAL JSON BACKUP START]
  function exportSalesCSV() {
    if (sales.length === 0) {
      showInlineMsg('backupMsg', '⚠️ Abhi koi sale record nahi hai!', 'error');
      return;
    }
    let csv = 'Invoice,Date,Customer,Village,Mobile,PaymentMode,StickerMRP,ActualSale_ACC,ExchangeCredit,Paid,Due_Udhaar,Cost,NetProfit,Status,Items\n';
    sales.forEach(s => {
      const itemsStr = (s.items || []).map(i => `${String(i.code||'').replace(/[=+@\-]/g,'')}(${i.qty}pcs,Rs.${i.realSale}${i.returned ? ',RETURNED' : ''})`).join(' | ');
      const paidVal = s.paid !== undefined ? s.paid : s.acc;
      csv += `${s.invId},${s.date},"${s.cust}","${s.village || ''}",${s.mobile || ''},${s.mode},${s.totalMrp},${s.acc},${s.exchangeCredit || 0},${paidVal},${s.due || 0},${s.totalCost},${s.profit},${s.exchanged ? 'EXCHANGED' : 'SOLD'},"${itemsStr}"\n`;
    });
    const blob = new Blob([csv], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    const todayIso = window.getLocalIsoDate ? window.getLocalIsoDate() : new Date().toISOString().slice(0, 10);
    a.download = 'Shakya_Sales_' + todayIso + '.csv';
    a.click();
    showInlineMsg('backupMsg', '✅ Sales Excel (.CSV) download ho gayi!', 'success');
  }

  async function buildBackupPayloadObject() {
    if (typeof window.reattachIdbPhotosToMandiBills === 'function') {
      try { await window.reattachIdbPhotosToMandiBills(); } catch (e) {}
    }
    return {
      app: 'ShakyaCosmeticPOS',
      version: 4,
      exportedAt: new Date().toISOString(),
      inventory: typeof inventory !== 'undefined' ? inventory : [],
      sales: typeof sales !== 'undefined' ? sales : [],
      udhaarLogs: typeof udhaarLogs !== 'undefined' ? udhaarLogs : [],
      expenses: typeof expenses !== 'undefined' ? expenses : [],
      contacts: typeof contacts !== 'undefined' ? contacts : [],
      mandiBills: Array.isArray(window.mandiBills) ? window.mandiBills : [],
      mandiPayments: Array.isArray(window.mandiPayments) ? window.mandiPayments : [],
      ownerPin: typeof ownerPin !== 'undefined' ? ownerPin : '1234',
      merchantUpiId: typeof merchantUpiId !== 'undefined' ? merchantUpiId : '',
      printerPrefs: typeof printerPrefs !== 'undefined' ? printerPrefs : null,
      currentThemeKey: typeof currentThemeKey !== 'undefined' ? currentThemeKey : 'INDIGO'
    };
  }
  window.buildBackupPayloadObject = buildBackupPayloadObject;

  async function downloadBackupJSON() {
    const backup = await buildBackupPayloadObject();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    const todayIso = window.getLocalIsoDate ? window.getLocalIsoDate() : new Date().toISOString().slice(0, 10);
    a.download = 'Shakya_POS_Backup_' + todayIso + '.json';
    a.click();
    showInlineMsg('backupMsg', '✅ Full Backup (.JSON v4) download ho gaya!', 'success');
  }
  window.downloadBackupJSON = downloadBackupJSON;

  function restoreBackupJSON(event) {
    if (!ownerUnlocked &&
        typeof window.requireOwnerPermission === 'function') {
      window.requireOwnerPermission(
        'Restore JSON Database Backup',
        () => restoreBackupJSON(event)
      );
      return;
    }
    const file = event && event.target && event.target.files ? event.target.files[0] : null;
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async function(e) {
      try {
        const data = JSON.parse(e.target.result);
        if (!data || (!Array.isArray(data.inventory) && !Array.isArray(data.sales))) {
          showInlineMsg('backupMsg', '❌ Invalid backup file!', 'error');
          return;
        }
        if (Array.isArray(data.inventory) && typeof inventory !== 'undefined') {
          inventory.length = 0;
          data.inventory.filter(Boolean).forEach(x => { x.code = cleanCode(x.code); inventory.push(x); });
        }
        if (Array.isArray(data.sales) && typeof sales !== 'undefined') {
          sales.length = 0;
          data.sales.filter(Boolean).forEach(x => sales.push(x));
        }
        if (Array.isArray(data.udhaarLogs) && typeof udhaarLogs !== 'undefined') {
          udhaarLogs.length = 0;
          data.udhaarLogs.filter(Boolean).forEach(x => udhaarLogs.push(x));
        }
        if (Array.isArray(data.expenses) && typeof expenses !== 'undefined') {
          expenses.length = 0;
          data.expenses.filter(Boolean).forEach(x => expenses.push(x));
        }
        if (Array.isArray(data.contacts) && typeof contacts !== 'undefined') {
          contacts.length = 0;
          data.contacts.filter(Boolean).forEach(x => contacts.push(x));
        }
        if (Array.isArray(data.mandiBills)) {
          window.mandiBills = data.mandiBills.filter(Boolean);
          localStorage.setItem('sc_mandi_bills', JSON.stringify(window.mandiBills));
        }
        if (Array.isArray(data.mandiPayments)) {
          window.mandiPayments = data.mandiPayments.filter(Boolean);
          localStorage.setItem('sc_mandi_payments', JSON.stringify(window.mandiPayments));
        }
        if (data.ownerPin) ownerPin = String(data.ownerPin);
        if (data.merchantUpiId) merchantUpiId = String(data.merchantUpiId);
        if (data.printerPrefs && typeof printerPrefs !== 'undefined') {
          printerPrefs = data.printerPrefs;
          localStorage.setItem('sc_printer_prefs', JSON.stringify(printerPrefs));
          if (typeof initPrinterSettingsUI === 'function') initPrinterSettingsUI();
        }
        if (data.currentThemeKey && typeof applyAppTheme === 'function') {
          applyAppTheme(data.currentThemeKey);
        }
        if (typeof syncToCloud === 'function') syncToCloud();
        if (typeof renderStock === 'function') renderStock();
        if (typeof renderStats === 'function') renderStats();
        if (typeof renderCustomerSection === 'function') renderCustomerSection();
        showInlineMsg('backupMsg', '✅ Full Backup (Stock + Bills + Udhaar + Mandi Khata) restore ho gaya!', 'success');
      } catch (err) {
        showInlineMsg('backupMsg', '❌ File padhne me error aaya.', 'error');
      }
    };
    reader.readAsText(file);
  }
  window.restoreBackupJSON = restoreBackupJSON;

  // =========================================================================
  // GITHUB CLOUD ROBOT (NIGHTLY AUTO-PULL FROM FIREBASE VAULT — ZERO TOKEN ON PHONE)
  // =========================================================================
  window.getGitHubCloudRobotWorkflowYAML = function() {
    return [
      'name: Shakya POS Nightly Cloud Backup Robot',
      '',
      'on:',
      '  schedule:',
      '    # Runs automatically every night at 10:00 PM IST (16:30 UTC)',
      '    - cron: "30 16 * * *"',
      '  workflow_dispatch: # Allows 1-click manual run in GitHub Actions tab',
      '',
      'permissions:',
      '  contents: write',
      '',
      'jobs:',
      '  pull-firebase-vault-backup:',
      '    runs-on: ubuntu-latest',
      '    steps:',
      '      - name: Checkout Private Backup Repo',
      '        uses: actions/checkout@v4',
      '',
      '      - name: Pull & Encrypt Backup from Firebase Secret Vault',
      '        env:',
      '          SHAKYA_VAULT_NODE: ${{ secrets.SHAKYA_VAULT_NODE }}',
      '          SHAKYA_FIREBASE_SECRET: ${{ secrets.SHAKYA_FIREBASE_SECRET }}',
      '        run: |',
      '          mkdir -p backups',
      '          DATE_IST=$(TZ="Asia/Kolkata" date +"%Y-%m-%d")',
      '          NODE="${SHAKYA_VAULT_NODE:-shakya_pos_data}"',
      '          AUTH_Q=""',
      '          if [ -n "$SHAKYA_FIREBASE_SECRET" ]; then',
      '            AUTH_Q="?auth=${SHAKYA_FIREBASE_SECRET}"',
      '          fi',
      '          URL="https://shakyapos-default-rtdb.firebaseio.com/${NODE}.json${AUTH_Q}"',
      '          curl -sS --fail "$URL" -o "backups/Shakya_POS_Backup_${DATE_IST}.json"',
      '          cp "backups/Shakya_POS_Backup_${DATE_IST}.json" "backups/Shakya_POS_LATEST.json"',
      '',
      '      - name: Commit & Push Nightly Snapshot to GitHub',
      '        run: |',
      '          git config user.name "Shakya POS Cloud Robot"',
      '          git config user.email "robot@shakyapos.local"',
      '          git add backups/',
      '          git diff --staged --quiet || git commit -m "🤖 Nightly Shop Backup $(TZ=Asia/Kolkata date +\'%Y-%m-%d %H:%M IST\')"',
      '          git push'
    ].join('\n');
  };

  window.copyGitHubCloudRobotYAML = function() {
    const yml = window.getGitHubCloudRobotWorkflowYAML();
    const vaultNode = (typeof window.getActiveCloudVaultNode === 'function')
      ? window.getActiveCloudVaultNode() : 'shakya_pos_data';
    const guide =
      '🤖 GitHub Cloud Robot (.github/workflows/nightly_backup.yml) कॉपी हो गया!\n\n' +
      'कैसे चालू करें (सिर्फ 1 बार — फोन पर कोई पासवर्ड नहीं रहेगा):\n' +
      '1. GitHub पर एक Private Repo बनाएं (Ex: shakya-pos-backups)।\n' +
      '2. उस Repo के Settings -> Secrets and variables -> Actions में जाकर एक Secret जोड़ें:\n' +
      '   • Name: SHAKYA_VAULT_NODE\n' +
      '   • Value: ' + vaultNode + '\n' +
      '3. Repo में `.github/workflows/nightly_backup.yml` फाइल बनाकर यह कोड Paste कर दें!\n' +
      'हर रात 10:00 बजे GitHub खुद आपके Firebase Vault से बैकअप खींचकर सेव कर लेगा!';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(yml).then(() => alert(guide)).catch(() => prompt(guide, yml));
    } else {
      prompt(guide, yml);
    }
  };


  // =========================================================================
  // BONUS: LIVE OTA (OVER-THE-AIR) CLOUD UPDATER FOR STANDALONE APK & PWA
  // =========================================================================
  function getOtaRepoConfig() {
    const savedRepo = (localStorage.getItem('sc_ota_github_repo') || '').trim();
    const defRepo = (window.DEFAULT_OTA_GITHUB_REPO || '').trim();
    return savedRepo || defRepo || '';
  }
  window.getOtaRepoConfig = getOtaRepoConfig;

  window.promptOtaGitHubRepo = function() {
    const cur = getOtaRepoConfig();
    const inp = prompt(
      '🚀 GitHub OTA Update Repo सेट करें (Format: username/repo):\n\n' +
      '• Ex: shakyacosmetic/shakya-pos-apk\n' +
      '• यह सेट होने पर आपका Standalone APK सीधे GitHub से नए फीचर्स (index.html + src/) खींचकर बिना नया APK डाउनलोड किए 2 सेकंड में अपडेट हो जाएगा!',
      cur || 'username/shakya-pos-apk'
    );
    if (inp === null) return;
    const clean = inp.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\/+$/, '');
    if (clean && clean.includes('/')) {
      localStorage.setItem('sc_ota_github_repo', clean);
    } else if (!clean) {
      localStorage.removeItem('sc_ota_github_repo');
    }
    injectGitHubRobotAndWaDualCard();
    if (typeof showInlineMsg === 'function') {
      showInlineMsg('backupMsg', '🚀 OTA Repo सेट हो गया: ' + (clean || 'Default'), 'success');
    }
  };

  window.runLiveOtaHotUpdateNow = async function() {
    const statusEl = document.getElementById('shOtaLiveStatusTxt');
    const setStatus = (txt, col) => {
      if (statusEl) {
        statusEl.style.color = col || '#fde047';
        statusEl.innerHTML = txt;
      }
    };

    try {
      setStatus('🔄 Checking GitHub Cloud & Service Worker for updates...', '#fbbf24');

      // 1. If Native Android APK Bridge is present and OTA repo is configured, run native disk hot-swap
      let repo = getOtaRepoConfig();
      if (!repo && window.ShakyaAndroidAPK) {
        window.promptOtaGitHubRepo();
        repo = getOtaRepoConfig();
      }

      if (window.ShakyaAndroidAPK && typeof window.ShakyaAndroidAPK.performOtaUpdate === 'function' && repo) {
        const rawBase = 'https://raw.githubusercontent.com/' + repo + '/main';
        setStatus('⚡ Downloading latest modules into Android APK internal memory...', '#38bdf8');
        window.ShakyaAndroidAPK.performOtaUpdate(rawBase);
        return;
      }

      // 2. Also update Service Worker & Cache Storage (for PWA / WebAPK / Browser)
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        for (const r of regs) {
          try { await r.update(); } catch (e) {}
        }
      }
      if ('caches' in window) {
        const keys = await caches.keys();
        for (const k of keys) {
          await caches.delete(k);
        }
      }

      const nowStr = new Date().toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' });
      localStorage.setItem('sc_last_ota_time', nowStr);
      setStatus('✅ Live OTA Update Complete (' + nowStr + ')! App reload हो रहा है...', '#34d399');
      if (typeof playPosBeep === 'function') playPosBeep(1020, 0.08);
      setTimeout(() => window.location.reload(), 650);
    } catch (err) {
      setStatus('⚠️ Update Error: ' + (err && err.message ? err.message : 'Check Internet'), '#f87171');
    }
  };

  window.resetApkOtaToBundled = function() {
    if (window.ShakyaAndroidAPK && typeof window.ShakyaAndroidAPK.clearOtaOverride === 'function') {
      window.ShakyaAndroidAPK.clearOtaOverride();
    } else {
      localStorage.removeItem('sc_last_ota_time');
      window.location.reload();
    }
  };

  function injectGitHubRobotAndWaDualCard() {
    let box = document.getElementById('shGitHubCloudRobotBox');
    if (!box) {
      const backupMsg = document.getElementById('backupMsg');
      if (backupMsg && backupMsg.parentElement) {
        box = document.createElement('div');
        box.id = 'shGitHubCloudRobotBox';
        backupMsg.parentElement.insertBefore(box, backupMsg);
      }
    }
    if (!box) return;
    const vaultNode = (typeof window.getActiveCloudVaultNode === 'function')
      ? window.getActiveCloudVaultNode() : 'shakya_pos_data';
    const otaRepo = getOtaRepoConfig();
    const lastOta = localStorage.getItem('sc_last_ota_time') || 'Ready';
    const isNativeApk = !!window.ShakyaAndroidAPK;
    const modeBadge = isNativeApk ? '📱 Native APK + OTA' : '🌐 Cloud PWA + OTA';

    box.innerHTML =
      '<div class="sh-qv-head">' +
        '<div class="sh-qv-title">🚀 Live OTA Cloud Updater & Dual Backup Robot</div>' +
        '<span class="sh-qv-badge">' + modeBadge + '</span>' +
      '</div>' +
      '<div class="sh-qv-grid" style="margin-bottom:6px;">' +
        '<div class="sh-qv-chip"><span>🔗 GitHub OTA Repo</span><b>' + (otaRepo || 'Tap Set Repo') + '</b></div>' +
        '<div class="sh-qv-chip"><span>⚡ Last OTA Sync</span><b>' + lastOta + '</b></div>' +
      '</div>' +
      '<div id="shOtaLiveStatusTxt" style="font-size:10.5px;color:#fde047;font-weight:800;margin-bottom:6px;">' +
        '💡 बिना नया .APK डाउनलोड किए ऐप के अंदर ही 1-Tap में नए फीचर्स अपडेट करें!' +
      '</div>' +
      '<div class="sh-qv-actions" style="margin-bottom:6px;">' +
        '<button type="button" class="sh-qv-btn sh-qv-btn-sync" onclick="runLiveOtaHotUpdateNow()">🔄 Check & Apply Live OTA Update</button>' +
        '<button type="button" class="sh-qv-btn sh-qv-btn-opt" onclick="promptOtaGitHubRepo()">⚙️ Set Repo</button>' +
      '</div>' +
      '<div class="sh-qv-actions">' +
        '<button type="button" class="sh-qv-btn sh-qv-btn-sync" onclick="sendEveningGallaHisaabWhatsApp(true,false)">📲 WA Dual Backup (PNG+JSON)</button>' +
        '<button type="button" class="sh-qv-btn sh-qv-btn-arc" onclick="copyGitHubCloudRobotYAML()">🤖 Copy Robot YAML</button>' +
      '</div>';
  }

  window.addEventListener('DOMContentLoaded', () => setTimeout(injectGitHubRobotAndWaDualCard, 480));
  setTimeout(injectGitHubRobotAndWaDualCard, 480);
// [JS-14: EXCEL CSV & CLOUD/LOCAL JSON BACKUP END]
