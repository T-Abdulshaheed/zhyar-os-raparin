import * as XLSX from 'xlsx';
import JSZip from 'jszip';

export interface ImportedMemberRow {
  fullName: string;
  phone: string;
  email: string;
  zhyarRole: string;
  address: string;
  birthDate: string;
  certificate: string;
  specialty: string;
  occupationWorkplace: string;
  joiningYear: string;
  departmentName: string;
  membershipNumber: string;
  loginPassword: string;
  status: string;
  notes: string;
}

const VALID_STATUSES = ['چالاک', 'ناچالاک', 'هەڵپەسێردراو'];

function normalizeText(val: unknown): string {
  return String(val ?? '')
    .replace(/\uFEFF/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function detectColumnKey(header: string): keyof ImportedMemberRow | null {
  const h = header.toLowerCase().trim();
  if (!h) return null;
  if (/(ناوی سیانی|ناوی تەواو|ناو|ئەندام|الاسم|full\s*name|name)/.test(h) && !/(ناونیشان|ئەندامی بەش|بەش|address|department)/.test(h)) {
    return 'fullName';
  }
  if (/(ئەندامی بەش|بەش|القسم|department|dept)/.test(h)) {
    return 'departmentName';
  }
  if (/(ژمارەی ئەندامێتی|کۆدی ئەندام|کۆد|membership|member\s*id|code|رقم العضوية)/.test(h)) {
    return 'membershipNumber';
  }
  if (/(ژ\.مۆبایل|مۆبایل|تەلەفۆن|ژمارە مۆبایل|هاتف|جوال|phone|mobile|tel)/.test(h)) {
    return 'phone';
  }
  if (/(ئیمەیڵ|ئیمێڵ|ئیمەیل|البريد|email|e-mail|mail)/.test(h)) {
    return 'email';
  }
  if (/(ئەرک لە ژیار|ئەرک|پلە|role|position|duty|مهمة)/.test(h)) {
    return 'zhyarRole';
  }
  if (/(ناونیشان|شوێن|شار|العنوان|address|location|city)/.test(h) && !/(کارکردن|workplace)/.test(h)) {
    return 'address';
  }
  if (/(ڕێکەوتی لەدایکبوون|بەرواری لەدایکبوون|لەدایکبوون|تاريخ الميلاد|birth|dob)/.test(h)) {
    return 'birthDate';
  }
  if (/(بڕوانامە|شهادة|certificate|degree|education)/.test(h)) {
    return 'certificate';
  }
  if (/(پسپۆڕی|پسپۆری|التخصص|specialty|major|specialization)/.test(h)) {
    return 'specialty';
  }
  if (/(پیشە|شوێنی کارکردن|کار|الوظيفة|occupation|workplace|job)/.test(h)) {
    return 'occupationWorkplace';
  }
  if (/(ساڵی پەیوەندی|پەیوەندی بە ڕێکخراو|پەیوەندیکردن|ساڵ|تاريخ الانضمام|joining\s*year|join)/.test(h)) {
    return 'joiningYear';
  }
  if (/(دۆخ|الحالة|status)/.test(h)) {
    return 'status';
  }
  if (/(تێبینی|ملاحظات|note|notes|remark)/.test(h)) {
    return 'notes';
  }
  return null;
}

function normalizeStatus(val: string): string {
  const v = val.trim();
  if (VALID_STATUSES.includes(v)) return v;
  if (/(ناچالاک|inactive|غير نشط)/i.test(v)) return 'ناچالاک';
  if (/(هەڵپەسێردراو|suspended|معلق)/i.test(v)) return 'هەڵپەسێردراو';
  return 'چالاک';
}

function mapMatrixToMembers(matrix: string[][]): ImportedMemberRow[] {
  const cleanedRows = matrix
    .map((row: string[]) => row.map((cell: string) => normalizeText(cell)))
    .filter((row: string[]) => row.some((c: string) => c.length > 0));

  if (cleanedRows.length === 0) return [];

  const currentYear = String(new Date().getFullYear());
  const firstRow = cleanedRows[0];
  const mappedHeaders = firstRow.map((h: string) => detectColumnKey(h));
  const recognizedCount = mappedHeaders.filter((k: keyof ImportedMemberRow | null) => k !== null).length;

  const hasHeaderRow = recognizedCount >= 1 && (recognizedCount >= 2 || mappedHeaders.includes('fullName'));
  const dataRows = hasHeaderRow ? cleanedRows.slice(1) : cleanedRows;

  const results: ImportedMemberRow[] = [];

  for (const row of dataRows) {
    const item: ImportedMemberRow = {
      fullName: '',
      phone: '',
      email: '',
      zhyarRole: '',
      address: '',
      birthDate: '',
      certificate: '',
      specialty: '',
      occupationWorkplace: '',
      joiningYear: currentYear,
      departmentName: '',
      membershipNumber: '',
      loginPassword: '',
      status: 'چالاک',
      notes: '',
    };

    if (hasHeaderRow) {
      row.forEach((cell: string, idx: number) => {
        const key = mappedHeaders[idx];
        if (!key || !cell) return;
        if (key === 'status') item.status = normalizeStatus(cell);
        else if (key === 'email') item.email = cell.toLowerCase();
        else item[key] = cell;
      });
    } else {
      const nonEmpty = row.filter((c: string) => c.length > 0);
      if (nonEmpty.length === 0) continue;
      const startIdx = /^\d{1,4}$/.test(nonEmpty[0]) && nonEmpty.length > 1 ? 1 : 0;
      const fields = nonEmpty.slice(startIdx);
      item.fullName = fields[0] || '';
      for (let i = 1; i < fields.length; i++) {
        const val = fields[i];
        if (val.includes('@') && !item.email) {
          item.email = val.toLowerCase();
        } else if (/^[+\d\s()-]{7,}$/.test(val) && !item.phone) {
          item.phone = val;
        } else if (/^(19|20)\d{2}$/.test(val) && item.joiningYear === currentYear) {
          item.joiningYear = val;
        } else if (/^ZHY-/i.test(val) && !item.membershipNumber) {
          item.membershipNumber = val.toUpperCase();
        } else if (!item.zhyarRole) {
          item.zhyarRole = val;
        } else if (!item.address) {
          item.address = val;
        } else if (!item.certificate) {
          item.certificate = val;
        } else if (!item.specialty) {
          item.specialty = val;
        } else if (!item.occupationWorkplace) {
          item.occupationWorkplace = val;
        }
      }
    }

    if (item.fullName.trim().length >= 2) {
      results.push(item);
    }
  }

  return results;
}

async function parseExcelOrCsv(file: File): Promise<ImportedMemberRow[]> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) return [];
  const sheet = workbook.Sheets[firstSheetName];
  const rawMatrix = XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    defval: '',
    raw: false,
  }) as unknown[][];
  const matrix: string[][] = rawMatrix.map((row: unknown[]) =>
    Array.isArray(row) ? row.map((cell: unknown) => normalizeText(cell)) : []
  );
  return mapMatrixToMembers(matrix);
}

