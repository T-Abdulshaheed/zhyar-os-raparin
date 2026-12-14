import * as XLSX from 'xlsx';
import JSZip from 'jszip';

export interface ImportedMemberRow {
  fullName: string;
  phone: string;
  email: string;
  birthDate: string;
  gender: string;
  address: string;
  membershipNumber: string;
  membershipType: string;
  joiningDate: string;
  status: string;
  notes: string;
}

const DEFAULT_MEMBER_TYPE = 'ئەندامی هەمیشەیی';
const VALID_MEMBER_TYPES = ['ئەندامی هەمیشەیی', 'ئەندامی هاوکار', 'ئەندامی فەخری'];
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
  if (/(ناوی تەواو|ناو|ئەندام|الاسم|full\s*name|name)/.test(h) && !/(ناونیشان|address)/.test(h)) {
    return 'fullName';
  }
  if (/(ژمارەی ئەندامێتی|کۆدی ئەندام|کۆد|membership|member\s*id|code|رقم العضوية)/.test(h)) {
    return 'membershipNumber';
  }
  if (/(مۆبایل|تەلەفۆن|ژمارە مۆبایل|هاتف|جوال|phone|mobile|tel)/.test(h)) {
    return 'phone';
  }
  if (/(ئیمەیڵ|ئیمێڵ|ئیمەیل|البريد|email|e-mail|mail)/.test(h)) {
    return 'email';
  }
  if (/(ناونیشان|شوێن|شار|العنوان|address|location|city)/.test(h)) {
    return 'address';
  }
  if (/(جۆری ئەندامێتی|جۆر|نوع|type)/.test(h)) {
    return 'membershipType';
  }
  if (/(دۆخ|الحالة|status)/.test(h)) {
    return 'status';
  }
  if (/(ڕەگەز|رەگەز|الجنس|gender|sex)/.test(h)) {
    return 'gender';
  }
  if (/(لەدایکبوون|تاريخ الميلاد|birth|dob)/.test(h)) {
    return 'birthDate';
  }
  if (/(پەیوەندیکردن|بەروار|تاريخ الانضمام|join|date)/.test(h)) {
    return 'joiningDate';
  }
  if (/(تێبینی|ملاحظات|note|notes|remark)/.test(h)) {
    return 'notes';
  }
  return null;
}

function normalizeGender(val: string): string {
  const v = val.toLowerCase().trim();
  if (/(مێ|أنثى|انثى|female|^f$)/.test(v)) return 'مێ';
  return 'نێر';
}

function normalizeStatus(val: string): string {
  const v = val.trim();
  if (VALID_STATUSES.includes(v)) return v;
  if (/(ناچالاک|inactive|غير نشط)/i.test(v)) return 'ناچالاک';
  if (/(هەڵپەسێردراو|suspended|معلق)/i.test(v)) return 'هەڵپەسێردراو';
  return 'چالاک';
}

function normalizeMemberType(val: string): string {
  const v = val.trim();
  if (VALID_MEMBER_TYPES.includes(v)) return v;
  if (/(هاوکار|associate|مشارك)/i.test(v)) return 'ئەندامی هاوکار';
  if (/(فەخری|honorary|فخري)/i.test(v)) return 'ئەندامی فەخری';
  return DEFAULT_MEMBER_TYPE;
}

function mapMatrixToMembers(matrix: string[][]): ImportedMemberRow[] {
  const cleanedRows = matrix
    .map((row: string[]) => row.map((cell: string) => normalizeText(cell)))
    .filter((row: string[]) => row.some((c: string) => c.length > 0));

  if (cleanedRows.length === 0) return [];

  const today = new Date().toISOString().split('T')[0];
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
      birthDate: '',
      gender: 'نێر',
      address: '',
      membershipNumber: '',
      membershipType: DEFAULT_MEMBER_TYPE,
      joiningDate: today,
      status: 'چالاک',
      notes: '',
    };

    if (hasHeaderRow) {
      row.forEach((cell: string, idx: number) => {
        const key = mappedHeaders[idx];
        if (!key || !cell) return;
        if (key === 'gender') item.gender = normalizeGender(cell);
        else if (key === 'status') item.status = normalizeStatus(cell);
        else if (key === 'membershipType') item.membershipType = normalizeMemberType(cell);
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
        } else if (/^ZHY-/i.test(val) && !item.membershipNumber) {
          item.membershipNumber = val.toUpperCase();
        } else if (!item.address) {
          item.address = val;
        } else if (!item.notes) {
          item.notes = val;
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
    'ناوی تەواو',
    'ژمارە مۆبایل',
    'ئیمەیڵ',
    'ناونیشان',
    'ڕەگەز',
    'جۆری ئەندامێتی',
    'بەرواری لەدایکبوون',
    'بەرواری پەیوەندیکردن',
    'دۆخ',
    'تێبینی',
  ];
  const sampleRows = [
    [
      'ئارام محەمەد عەلی',
      '07501234567',
      'aram@example.com',
      'ڕانیە - گەڕەکی ڕاپەڕین',
      'نێر',
      'ئەندامی هەمیشەیی',
      '1998-05-14',
      new Date().toISOString().split('T')[0],
      'چالاک',
      'نموونەی یەکەم',
    ],
    [
      'هێلین ئەحمەد کەریم',
      '07709876543',
      'helin@example.com',
      'قەڵادزێ',
      'مێ',
      'ئەندامی هاوکار',
      '2000-09-22',
      new Date().toISOString().split('T')[0],
      'چالاک',
      'نموونەی دووەم',
    ],
  ];
  const ws = XLSX.utils.aoa_to_sheet([headers, ...sampleRows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'ئەندامان');
  XLSX.writeFile(wb, 'نموونەی-ئەندامانی-ژیار.xlsx');
}
