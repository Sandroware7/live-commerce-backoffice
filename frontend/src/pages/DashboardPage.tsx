import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Radio, Package, Users, Truck, ArrowRight, BarChart3 } from 'lucide-react';
import { operacionesService } from '../services/operaciones.service';
import { extraerMensajeError } from '../services/api.client';
import { DashboardResumen } from '../types';
import { Spinner } from '../components/ui/Spinner';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

export const DashboardPage: React.FC = () => {
  const [resumen, setResumen] = useState<DashboardResumen | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const cargar = async () => {
      try {
        const data = await operacionesService.obtenerDashboard();
        setResumen(data);
      } catch (err) {
        setError(extraerMensajeError(err));
      } finally {
        setCargando(false);
      }
    };
    cargar();
  }, []);

  if (cargando) return <Spinner texto="Cargando resumen de tu tienda..." />;
  if (error) return <Alert type="error" message={error} />;
  if (!resumen) return null;

  return (
    <div className="space-y-6">
      {/* Banner de Sesión EN VIVO */}
      {resumen.sesionActiva ? (
        <div className="bg-gradient-to-r from-indigo-600 to-violet-600 rounded-2xl p-5 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 bg-white/20 px-3 py-1 rounded-full text-xs font-bold mb-2">
              <span className="w-2 h-2 rounded-full bg-rose-400 animate-ping" />
              TRANSMISIÓN EN VIVO ACTIVA ({resumen.sesionActiva.plataforma})
            </div>
            <h2 className="text-xl font-bold">{resumen.sesionActiva.titulo}</h2>
            <p className="text-indigo-100 text-sm mt-0.5">
              {resumen.sesionActiva._count?.pedidos ?? 0} órdenes registradas en esta sesión
            </p>
          </div>
          <Link to={`/lives/${resumen.sesionActiva.id}/consola`}>
            <Button variant="secondary" size="lg" className="w-full sm:w-auto">
              Abrir Consola de Ventas
              <ArrowRight className="w-4 h-4" />
            </Button>
          </Link>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              No tienes ningún Live activo ahora
            </h2>
            <p className="text-sm text-slate-500">
              Prepara tu catálogo con códigos cortos (A1, B2) e inicia una transmisión.
            </p>
          </div>
          <Link to="/lives">
            <Button size="lg" className="w-full sm:w-auto">
              <Radio className="w-4 h-4" />
              Iniciar nuevo Live
            </Button>
          </Link>
        </div>
      )}

      {/* Tarjetas KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Link
          to="/catalogo"
          className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-indigo-300 transition-colors flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <Package className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Productos Activos</p>
            <p className="text-2xl font-bold text-slate-900">{resumen.totalProductos}</p>
          </div>
        </Link>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Compradores</p>
            <p className="text-2xl font-bold text-slate-900">{resumen.totalClientes}</p>
          </div>
        </div>

        <Link
          to="/despachos"
          className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-amber-300 transition-colors flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Truck className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase">Envíos por Despachar</p>
            <p className="text-2xl font-bold text-slate-900">{resumen.despachosPendientes}</p>
          </div>
        </Link>
      </div>

      {/* Últimas transmisiones */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="font-bold text-slate-900">Últimas transmisiones en vivo</h3>
          <Link to="/lives" className="text-xs font-semibold text-indigo-600 hover:underline">
            Ver todas
          </Link>
        </div>

        {resumen.resumenSesiones.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Aún no has creado ninguna transmisión en vivo.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {resumen.resumenSesiones.map((s) => (
              <div
                key={s.id}
                className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{s.titulo}</span>
                    <Badge
                      color={
                        s.estado === 'EN_VIVO'
                          ? 'rose'
                          : s.estado === 'CERRADA_VENTA'
                          ? 'amber'
                          : 'gray'
                      }
                    >
                      {s.estado}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    {s.ordenesValidas} órdenes válidas • Cobrado:{' '}
                    <strong className="text-emerald-700">S/ {s.recaudado.toFixed(2)}</strong> •
                    Por cobrar:{' '}
                    <strong className="text-amber-700">S/ {s.porCobrar.toFixed(2)}</strong>
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Link to={`/lives/${s.id}/consola`}>
                    <Button size="sm" variant="secondary">
                      Consola
                    </Button>
                  </Link>
                  <Link to={`/lives/${s.id}/reporte`}>
                    <Button size="sm" variant="ghost">
                      <BarChart3 className="w-4 h-4" />
                      Reporte
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};