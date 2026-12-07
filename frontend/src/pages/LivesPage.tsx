import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Radio, Plus, Play, BarChart3, ArrowRight, Trash2, CheckCircle2 } from 'lucide-react';
import { livesService } from '../services/lives.service';
import { extraerMensajeError } from '../services/api.client';
import { useAuth } from '../hooks/useAuth';
import { SesionLive } from '../types';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Alert } from '../components/ui/Alert';
import { Modal } from '../components/ui/Modal';
import { Spinner } from '../components/ui/Spinner';


export const LivesPage: React.FC = () => {
  const { negocio } = useAuth();
  const navigate = useNavigate();

  const [sesiones, setSesiones] = useState<SesionLive[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalAbierto, setModalAbierto] = useState(false);
  const [titulo, setTitulo] = useState('');
  const [plataforma, setPlataforma] = useState<'TIKTOK' | 'FACEBOOK' | 'INSTAGRAM' | 'MULTISTREAM'>('TIKTOK');
  const [ttlMinutos, setTtlMinutos] = useState(String(negocio?.ttlMinutosDefault ?? 60));
  const [creando, setCreando] = useState(false);

  const cargarSesiones = async () => {
    try {
      const data = await livesService.listar();
      setSesiones(data);
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarSesiones();
  }, []);

  const handleCrearLive = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCreando(true);
    try {
      const nuevaSesion = await livesService.crear({
        titulo,
        plataforma,
        ttlMinutos: Number(ttlMinutos) || 60,
        iniciarAhora: true,
      });
      setModalAbierto(false);
      navigate(`/lives/${nuevaSesion.id}/consola`);
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setCreando(false);
    }
  };

  const handleIniciarProgramada = async (id: string) => {
    try {
      await livesService.iniciar(id);
      navigate(`/lives/${id}/consola`);
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  };


  const handleFinalizarSesion = async (id: string, tituloSesion: string) => {
    const confirmado = window.confirm(
      `¿Finalizar definitivamente "${tituloSesion}"? Ya no se podrán registrar más pagos ni cambios en esta sesión.`
    );
    if (!confirmado) return;
    try {
      await livesService.finalizar(id);
      await cargarSesiones();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  };

  const handleEliminarSesion = async (id: string, tituloSesion: string) => {
    const confirmado = window.confirm(
      `¿Eliminar la transmisión "${tituloSesion}"? Solo se permite si no tiene órdenes registradas.`
    );
    if (!confirmado) return;
    try {
      await livesService.eliminar(id);
      await cargarSesiones();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  };


  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Transmisiones en Vivo</h2>
          <p className="text-sm text-slate-500">
            Crea una sesión cada vez que salgas en vivo para consolidar órdenes por cliente
          </p>
        </div>
        <Button onClick={() => setModalAbierto(true)}>
          <Plus className="w-4 h-4" />
          Iniciar Transmisión Live
        </Button>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}

      {cargando ? (
        <Spinner texto="Cargando sesiones..." />
      ) : sesiones.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <Radio className="w-10 h-10 text-indigo-400 mx-auto mb-3" />
          <p className="font-semibold text-slate-800">Aún no has iniciado ningún Live</p>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Crea tu primera sesión para empezar a capturar pedidos en tiempo real.
          </p>
          <Button onClick={() => setModalAbierto(true)}>Crear mi primer Live</Button>
        </div>
      ) : (
        <div className="space-y-3">
            {sesiones.map((s) => (
            <div
              key={s.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-slate-900 text-base">{s.titulo}</span>
                  <Badge color="indigo">{s.plataforma}</Badge>
                  <Badge
                    color={
                      s.estado === 'EN_VIVO'
                        ? 'rose'
                        : s.estado === 'CERRADA_VENTA'
                        ? 'amber'
                        : s.estado === 'PROGRAMADA'
                        ? 'blue'
                        : 'gray'
                    }
                  >
                    {s.estado}
                  </Badge>
                </div>
                <p className="text-xs text-slate-500 mt-1.5">
                  Reserva TTL: <strong>{s.ttlMinutos} min</strong> • Órdenes capturadas:{' '}
                  <strong>{s._count?.pedidos ?? 0}</strong>
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {s.estado === 'PROGRAMADA' && (
                  <Button size="sm" onClick={() => handleIniciarProgramada(s.id)}>
                    <Play className="w-4 h-4" />
                    Iniciar Ahora
                  </Button>
                )}

                <Link to={`/lives/${s.id}/consola`}>
                  <Button
                    size="sm"
                    variant={s.estado === 'EN_VIVO' ? 'primary' : 'secondary'}
                  >
                    {s.estado === 'EN_VIVO' ? 'Entrar a Consola' : 'Ver Órdenes'}
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>

                <Link to={`/lives/${s.id}/reporte`}>
                  <Button size="sm" variant="ghost">
                    <BarChart3 className="w-4 h-4" />
                    KPIs
                  </Button>
                </Link>

                {s.estado === 'CERRADA_VENTA' && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => handleFinalizarSesion(s.id, s.titulo)}
                  >
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    Finalizar
                  </Button>
                )}

                {s.estado !== 'EN_VIVO' && (s._count?.pedidos ?? 0) === 0 && (
                  <button
                    type="button"
                    onClick={() => handleEliminarSesion(s.id, s.titulo)}
                    className="p-2 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-colors"
                    title="Eliminar transmisión vacía"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Crear Live */}
      <Modal
        open={modalAbierto}
        onClose={() => setModalAbierto(false)}
        title="Nueva Transmisión en Vivo"
      >
        <form onSubmit={handleCrearLive} className="space-y-4">
          <Input
            label="Título del Live *"
            placeholder="Ej. Live Noche Domingo - Liquidación Casacas"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            required
          />

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Plataforma principal
            </label>
            <select
              value={plataforma}
              onChange={(e) =>
                setPlataforma(
                  e.target.value as 'TIKTOK' | 'FACEBOOK' | 'INSTAGRAM' | 'MULTISTREAM'
                )
              }
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm min-h-[44px]"
            >
              <option value="TIKTOK">TikTok Live</option>
              <option value="FACEBOOK">Facebook Live</option>
              <option value="INSTAGRAM">Instagram Live</option>
              <option value="MULTISTREAM">Multistream (Varias a la vez)</option>
            </select>
          </div>

          <Input
            label="Tiempo de reserva antes de liberar stock (minutos)"
            type="number"
            min={1}
            max={1440}
            value={ttlMinutos}
            onChange={(e) => setTtlMinutos(e.target.value)}
          />

          <Button type="submit" fullWidth size="lg" loading={creando}>
            <Radio className="w-4 h-4" />
            Salir EN VIVO y abrir consola
          </Button>
        </form>
      </Modal>
    </div>
  );
};