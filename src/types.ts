export type Currency = 'USD' | 'EUR' | 'GBP' | 'BTC';

export interface Balance {
  currency: Currency;
  amount: number;
}

export interface User {
  id: string;
  email: string;
  name?: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export type Rates = Record<Currency, number>; // cuántos USD vale 1 unidad