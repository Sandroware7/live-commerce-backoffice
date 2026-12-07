import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Store } from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { extraerMensajeError } from '../services/api.client';
import { Input } from '../components/ui/Input';
import { Button } from '../components/ui/Button';
import { Alert } from '../components/ui/Alert';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [nombreComercial, setNombreComercial] = useState('');
  const [nombreUsuario, setNombreUsuario] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [telefonoYape, setTelefonoYape] = useState('');
  const [titularYape, setTitularYape] = useState('');
  const [ttlMinutosDefault, setTtlMinutosDefault] = useState('60');
  const [error, setError] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCargando(true);
    try {
      await register({
        nombreComercial,
        nombreUsuario,
        email,
        password,
        telefonoYape: telefonoYape.trim() || undefined,
        titularYape: titularYape.trim() || undefined,
        ttlMinutosDefault: Number(ttlMinutosDefault) || 60,
      });
      navigate('/');
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8 bg-slate-50">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-indigo-600 text-white flex items-center justify-center mb-3">
            <Store className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-slate-900">Registra tu Negocio</h1>
          <p className="text-sm text-slate-500 mt-1">
            Empieza a vender en vivo en 1 minuto. No pedimos RUC.
          </p>
        </div>

        {error && (
          <div className="mb-4">
            <Alert type="error" message={error} onClose={() => setError(null)} />
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Nombre de tu tienda *"
              placeholder="Ej. Modas Valeria Perú"
              value={nombreComercial}
              onChange={(e) => setNombreComercial(e.target.value)}
              required
            />
            <Input
              label="Tu nombre *"
              placeholder="Ej. Valeria Quispe"
              value={nombreUsuario}
              onChange={(e) => setNombreUsuario(e.target.value)}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Correo electrónico *"
              type="email"
              placeholder="valeria@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              label="Contraseña (mín. 6) *"
              type="password"
              placeholder="••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="pt-2 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">
              Datos para cobros por WhatsApp (Opcional)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Número Yape / Plin"
                placeholder="987654321"
                maxLength={9}
                value={telefonoYape}
                onChange={(e) => setTelefonoYape(e.target.value.replace(/\D/g, ''))}
              />
              <Input
                label="Titular de la cuenta"
                placeholder="Valeria Q."
                value={titularYape}
                onChange={(e) => setTitularYape(e.target.value)}
              />
            </div>
          </div>

          <Input
            label="Tiempo de reserva antes de liberar stock (minutos)"
            type="number"
            min={10}
            max={1440}
            value={ttlMinutosDefault}
            onChange={(e) => setTtlMinutosDefault(e.target.value)}
            helperText="Si el cliente no yapea en este tiempo, la prenda vuelve al stock."
          />

          <Button type="submit" fullWidth size="lg" loading={cargando}>
            Crear mi tienda y entrar
          </Button>
        </form>

        <p className="text-center text-sm text-slate-600 mt-6">
          ¿Ya tienes cuenta?{' '}
          <Link to="/login" className="font-semibold text-indigo-600 hover:underline">
            Inicia sesión aquí
          </Link>
        </p>
      </div>
    </div>
  );
};