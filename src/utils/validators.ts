export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateRequiredText(value: string, label: string, minLen = 1): string | null {
  const trimmed = value.trim();
  if (!trimmed) return `${label} wajib diisi.`;
  if (trimmed.length < minLen) return `${label} minimal ${minLen} karakter.`;
  return null;
}

export function validatePositiveNumber(value: number | string, label: string, allowZero = false): string | null {
  const num = typeof value === 'string' ? Number(value) : value;
  if (!Number.isFinite(num)) return `${label} harus berupa angka yang valid.`;
  if (allowZero ? num < 0 : num <= 0) {
    return allowZero ? `${label} tidak boleh negatif.` : `${label} harus lebih besar dari 0.`;
  }
  return null;
}

export function validateIsoDate(value: string, label: string): string | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return `${label} wajib diisi dengan format tanggal yang benar.`;
  }
  const [y, m, d] = value.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  if (dt.getFullYear() !== y || dt.getMonth() !== m - 1 || dt.getDate() !== d) {
    return `${label} tidak valid.`;
  }
  return null;
}

export function validatePinCode(pin: string): string | null {
  if (!/^\d{4,6}$/.test(pin)) {
    return 'PIN harus terdiri dari 4 sampai 6 digit angka.';
  }
  return null;
}

export function validateTransactionInput(input: {
  amount: number | string;
  category: string;
  date: string;
  description: string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  const amtErr = validatePositiveNumber(input.amount, 'Nominal');
  if (amtErr) errors.amount = amtErr;
  const catErr = validateRequiredText(input.category, 'Kategori');
  if (catErr) errors.category = catErr;
  const dateErr = validateIsoDate(input.date, 'Tanggal');
  if (dateErr) errors.date = dateErr;
  const descErr = validateRequiredText(input.description, 'Keterangan');
  if (descErr) errors.description = descErr;
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateChildGrowthInput(input: {
  childId: string;
  date: string;
  weightKg: number | string;
  heightCm: number | string;
}): ValidationResult {
  const errors: Record<string, string> = {};
  if (!input.childId) errors.childId = 'Pilih anak terlebih dahulu.';
  const dateErr = validateIsoDate(input.date, 'Tanggal pengukuran');
  if (dateErr) errors.date = dateErr;
  const wErr = validatePositiveNumber(input.weightKg, 'Berat badan (kg)');
  if (wErr) errors.weightKg = wErr;
  const hErr = validatePositiveNumber(input.heightCm, 'Tinggi badan (cm)');
  if (hErr) errors.heightCm = hErr;
  return { valid: Object.keys(errors).length === 0, errors };
}
