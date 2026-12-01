export interface EmiResult {
  emi: number;
  totalInterest: number;
  totalPayment: number;
}

/**
 * Standard reducing-balance EMI formula:
 *
 *   EMI = P · r · (1 + r)^n / ((1 + r)^n − 1)
 *
 * where P = principal, r = monthly rate (annual % / 12 / 100), n = months.
 *
 * When the rate is 0 the formula divides by zero, so the EMI is simply P / n.
 */
export function calculateEmi(
  principal: number,
  annualRatePercent: number,
  tenureMonths: number,
): EmiResult {
  if (!(principal > 0) || !(tenureMonths > 0) || !(annualRatePercent >= 0)) {
    throw new RangeError('principal and tenure must be > 0, rate must be >= 0');
  }

  const r = annualRatePercent / 12 / 100;
  const n = tenureMonths;

  let exactEmi: number;
  if (r === 0) {
    exactEmi = principal / n;
  } else {
    const growth = Math.pow(1 + r, n);
    exactEmi = (principal * r * growth) / (growth - 1);
  }

  const emi = roundToPaise(exactEmi);
  const totalPayment = roundToPaise(emi * n);
  const totalInterest = Math.max(0, roundToPaise(totalPayment - principal));

  return { emi, totalInterest, totalPayment };
}

function roundToPaise(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
