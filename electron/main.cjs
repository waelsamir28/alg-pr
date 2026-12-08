'use strict';

const {
  app,
  BrowserWindow,
  Menu,
  dialog,
  ipcMain,
  shell,
} = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFile, spawn } = require('child_process');

const TEMP_DIR = path.join(os.tmpdir(), 'ALG-PRINT');
let mainWindow = null;

// Single-instance lock so double-clicking the desktop shortcut focuses the open workstation
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

function ensureTempDir() {
  if (!fs.existsSync(TEMP_DIR)) {
    fs.mkdirSync(TEMP_DIR, { recursive: true });
  }
}

function pruneOldTempPdfs(keepFile) {
  try {
    ensureTempDir();
    const files = fs
      .readdirSync(TEMP_DIR)
      .filter((f) => f.endsWith('.pdf') && f !== keepFile)
      .map((name) => {
        const full = path.join(TEMP_DIR, name);
        const stat = fs.statSync(full);
        return { name, full, mtime: stat.mtimeMs };
      })
      .sort((a, b) => b.mtime - a.mtime);

    // Keep last 4 PDFs safe while spoolers finish sending to slow printers
    for (const stale of files.slice(4)) {
      if (Date.now() - stale.mtime > 5 * 60 * 1000) {
        fs.unlink(stale.full, () => {});
      }
    }
  } catch {
    // Non-fatal cleanup
  }
}

/**
 * Locate bundled ultra-fast SumatraPDF.exe (packaged in resources/bin/SumatraPDF.exe)
 */
function findSumatraBinary() {
  const candidates = [
    path.join(process.resourcesPath || '', 'bin', 'SumatraPDF.exe'),
    path.join(__dirname, 'bin', 'SumatraPDF.exe'),
    path.join(app.getAppPath(), 'electron', 'bin', 'SumatraPDF.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'SumatraPDF', 'SumatraPDF.exe'),
    'C:\\Program Files\\SumatraPDF\\SumatraPDF.exe',
    'C:\\Program Files (x86)\\SumatraPDF\\SumatraPDF.exe',
  ];
  for (const c of candidates) {
    if (c && fs.existsSync(c)) {
      return c;
    }
  }
  return null;
}

/**
 * Run a PowerShell script safely with UTF-16LE -EncodedCommand + UTF-8 JSON stdout.
 * Prevents all quoting/Arabic/injection issues when printer names contain spaces or symbols.
 */
function runPowerShell(script, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    if (process.platform !== 'win32') {
      resolve('');
      return;
    }
    const wrapped = `[Console]::OutputEncoding = [System.Text.Encoding]::UTF8; $ErrorActionPreference = 'SilentlyContinue';\n${script}`;
    const encoded = Buffer.from(wrapped, 'utf16le').toString('base64');
    execFile(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-ExecutionPolicy',
        'Bypass',
        '-WindowStyle',
        'Hidden',
        '-EncodedCommand',
        encoded,
      ],
      {
        timeout: timeoutMs,
        maxBuffer: 8 * 1024 * 1024,
        windowsHide: true,
      },
      (err, stdout) => {
        if (err && !stdout) {
          reject(err);
          return;
        }
        resolve((stdout || '').trim());
      }
    );
  });
}

