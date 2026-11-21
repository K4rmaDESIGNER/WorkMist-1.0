import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useUserStore } from "../store/useUserStore";
import type { FinanceAccount, FinanceTransaction } from "../types/backup";
import {
  convertCurrency,
  fetchCurrencyRates,
  type CurrencyRates,
} from "../services/currency";

interface FinancePageProps {
  onBack: () => void;
}

const COMMON_CURRENCIES = ["BRL", "USD", "EUR", "GBP", "JPY", "CAD", "AUD", "ARS", "CHF"];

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

function evaluateExpression(source: string): number {
  const expression = source.replace(/,/g, ".").replace(/\s/g, "");
  if (!expression || !/^[\d.+\-*/()%]+$/.test(expression)) {
    throw new Error("Expressão inválida.");
  }
  let index = 0;

  const parseExpression = (): number => {
    let value = parseTerm();
    while (expression[index] === "+" || expression[index] === "-") {
      const operator = expression[index++];
      const right = parseTerm();
      value = operator === "+" ? value + right : value - right;
    }
    return value;
  };

  const parseTerm = (): number => {
    let value = parseFactor();
    while (expression[index] === "*" || expression[index] === "/") {
      const operator = expression[index++];
      const right = parseFactor();
      if (operator === "/" && right === 0) throw new Error("Não é possível dividir por zero.");
      value = operator === "*" ? value * right : value / right;
    }
    return value;
  };

  const parseFactor = (): number => {
    if (expression[index] === "+") {
      index++;
      return parseFactor();
    }
    if (expression[index] === "-") {
      index++;
      return -parseFactor();
    }
    let value: number;
    if (expression[index] === "(") {
      index++;
      value = parseExpression();
      if (expression[index++] !== ")") throw new Error("Parênteses não correspondidos.");
    } else {
      const start = index;
      while (index < expression.length && /[\d.]/.test(expression[index])) index++;
      if (start === index) throw new Error("Expressão inválida.");
      value = Number(expression.slice(start, index));
      if (!Number.isFinite(value)) throw new Error("Número inválido.");
    }
    if (expression[index] === "%") {
      index++;
      value /= 100;
    }
    return value;
  };

  const result = parseExpression();
  if (index !== expression.length || !Number.isFinite(result)) {
    throw new Error("Expressão inválida.");
  }
  return result;
}

