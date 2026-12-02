import type { Balance, LoginResponse, Rates } from '../types';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000';
const USE_MOCK = import.meta.env.VITE_USE_MOCK === 'true';
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function login(email: string, password: string): Promise<LoginResponse> {
  if (USE_MOCK) {
    await sleep(500);
    if (email === 'demo@wallet.com' && password === '123456') {
      return { token: 'mock-token', user: { id: '1', email, name: 'Demo' } };
    }
    throw new Error('Credenciales inválidas');
  }
  const res = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error('Credenciales inválidas');
  return res.json();
}

export async function getBalances(token: string): Promise<Balance[]> {
  if (USE_MOCK) {
    await sleep(500);
        return [
      { currency: 'USD', amount: 2450 },
      { currency: 'EUR', amount: 820 },
      { currency: 'GBP', amount: 340 },
      { currency: 'BTC', amount: 0.015 },
    ];
  }
  const res = await fetch(`${API_URL}/wallet/balances`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('No se pudieron cargar los saldos');
  return res.json();
}

export async function getRates(token: string): Promise<Rates> {
  if (USE_MOCK) {
    await sleep(300);
    return { USD: 1, EUR: 1.1, GBP: 1.3, BTC: 80000 };
  }
  const res = await fetch(`${API_URL}/rates`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) throw new Error('No se pudieron cargar las cotizaciones');
  return res.json();
}