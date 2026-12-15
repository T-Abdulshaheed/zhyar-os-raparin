import QRCode from 'qrcode';

export function generateMemberPassword(length = 6): string {
  const digits = '23456789';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += digits[Math.floor(Math.random() * digits.length)];
  }
  return result;
}

function escapeHtml(str: unknown): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildQrSvgString(value: string, size = 82): string {
  const payload = String(value || 'ZHYAR-OS').trim() || 'ZHYAR-OS';
  try {
    const qr = QRCode.create(payload, { errorCorrectionLevel: 'M' });
    const count = qr.modules.size;
    const quiet = 2;
    const total = count + quiet * 2;
    const rects: string[] = [];
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.modules.get(r, c)) {
          rects.push(`<rect x="${c + quiet}" y="${r + quiet}" width="1.02" height="1.02" fill="#064E3B" />`);
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges" style="background:#fff;border-radius:8px;border:1px solid #D9E7E0;flex-shrink:0;"><rect width="${total}" height="${total}" fill="#ffffff" />${rects.join('')}</svg>`;
  } catch {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" style="background:#fff;border-radius:8px;border:1px solid #D9E7E0;"></svg>`;
  }
}

export function printMembershipCards(
  membersList: any[],
  getDeptName: (id?: string) => string,
  orgSettings: any,
  docTitle = 'کارتی فەرمی ئەندامان'
): boolean {
  if (!membersList || membersList.length === 0) return false;
  const win = window.open('', '_blank', 'width=1050,height=800');
  if (!win) return false;

  const resolvedLogo = orgSettings?.logoUrl || `${window.location.origin}/zhyar-logo.png`;
  const orgName = escapeHtml(orgSettings?.orgName || 'ڕێکخراوی ژیار');
  const branchName = escapeHtml(orgSettings?.branchName || 'لقی ڕاپەڕین');
  const isSingle = membersList.length === 1;

  const cardsHtml = membersList
    .map((m: any) => {
      const qrSvg = buildQrSvgString(String(m.membershipNumber || m.id || 'ZHYAR'), 84);
      const avatarHtml = m.photoUrl
        ? `<img src="${m.photoUrl}" alt="" style="width:48px;height:48px;border-radius:12px;object-fit:cover;border:1.5px solid #D9E7E0;flex-shrink:0;" />`
        : `<div style="width:48px;height:48px;border-radius:12px;background:linear-gradient(135deg,#059669,#10B981);color:#fff;font-weight:800;font-size:18px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">${escapeHtml((m.fullName || 'ئ')[0])}</div>`;

      return `
      <div class="card">
        <div class="card-head">
          <div class="brand">
            <img src="${resolvedLogo}" alt="logo" class="logo" />
            <div>
              <div class="org-name">${orgName}</div>
              <div class="branch-name">${branchName}</div>
            </div>
          </div>
          <span class="card-tag">کارتی ئەندامێتی</span>
        </div>

        <div class="card-body">
          <div class="info-col">
            <div class="person-row">
              ${avatarHtml}
              <div>
                <div class="member-name">${escapeHtml(m.fullName || '—')}</div>
                <div class="member-dept">${escapeHtml(getDeptName(m.departmentId))} • ${escapeHtml(m.zhyarRole || 'ئەندام')}</div>
              </div>
            </div>

            <div class="creds-box">
              <div class="cred-row">
                <span class="cred-label">ژمارەی ئەندامێتی:</span>
                <span class="cred-val" dir="ltr">${escapeHtml(m.membershipNumber || '—')}</span>
              </div>
              <div class="cred-row pass-row">
                <span class="cred-label">پاسوۆردی داخڵبوون:</span>
                <span class="cred-val pass" dir="ltr">${escapeHtml(m.loginPassword || '—')}</span>
              </div>
            </div>

            <div class="meta-line">
              ساڵی پەیوەندی: <strong>${escapeHtml(m.joiningYear || (m.joiningDate ? String(m.joiningDate).slice(0, 4) : '—'))}</strong>
              ${m.phone ? ` • مۆبایل: <strong dir="ltr">${escapeHtml(m.phone)}</strong>` : ''}
            </div>
          </div>
          <div class="qr-col">
            ${qrSvg}
          </div>
        </div>
      </div>`;
    })
    .join('');

  const html = `<!doctype html>
<html lang="ckb" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <title>${escapeHtml(docTitle)}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;700;800&display=swap" rel="stylesheet" />
    <style>
      @page { size: A4 portrait; margin: 10mm; }
      * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
      body {
        font-family: 'Vazirmatn', system-ui, sans-serif;
        background: #F4F8F6;
        color: #0F2620;
        margin: 0;
        padding: 16px;
        direction: rtl;
      }
      .toolbar {
        max-width: 920px;
        margin: 0 auto 18px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        background: #fff;
        padding: 12px 16px;
        border-radius: 16px;
        border: 1px solid #D9E7E0;
      }
      .toolbar h2 { margin: 0; font-size: 15px; color: #047857; }
      .toolbar p { margin: 2px 0 0; font-size: 11px; color: #64748B; }
      .btn-print {
        background: linear-gradient(90deg, #059669, #10B981);
        color: #fff;
        border: none;
        padding: 9px 18px;
        border-radius: 999px;
        font-family: inherit;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
      }
      .grid {
        max-width: 920px;
        margin: 0 auto;
        display: grid;
        grid-template-columns: ${isSingle ? 'minmax(320px, 440px)' : 'repeat(2, 1fr)'};
        justify-content: ${isSingle ? 'center' : 'stretch'};
        gap: 14px;
      }
      .card {
        background: #ffffff;
        border: 2px solid #059669;
        border-radius: 18px;
        overflow: hidden;
        break-inside: avoid;
        page-break-inside: avoid;
        box-shadow: 0 4px 12px rgba(6, 78, 59, 0.08);
      }
      .card-head {
        background: linear-gradient(135deg, #064E3B 0%, #059669 65%, #10B981 100%);
        color: #fff;
        padding: 10px 14px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .brand { display: flex; align-items: center; gap: 9px; }
      .logo {
        width: 34px;
        height: 34px;
        object-fit: contain;
        background: #fff;
        border-radius: 9px;
        padding: 3px;
      }
      .org-name { font-size: 12px; font-weight: 800; line-height: 1.25; }
      .branch-name { font-size: 10px; opacity: 0.9; }
      .card-tag {
        background: rgba(255,255,255,0.2);
        border: 1px solid rgba(255,255,255,0.35);
        color: #fff;
        padding: 3px 9px;
        border-radius: 999px;
        font-size: 10px;
        font-weight: 700;
        white-space: nowrap;
      }
      .card-body {
        padding: 12px 14px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }
      .info-col { flex: 1; min-width: 0; }
      .person-row {
        display: flex;
        align-items: center;
        gap: 10px;
        margin-bottom: 9px;
      }
      .member-name {
        font-size: 13.5px;
        font-weight: 800;
        color: #0F2620;
        line-height: 1.3;
      }
      .member-dept {
        font-size: 10.5px;
        color: #047857;
        font-weight: 600;
        margin-top: 2px;
      }
      .creds-box {
        background: #ECFDF5;
        border: 1.5px solid #6EE7B7;
        border-radius: 10px;
        padding: 8px 10px;
        margin-bottom: 7px;
      }
      .cred-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 11px;
        line-height: 1.75;
      }
      .cred-row.pass-row {
        margin-top: 3px;
        padding-top: 4px;
        border-top: 1px dashed #A7F3D0;
      }
      .cred-label { color: #1E293B; font-weight: 700; }
      .cred-val {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-weight: 800;
        color: #064E3B;
        font-size: 12px;
        letter-spacing: 0.4px;
      }
      .cred-val.pass {
        background: #ffffff;
        padding: 2px 9px;
        border-radius: 7px;
        border: 1.5px solid #059669;
        color: #064E3B;
        font-size: 13px;
        letter-spacing: 1px;
      }
      .meta-line {
        font-size: 10px;
        color: #64748B;
      }
      .qr-col { flex-shrink: 0; display: flex; align-items: center; }
      @media print {
        body { background: #fff; padding: 0; }
        .toolbar { display: none !important; }
        .card { box-shadow: none; }
      }
    </style>
  </head>
  <body>
    <div class="toolbar">
      <div>
        <h2>${escapeHtml(docTitle)} (${membersList.length} کارت)</h2>
        <p>هەر کارتێک ژمارەی ئەندامێتی و پاسوۆردی داخڵبوونی تێدایە</p>
      </div>
      <button class="btn-print" onclick="window.print()">چاپکردن / پاشەکەوت وەک PDF</button>
    </div>
    <div class="grid">
      ${cardsHtml}
    </div>
    <script>
      window.onload = function() {
        setTimeout(function() { window.print(); }, 450);
      };
    </script>
  </body>
</html>`;

  win.document.open();
  win.document.write(html);
  win.document.close();
  return true;
}