export const FinancePage: React.FC<FinancePageProps> = ({ onBack }) => {
  const accounts = useUserStore((state) => state.data.worldX.finance.accounts);
  const financeProgress = useUserStore(
    (state) => state.data.worldX.finance.attributeProgress ?? 0
  );
  const financialAttribute = useUserStore(
    (state) => state.data.userStatus.attributes.FIN
  );
  const replaceFinanceAccounts = useUserStore((state) => state.replaceFinanceAccounts);

  const [rates, setRates] = useState<CurrencyRates | null>(null);
  const [ratesError, setRatesError] = useState<string | null>(null);
  const [ratesLoading, setRatesLoading] = useState(false);
  const [amount, setAmount] = useState("1");
  const [fromCurrency, setFromCurrency] = useState("USD");
  const [toCurrency, setToCurrency] = useState("BRL");
  const [calculatorExpression, setCalculatorExpression] = useState("");
  const [calculatorResult, setCalculatorResult] = useState<string | null>(null);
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
    setAccountEditorOpen(false);
  };

  const removeAccount = (accountId: string) => {
    if (!window.confirm("Excluir esta conta e todas as suas movimentações?")) return;
    replaceFinanceAccounts(accounts.filter((account) => account.id !== accountId));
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
    const transaction: FinanceTransaction = {
      id: editingTransactionId ?? makeId("transaction"),
      type: transactionType,
      amount: numericAmount,
      description: transactionDescription.trim() || "Movimentação",
      date: transactionDate,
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

  const balanceOf = (account: FinanceAccount) =>
    account.initialBalance +
    account.transactions.reduce(
      (sum, transaction) =>
        sum + (transaction.type === "income" ? transaction.amount : -transaction.amount),
      0
    );

  const calculate = () => {
    try {
      setCalculatorResult(String(evaluateExpression(calculatorExpression)));
      setCalculatorError(null);
    } catch (error) {
      setCalculatorResult(null);
      setCalculatorError(error instanceof Error ? error.message : "Cálculo inválido.");
    }
  };

  const addCalculatorKey = (key: string) => {
    setCalculatorExpression((value) => value + key);
    setCalculatorError(null);
  };

  return (
    <main className="wm-finance-page">
      <header className="wm-finance-header">
        <button type="button" className="wm-small-back" onClick={onBack}>← Ferramentas</button>
        <div>
          <span className="wm-eyebrow">Mundo Acima da Névoa</span>
          <h2>Calculadora Financeira</h2>
        </div>
        <button type="button" onClick={() => void refreshRates()} disabled={ratesLoading}>
          {ratesLoading ? "Atualizando..." : "Atualizar câmbio"}
        </button>
      </header>

      {ratesError && (
        <div className="wm-finance-error" role="alert">
          {ratesError} As contas e a calculadora continuam disponíveis; a conversão requer conexão.
        </div>
      )}
      {rates && (
        <p className="wm-rate-updated">
          Taxas baseadas em BRL • atualizadas {rates.updatedAt}
        </p>
      )}

      <section className="wm-finance-overview">
        <article className="wm-finance-panel">
          <h3>Conversor de moedas</h3>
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

        <article className="wm-finance-panel wm-calculator">
          <h3>Calculadora</h3>
          <input
            aria-label="Expressão"
            value={calculatorExpression}
            onChange={(event) => setCalculatorExpression(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") calculate();
              if (event.key === "Escape") {
                setCalculatorExpression("");
                setCalculatorResult(null);
              }
            }}
            placeholder="Ex.: (120 + 35) / 5"
          />
          <div className="wm-calculator-result">
            {calculatorError ?? calculatorResult ?? " "}
          </div>
          <div className="wm-calculator-keys">
            {["7", "8", "9", "/", "4", "5", "6", "*", "1", "2", "3", "-", "(", "0", ")", "+", ".", "%"].map((key) => (
              <button type="button" key={key} onClick={() => addCalculatorKey(key)}>{key}</button>
            ))}
            <button type="button" onClick={() => setCalculatorExpression("")}>C</button>
            <button type="button" onClick={() => setCalculatorExpression((value) => value.slice(0, -1))}>⌫</button>
            <button type="button" className="wm-calculate-button" onClick={calculate}>=</button>
          </div>
        </article>
      </section>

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
              <span>Ganhos: {formatMoney(total.income, total.currency)}</span>
              <span>Despesas: {formatMoney(total.expense, total.currency)}</span>
              <span>Média líquida por conta: {formatMoney(total.balance / total.accountCount, total.currency)}</span>
              {rates && total.incomeInBrl !== null && total.expenseInBrl !== null && (
                <small>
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

      <section className="wm-account-list">
        {accounts.length === 0 && (
          <p className="wm-empty-state">Nenhuma conta cadastrada. Crie uma conta para começar a acompanhar seu saldo.</p>
        )}
        {accounts.map((account) => (
          <article className="wm-account-card" key={account.id}>
            <header>
              <div>
                <h3>{account.name}</h3>
                <p>{account.currency}</p>
              </div>
              <strong>{formatMoney(balanceOf(account), account.currency)}</strong>
            </header>
            <p className="wm-account-opening">
              Saldo inicial: {formatMoney(account.initialBalance, account.currency)}
              {rates && convert(balanceOf(account), account.currency, "BRL") !== null && (
                <> • {formatMoney(convert(balanceOf(account), account.currency, "BRL") ?? 0, "BRL")}</>
              )}
            </p>
            <div className="wm-account-actions">
              <button type="button" onClick={() => openTransaction(account.id)}>+ Movimentação</button>
              <button type="button" onClick={() => openEditAccount(account)}>Editar</button>
              <button type="button" className="wm-danger" onClick={() => removeAccount(account.id)}>Excluir</button>
            </div>
            <div className="wm-transaction-list">
              {account.transactions
                .slice()
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((transaction) => (
                  <div className="wm-transaction-row" key={transaction.id}>
                    <div>
                      <strong>{transaction.description}</strong>
                      <small>{transaction.date} • {transaction.type === "income" ? "Ganho" : "Despesa"}</small>
                    </div>
                    <strong className={transaction.type === "income" ? "is-income" : "is-expense"}>
                      {transaction.type === "income" ? "+" : "−"}
                      {formatMoney(transaction.amount, account.currency)}
                    </strong>
                    <button type="button" onClick={() => openTransaction(account.id, transaction)}>Editar</button>
                    <button type="button" onClick={() => removeTransaction(account.id, transaction.id)}>×</button>
                  </div>
                ))}
            </div>
          </article>
        ))}
      </section>
    </main>
  );
};
