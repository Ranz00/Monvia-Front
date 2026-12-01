import { useState, type FormEvent } from "react";
import { registrarUsuario } from "../../services/registroService";
import type { RegistroFormData } from "../../types/registro";

const INITIAL_FORM: RegistroFormData = {
  nombre: "",
  email: "",
  password: "",
  monedaPrincipal: "USD",
};

export function RegistroForm() {
  const [formData, setFormData] = useState<RegistroFormData>(INITIAL_FORM);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleChange = (field: keyof RegistroFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setLoading(true);

    try {
      const res = await registrarUsuario({
        ...formData,
        nombre: formData.nombre.trim(),
        email: formData.email.trim(),
      });
      setSuccessMsg(res.message || "¡Cuenta creada con éxito en MonVia!");
      setFormData(INITIAL_FORM);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "No se pudo completar el registro.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md rounded-2xl border border-sky-400/20 bg-[#0d1733]/90 p-7 shadow-2xl shadow-sky-950/50 backdrop-blur">
      <div className="mb-6 text-left">
        <span className="inline-block rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-300">
          MonVia · Nueva cuenta
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight text-slate-50">
          Creá tu billetera multidivisa
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Completá tus datos para empezar a operar y viajar sin complicaciones.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 text-left">
        <div>
          <label htmlFor="nombre" className="mb-1.5 block text-sm font-medium text-slate-200">
            Nombre completo
          </label>
          <input
            id="nombre"
            type="text"
            required
            value={formData.nombre}
            onChange={(e) => handleChange("nombre", e.target.value)}
            placeholder="Ej. Mariela Rodriguez"
            className="w-full rounded-xl border border-sky-400/20 bg-[#070d1f] px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 transition outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
          />
        </div>

        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-slate-200">
            Correo electrónico
          </label>
          <input
            id="email"
            type="email"
            required
            value={formData.email}
            onChange={(e) => handleChange("email", e.target.value)}
            placeholder="tu@correo.com"
            className="w-full rounded-xl border border-sky-400/20 bg-[#070d1f] px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 transition outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-200">
            Contraseña
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={6}
            value={formData.password}
            onChange={(e) => handleChange("password", e.target.value)}
            placeholder="Mínimo 6 caracteres"
            className="w-full rounded-xl border border-sky-400/20 bg-[#070d1f] px-3.5 py-2.5 text-sm text-slate-100 placeholder-slate-500 transition outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
          />
        </div>

        <div>
          <label htmlFor="moneda" className="mb-1.5 block text-sm font-medium text-slate-200">
            Moneda principal
          </label>
          <select
            id="moneda"
            value={formData.monedaPrincipal}
            onChange={(e) => handleChange("monedaPrincipal", e.target.value)}
            className="w-full rounded-xl border border-sky-400/20 bg-[#070d1f] px-3.5 py-2.5 text-sm text-slate-100 transition outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
          >
            <option value="USD">USD — Dólar estadounidense</option>
            <option value="EUR">EUR — Euro</option>
            <option value="ARS">ARS — Peso argentino</option>
            <option value="BRL">BRL — Real brasileño</option>
          </select>
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-sm text-rose-300">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="rounded-xl border border-cyan-400/40 bg-cyan-400/10 px-3.5 py-2.5 text-sm text-cyan-200">
            {successMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-2 w-full cursor-pointer rounded-xl bg-gradient-to-r from-sky-400 to-cyan-300 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? "Creando cuenta..." : "Registrarme"}
        </button>
      </form>
    </div>
  );
}