function extractXmlText(node: Element): string {
  const texts = Array.from(node.getElementsByTagNameNS('*', 't'));
  return normalizeText(texts.map((t: Element) => t.textContent || '').join(''));
}

async function parseWordDocx(file: File): Promise<ImportedMemberRow[]> {
  const buffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(buffer);
  const docXmlFile = zip.file('word/document.xml');
  if (!docXmlFile) {
    throw new Error('فایلی Word تەواو نییە یان فۆرماتەکەی پشتگیری نەکراوە (.docx بەکاربهێنە).');
  }
  const xmlString = await docXmlFile.async('string');
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlString, 'application/xml');

  const tables = Array.from(xmlDoc.getElementsByTagNameNS('*', 'tbl'));
  const tableMatrix: string[][] = [];
  for (const tbl of tables) {
    const rows = Array.from(tbl.getElementsByTagNameNS('*', 'tr'));
    for (const tr of rows) {
      const cells = Array.from(tr.getElementsByTagNameNS('*', 'tc'));
      const rowValues = cells.map((tc: Element) => extractXmlText(tc));
      if (rowValues.some((v: string) => v.length > 0)) {
        tableMatrix.push(rowValues);
      }
    }
  }

  if (tableMatrix.length > 0) {
    const parsedFromTables = mapMatrixToMembers(tableMatrix);
    if (parsedFromTables.length > 0) return parsedFromTables;
  }

  const paragraphs = Array.from(xmlDoc.getElementsByTagNameNS('*', 'p'));
  const lineMatrix: string[][] = [];
  for (const p of paragraphs) {
    const line = extractXmlText(p);
    if (!line) continue;
    const parts = line
      .split(/\t|\||،|,|\s+-\s+|\s+—\s+/)
      .map((part: string) => part.trim())
      .filter((part: string) => part.length > 0);
    if (parts.length > 0) {
      lineMatrix.push(parts);
    }
  }

  return mapMatrixToMembers(lineMatrix);
}