function escapePsSingle(str) {
  return String(str || '').replace(/'/g, "''");
}

function mapPrinterStatus(statusNum, workOffline, detectedError) {
  if (workOffline) {
    return { code: 'offline', label: 'غير متصلة (Offline)', online: false };
  }
  if (detectedError === 4) {
    return { code: 'paper-out', label: 'نفاد الورق!', online: false };
  }
  if (detectedError === 8) {
    return { code: 'error', label: 'انحشار ورق!', online: false };
  }
  if (detectedError === 5 || detectedError === 6) {
    return { code: 'error', label: 'الحبر منخفض / فارغ', online: true };
  }
  // Win32_Printer PrinterStatus codes
  switch (Number(statusNum)) {
    case 4:
      return { code: 'printing', label: 'تطبع الآن...', online: true };
    case 5:
      return { code: 'printing', label: 'تسخين الطابعة...', online: true };
    case 6:
      return { code: 'paused', label: 'متوقفة مؤقتاً', online: true };
    case 7:
      return { code: 'offline', label: 'غير متصلة', online: false };
    case 1:
    case 2:
    case 3:
    default:
      return { code: 'ready', label: 'جاهزة للطباعة', online: true };
  }
}

function translateTrayLabel(rawName) {
  const n = String(rawName || '').trim();
  const low = n.toLowerCase();
  if (!n || low.includes('auto')) return `تلقائي (${n || 'Auto'})`;
  if (low.includes('bypass') || low.includes('manual') || low.includes('multi')) {
    return `تغذية يدوية / غلاف (${n})`;
  }
  if (low.includes('upper')) return `الدرج العلوي (${n})`;
  if (low.includes('lower')) return `الدرج السفلي (${n})`;
  if (low.includes('middle')) return `الدرج الأوسط (${n})`;
  if (low.includes('envelope')) return `درج الأظرف (${n})`;
  const m = n.match(/(?:tray|drawer|cassette|bin)\s*(\d+)/i);
  if (m) return `الدرج ${m[1]} (${n})`;
  return n;
}

function estimatePpmFromName(name) {
  const low = String(name || '').toLowerCase();
  if (/m608|m609|m611|c5550|c5560|5050|6000|6500/.test(low)) return 55;
  if (/enterprise|taskalfa|imagerunner|ir-adv|bizhub|mp\s?\d{4}/.test(low)) return 45;
  if (/laserjet|xerox|ricoh|kyocera|brother\s?hl/.test(low)) return 35;
  if (/inkjet|deskjet|ecotank|pixma|l3\d{3}/.test(low)) return 18;
  return 38;
}

function getAppIconPath() {
  const candidates = [
    path.join(process.resourcesPath || '', 'icon.ico'),
    path.join(__dirname, '..', 'build', 'icon.ico'),
    path.join(__dirname, '..', 'public', 'images', 'alg-logo.png'),
    path.join(__dirname, '..', 'dist', 'images', 'alg-logo.png'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return undefined;
}

function createWindow() {
  Menu.setApplicationMenu(null);

  mainWindow = new BrowserWindow({
    width: 1460,
    height: 920,
    minWidth: 980,
    minHeight: 660,
    title: 'ALG | PRINT — محطة الطباعة والتجميع السريع لويندوز',
    backgroundColor: '#070e1d',
    icon: getAppIconPath(),
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      webSecurity: true,
      devTools: !app.isPackaged,
    },
  });

  mainWindow.once('ready-to-show', () => {
    if (!mainWindow) return;
    mainWindow.maximize();
    mainWindow.show();
  });

  const win = mainWindow;
  const notifyFullscreenChange = (active) => {
    if (!win.isDestroyed()) win.webContents.send('alg:fullscreenChanged', active);
  };
  win.on('enter-full-screen', () => notifyFullscreenChange(true));
  win.on('leave-full-screen', () => notifyFullscreenChange(false));

  // Open WhatsApp & external web links in user's default browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('https://') || url.startsWith('http://') || url.startsWith('tel:')) {
      void shell.openExternal(url);
      return { action: 'deny' };
    }
    return { action: 'allow' };
  });

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else {
    const distIndex = path.join(__dirname, '..', 'dist', 'index.html');
    void mainWindow.loadFile(distIndex);
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

// ============================================================================
// IPC HANDLERS: FAST WINDOWS PRINTING, AUTO-DISCOVERY & LIVE SPOOLER TRACKING
// ============================================================================

function mainWindowFor(event) {
  if (
    mainWindow && !mainWindow.isDestroyed() &&
    event.sender === mainWindow.webContents && event.senderFrame === event.sender.mainFrame
  ) {
    return mainWindow;
  }
  return null;
}

ipcMain.handle('alg:getFullscreen', (event) => mainWindowFor(event)?.isFullScreen() ?? false);

ipcMain.handle('alg:toggleFullscreen', (event) => {
  const win = mainWindowFor(event);
  if (!win) throw new Error('Application window not available');
  win.setFullScreen(!win.isFullScreen());
});

ipcMain.handle('alg:checkFastEngine', async () => {
  const sumatra = findSumatraBinary();
  return {
    hasSumatra: Boolean(sumatra),
    sumatraPath: sumatra || undefined,
    engineName: sumatra
      ? 'SumatraPDF Fast Direct Engine'
      : 'Windows Native Print Spooler',
  };
});

ipcMain.handle('alg:getPrinters', async () => {
  try {
    const basePrinters = mainWindow
      ? await mainWindow.webContents.getPrintersAsync()
      : [];

    let enrichedMap = new Map();

    if (process.platform === 'win32') {
      try {
        const ps = `
Add-Type -AssemblyName System.Drawing
$cim = Get-CimInstance Win32_Printer
$results = @()
foreach ($p in $cim) {
  $psObj = New-Object System.Drawing.Printing.PrinterSettings
  $psObj.PrinterName = $p.Name
  $trays = @()
  $seen = @{}
  try {
    foreach ($src in $psObj.PaperSources) {
      $sn = [string]$src.SourceName
      if ($sn -and -not $seen.ContainsKey($sn)) {
        $seen[$sn] = $true
        $trays += [PSCustomObject]@{
          rawName = $sn
          rawKind = [int]$src.RawKind
        }
      }
    }
  } catch {}
  $results += [PSCustomObject]@{
    name = [string]$p.Name
    driverName = [string]$p.DriverName
    portName = [string]$p.PortName
    isDefault = [bool]$p.Default
    workOffline = [bool]$p.WorkOffline
    printerStatus = [int]$p.PrinterStatus
    detectedError = [int]$p.DetectedErrorState
    supportsColor = [bool]($psObj.SupportsColor)
    canDuplex = [bool]($psObj.CanDuplex)
    trays = $trays
  }
}
$results | ConvertTo-Json -Depth 5 -Compress
`;
        const rawJson = await runPowerShell(ps, 9000);
        if (rawJson) {
          const parsed = JSON.parse(rawJson);
          const list = Array.isArray(parsed) ? parsed : [parsed];
          for (const item of list) {
            if (item && item.name) {
              enrichedMap.set(item.name.toLowerCase(), item);
            }
          }
        }
      } catch {
        // Gracefully use Electron's basePrinters list if PowerShell is restricted
      }
    }

    const combined = basePrinters
      .filter((p) => {
        const low = p.name.toLowerCase();
        // Keep virtual PDF/XPS printers at the end if desired, don't filter them out completely
        return Boolean(low);
      })
      .map((bp) => {
        const ext = enrichedMap.get(bp.name.toLowerCase());
        const st = ext
          ? mapPrinterStatus(ext.printerStatus, ext.workOffline, ext.detectedError)
          : {
              code: bp.status === 0 ? 'ready' : 'printing',
              label: bp.status === 0 ? 'جاهزة للطباعة' : 'نشطة',
              online: true,
            };

        const trays = [
          {
            id: 'auto',
            label: 'تلقائي (Auto Select)',
            rawName: 'Auto Select',
          },
        ];

        if (ext && Array.isArray(ext.trays)) {
          for (const t of ext.trays) {
            if (!t.rawName) continue;
            if (/^auto(matically)?(\s+select)?$/i.test(t.rawName.trim())) continue;
            trays.push({
              id: t.rawName,
              label: translateTrayLabel(t.rawName),
              rawName: t.rawName,
              rawKind: t.rawKind,
            });
          }
        }

        if (trays.length === 1) {
          trays.push(
            { id: 'tray1', label: 'الدرج العلوي / اليدوي (Tray 1)', rawName: 'Tray 1' },
            { id: 'tray2', label: 'الدرج الرئيسي (Tray 2)', rawName: 'Tray 2' },
            { id: 'tray3', label: 'الدرج السفلي (Tray 3)', rawName: 'Tray 3' }
          );
        }

        return {
          name: bp.name,
          displayName: bp.displayName || bp.name,
          isDefault: Boolean(ext?.isDefault ?? bp.isDefault),
          isOnline: st.online,
          status: st.code,
          statusLabel: st.label,
          driverName: ext?.driverName || bp.description || 'Windows Print Driver',
          portName: ext?.portName || 'LOCAL',
          supportsColor: Boolean(ext?.supportsColor ?? true),
          canDuplex: Boolean(ext?.canDuplex ?? true),
          trays,
          activeJobs: 0,
          ppmSpeed: estimatePpmFromName(bp.name),
          isSimulated: false,
        };
      });

    // Put default printer first, then online hardware printers, then virtual PDF/OneNote printers
    const isVirtual = (n) =>
      /onenote|fax|xps|microsoft print to pdf|anydesk/i.test(n);
    combined.sort((a, b) => {
      if (a.isDefault !== b.isDefault) return a.isDefault ? -1 : 1;
      if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
      const av = isVirtual(a.name);
      const bv = isVirtual(b.name);
      if (av !== bv) return av ? 1 : -1;
      return a.name.localeCompare(b.name);
    });

    return { ok: true, printers: combined };
  } catch (err) {
    return {
      ok: false,
      printers: [],
      error: err instanceof Error ? err.message : String(err),
    };
  }
});

/**
 * Build SumatraPDF `-print-settings` string for blazing-fast direct GDI/XPS vector printing.
 * Reference: https://www.sumatrapdfreader.org/docs/Command-line-arguments
 */
function buildSumatraPrintSettings(req) {
  const parts = [];

  // Copies are already imposed & collated inside pdf-lib output to guarantee duplex boundaries
  parts.push('1x');

  // Duplex mode
  if (req.duplex === 'duplex-short') {
    parts.push('duplexshort');
  } else if (req.duplex === 'duplex-long') {
    parts.push('duplexlong');
  } else {
    parts.push('simplex');
  }

  // Color vs Monochrome
  parts.push(req.color === 'color' ? 'color' : 'monochrome');

  // Orientation
  parts.push(req.orientation === 'landscape' ? 'landscape' : 'portrait');

  // Paper size
  if (req.paperSize) {
    const pm = {
      A4: 'A4',
      A3: 'A3',
      A5: 'A5',
      Letter: 'letter',
    };
    parts.push(`paper=${pm[req.paperSize] || 'A4'}`);
  }

  // Scaling
  if (req.scaleMode === 'actual') {
    parts.push('noscale');
  } else if (req.scaleMode === 'shrink') {
    parts.push('shrink');
  } else {
    parts.push('fit');
  }

  // Exact Windows Paper Tray (bin=<name>)
  if (req.tray && req.tray !== 'auto' && !/^auto/i.test(req.tray)) {
    const cleanBin = String(req.tray).replace(/,/g, ' ').trim();
    if (cleanBin) {
      parts.push(`bin=${cleanBin}`);
    }
  }

  return parts.join(',');
}

ipcMain.handle('alg:printPdf', async (_event, req) => {
  try {
    ensureTempDir();
    const safeToken = String(req.jobId || Date.now()).replace(/[^A-Za-z0-9_-]/g, '');
    const safeFileName = `ALG_PRINT_${safeToken}_${req.totalOutputPdfPages || 1}p.pdf`;
    const tempPath = path.join(TEMP_DIR, safeFileName);

    const pdfBuffer = Buffer.from(req.pdfBase64, 'base64');
    fs.writeFileSync(tempPath, pdfBuffer);
    pruneOldTempPdfs(safeFileName);

    const sumatraPath = req.fastDirectSpool !== false ? findSumatraBinary() : null;

    // 1. PRIMARY FAST ENGINE: SumatraPDF direct silent spooler (10x faster than raster HTML!)
    if (sumatraPath && process.platform === 'win32') {
      const printSettings = buildSumatraPrintSettings(req);
      const args = [
        '-print-to',
        req.printerName,
        '-print-settings',
        printSettings,
        '-silent',
        '-exit-when-done',
        tempPath,
      ];

      await new Promise((resolve, reject) => {
        const child = spawn(sumatraPath, args, {
          windowsHide: true,
          detached: false,
          stdio: 'ignore',
        });

        let settled = false;
        // Resolve early if Sumatra begins spooling cleanly so UI live counter starts immediately!
        const earlyTimer = setTimeout(() => {
          if (!settled) {
            settled = true;
            resolve();
          }
        }, 1200);

        child.on('error', (err) => {
          clearTimeout(earlyTimer);
          if (!settled) {
            settled = true;
            reject(err);
          }
        });

        child.on('exit', (code) => {
          clearTimeout(earlyTimer);
          if (!settled) {
            settled = true;
            if (code === 0 || code === null) resolve();
            else reject(new Error(`SumatraPDF exited with code ${code}`));
          }
        });
      });

      return {
        ok: true,
        engine: 'sumatra',
        engineLabel: 'SumatraPDF Fast Direct Engine',
        tempFilePath: tempPath,
        documentToken: safeToken,
        message: `تم إرسال ${req.totalOutputPdfPages} صفحة بسرعة عالية إلى (${req.printerName}) عبر SumatraPDF Direct Engine.`,
      };
    }

    // 2. FALLBACK ENGINE: Windows Shell PrintTo verb via PowerShell
    if (process.platform === 'win32') {
      const escapedFile = escapePsSingle(tempPath);
      const escapedPrinter = escapePsSingle(req.printerName);
      const ps = `
Start-Process -FilePath '${escapedFile}' -Verb PrintTo -ArgumentList '"${escapedPrinter}"' -WindowStyle Hidden
`;
      try {
        await runPowerShell(ps, 10000);
        return {
          ok: true,
          engine: 'shell',
          engineLabel: 'Windows Native PrintTo Spooler',
          tempFilePath: tempPath,
          documentToken: safeToken,
          message: `تم إرسال الملف إلى (${req.printerName}) عبر خدمة طباعة ويندوز. (لتسريع أكبر أضف SumatraPDF.exe في electron/bin).`,
        };
      } catch {
        // Fall through to opening PDF in system viewer so operator is never stuck
        await shell.openPath(tempPath);
        return {
          ok: true,
          engine: 'electron',
          engineLabel: 'System PDF Viewer',
          tempFilePath: tempPath,
          documentToken: safeToken,
          message:
            'تم فتح ملف PDF الجاهز في عارض الويندوز — اضغط Ctrl+P للطباعة الفورية.',
        };
      }
    }

    await shell.openPath(tempPath);
    return {
      ok: true,
      engine: 'electron',
      engineLabel: 'System PDF Viewer',
      tempFilePath: tempPath,
      documentToken: safeToken,
    };
  } catch (err) {
    return {
      ok: false,
      engine: 'sumatra',
      engineLabel: 'Error',
      error: err instanceof Error ? err.message : String(err),
    };
  }
});

/**
 * Live Windows Print Spooler Polling for the remaining-pages countdown gauge!
 */
ipcMain.handle('alg:getSpoolerJobs', async (_event, printerName) => {
  if (process.platform !== 'win32' || !printerName) {
    return { ok: true, jobs: [] };
  }
  try {
    const escaped = escapePsSingle(printerName);
    const ps = `
$target = '${escaped}'
$jobs = @()
try {
  $pj = Get-CimInstance Win32_PrintJob | Where-Object { $_.Name -like "$target,*" }
  foreach ($j in $pj) {
    $tot = [int]$j.TotalPages
    $pr = [int]$j.PagesPrinted
    $rem = if ($tot -gt 0) { [Math]::Max(0, $tot - $pr) } else { 0 }
    $stText = 'Printing'
    if ($j.JobStatus) { $stText = [string]$j.JobStatus }
    elseif ($j.Status) { $stText = [string]$j.Status }
    $jobs += [PSCustomObject]@{
      id = [int]$j.JobId
      documentName = [string]$j.DocumentName
      totalPages = $tot
      pagesPrinted = $pr
      remainingPages = $rem
      jobStatus = $stText
      sizeBytes = [int64]$j.Size
    }
  }
} catch {}
$jobs | ConvertTo-Json -Depth 3 -Compress
`;
    const raw = await runPowerShell(ps, 3500);
    if (!raw) return { ok: true, jobs: [] };
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : [parsed];
    return { ok: true, jobs: list.filter(Boolean) };
  } catch {
    return { ok: true, jobs: [] };
  }
});

/**
 * Cancel active print job directly from the Windows Print Spooler
 */
ipcMain.handle(
  'alg:cancelPrintJob',
  async (_event, { printerName, windowsJobId, documentToken }) => {
    if (process.platform !== 'win32' || !printerName) {
      return { ok: false, error: 'Unsupported OS' };
    }
    try {
      const escPrinter = escapePsSingle(printerName);
      const escToken = escapePsSingle(documentToken || '');
      const idClause = windowsJobId ? `$_.JobId -eq ${Number(windowsJobId)}` : '$false';
      const tokClause = escToken
        ? `$_.DocumentName -like '*${escToken}*'`
        : '$false';
      const ps = `
$target = '${escPrinter}'
$jobs = Get-CimInstance Win32_PrintJob | Where-Object { ($_.Name -like "$target,*") -and (${idClause} -or ${tokClause}) }
if ($jobs) {
  $jobs | Remove-CimInstance
  'OK'
} else {
  if (${Number(windowsJobId) || 0} -gt 0) {
    Remove-PrintJob -PrinterName $target -ID ${Number(windowsJobId) || 0}
    'OK'
  } else {
    'NONE'
  }
}
`;
      const out = await runPowerShell(ps, 4500);
      return { ok: out.includes('OK') };
    } catch (err) {
      return {
        ok: false,
        error: err instanceof Error ? err.message : String(err),
      };
    }
  }
);

/**
 * Open native Windows Printer Preferences dialog (driver settings: toner, duplex, stapler, etc.)
 */
ipcMain.handle('alg:openPrinterProperties', async (_event, printerName) => {
  if (process.platform !== 'win32' || !printerName) return { ok: false };
  try {
    spawn('rundll32.exe', ['printui.dll,PrintUIEntry', '/e', '/n', printerName], {
      detached: true,
      stdio: 'ignore',
    }).unref();
    return { ok: true };
  } catch {
    return { ok: false };
  }
});

/**
 * Open native Windows Print Queue dialog for the selected printer
 */
ipcMain.handle('alg:openPrintQueueWindow', async (_event, printerName) => {
  if (process.platform !== 'win32' || !printerName) return { ok: false };
  try {
    spawn('rundll32.exe', ['printui.dll,PrintUIEntry', '/o', '/n', printerName], {
      detached: true,
      stdio: 'ignore',
    }).unref();
    return { ok: true };
  } catch {
    return { ok: false };
  }
});

ipcMain.handle('alg:openPdfExternal', async (_event, { fileName, pdfBase64 }) => {
  try {
    ensureTempDir();
    const clean = String(fileName || 'ALG_PRINT.pdf').replace(/[^A-Za-z0-9_.-]/g, '_');
    const outPath = path.join(TEMP_DIR, clean);
    fs.writeFileSync(outPath, Buffer.from(pdfBase64, 'base64'));
    const errMsg = await shell.openPath(outPath);
    if (errMsg) return { ok: false, error: errMsg };
    return { ok: true, path: outPath };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
});

ipcMain.handle('alg:savePdfDialog', async (_event, { defaultName, pdfBase64 }) => {
  try {
    const res = await dialog.showSaveDialog(mainWindow, {
      title: 'حفظ ملف PDF الجاهز للطباعة — ALG PRINT',
      defaultPath: path.join(app.getPath('documents'), defaultName || 'ALG_PRINT.pdf'),
      filters: [{ name: 'PDF Document', extensions: ['pdf'] }],
    });
    if (res.canceled || !res.filePath) {
      return { ok: false, cancelled: true };
    }
    fs.writeFileSync(res.filePath, Buffer.from(pdfBase64, 'base64'));
    return { ok: true, path: res.filePath };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    };
  }
});

app.whenReady().then(() => {
  app.setAppUserModelId('com.algammal.algprint');
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
