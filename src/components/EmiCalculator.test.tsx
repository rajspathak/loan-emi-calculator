import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { EmiCalculator } from './EmiCalculator';

const text = (el: HTMLElement) => el.textContent?.replace(/\s/g, ' ');

const FILLED = { amount: '500000', rate: '8.5', tenure: '5' };

function setup(initialValues: Parameters<typeof EmiCalculator>[0]['initialValues'] = FILLED) {
  const user = userEvent.setup();
  render(<EmiCalculator initialValues={initialValues} />);
  return {
    user,
    amount: screen.getByLabelText('Loan amount'),
    rate: screen.getByLabelText('Interest rate'),
    tenure: screen.getByLabelText('Loan tenure'),
  };
}

describe('<EmiCalculator />', () => {
  it('starts with empty fields, no errors and a prompt', () => {
    const { amount, rate, tenure } = setup({});
    expect(amount).toHaveValue('');
    expect(rate).toHaveValue('');
    expect(tenure).toHaveValue('');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByTestId('emi')).not.toBeInTheDocument();
    expect(screen.getByText(/Enter loan amount, interest rate and tenure/)).toBeInTheDocument();
  });

  it('shows EMI and total interest for valid values', () => {
    setup();
    expect(text(screen.getByTestId('emi'))).toBe('₹10,258.27');
    expect(text(screen.getByTestId('total-interest'))).toBe('₹1,15,496.20');
  });

  it('recalculates as the user types', async () => {
    const { user, amount, rate, tenure } = setup();
    await user.clear(amount);
    await user.type(amount, '100000');
    await user.clear(rate);
    await user.type(rate, '12');
    await user.clear(tenure);
    await user.type(tenure, '1');
    expect(text(screen.getByTestId('emi'))).toBe('₹8,884.88');
    expect(text(screen.getByTestId('total-interest'))).toBe('₹6,618.56');
  });

  it('shows an inline error and hides results for invalid input', async () => {
    const { user, amount } = setup();
    await user.clear(amount);
    await user.type(amount, '500');

    expect(amount).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('alert')).toHaveTextContent('Minimum loan amount is ₹1,000.');
    expect(screen.queryByTestId('emi')).not.toBeInTheDocument();
    expect(screen.getByText(/Fix the highlighted fields/)).toBeInTheDocument();
  });

  it('does not show errors for untouched fields', () => {
    render(<EmiCalculator initialValues={{ amount: '' }} />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('shows the error for an empty field after blur', async () => {
    const user = userEvent.setup();
    render(<EmiCalculator initialValues={{ amount: '' }} />);
    await user.click(screen.getByLabelText('Loan amount'));
    await user.tab();
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a loan amount.');
  });

  it('converts tenure when switching units, keeping the same EMI', async () => {
    const { user, tenure } = setup();
    await user.click(screen.getByRole('radio', { name: 'Months' }));
    expect(tenure).toHaveValue('60');
    expect(text(screen.getByTestId('emi'))).toBe('₹10,258.27');

    await user.click(screen.getByRole('radio', { name: 'Years' }));
    expect(tenure).toHaveValue('5');
  });

  it('resets to empty fields', async () => {
    const { user, amount } = setup({});
    await user.type(amount, 'abc');
    await user.click(screen.getByRole('button', { name: 'Reset' }));
    expect(amount).toHaveValue('');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