export async function parseMembersFile(file: File): Promise<ImportedMemberRow[]> {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') {
    return parseExcelOrCsv(file);
  }
  if (ext === 'docx') {
    return parseWordDocx(file);
  }
  if (ext === 'doc') {
    throw new Error('تکایە فایلی Word بە فۆرماتی نوێ (.docx) پاشەکەوت بکە و باربکە.');
  }
  throw new Error('تەنها فایلەکانی Excel (.xlsx, .xls, .csv) و Word (.docx) پشتگیری دەکرێن.');
}

export function downloadMembersExcelTemplate(): void {
  const headers = [
    'ناوی سیانی',
    'ژ.مۆبایل',
    'ئیمەیڵ',
    'ئەندامی بەش',
    'ئەرک لە ژیار',
    'ناونیشان',
    'ڕێکەوتی لەدایکبوون',
    'بڕوانامە',
    'پسپۆڕی',
    'پیشە و شوێنی کارکردن',
    'ساڵی پەیوەندی بە ڕێکخراو',
    'دۆخ',
  ];
  const sampleRows = [
    [
      'ئارام محەمەد عەلی',
      '07501234567',
      'aram@example.com',
      'ڕاگەیاندن',
      'ئەندامی بەش',
      'ڕانیە - گەڕەکی ڕاپەڕین',
      '1998-05-14',
      'بەکالۆریۆس',
      'زمانی عەرەبی',
      'مامۆستا - قوتابخانەی فام',
      '2022',
      'چالاک',
    ],
    [
      'هێلین ئەحمەد کەریم',
      '07709876543',
      'helin@example.com',
      'پەروەردە',
      'بەرپرسی چالاکی',
      'قەڵادزێ',
      '2000-09-22',
      'دبلۆم',
      'کارگێڕی',
      'فەرمانبەر',
      '2024',
      'چالاک',
    ],
  ];
  const ws = XLSX.utils.aoa_to_sheet([headers, ...sampleRows]);
  ws['!cols'] = headers.map(() => ({ wch: 22 }));
  const wb = XLSX.utils.book_new();
  wb.Workbook = { Views: [{ RTL: true }] };
  XLSX.utils.book_append_sheet(wb, ws, 'ئەندامان');
  XLSX.writeFile(wb, 'نموونەی-ئەندامانی-ژیار.xlsx');
}

