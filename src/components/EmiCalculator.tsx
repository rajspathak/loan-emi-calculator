import { useId, useMemo, useState, type ChangeEvent, type ReactNode } from 'react';
import { calculateEmi } from '../lib/emi';
import { formatINR } from '../lib/format';
import {
  parseLoan,
  parseNumber,
  validateLoan,
  type LoanField,
  type LoanFormValues,
  type TenureUnit,
} from '../lib/validation';
import './EmiCalculator.css';

const DEFAULT_VALUES: LoanFormValues = {
  amount: '',
  rate: '',
  tenure: '',
  tenureUnit: 'years',
};

type Touched = Partial<Record<LoanField, boolean>>;

export interface EmiCalculatorProps {
  initialValues?: Partial<LoanFormValues>;
}

export function EmiCalculator({ initialValues }: EmiCalculatorProps) {
  const [values, setValues] = useState<LoanFormValues>({ ...DEFAULT_VALUES, ...initialValues });
  const [touched, setTouched] = useState<Touched>({});
  const id = useId();
  const errors = useMemo(() => validateLoan(values), [values]);
  const result = useMemo(() => {
    const loan = parseLoan(values);
    if (!loan) return null;
    return { ...calculateEmi(loan.principal, loan.annualRate, loan.tenureMonths), ...loan };
  }, [values]);

  const update = (field: LoanField) => (e: ChangeEvent<HTMLInputElement>) => {
    setValues((v) => ({ ...v, [field]: e.target.value }));
    setTouched((t) => ({ ...t, [field]: true }));
  };

  const markTouched = (field: LoanField) => () => setTouched((t) => ({ ...t, [field]: true }));

  const changeUnit = (unit: TenureUnit) => {
    if (unit === values.tenureUnit) return;
    const n = parseNumber(values.tenure);
    let tenure = values.tenure;
    if (n !== null && Number.isInteger(n)) {
      if (unit === 'months') tenure = String(n * 12);
      else if (n % 12 === 0) tenure = String(n / 12);
    }
    setValues((v) => ({ ...v, tenure, tenureUnit: unit }));
  };

  const reset = () => {
    setValues({ ...DEFAULT_VALUES, ...initialValues });
    setTouched({});
  };

  const showError = (field: LoanField) => (touched[field] ? errors[field] : undefined);
  const hasVisibleError = (['amount', 'rate', 'tenure'] as const).some((f) => showError(f));

  const principalShare = result ? (result.principal / result.totalPayment) * 100 : 0;

  return (
    <section className="emi" aria-labelledby={`${id}-title`}>
      <header className="emi__header">
        <h1 id={`${id}-title`}>Loan EMI Calculator</h1>
        <p className="emi__subtitle">Estimate your monthly instalment and total interest.</p>
      </header>

      <form className="emi__form" noValidate onSubmit={(e) => e.preventDefault()}>
        <Field
          id={`${id}-amount`}
          label="Loan amount"
          prefix="₹"
          value={values.amount}
          placeholder="e.g. 500000"
          inputMode="decimal"
          onChange={update('amount')}
          onBlur={markTouched('amount')}
          error={showError('amount')}
          hint="₹1,000 – ₹10,00,00,000"
        />

        <Field
          id={`${id}-rate`}
          label="Interest rate"
          suffix="% p.a."
          value={values.rate}
          placeholder="e.g. 8.5"
          inputMode="decimal"
          onChange={update('rate')}
          onBlur={markTouched('rate')}
          error={showError('rate')}
          hint="0% – 50% per annum"
        />

        <Field
          id={`${id}-tenure`}
          label="Loan tenure"
          value={values.tenure}
          placeholder={values.tenureUnit === 'years' ? 'e.g. 5' : 'e.g. 60'}
          inputMode="numeric"
          onChange={update('tenure')}
          onBlur={markTouched('tenure')}
          error={showError('tenure')}
          hint={values.tenureUnit === 'years' ? '1 – 30 years' : '1 – 360 months'}
          addon={
            <div className="emi__unit" role="radiogroup" aria-label="Tenure unit">
              {(['years', 'months'] as const).map((unit) => (
                <button
                  key={unit}
                  type="button"
                  role="radio"
                  aria-checked={values.tenureUnit === unit}
                  className={values.tenureUnit === unit ? 'is-active' : undefined}
                  onClick={() => changeUnit(unit)}
                >
                  {unit === 'years' ? 'Years' : 'Months'}
                </button>
              ))}
            </div>
          }
        />

        <button type="button" className="emi__reset" onClick={reset}>
          Reset
        </button>
      </form>

      <div className="emi__results" aria-live="polite" data-testid="results">
        {result ? (
          <>
            <div className="emi__primary">
              <span className="emi__label">Monthly EMI</span>
              <strong className="emi__emi" data-testid="emi">
                {formatINR(result.emi)}
              </strong>
              <span className="emi__meta">for {result.tenureMonths} months</span>
            </div>

            <dl className="emi__breakdown">
              <div>
                <dt>Principal</dt>
                <dd>{formatINR(result.principal)}</dd>
              </div>
              <div>
                <dt>Total interest</dt>
                <dd data-testid="total-interest">{formatINR(result.totalInterest)}</dd>
              </div>
              <div className="emi__total">
                <dt>Total payable</dt>
                <dd data-testid="total-payment">{formatINR(result.totalPayment)}</dd>
              </div>
            </dl>

            <div
              className="emi__bar"
              role="img"
              aria-label={`Principal ${principalShare.toFixed(0)}%, interest ${(100 - principalShare).toFixed(0)}% of total payable`}
            >
              <span className="emi__bar-principal" style={{ width: `${principalShare}%` }} />
            </div>
            <div className="emi__legend" aria-hidden="true">
              <span><i className="dot dot--principal" /> Principal {principalShare.toFixed(0)}%</span>
              <span><i className="dot dot--interest" /> Interest {(100 - principalShare).toFixed(0)}%</span>
            </div>
          </>
        ) : (
          <p className="emi__empty">
            {hasVisibleError
              ? 'Fix the highlighted fields to see your EMI.'
              : 'Enter loan amount, interest rate and tenure to see your EMI.'}
          </p>
        )}
      </div>
    </section>
  );
}

interface FieldProps {
  id: string;
  label: string;
  value: string;
  placeholder?: string;
  inputMode: 'decimal' | 'numeric';
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  onBlur: () => void;
  error?: string;
  hint?: string;
  prefix?: string;
  suffix?: string;
  addon?: ReactNode;
}

function Field({ id, label, error, hint, prefix, suffix, addon, ...input }: FieldProps) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={`emi__field${error ? ' has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      <div className="emi__control">
        <div className="emi__input">
          {prefix && <span className="emi__affix">{prefix}</span>}
          <input
            id={id}
            type="text"
            autoComplete="off"
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy}
            {...input}
          />
          {suffix && <span className="emi__affix">{suffix}</span>}
        </div>
        {addon}
      </div>
      {error ? (
        <p id={`${id}-error`} className="emi__error" role="alert">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="emi__hint">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
