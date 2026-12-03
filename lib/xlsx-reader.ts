'use client';

/**
 * Lector nativo de archivos Excel (.xlsx) y CSV/TSV en el navegador sin dependencias externas.
 * Descomprime entradas ZIP usando DecompressionStream('deflate-raw') y analiza el XML de OpenXML.
 */

export type MaritimePrealertParsedItem = {
  trackingNumber: string;
  courier: string;
  occurrences: number;
};

async function inflateRawBytes(compressed: Uint8Array): Promise<Uint8Array> {
  if (typeof DecompressionStream === 'undefined') {
    throw new Error('Tu navegador no soporta descompresión nativa de .xlsx. Guarda el archivo como .csv e intenta nuevamente.');
  }
  const ds = new DecompressionStream('deflate-raw');
  const writer = ds.writable.getWriter();
  const writePromise = writer.write(new Uint8Array(compressed)).then(() => writer.close());
  const chunks: Uint8Array[] = [];
  const reader = ds.readable.getReader();
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    if (value) chunks.push(value);
  }
  await writePromise;
  const totalLen = chunks.reduce((sum, c) => sum + c.length, 0);
  const out = new Uint8Array(totalLen);
  let offset = 0;
  for (const c of chunks) {
    out.set(c, offset);
    offset += c.length;
  }
  return out;
}

async function unzipEntries(buffer: ArrayBuffer): Promise<Map<string, Uint8Array>> {
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const decoder = new TextDecoder('utf-8');
  const files = new Map<string, Uint8Array>();

  // Buscar End of Central Directory (0x06054b50) desde el final
  let eocdOffset = -1;
  const minOffset = Math.max(0, bytes.length - 65557);
  for (let i = bytes.length - 22; i >= minOffset; i--) {
    if (view.getUint32(i, true) === 0x06054b50) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) {
    throw new Error('El archivo .xlsx no es un archivo ZIP válido.');
  }

  const cdEntries = view.getUint16(eocdOffset + 10, true);
  let cdOffset = view.getUint32(eocdOffset + 16, true);

  for (let e = 0; e < cdEntries; e++) {
    if (view.getUint32(cdOffset, true) !== 0x02014b50) break;
    const method = view.getUint16(cdOffset + 10, true);
    const compSize = view.getUint32(cdOffset + 20, true);
    const nameLen = view.getUint16(cdOffset + 28, true);
    const extraLen = view.getUint16(cdOffset + 30, true);
    const commentLen = view.getUint16(cdOffset + 32, true);
    const localHeaderOffset = view.getUint32(cdOffset + 42, true);

    const fileName = decoder.decode(bytes.subarray(cdOffset + 46, cdOffset + 46 + nameLen));
    cdOffset += 46 + nameLen + extraLen + commentLen;

    // Solo necesitamos sharedStrings y la primera hoja de cálculo
    const lowerName = fileName.toLowerCase();
    const needed =
      lowerName === 'xl/sharedstrings.xml' ||
      lowerName === 'xl/worksheets/sheet1.xml' ||
      /^xl\/worksheets\/sheet\d+\.xml$/.test(lowerName);
    if (!needed) continue;

    if (view.getUint32(localHeaderOffset, true) !== 0x04034b50) continue;
    const lhNameLen = view.getUint16(localHeaderOffset + 26, true);
    const lhExtraLen = view.getUint16(localHeaderOffset + 28, true);
    const dataStart = localHeaderOffset + 30 + lhNameLen + lhExtraLen;
    const rawData = bytes.subarray(dataStart, dataStart + compSize);

    if (method === 0) {
      files.set(fileName, rawData);
    } else if (method === 8) {
      const inflated = await inflateRawBytes(rawData);
      files.set(fileName, inflated);
    }
  }

  return files;
}

function colRefToIndex(ref: string): number {
  const letters = ref.replace(/[^A-Z]/gi, '').toUpperCase();
  let col = 0;
  for (let i = 0; i < letters.length; i++) {
    col = col * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, col - 1);
}

