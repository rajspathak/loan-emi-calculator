export type TenureUnit = 'years' | 'months';

export interface LoanFormValues {
  amount: string;
  rate: string;
  tenure: string;
  tenureUnit: TenureUnit;
}

export type LoanField = 'amount' | 'rate' | 'tenure';
export type LoanErrors = Partial<Record<LoanField, string>>;

export interface ParsedLoan {
  principal: number;
  annualRate: number;
  tenureMonths: number;
}

export const LIMITS = {
  amount: { min: 1_000, max: 10_00_00_000 }, 
  rate: { min: 0, max: 50 }, 
  tenureYears: { min: 1, max: 30 },
  tenureMonths: { min: 1, max: 360 },
} as const;

const inr = new Intl.NumberFormat('en-IN');

export function parseNumber(raw: string): number | null {
  const cleaned = raw.replace(/,/g, '').trim();
  if (!/^\d+(\.\d+)?$|^\.\d+$/.test(cleaned)) return null;
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

function decimals(raw: string): number {
  const [, frac = ''] = raw.replace(/,/g, '').trim().split('.');
  return frac.length;
}

function validateAmount(raw: string): string | undefined {
  if (raw.trim() === '') return 'Enter a loan amount.';
  const v = parseNumber(raw);
  if (v === null) return 'Loan amount must be a positive number.';
  if (decimals(raw) > 2) return 'Loan amount can have at most 2 decimal places.';
  const { min, max } = LIMITS.amount;
  if (v < min) return `Minimum loan amount is ₹${inr.format(min)}.`;
  if (v > max) return `Maximum loan amount is ₹${inr.format(max)}.`;
  return undefined;
}

function validateRate(raw: string): string | undefined {
  if (raw.trim() === '') return 'Enter an interest rate.';
  const v = parseNumber(raw);
  if (v === null) return 'Interest rate must be a number, e.g. 8.5.';
  if (decimals(raw) > 2) return 'Interest rate can have at most 2 decimal places.';
  const { min, max } = LIMITS.rate;
  if (v < min || v > max) return `Interest rate must be between ${min}% and ${max}%.`;
  return undefined;
}

function validateTenure(raw: string, unit: TenureUnit): string | undefined {
  if (raw.trim() === '') return 'Enter a loan tenure.';
  const v = parseNumber(raw);
  if (v === null || !Number.isInteger(v)) return `Tenure must be a whole number of ${unit}.`;
  const { min, max } = unit === 'years' ? LIMITS.tenureYears : LIMITS.tenureMonths;
  if (v < min || v > max) return `Tenure must be between ${min} and ${max} ${unit}.`;
  return undefined;
}

export function validateLoan(values: LoanFormValues): LoanErrors {
  const errors: LoanErrors = {};
  const amount = validateAmount(values.amount);
  const rate = validateRate(values.rate);
  const tenure = validateTenure(values.tenure, values.tenureUnit);
  if (amount) errors.amount = amount;
  if (rate) errors.rate = rate;
  if (tenure) errors.tenure = tenure;
  return errors;
}

export function parseLoan(values: LoanFormValues): ParsedLoan | null {
  if (Object.keys(validateLoan(values)).length > 0) return null;
  const tenure = parseNumber(values.tenure)!;
  return {
    principal: parseNumber(values.amount)!,
    annualRate: parseNumber(values.rate)!,
    tenureMonths: values.tenureUnit === 'years' ? tenure * 12 : tenure,
  };
}
