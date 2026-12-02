import { useEffect, useState } from 'react';
import { getBalances, getRates } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import type { Balance, Currency, Rates } from '../types.ts';

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

function formatAmount(b: Balance) {
  if (b.currency === 'BTC') return b.amount.toFixed(8);
  return b.amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export default function BalanceCards() {
  const { token } = useAuth();
  const [balances, setBalances] = useState<Balance[]>([]);
  const [rates, setRates] = useState<Rates | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    Promise.all([getBalances(token), getRates(token)])
      .then(([b, r]) => {
        setBalances(b);
        setRates(r);
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) return <p className="muted">Cargando saldos...</p>;
  if (error || !rates) return <p className="error">{error || 'Error al cargar los datos'}</p>;

  const toUsd = (currency: Currency, amount: number) => amount * rates[currency];
  const total = balances.reduce((sum, b) => sum + toUsd(b.currency, b.amount), 0);

  return (
    <>
      <article className="total-card">
        <span className="brand">MonVia</span>
        <div className="chip" />
        <strong className="total-amount">{usd.format(total)}</strong>
        <span className="total-note">Fondos simulados</span>
      </article>

      <section className="cards">
        {balances.map((b) => (
          <article key={b.currency} className="panel card">
            <span className="card-currency">
              <i className={`dot dot-${b.currency}`} />
              {b.currency}
            </span>
            <strong className="card-amount">{formatAmount(b)}</strong>
            <span className="card-usd">≈ {usd.format(toUsd(b.currency, b.amount))}</span>
          </article>
        ))}
      </section>
    </>
  );
}