export function exportMembersWorkbook(
  filename: string,
  sheetTitle: string,
  membersList: any[],
  getDeptName: (id?: string) => string
): void {
  const headers = [
    '#',
    'ژمارەی ئەندامێتی',
    'پاسوۆردی داخڵبوون',
    'ناوی سیانی',
    'ژ.مۆبایل',
    'ئەندامی بەش',
    'ئەرک لە ژیار',
    'ناونیشان',
    'ڕێکەوتی لەدایکبوون',
    'بڕوانامە',
    'پسپۆڕی',
    'پیشە و شوێنی کارکردن',
    'ساڵی پەیوەندی بە ڕێکخراو',
    'ئیمەیڵ',
    'دۆخ',
  ];
  const rows = membersList.map((m: any, idx: number) => [
    idx + 1,
    m.membershipNumber || '',
    m.loginPassword || '',
    m.fullName || '',
    m.phone || '',
    getDeptName(m.departmentId),
    m.zhyarRole || '',
    m.address || '',
    m.birthDate || '',
    m.certificate || '',
    m.specialty || '',
    m.occupationWorkplace || '',
    m.joiningYear || (m.joiningDate ? String(m.joiningDate).slice(0, 4) : ''),
    m.email || '',
    m.status || 'چالاک',
  ]);
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  ws['!cols'] = [
    { wch: 5 },
    { wch: 18 },
    { wch: 24 },
    { wch: 16 },
    { wch: 18 },
    { wch: 18 },
    { wch: 22 },
    { wch: 16 },
    { wch: 16 },
    { wch: 18 },
    { wch: 24 },
    { wch: 14 },
    { wch: 22 },
    { wch: 12 },
  ];
  const wb = XLSX.utils.book_new();
  wb.Workbook = { Views: [{ RTL: true }] };
  const safeSheetName = sheetTitle.replace(/[\\/?*[\]:]/g, '').slice(0, 30) || 'ئەندامان';
  XLSX.utils.book_append_sheet(wb, ws, safeSheetName);
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

function escapeHtml(str: unknown): string {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function exportDepartmentMembersToPdf(
  department: any,
  deptMembers: any[],
  orgSettings: any
): boolean {
  const win = window.open('', '_blank', 'width=1100,height=780');
  if (!win) return false;

  const today = new Date().toISOString().split('T')[0];
  const rowsHtml = deptMembers
    .map(
      (m: any, idx: number) => `
      <tr>
        <td>${idx + 1}</td>
        <td style="font-weight:700">${escapeHtml(m.fullName || '—')}</td>
        <td dir="ltr">${escapeHtml(m.phone || '—')}</td>
        <td>${escapeHtml(m.zhyarRole || '—')}</td>
        <td>${escapeHtml(m.address || '—')}</td>
        <td>${escapeHtml(m.birthDate || '—')}</td>
        <td>${escapeHtml(m.certificate || '—')}</td>
        <td>${escapeHtml(m.specialty || '—')}</td>
        <td>${escapeHtml(m.occupationWorkplace || '—')}</td>
        <td>${escapeHtml(m.joiningYear || (m.joiningDate ? String(m.joiningDate).slice(0, 4) : '—'))}</td>
      </tr>`
    )
    .join('');

  const resolvedLogo = orgSettings?.logoUrl || `${window.location.origin}/zhyar-logo.png`;
  const logoHtml = `<img src="${resolvedLogo}" alt="logo" style="width:58px;height:58px;object-fit:contain;border-radius:14px;border:1.5px solid #10B981;padding:4px;background:#F8FBF9;" />`;

  const html = `<!doctype html>
<html lang="ckb" dir="rtl">
  <head>
    <meta charset="UTF-8" />
    <title>لیستی ئەندامانی بەشی ${escapeHtml(department?.name || '')}</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Vazirmatn:wght@400;600;700;800&display=swap" rel="stylesheet" />
    <style>
      @page { size: A4 landscape; margin: 12mm; }
      body {
        font-family: 'Vazirmatn', system-ui, sans-serif;
        color: #162C25;
        background: #fff;
        margin: 0;
        padding: 16px;
        direction: rtl;
      }
      .header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 3px solid #047857;
        padding-bottom: 12px;
        margin-bottom: 16px;
      }
      .brand { display: flex; align-items: center; gap: 12px; }
      .brand h1 { margin: 0; font-size: 18px; color: #047857; }
      .brand p { margin: 2px 0 0; font-size: 12px; color: #475569; }
      .meta { text-align: left; font-size: 11px; color: #475569; line-height: 1.7; }
      .dept-bar {
        background: #F0FAF6;
        border: 1px solid #D1EAE0;
        border-radius: 12px;
        padding: 10px 14px;
        margin-bottom: 14px;
        display: flex;
        justify-content: space-between;
        font-size: 12px;
      }
      table {
        width: 100%;
        border-collapse: collapse;
        font-size: 11px;
      }
      th {
        background: #047857;
        color: #ffffff;
        padding: 8px 6px;
        text-align: right;
        border: 1px solid #065F46;
        font-weight: 700;
      }
      td {
        padding: 7px 6px;
        border: 1px solid #D8E3DD;
        vertical-align: middle;
      }
      tr:nth-child(even) td { background: #F9FCFA; }
      .actions {
        margin-bottom: 14px;
        display: flex;
        gap: 8px;
      }
      .btn {
        background: #047857;
        color: #fff;
        border: none;
        padding: 8px 16px;
        border-radius: 10px;
        font-family: inherit;
        font-weight: 700;
        font-size: 12px;
        cursor: pointer;
      }
      @media print {
        .actions { display: none !important; }
        body { padding: 0; }
      }
    </style>
  </head>
  <body>
    <div class="actions">
      <button class="btn" onclick="window.print()">پاشەکەوتکردن وەک PDF / چاپکردن</button>
    </div>
    <div class="header">
      <div class="brand">
        ${logoHtml}
        <div>
          <h1>${escapeHtml(orgSettings?.orgName || 'ڕێکخراوی ژیار')} — ${escapeHtml(orgSettings?.branchName || 'لقی ڕاپەڕین')}</h1>
          <p>تۆماری فەرمی ئەندامانی بەشی ${escapeHtml(department?.name || '')}</p>
        </div>
      </div>
      <div class="meta">
        <div>بەرپرسی بەش: <strong>${escapeHtml(department?.manager || '—')}</strong></div>
        <div>ژمارەی ئەندامان: <strong>${deptMembers.length}</strong></div>
        <div>ڕێکەوتی دەرچوون: <strong>${today}</strong></div>
      </div>
    </div>
    <div class="dept-bar">
      <span><strong>بەش:</strong> ${escapeHtml(department?.name || '—')}</span>
      <span><strong>وەسف:</strong> ${escapeHtml(department?.description || '—')}</span>
    </div>
    <table>
      <thead>
        <tr>
          <th style="width:28px">#</th>
          <th>ناوی سیانی</th>
          <th>ژ.مۆبایل</th>
          <th>ئەرک لە ژیار</th>
          <th>ناونیشان</th>
          <th>ڕێکەوتی لەدایکبوون</th>
          <th>بڕوانامە</th>
          <th>پسپۆڕی</th>
          <th>پیشە و شوێنی کارکردن</th>
          <th>ساڵی پەیوەندی</th>
        </tr>
      </thead>
      <tbody>
        ${rowsHtml || '<tr><td colspan="10" style="text-align:center;padding:20px">هیچ ئەندامێک لەم بەشەدا تۆمار نەکراوە.</td></tr>'}
      </tbody>
    </table>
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

export function exportTableToExcel(
  filename: string,
  sheetTitle: string,
  headers: string[],
  rows: (string | number)[][]
): void {
  const ws = XLSX.utils.aoa_to_sheet([headers, ...rows]);
  ws['!cols'] = headers.map(() => ({ wch: 20 }));
  const wb = XLSX.utils.book_new();
  wb.Workbook = { Views: [{ RTL: true }] };
  const safeSheet = sheetTitle.replace(/[\\/?*[\]:]/g, '').slice(0, 30) || 'ڕاپۆرت';
  XLSX.utils.book_append_sheet(wb, ws, safeSheet);
  XLSX.writeFile(wb, `${filename}.xlsx`);
}