export async function readSpreadsheetRows(file: File): Promise<string[][]> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.csv') || lower.endsWith('.tsv') || lower.endsWith('.txt')) {
    const text = await file.text();
    return parseDelimitedText(text);
  }

  const buffer = await file.arrayBuffer();
  const entries = await unzipEntries(buffer);
  const decoder = new TextDecoder('utf-8');
  const parser = new DOMParser();

  // 1. Shared Strings
  const sharedStrings: string[] = [];
  const ssEntry =
    entries.get('xl/sharedStrings.xml') ||
    Array.from(entries.entries()).find(([k]) => k.toLowerCase() === 'xl/sharedstrings.xml')?.[1];
  if (ssEntry) {
    const ssDoc = parser.parseFromString(decoder.decode(ssEntry), 'application/xml');
    const siNodes = Array.from(ssDoc.getElementsByTagName('si'));
    for (const si of siNodes) {
      const tNodes = Array.from(si.getElementsByTagName('t'));
      sharedStrings.push(tNodes.map(t => t.textContent || '').join(''));
    }
  }

  // 2. First worksheet
  const sheetEntry =
    entries.get('xl/worksheets/sheet1.xml') ||
    Array.from(entries.entries()).find(([k]) => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))?.[1];
  if (!sheetEntry) {
    throw new Error('No se encontró ninguna hoja de cálculo dentro del archivo .xlsx.');
  }

  const sheetDoc = parser.parseFromString(decoder.decode(sheetEntry), 'application/xml');
  const rowNodes = Array.from(sheetDoc.getElementsByTagName('row'));
  const rows: string[][] = [];

  for (const rowNode of rowNodes) {
    const cells = Array.from(rowNode.getElementsByTagName('c'));
    const rowArr: string[] = [];
    for (const cell of cells) {
      const ref = cell.getAttribute('r') || '';
      const colIdx = ref ? colRefToIndex(ref) : rowArr.length;
      const type = cell.getAttribute('t') || '';
      let val = '';

      if (type === 's') {
        const vNode = cell.getElementsByTagName('v')[0];
        const idx = Number(vNode?.textContent || '');
        val = Number.isFinite(idx) && sharedStrings[idx] !== undefined ? sharedStrings[idx] : '';
      } else if (type === 'inlineStr') {
        const tNodes = Array.from(cell.getElementsByTagName('t'));
        val = tNodes.map(t => t.textContent || '').join('');
      } else {
        const vNode = cell.getElementsByTagName('v')[0];
        val = vNode?.textContent || '';
      }

      rowArr[colIdx] = val.trim();
    }
    if (rowArr.some(c => c && c.trim())) {
      rows.push(rowArr.map(c => (c || '').trim()));
    }
  }

  return rows;
}

export function parseDelimitedText(text: string): string[][] {
  const lines = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').filter(l => l.trim());
  if (lines.length === 0) return [];
  const sample = lines[0];
  const sep = sample.includes('\t') ? '\t' : sample.includes(';') && !sample.includes(',') ? ';' : ',';

  const rows: string[][] = [];
  for (const line of lines) {
    const row: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === sep && !inQuotes) {
        row.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    row.push(current.trim());
    if (row.some(Boolean)) rows.push(row);
  }
  return rows;
}

function normalizeHeader(h: string): string {
  return h
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractMaritimePrealertsFromRows(rows: string[][]): {
  totalRowsRead: number;
  items: MaritimePrealertParsedItem[];
} {
  if (rows.length === 0) return { totalRowsRead: 0, items: [] };

  // Detectar fila de encabezados (primeras 5 filas)
  let headerRowIdx = -1;
  let trackingCol = -1;
  let carrierCol = -1;

  for (let r = 0; r < Math.min(rows.length, 5); r++) {
    const headers = rows[r].map(normalizeHeader);
    const tIdx = headers.findIndex(
      h =>
        h.includes('seguimiento') ||
        h.includes('tracking') ||
        h.includes('rastreo') ||
        h.includes('guia')
    );
    const cIdx = headers.findIndex(
      h =>
        (h.includes('nombre') && h.includes('transportista')) ||
        h === 'transportista' ||
        h === 'courier' ||
        h === 'carrier' ||
        h.includes('paqueteria')
    );
    if (tIdx !== -1) {
      headerRowIdx = r;
      trackingCol = tIdx;
      carrierCol = cIdx;
      break;
    }
  }

  // Fallback si no había encabezado (ej. pegado rápido: columna 0 = tracking, columna 1 = transportista)
  const startRow = headerRowIdx >= 0 ? headerRowIdx + 1 : 0;
  if (trackingCol === -1) {
    trackingCol = 0;
    carrierCol = rows[0].length >= 2 ? 1 : -1;
  }

  const byTracking = new Map<string, MaritimePrealertParsedItem>();
  let totalRowsRead = 0;

  for (let i = startRow; i < rows.length; i++) {
    const row = rows[i];
    const rawTracking = String(row[trackingCol] || '').trim();
    if (!rawTracking || rawTracking.length < 5) continue;
    // Ignorar filas de totales o texto no-tracking
    if (/\s/.test(rawTracking) && !/^[A-Z0-9\s-]{6,}$/i.test(rawTracking)) continue;

    totalRowsRead++;
    const trackingClean = rawTracking.replace(/\s+/g, '');
    const key = trackingClean.toUpperCase();
    const rawCourier = carrierCol >= 0 ? String(row[carrierCol] || '').trim() : '';

    const existing = byTracking.get(key);
    if (existing) {
      existing.occurrences += 1;
      if (!existing.courier && rawCourier) existing.courier = rawCourier;
    } else {
      byTracking.set(key, {
        trackingNumber: trackingClean,
        courier: rawCourier || 'Amazon Logistics',
        occurrences: 1,
      });
    }
  }

  return {
    totalRowsRead,
    items: Array.from(byTracking.values()),
  };
}
