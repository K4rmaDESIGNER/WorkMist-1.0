export interface CurrencyRates {
  base: string;
  rates: Record<string, number>;
  updatedAt: string;
}

interface ExchangeRateResponse {
  result: string;
  base_code: string;
  time_last_update_utc: string;
  rates: Record<string, number>;
}

export async function fetchCurrencyRates(base: string): Promise<CurrencyRates> {
  const currency = base.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(currency)) {
    throw new Error("Código de moeda inválido.");
  }

  const response = await fetch(`https://open.er-api.com/v6/latest/${currency}`);
  if (!response.ok) {
    throw new Error(`Não foi possível atualizar o câmbio (HTTP ${response.status}).`);
  }

  const payload: unknown = await response.json();
  if (!payload || typeof payload !== "object") {
    throw new Error("A resposta do serviço de câmbio está inválida.");
  }

  const result = payload as ExchangeRateResponse;
  if (
    result.result !== "success" ||
    result.base_code !== currency ||
    typeof result.rates !== "object" ||
    result.rates === null
  ) {
    throw new Error("O serviço de câmbio não retornou taxas válidas.");
  }

  return {
    base: currency,
    rates: result.rates,
    updatedAt: result.time_last_update_utc,
  };
}

export function convertCurrency(
  amount: number,
  from: string,
  to: string,
  rates: CurrencyRates
): number {
  const fromRate = rates.rates[from.toUpperCase()];
  const toRate = rates.rates[to.toUpperCase()];
  if (!Number.isFinite(fromRate) || fromRate <= 0 || !Number.isFinite(toRate)) {
    throw new Error("A conversão entre estas moedas não está disponível.");
  }
  return (amount / fromRate) * toRate;
}