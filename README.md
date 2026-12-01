# Loan EMI Calculator

A small, mobile-first React + TypeScript component that calculates the monthly EMI and total interest for a loan.

## Run it

```bash
npm install
npm run dev      
npm run build    
```

## What it does

- **Inputs:** loan amount (₹), annual interest rate (%), tenure in years or months (you can switch between them).
- **Outputs:** monthly EMI, total interest and total amount payable, plus a principal vs. interest bar.
- **Live results:** the numbers update as you type. If any input is invalid, the results are replaced by a prompt to fix it.

### Formula

```
EMI = P × r × (1 + r)^n / ((1 + r)^n − 1)
P = principal, r = annual rate / 12 / 100, n = tenure in months
```

At a 0% rate the formula divides by zero, so the EMI is `P / n`.

## Design decisions

- **Logic** `src/lib/emi.ts` (the calculation) and `src/lib/validation.ts` (parsing and rules) are pure functions with no React, so they can be tested on their own and reused, for example in a React Native app

## Structure

```
src/
  components/EmiCalculator.tsx   UI component (+ .css, .test.tsx)
  lib/emi.ts                     EMI formula (+ tests against known reference values)
  lib/validation.ts              parsing and validation rules (+ tests)
  lib/format.ts                  INR currency formatting
```
