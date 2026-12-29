import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useUserStore } from "../store/useUserStore";
import type { FinanceAccount, FinanceCalculation, FinanceTransaction } from "../types/backup";
import {
  convertCurrency,
  fetchCurrencyRates,
  type CurrencyRates,
} from "../services/currency";

interface FinancePageProps {
  onBack: () => void;
}

const COMMON_CURRENCIES = ["BRL", "USD", "EUR", "GBP", "JPY", "CAD", "AUD", "ARS", "CHF"];
const EMPTY_FINANCE_CALCULATIONS: FinanceCalculation[] = [];

function makeId(prefix: string): string {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`}`;
}

function formatMoney(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${currency} ${value.toFixed(2)}`;
  }
}

type CalculatorOperator = "+" | "−" | "×" | "÷";

function calculateBinary(
  left: number,
  right: number,
  operator: CalculatorOperator
): number {
  if (operator === "÷" && right === 0) {
    throw new Error("Não é possível dividir por zero.");
  }
  const result = operator === "+" ? left + right
    : operator === "−" ? left - right
      : operator === "×" ? left * right
        : left / right;
  if (!Number.isFinite(result)) throw new Error("O resultado está fora do intervalo.");
  return result;
}

function formatCalculatorNumber(value: number): string {
  return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 12 }).format(value);
}

function formatCalculatorDisplay(value: string): string {
  const formatted = formatCalculatorNumber(Number(value));
  return value.endsWith(".") ? `${formatted},` : formatted;
}

export const FinancePage: React.FC<FinancePageProps> = ({ onBack }) => {
  const accounts = useUserStore((state) => state.data.worldX.finance.accounts);
  const calculations = useUserStore(
    (state) => state.data.worldX.finance.calculations ?? EMPTY_FINANCE_CALCULATIONS
  );
  const financeProgress = useUserStore(
    (state) => state.data.worldX.finance.attributeProgress ?? 0
  );
  const financialAttribute = useUserStore(
    (state) => state.data.userStatus.attributes.FIN
  );
  const replaceFinanceAccounts = useUserStore((state) => state.replaceFinanceAccounts);
  const addFinanceCalculation = useUserStore((state) => state.addFinanceCalculation);
  const removeFinanceCalculation = useUserStore((state) => state.removeFinanceCalculation);
  const clearFinanceCalculations = useUserStore((state) => state.clearFinanceCalculations);

  const [rates, setRates] = useState<CurrencyRates | null>(null);
  const [ratesError, setRatesError] = useState<string | null>(null);
  const [ratesLoading, setRatesLoading] = useState(false);
  const [amount, setAmount] = useState("1");
  const [fromCurrency, setFromCurrency] = useState("USD");
  const [toCurrency, setToCurrency] = useState("BRL");
  const [activeFinanceView, setActiveFinanceView] = useState<"tools" | "accounts">("tools");
  const [selectedAccountId, setSelectedAccountId] = useState<string | null>(
    () => accounts[0]?.id ?? null
  );
  const [calculatorDisplay, setCalculatorDisplay] = useState("0");
  const [calculatorLine, setCalculatorLine] = useState("");
  const [calculatorStoredValue, setCalculatorStoredValue] = useState<number | null>(null);
  const [calculatorOperator, setCalculatorOperator] = useState<CalculatorOperator | null>(null);
  const [calculatorWaitingForOperand, setCalculatorWaitingForOperand] = useState(true);
  const [lastCalculatorOperator, setLastCalculatorOperator] = useState<CalculatorOperator | null>(null);
  const [lastCalculatorOperand, setLastCalculatorOperand] = useState<number | null>(null);
  const [calculatorError, setCalculatorError] = useState<string | null>(null);

  const [accountEditorOpen, setAccountEditorOpen] = useState(false);
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const [accountName, setAccountName] = useState("");
  const [accountCurrency, setAccountCurrency] = useState("BRL");
  const [accountInitialBalance, setAccountInitialBalance] = useState("0");

  const [transactionAccountId, setTransactionAccountId] = useState<string | null>(null);
  const [editingTransactionId, setEditingTransactionId] = useState<string | null>(null);
  const [transactionType, setTransactionType] = useState<"income" | "expense">("income");
  const [transactionAmount, setTransactionAmount] = useState("");
  const [transactionDescription, setTransactionDescription] = useState("");
  const [transactionDate, setTransactionDate] = useState(
    new Date().toISOString().slice(0, 10)
  );

  const currencyCodes = useMemo(() => {
    const codes = rates ? Object.keys(rates.rates) : COMMON_CURRENCIES;
    return [...new Set(["BRL", "USD", "EUR", ...codes])].sort();
  }, [rates]);

  const refreshRates = useCallback(async () => {
    setRatesLoading(true);
    setRatesError(null);
    try {
      const latest = await fetchCurrencyRates("BRL");
      setRates(latest);
    } catch (error) {
      setRatesError(
        error instanceof Error ? error.message : "Não foi possível atualizar o câmbio."
      );
    } finally {
      setRatesLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void refreshRates(), 0);
    return () => window.clearTimeout(timer);
  }, [refreshRates]);

  const convert = useCallback((value: number, from: string, to: string) => {
    if (!rates) return null;
    try {
      return convertCurrency(value, from, to, rates);
    } catch {
      return null;
    }
  }, [rates]);

  const converterResult = (() => {
    const numericAmount = Number(amount.replace(",", "."));
    if (!Number.isFinite(numericAmount) || !rates) return null;
    return convert(numericAmount, fromCurrency, toCurrency);
  })();

  const groupedTotals = useMemo(() => {
    const totals = new Map<string, { income: number; expense: number; accountCount: number }>();
    for (const account of accounts) {
      const current = totals.get(account.currency) ?? { income: 0, expense: 0, accountCount: 0 };
      current.accountCount += 1;
      for (const transaction of account.transactions) {
        current[transaction.type] += transaction.amount;
      }
      totals.set(account.currency, current);
    }
    return [...totals.entries()].map(([currency, values]) => ({
      currency,
      income: values.income,
      expense: values.expense,
      balance: values.income - values.expense,
      accountCount: values.accountCount,
      incomeInBrl: convert(values.income, currency, "BRL"),
      expenseInBrl: convert(values.expense, currency, "BRL"),
    }));
  }, [accounts, convert]);

  const selectedAccount =
    accounts.find((account) => account.id === selectedAccountId) ?? accounts[0] ?? null;

  const openNewAccount = () => {
    setEditingAccountId(null);
    setAccountName("");
    setAccountCurrency("BRL");
    setAccountInitialBalance("0");
    setAccountEditorOpen(true);
  };

  const openEditAccount = (account: FinanceAccount) => {
    setEditingAccountId(account.id);
    setAccountName(account.name);
    setAccountCurrency(account.currency);
    setAccountInitialBalance(String(account.initialBalance));
    setAccountEditorOpen(true);
  };

  const saveAccount = (event: React.FormEvent) => {
    event.preventDefault();
    const name = accountName.trim();
    const balance = Number(accountInitialBalance.replace(",", "."));
    if (!name || !Number.isFinite(balance)) return;

    const existing = accounts.find((account) => account.id === editingAccountId);
    const nextAccount: FinanceAccount = {
      id: existing?.id ?? makeId("account"),
      name,
      currency: accountCurrency,
      initialBalance: balance,
      transactions: existing?.transactions ?? [],
    };
    replaceFinanceAccounts(
      existing
        ? accounts.map((account) => account.id === existing.id ? nextAccount : account)
        : [...accounts, nextAccount]
    );
    if (!existing) setSelectedAccountId(nextAccount.id);
    setAccountEditorOpen(false);
  };

  const removeAccount = (accountId: string) => {
    if (!window.confirm("Excluir esta conta e todas as suas movimentações?")) return;
    const remainingAccounts = accounts.filter((account) => account.id !== accountId);
    replaceFinanceAccounts(remainingAccounts);
    if (selectedAccount?.id === accountId) {
      setSelectedAccountId(remainingAccounts[0]?.id ?? null);
    }
  };

  const openTransaction = (accountId: string, transaction?: FinanceTransaction) => {
    setTransactionAccountId(accountId);
    setEditingTransactionId(transaction?.id ?? null);
    setTransactionType(transaction?.type ?? "income");
    setTransactionAmount(transaction ? String(transaction.amount) : "");
    setTransactionDescription(transaction?.description ?? "");
    setTransactionDate(transaction?.date ?? new Date().toISOString().slice(0, 10));
  };

  const saveTransaction = (event: React.FormEvent) => {
    event.preventDefault();
    const account = accounts.find((item) => item.id === transactionAccountId);
    const numericAmount = Number(transactionAmount.replace(",", "."));
    if (!account || !Number.isFinite(numericAmount) || numericAmount <= 0) return;
    const existingTransaction = account.transactions.find(
      (item) => item.id === editingTransactionId
    );
    const transaction: FinanceTransaction = {
      id: editingTransactionId ?? makeId("transaction"),
      type: transactionType,
      amount: numericAmount,
      description: transactionDescription.trim() || "Movimentação",
      date: transactionDate,
      paid: transactionType === "expense" && existingTransaction?.paid === true
        ? true
        : undefined,
    };
    const transactions = editingTransactionId
      ? account.transactions.map((item) => item.id === editingTransactionId ? transaction : item)
      : [...account.transactions, transaction];
    replaceFinanceAccounts(
      accounts.map((item) => item.id === account.id ? { ...item, transactions } : item)
    );
    setTransactionAccountId(null);
    setEditingTransactionId(null);
  };

  const removeTransaction = (accountId: string, transactionId: string) => {
    const account = accounts.find((item) => item.id === accountId);
    if (!account) return;
    replaceFinanceAccounts(
      accounts.map((item) =>
        item.id === accountId
          ? { ...item, transactions: item.transactions.filter((tx) => tx.id !== transactionId) }
          : item
      )
    );
  };

  const toggleTransactionPaid = (accountId: string, transactionId: string) => {
    replaceFinanceAccounts(
      accounts.map((account) =>
        account.id === accountId
          ? {
              ...account,
              transactions: account.transactions.map((transaction) =>
                transaction.id === transactionId
                  ? { ...transaction, paid: !transaction.paid }
                  : transaction
              ),
            }
          : account
      )
    );
  };

  const balanceOf = (account: FinanceAccount) =>
    account.initialBalance +
    account.transactions.reduce(
      (sum, transaction) =>
        sum + (transaction.type === "income" ? transaction.amount : -transaction.amount),
      0
    );

  const saveCalculation = (expression: string, result: number) => {
    const calculation: FinanceCalculation = {
      id: makeId("calculation"),
      expression,
      result,
      createdAt: new Date().toISOString(),
    };
    addFinanceCalculation(calculation);
  };

  const clearCalculator = () => {
    setCalculatorDisplay("0");
    setCalculatorLine("");
    setCalculatorStoredValue(null);
    setCalculatorOperator(null);
    setCalculatorWaitingForOperand(true);
    setLastCalculatorOperator(null);
    setLastCalculatorOperand(null);
    setCalculatorError(null);
  };

  const clearCalculatorEntry = () => {
    setCalculatorDisplay("0");
    setCalculatorWaitingForOperand(true);
    setCalculatorError(null);
  };

  const addCalculatorDigit = (digit: string) => {
    setCalculatorError(null);
    setCalculatorDisplay((value) => {
      if (calculatorWaitingForOperand || value === "0") return digit;
      return value.length < 16 ? `${value}${digit}` : value;
    });
    setCalculatorWaitingForOperand(false);
  };

  const addCalculatorDecimal = () => {
    setCalculatorError(null);
    if (calculatorWaitingForOperand) {
      setCalculatorDisplay("0.");
      setCalculatorWaitingForOperand(false);
    } else if (!calculatorDisplay.includes(".")) {
      setCalculatorDisplay(`${calculatorDisplay}.`);
    }
  };

  const enterCalculatorOperator = (operator: CalculatorOperator) => {
    const currentValue = Number(calculatorDisplay);
    let nextValue = currentValue;

    try {
      if (calculatorOperator && !calculatorWaitingForOperand && calculatorStoredValue !== null) {
        nextValue = calculateBinary(calculatorStoredValue, currentValue, calculatorOperator);
        setCalculatorDisplay(String(nextValue));
      }
      setCalculatorStoredValue(nextValue);
      setCalculatorOperator(operator);
      setCalculatorLine(`${formatCalculatorNumber(nextValue)} ${operator}`);
      setCalculatorWaitingForOperand(true);
      setLastCalculatorOperator(null);
      setLastCalculatorOperand(null);
      setCalculatorError(null);
    } catch (error) {
      setCalculatorError(error instanceof Error ? error.message : "Cálculo inválido.");
      setCalculatorOperator(null);
      setCalculatorStoredValue(null);
      setCalculatorWaitingForOperand(true);
    }
  };

  const calculate = () => {
    try {
      if (calculatorOperator && calculatorStoredValue !== null) {
        const right = calculatorWaitingForOperand
          ? calculatorStoredValue
          : Number(calculatorDisplay);
        const result = calculateBinary(calculatorStoredValue, right, calculatorOperator);
        const expression = `${formatCalculatorNumber(calculatorStoredValue)} ${calculatorOperator} ${formatCalculatorNumber(right)} =`;
        setCalculatorLine(expression);
        setCalculatorDisplay(String(result));
        saveCalculation(expression, result);
        setLastCalculatorOperator(calculatorOperator);
        setLastCalculatorOperand(right);
        setCalculatorOperator(null);
        setCalculatorStoredValue(null);
        setCalculatorWaitingForOperand(true);
      } else if (lastCalculatorOperator && lastCalculatorOperand !== null) {
        const left = Number(calculatorDisplay);
        const result = calculateBinary(left, lastCalculatorOperand, lastCalculatorOperator);
        const expression = `${formatCalculatorNumber(left)} ${lastCalculatorOperator} ${formatCalculatorNumber(lastCalculatorOperand)} =`;
        setCalculatorLine(expression);
        setCalculatorDisplay(String(result));
        saveCalculation(expression, result);
        setCalculatorWaitingForOperand(true);
      }
      setCalculatorError(null);
    } catch (error) {
      setCalculatorError(error instanceof Error ? error.message : "Cálculo inválido.");
      setCalculatorOperator(null);
      setCalculatorStoredValue(null);
      setCalculatorWaitingForOperand(true);
    }
  };

  const calculatePercent = () => {
    const currentValue = Number(calculatorDisplay);
    const percentValue = calculatorStoredValue !== null && calculatorOperator
      ? calculatorOperator === "+" || calculatorOperator === "−"
        ? calculatorStoredValue * currentValue / 100
        : currentValue / 100
      : currentValue / 100;
    const expression = calculatorStoredValue !== null &&
      (calculatorOperator === "+" || calculatorOperator === "−")
      ? `${formatCalculatorNumber(currentValue)}% de ${formatCalculatorNumber(calculatorStoredValue)} =`
      : `${formatCalculatorNumber(currentValue)} % =`;
    setCalculatorLine(expression);
    setCalculatorDisplay(String(percentValue));
    saveCalculation(expression, percentValue);
    setCalculatorWaitingForOperand(false);
    setCalculatorError(null);
  };

  const calculateUnary = (operation: "reciprocal" | "square" | "squareRoot") => {
    const value = Number(calculatorDisplay);
    let result: number;
    if (operation === "reciprocal") {
      if (value === 0) {
        setCalculatorError("Não é possível dividir por zero.");
        return;
      }
      result = 1 / value;
    } else if (operation === "square") {
      result = value * value;
    } else {
      if (value < 0) {
        setCalculatorError("Não é possível calcular a raiz de um número negativo.");
        return;
      }
      result = Math.sqrt(value);
    }
    if (!Number.isFinite(result)) {
      setCalculatorError("O resultado está fora do intervalo.");
      return;
    }
    const expression =
      operation === "reciprocal" ? `1/(${formatCalculatorNumber(value)}) =`
        : operation === "square" ? `sqr(${formatCalculatorNumber(value)}) =`
          : `√(${formatCalculatorNumber(value)}) =`;
    setCalculatorLine(expression);
    setCalculatorDisplay(String(result));
    saveCalculation(expression, result);
    setCalculatorWaitingForOperand(calculatorOperator === null);
    setCalculatorError(null);
  };

  const handleCalculatorKey = (event: KeyboardEvent) => {
    if (activeFinanceView !== "tools") return;
    const target = event.target;
    if (target instanceof HTMLElement && target.closest("input, select, textarea, [contenteditable='true']")) return;

    if (/^\d$/.test(event.key)) addCalculatorDigit(event.key);
    else if (event.key === "." || event.key === ",") addCalculatorDecimal();
    else if (event.key === "+") enterCalculatorOperator("+");
    else if (event.key === "-") enterCalculatorOperator("−");
    else if (event.key === "*") enterCalculatorOperator("×");
    else if (event.key === "/") enterCalculatorOperator("÷");
    else if (event.key === "%") calculatePercent();
    else if (event.key === "Enter" || event.key === "=") calculate();
    else if (event.key === "Backspace") {
      if (calculatorWaitingForOperand) return;
      setCalculatorDisplay((value) => value.length > 1 ? value.slice(0, -1) : "0");
      setCalculatorWaitingForOperand(false);
    } else if (event.key === "Escape") clearCalculator();
    else return;

    event.preventDefault();
  };

  useEffect(() => {
    window.addEventListener("keydown", handleCalculatorKey);
    return () => window.removeEventListener("keydown", handleCalculatorKey);
  });

  return (
    <main className="wm-finance-page">
      <header className="wm-finance-header">
        <button type="button" className="wm-small-back" onClick={onBack}>← Ferramentas</button>
        <div>
          <span className="wm-eyebrow">Mundo Acima da Névoa</span>
          <h2>{activeFinanceView === "tools" ? "Calculadora Financeira" : "Contas financeiras"}</h2>
        </div>
        <button
          type="button"
          className="wm-finance-mode-toggle"
          onClick={() => setActiveFinanceView((view) => view === "tools" ? "accounts" : "tools")}
          aria-label={activeFinanceView === "tools" ? "Abrir contas" : "Abrir calculadora e conversor"}
        >
          {activeFinanceView === "tools" ? "▤ Contas" : "⌗ Calculadora e conversor"}
        </button>
      </header>

      {activeFinanceView === "tools" && ratesError && (
        <div className="wm-finance-error" role="alert">
          {ratesError} A conversão requer conexão; as contas estão na outra tela.
        </div>
      )}
      {activeFinanceView === "tools" && rates && (
        <p className="wm-rate-updated">
          Taxas baseadas em BRL • atualizadas {rates.updatedAt}
        </p>
      )}

      {activeFinanceView === "tools" && (
        <section className="wm-finance-tools" aria-label="Calculadora e conversor de moedas">
        <section className="wm-finance-converter">
          <article className="wm-finance-panel">
            <div className="wm-finance-tool-heading">
              <h3>Conversor de moedas</h3>
              <button type="button" onClick={() => void refreshRates()} disabled={ratesLoading}>
                {ratesLoading ? "Atualizando..." : "Atualizar câmbio"}
              </button>
            </div>
            <div className="wm-converter-fields">
              <label>Valor
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                />
              </label>
              <label>De
                <select value={fromCurrency} onChange={(event) => setFromCurrency(event.target.value)}>
                  {currencyCodes.map((code) => <option key={code}>{code}</option>)}
                </select>
              </label>
              <button
                type="button"
                className="wm-swap-currencies"
                onClick={() => {
                  setFromCurrency(toCurrency);
                  setToCurrency(fromCurrency);
                }}
                aria-label="Inverter moedas"
              >
                ⇄
              </button>
              <label>Para
                <select value={toCurrency} onChange={(event) => setToCurrency(event.target.value)}>
                  {currencyCodes.map((code) => <option key={code}>{code}</option>)}
                </select>
              </label>
            </div>
            <output className="wm-conversion-result">
              {converterResult === null
                ? "Informe um valor e aguarde a cotação."
                : formatMoney(converterResult, toCurrency)}
            </output>
          </article>
        </section>
        <section className="wm-calculator-window" aria-label="Calculadora padrão">
          <div className="wm-calculator-toolbar">
            <span aria-hidden="true">☰</span>
            <strong>Padrão</strong>
            <span className="wm-calculator-subtitle">Calculadora</span>
          </div>
          <div className="wm-calculator-screen" aria-live="polite">
            <div className="wm-calculator-line">{calculatorLine || " "}</div>
            <output className="wm-calculator-display" aria-label="Visor da calculadora">
              {calculatorError ?? formatCalculatorDisplay(calculatorDisplay)}
            </output>
          </div>
          <div className="wm-calculator-keys">
            <button type="button" className="wm-calculator-function" onClick={calculatePercent}>%</button>
            <button type="button" className="wm-calculator-function" onClick={clearCalculatorEntry}>CE</button>
            <button type="button" className="wm-calculator-function" onClick={clearCalculator}>C</button>
            <button
              type="button"
              className="wm-calculator-function"
              aria-label="Apagar último dígito"
              onClick={() => {
                if (calculatorWaitingForOperand) return;
                setCalculatorDisplay((value) => value.length > 1 ? value.slice(0, -1) : "0");
              }}
            >⌫</button>
            <button type="button" className="wm-calculator-function" onClick={() => calculateUnary("reciprocal")}>¹/x</button>
            <button type="button" className="wm-calculator-function" onClick={() => calculateUnary("square")}>x²</button>
            <button type="button" className="wm-calculator-function" onClick={() => calculateUnary("squareRoot")}>√x</button>
            <button type="button" className="wm-calculator-operator" onClick={() => enterCalculatorOperator("÷")}>÷</button>
            {["7", "8", "9"].map((digit) => (
              <button type="button" className="wm-calculator-digit" key={digit} onClick={() => addCalculatorDigit(digit)}>{digit}</button>
            ))}
            <button type="button" className="wm-calculator-operator" onClick={() => enterCalculatorOperator("×")}>×</button>
            {["4", "5", "6"].map((digit) => (
              <button type="button" className="wm-calculator-digit" key={digit} onClick={() => addCalculatorDigit(digit)}>{digit}</button>
            ))}
            <button type="button" className="wm-calculator-operator" onClick={() => enterCalculatorOperator("−")}>−</button>
            {["1", "2", "3"].map((digit) => (
              <button type="button" className="wm-calculator-digit" key={digit} onClick={() => addCalculatorDigit(digit)}>{digit}</button>
            ))}
            <button type="button" className="wm-calculator-operator" onClick={() => enterCalculatorOperator("+")}>+</button>
            <button
              type="button"
              className="wm-calculator-digit"
              onClick={() => {
                const value = Number(calculatorDisplay);
                if (value !== 0) setCalculatorDisplay(String(-value));
                setCalculatorWaitingForOperand(false);
                setCalculatorError(null);
              }}
            >+/−</button>
            <button type="button" className="wm-calculator-digit" onClick={() => addCalculatorDigit("0")}>0</button>
            <button type="button" className="wm-calculator-digit" onClick={addCalculatorDecimal}>,</button>
            <button type="button" className="wm-calculator-equals" onClick={calculate}>=</button>
          </div>
        </section>
        </section>
      )}

      {activeFinanceView === "accounts" && (
        <>
      <section className="wm-finance-summary">
        <div>
          <h3>Contas</h3>
          <p>FIN: {financialAttribute.toFixed(2)} • progresso financeiro {financeProgress.toFixed(2)}</p>
        </div>
        <button type="button" onClick={openNewAccount}>+ Nova conta</button>
      </section>

      {groupedTotals.length > 0 && (
        <section className="wm-finance-totals">
          {groupedTotals.map((total) => (
            <article key={total.currency}>
              <strong>Resumo em {total.currency}</strong>
              <span className="is-income">Ganhos: {formatMoney(total.income, total.currency)}</span>
              <span className="is-expense">Despesas: {formatMoney(total.expense, total.currency)}</span>
              <span className={total.balance < 0 ? "is-expense" : "is-income"}>
                Média líquida por conta: {formatMoney(total.balance / total.accountCount, total.currency)}
              </span>
              {rates && total.incomeInBrl !== null && total.expenseInBrl !== null && (
                <small className={total.incomeInBrl - total.expenseInBrl < 0 ? "is-expense" : "is-income"}>
                  Saldo líquido convertido: {formatMoney(total.incomeInBrl - total.expenseInBrl, "BRL")}
                </small>
              )}
            </article>
          ))}
        </section>
      )}

      {accountEditorOpen && (
        <form className="wm-finance-form wm-account-form" onSubmit={saveAccount}>
          <h3>{editingAccountId ? "Editar conta" : "Nova conta"}</h3>
          <label>Nome da conta
            <input value={accountName} onChange={(event) => setAccountName(event.target.value)} required />
          </label>
          <label>Moeda
            <select value={accountCurrency} onChange={(event) => setAccountCurrency(event.target.value)}>
              {currencyCodes.map((code) => <option key={code}>{code}</option>)}
            </select>
          </label>
          <label>Saldo inicial
            <input
              type="number"
              step="any"
              value={accountInitialBalance}
              onChange={(event) => setAccountInitialBalance(event.target.value)}
              required
            />
          </label>
          <div className="wm-finance-form-actions">
            <button type="button" onClick={() => setAccountEditorOpen(false)}>Cancelar</button>
            <button type="submit">Salvar conta</button>
          </div>
        </form>
      )}

      {transactionAccountId && (
        <form className="wm-finance-form wm-transaction-form" onSubmit={saveTransaction}>
          <h3>{editingTransactionId ? "Editar movimentação" : "Adicionar movimentação"}</h3>
          <label>Tipo
            <select value={transactionType} onChange={(event) => setTransactionType(event.target.value as "income" | "expense")}>
              <option value="income">Ganho</option>
              <option value="expense">Despesa</option>
            </select>
          </label>
          <label>Valor
            <input
              type="number"
              min="0.01"
              step="any"
              value={transactionAmount}
              onChange={(event) => setTransactionAmount(event.target.value)}
              required
            />
          </label>
          <label>Descrição
            <input value={transactionDescription} onChange={(event) => setTransactionDescription(event.target.value)} />
          </label>
          <label>Data
            <input type="date" value={transactionDate} onChange={(event) => setTransactionDate(event.target.value)} required />
          </label>
          <div className="wm-finance-form-actions">
            <button type="button" onClick={() => setTransactionAccountId(null)}>Cancelar</button>
            <button type="submit">Salvar movimentação</button>
          </div>
        </form>
      )}

      <section className="wm-finance-account-layout">
        <section className="wm-account-list" aria-label="Lista de contas">
          <h3>Minhas contas</h3>
          {accounts.length === 0 ? (
            <p className="wm-empty-state">Crie uma conta para começar.</p>
          ) : (
            <nav aria-label="Selecionar conta">
              {accounts.map((account) => (
                <button
                  type="button"
                  key={account.id}
                  className={account.id === selectedAccount?.id ? "is-selected" : ""}
                  aria-pressed={account.id === selectedAccount?.id}
                  onClick={() => setSelectedAccountId(account.id)}
                >
                  <span>{account.name}</span>
                  <strong className={balanceOf(account) < 0 ? "is-expense" : "is-income"}>
                    {formatMoney(balanceOf(account), account.currency)}
                  </strong>
                </button>
              ))}
            </nav>
          )}
        </section>
        <section className="wm-account-detail" aria-label="Detalhes da conta selecionada">
          {selectedAccount ? (
            <>
              <article className="wm-account-card">
                <header>
                  <div>
                    <h3>{selectedAccount.name}</h3>
                    <p>{selectedAccount.currency}</p>
                  </div>
                  <strong className={balanceOf(selectedAccount) < 0 ? "is-expense" : "is-income"}>
                    {formatMoney(balanceOf(selectedAccount), selectedAccount.currency)}
                  </strong>
                </header>
                <p className="wm-account-opening">
                  Saldo inicial:{" "}
                  <span className={selectedAccount.initialBalance < 0 ? "is-expense" : "is-income"}>
                    {formatMoney(selectedAccount.initialBalance, selectedAccount.currency)}
                  </span>
                  {rates && convert(balanceOf(selectedAccount), selectedAccount.currency, "BRL") !== null && (
                    <> • {formatMoney(convert(balanceOf(selectedAccount), selectedAccount.currency, "BRL") ?? 0, "BRL")}</>
                  )}
                </p>
                <div className="wm-account-actions">
                  <button type="button" onClick={() => openTransaction(selectedAccount.id)}>+ Movimentação</button>
                  <button type="button" onClick={() => openEditAccount(selectedAccount)}>Editar</button>
                  <button type="button" className="wm-danger" onClick={() => removeAccount(selectedAccount.id)}>Excluir</button>
                </div>
                <div className="wm-transaction-list">
                  {selectedAccount.transactions.length === 0 ? (
                    <p className="wm-empty-state">Nenhuma movimentação nesta conta.</p>
                  ) : (
                    selectedAccount.transactions
                      .slice()
                      .sort((a, b) => b.date.localeCompare(a.date))
                      .map((transaction) => (
                        <div
                          className={`wm-transaction-row${transaction.paid ? " is-paid" : ""}`}
                          key={transaction.id}
                        >
                          <div>
                            <strong>{transaction.description}</strong>
                            <small>
                              {transaction.date} • {transaction.type === "income" ? "Ganho" : "Despesa"}
                              {transaction.paid && " • Quitada"}
                            </small>
                          </div>
                          <strong className={transaction.type === "income" ? "is-income" : "is-expense"}>
                            {transaction.type === "income" ? "+" : "−"}
                            {formatMoney(transaction.amount, selectedAccount.currency)}
                          </strong>
                          {transaction.type === "expense" && (
                            <button
                              type="button"
                              className="wm-payment-toggle"
                              aria-label={transaction.paid ? "Marcar despesa como não paga" : "Marcar despesa como paga"}
                              aria-pressed={transaction.paid === true}
                              onClick={() => toggleTransactionPaid(selectedAccount.id, transaction.id)}
                            >
                              {transaction.paid ? "Paga" : "Pagar"}
                            </button>
                          )}
                          <button type="button" onClick={() => openTransaction(selectedAccount.id, transaction)}>Editar</button>
                          <button type="button" onClick={() => removeTransaction(selectedAccount.id, transaction.id)}>×</button>
                        </div>
                      ))
                  )}
                </div>
              </article>
            </>
          ) : (
            <p className="wm-empty-state">Selecione uma conta ou crie uma nova para ver seus detalhes.</p>
          )}
        </section>
        <aside className="wm-calculation-history" aria-labelledby="wm-calculation-history-title">
          <header>
            <div>
              <h3 id="wm-calculation-history-title">Histórico de cálculos</h3>
              <p>Operações feitas na calculadora</p>
            </div>
            {calculations.length > 0 && (
              <button type="button" onClick={clearFinanceCalculations}>Limpar</button>
            )}
          </header>
          {calculations.length === 0 ? (
            <p className="wm-empty-state">Os cálculos concluídos aparecerão aqui.</p>
          ) : (
            <ol>
              {[...calculations].reverse().map((calculation) => (
                <li key={calculation.id}>
                  <div>
                    <span>{calculation.expression}</span>
                    <strong>{formatCalculatorNumber(calculation.result)}</strong>
                    <small>{new Date(calculation.createdAt).toLocaleString("pt-BR")}</small>
                  </div>
                  <button
                    type="button"
                    aria-label={`Excluir cálculo ${calculation.expression}`}
                    onClick={() => removeFinanceCalculation(calculation.id)}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ol>
          )}
        </aside>
      </section>
        </>
      )}
    </main>
  );
};
