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
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${total} ${total}" shape-rendering="crispEdges" style="background:#fff;border-radius:6px;border:1px solid #D9E7E0;flex-shrink:0;"><rect width="${total}" height="${total}" fill="#ffffff" />${rects.join('')}</svg>`;
  } catch {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 24 24" style="background:#fff;border-radius:6px;border:1px solid #D9E7E0;"></svg>`;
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
        ? `<img src="${m.photoUrl}" alt="" class="avatar-img" />`
        : `<div class="avatar-fallback">${escapeHtml((m.fullName || 'ئ')[0])}</div>`;

      return `
      <div class="card">
        <div class="card-head">
          <div class="brand">
            <img src="${resolvedLogo}" alt="logo" class="logo" />
            <div class="brand-text">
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
              <div class="person-meta">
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
      /* Exact CR80 / National ID Card (ISO/IEC 7810 ID-1): 85.6mm x 54mm — fits 10 cards per A4 page */
      @page {
        size: A4 portrait;
        margin: 7mm 10mm;
      }
      * {
        box-sizing: border-box;
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
      body {
        font-family: 'Vazirmatn', system-ui, sans-serif;
        background: #F4F8F6;
        color: #0F2620;
        margin: 0;
        padding: 16px;
        direction: rtl;
      }
      .toolbar {
        max-width: 190mm;
        margin: 0 auto 14px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        background: #fff;
        padding: 12px 16px;
        border-radius: 16px;
        border: 1px solid #D9E7E0;
      }
      .toolbar h2 { margin: 0; font-size: 14px; color: #047857; }
      .toolbar p { margin: 3px 0 0; font-size: 11px; color: #475569; line-height: 1.5; }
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
        white-space: nowrap;
      }
      .grid {
        margin: 0 auto;
        display: grid;
        grid-template-columns: ${isSingle ? '85.6mm' : 'repeat(2, 85.6mm)'};
        justify-content: center;
        gap: 2.5mm 6mm;
      }
      .card {
        width: 85.6mm;
        height: 54mm;
        background: #ffffff;
        border: 0.45mm solid #059669;
        border-radius: 3.18mm;
        outline: 0.25mm dashed #CBD5E1;
        outline-offset: 0.55mm;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        break-inside: avoid;
        page-break-inside: avoid;
        box-shadow: 0 2px 8px rgba(6, 78, 59, 0.08);
      }
      .card-head {
        height: 12.2mm;
        flex-shrink: 0;
        background: linear-gradient(135deg, #064E3B 0%, #059669 65%, #10B981 100%);
        color: #fff;
        padding: 0 2.8mm;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 2mm;
      }
      .brand {
        display: flex;
        align-items: center;
        gap: 2mm;
        min-width: 0;
      }
      .brand-text {
        min-width: 0;
      }
      .logo {
        width: 8.2mm;
        height: 8.2mm;
        object-fit: contain;
        background: #fff;
        border-radius: 1.8mm;
        padding: 0.6mm;
        flex-shrink: 0;
      }
      .org-name {
        font-size: 8.2pt;
        font-weight: 800;
        line-height: 1.15;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .branch-name {
        font-size: 6.3pt;
        opacity: 0.92;
        line-height: 1.15;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .card-tag {
        background: rgba(255,255,255,0.2);
        border: 0.25mm solid rgba(255,255,255,0.38);
        color: #fff;
        padding: 0.55mm 2.1mm;
        border-radius: 999px;
        font-size: 6.3pt;
        font-weight: 700;
        white-space: nowrap;
        flex-shrink: 0;
      }
      .card-body {
        flex: 1;
        min-height: 0;
        padding: 2mm 2.6mm;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 2.2mm;
      }
      .info-col {
        flex: 1;
        min-width: 0;
        height: 100%;
        display: flex;
        flex-direction: column;
        justify-content: space-between;
      }
      .person-row {
        display: flex;
        align-items: center;
        gap: 2mm;
        min-width: 0;
      }
      .avatar-img {
        width: 10mm;
        height: 10mm;
        border-radius: 2.2mm;
        object-fit: cover;
        border: 0.35mm solid #D9E7E0;
        flex-shrink: 0;
      }
      .avatar-fallback {
        width: 10mm;
        height: 10mm;
        border-radius: 2.2mm;
        background: linear-gradient(135deg, #059669, #10B981);
        color: #fff;
        font-weight: 800;
        font-size: 10.5pt;
        display: flex;
        align-items: center;
        justify-content: center;
        flex-shrink: 0;
      }
      .person-meta {
        min-width: 0;
        flex: 1;
      }
      .member-name {
        font-size: 8.6pt;
        font-weight: 800;
        color: #0F2620;
        line-height: 1.25;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .member-dept {
        font-size: 6.4pt;
        color: #047857;
        font-weight: 700;
        margin-top: 0.35mm;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .creds-box {
        background: #ECFDF5;
        border: 0.35mm solid #6EE7B7;
        border-radius: 2mm;
        padding: 1.25mm 2mm;
      }
      .cred-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1.5mm;
        font-size: 6.3pt;
        line-height: 1.45;
      }
      .cred-row.pass-row {
        margin-top: 0.75mm;
        padding-top: 0.75mm;
        border-top: 0.25mm dashed #A7F3D0;
      }
      .cred-label {
        color: #1E293B;
        font-weight: 700;
        white-space: nowrap;
      }
      .cred-val {
        font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
        font-weight: 800;
        color: #064E3B;
        font-size: 7.4pt;
        letter-spacing: 0.2px;
        white-space: nowrap;
      }
      .cred-val.pass {
        background: #ffffff;
        padding: 0.2mm 1.8mm;
        border-radius: 1.3mm;
        border: 0.35mm solid #059669;
        color: #064E3B;
        font-size: 8pt;
        letter-spacing: 0.7px;
      }
      .meta-line {
        font-size: 6pt;
        color: #64748B;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .qr-col {
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .qr-col svg {
        width: 21mm !important;
        height: 21mm !important;
        display: block;
        border-radius: 1.8mm !important;
      }
      @media print {
        html, body {
          width: 100%;
          background: #fff;
          margin: 0;
          padding: 0;
        }
        .toolbar { display: none !important; }
        .grid { margin: 0 auto; }
        .card { box-shadow: none; }
      }
    </style>
  </head>
  <body>
    <div class="toolbar">
      <div>
        <h2>${escapeHtml(docTitle)} (${membersList.length} کارت)</h2>
        <p>قیاسی ستانداردی کارتی نیشتیمانی (85.6 × 54 ملم — CR80) بۆ جێبوونەوە لە باجی ئاسایی • لە کاتی چاپکردندا <strong>Scale</strong> لەسەر <strong>100% / Default</strong> دابنێ.</p>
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
