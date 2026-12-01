import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import type { NexusBackupPayload } from '../types/nexus';
import { calculateAge, calculateFinancialSummary, calculateInstallmentRemaining, calculateSavingsProgress } from './calculations';
import { formatCurrency, formatDateId } from './formatters';

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvContent(headers: string[], rows: Array<Array<unknown>>): string {
  const headerLine = headers.map(escapeCsvCell).join(',');
  const bodyLines = rows.map((row) => row.map(escapeCsvCell).join(','));
  return '\uFEFF' + [headerLine, ...bodyLines].join('\r\n');
}

export function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function validateBackupPayload(raw: unknown): raw is NexusBackupPayload {
  if (!raw || typeof raw !== 'object') return false;
  const candidate = raw as Record<string, unknown>;
  if (candidate.app !== 'HOME_NEXUS') return false;
  if (!candidate.data || typeof candidate.data !== 'object') return false;
  const data = candidate.data as Record<string, unknown>;
  const requiredArrays = [
    'tasks',
    'inventory',
    'shopping',
    'children',
    'transactions',
    'savings',
    'installments',
    'events',
    'notes',
    'habits',
  ];
  return requiredArrays.every((key) => Array.isArray(data[key]));
}

export function exportFamilyReportPdf(payload: NexusBackupPayload, monthKey?: string) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const familyName = payload.data.profile?.familyName || 'Keluarga';
  const summary = calculateFinancialSummary(payload.data.transactions, monthKey);
  const currency = payload.data.settings?.currency || 'IDR';

  doc.setFillColor(15, 35, 66);
  doc.rect(0, 0, 210, 30, 'F');
  doc.setTextColor(250, 248, 244);
  doc.setFontSize(18);
  doc.text('HOME NEXUS – LAPORAN KELUARGA', 14, 14);
  doc.setFontSize(10);
  doc.text(
    `${familyName}  ·  Periode: ${monthKey || 'Semua Waktu'}  ·  Dicetak: ${new Date().toLocaleDateString('id-ID')}`,
    14,
    22
  );

  let y = 38;
  doc.setTextColor(15, 35, 66);
  doc.setFontSize(12);
  doc.text('1. Ringkasan Keuangan', 14, y);
  y += 4;

  autoTable(doc, {
    startY: y,
    head: [['Metrik', 'Nilai']],
    body: [
      ['Total Pemasukan', formatCurrency(summary.totalIncome, currency)],
      ['Total Pengeluaran', formatCurrency(summary.totalExpense, currency)],
      ['Saldo Bersih', formatCurrency(summary.balance, currency)],
    ],
    headStyles: { fillColor: [15, 35, 66] },
    styles: { fontSize: 9 },
    margin: { left: 14, right: 14 },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  doc.setFontSize(12);
  doc.text('2. Tabungan & Target Keluarga', 14, y);
  y += 4;

  autoTable(doc, {
    startY: y,
    head: [['Nama Tabungan', 'Kategori', 'Terkumpul', 'Target', 'Progress']],
    body:
      payload.data.savings.length > 0
        ? payload.data.savings.map((s) => {
            const p = calculateSavingsProgress(s);
            return [
              s.name,
              s.category,
              formatCurrency(s.currentAmount, currency),
              formatCurrency(s.targetAmount, currency),
              `${p.percent}%`,
            ];
          })
        : [['Belum ada data tabungan', '-', '-', '-', '-']],
    headStyles: { fillColor: [75, 131, 195] },
    styles: { fontSize: 9 },
    margin: { left: 14, right: 14 },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  doc.setFontSize(12);
  doc.text('3. Cicilan & Kewajiban', 14, y);
  y += 4;

  autoTable(doc, {
    startY: y,
    head: [['Nama Cicilan', 'Nominal/Bln', 'Sisa Kewajiban', 'Jatuh Tempo', 'Status']],
    body:
      payload.data.installments.length > 0
        ? payload.data.installments.map((inst) => {
            const calc = calculateInstallmentRemaining(inst);
            return [
              inst.name,
              formatCurrency(inst.monthlyAmount, currency),
              formatCurrency(calc.remainingAmount, currency),
              formatDateId(inst.nextDueDate),
              inst.status,
            ];
          })
        : [['Belum ada data cicilan', '-', '-', '-', '-']],
    headStyles: { fillColor: [15, 35, 66] },
    styles: { fontSize: 9 },
    margin: { left: 14, right: 14 },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  if (y > 240) {
    doc.addPage();
    y = 18;
  }
  doc.setFontSize(12);
  doc.text('4. Pekerjaan Rumah & Perkembangan Anak', 14, y);
  y += 4;

  const doneTasks = payload.data.tasks.filter((t) => t.completed).length;
  const totalTasks = payload.data.tasks.length;
  const childRows = payload.data.children.map((c) => {
    const records = payload.data.growthRecords
      .filter((r) => r.childId === c.id)
      .sort((a, b) => a.date.localeCompare(b.date));
    const latest = records[records.length - 1];
    return [
      c.name,
      calculateAge(c.birthDate).formatted,
      latest ? `${latest.weightKg} kg / ${latest.heightCm} cm` : 'Belum diukur',
    ];
  });

  autoTable(doc, {
    startY: y,
    head: [['Item', 'Detail', 'Status / Nilai']],
    body: [
      ['Pekerjaan Rumah', `${doneTasks} dari ${totalTasks} selesai`, `${totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0}%`],
      ...(childRows.length > 0 ? childRows : [['Profil Anak', 'Belum ada profil anak', '-']]),
    ],
    headStyles: { fillColor: [75, 131, 195] },
    styles: { fontSize: 9 },
    margin: { left: 14, right: 14 },
  });

  doc.save(`HOME_NEXUS_Laporan_${monthKey || 'Lengkap'}.pdf`);
}
