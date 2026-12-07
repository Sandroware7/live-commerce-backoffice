import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, TrendingUp, DollarSign, Clock, Award } from 'lucide-react';
import { operacionesService } from '../services/operaciones.service';
import { extraerMensajeError } from '../services/api.client';
import { ReporteSesion } from '../types';
import { Spinner } from '../components/ui/Spinner';
import { Alert } from '../components/ui/Alert';
import { Badge } from '../components/ui/Badge';

export const ReporteLivePage: React.FC = () => {
  const { id: sesionId } = useParams<{ id: string }>();
  const [reporte, setReporte] = useState<ReporteSesion | null>(null);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!sesionId) return;
    const cargar = async () => {
      try {
        const data = await operacionesService.obtenerReporteSesion(sesionId);
        setReporte(data);
      } catch (err) {
        setError(extraerMensajeError(err));
      } finally {
        setCargando(false);
      }
    };
    cargar();
  }, [sesionId]);

  if (cargando) return <Spinner texto="Calculando métricas del Live..." />;
  if (error) return <Alert type="error" message={error} />;
  if (!reporte) return null;

  const { sesion, kpis, desgloseMetodosPago, topProductos } = reporte;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link
          to={`/lives/${sesion.id}/consola`}
          className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">Reporte: {sesion.titulo}</h2>
            <Badge color="indigo">{sesion.plataforma}</Badge>
          </div>
          <p className="text-xs text-slate-500">Estado de sesión: {sesion.estado}</p>
        </div>
      </div>

      {/* KPIs Financieros */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold uppercase">
            <TrendingUp className="w-4 h-4 text-indigo-600" />
            Total Separado
          </div>
          <p className="text-2xl font-extrabold text-slate-900 mt-2">
            S/ {kpis.totalCapturado.toFixed(2)}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold uppercase">
            <DollarSign className="w-4 h-4 text-emerald-600" />
            Efectivo Cobrado
          </div>
          <p className="text-2xl font-extrabold text-emerald-700 mt-2">
            S/ {kpis.totalRecaudado.toFixed(2)}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold uppercase">
            <Clock className="w-4 h-4 text-amber-600" />
            Saldo por Cobrar
          </div>
          <p className="text-2xl font-extrabold text-amber-700 mt-2">
            S/ {kpis.saldoPendiente.toFixed(2)}
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200">
          <div className="flex items-center gap-2 text-slate-500 text-xs font-semibold uppercase">
            <Award className="w-4 h-4 text-violet-600" />
            Conversión a Pago
          </div>
          <p className="text-2xl font-extrabold text-violet-700 mt-2">
            {kpis.tasaConversionPago}%
          </p>
        </div>
      </div>

      {/* Desglose por Método de Pago y Resumen de Órdenes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
          <h3 className="font-bold text-slate-900">Ingresos por Método de Pago</h3>
          <div className="space-y-2 text-sm">
            {Object.entries(desgloseMetodosPago).map(([metodo, monto]) => (
              <div
                key={metodo}
                className="flex items-center justify-between py-2 border-b border-slate-100 last:border-0"
              >
                <span className="font-semibold text-slate-700">{metodo}</span>
                <span className="font-bold text-slate-900">S/ {monto.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 space-y-3">
          <h3 className="font-bold text-slate-900">Embudo de Órdenes</h3>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between py-1.5">
              <span className="text-slate-600">Pagadas al 100%:</span>
              <strong className="text-emerald-700">{kpis.ordenesPagadas}</strong>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-600">Con Adelanto:</span>
              <strong className="text-sky-700">{kpis.ordenesConAdelanto}</strong>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-600">Reservadas (sin pago aún):</span>
              <strong className="text-amber-700">{kpis.ordenesReservadasSinPago}</strong>
            </div>
            <div className="flex justify-between py-1.5">
              <span className="text-slate-600">Vencidas (stock liberado):</span>
              <strong className="text-rose-700">{kpis.ordenesVencidas}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Ranking Top Productos */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200">
          <h3 className="font-bold text-slate-900">Productos Más Pedidos en este Live</h3>
        </div>
        {topProductos.length === 0 ? (
          <div className="p-6 text-center text-sm text-slate-500">
            No se registraron prendas vendidas en esta transmisión.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {topProductos.map((item, idx) => (
              <div
                key={item.codigoCorto}
                className="px-5 py-3.5 flex items-center justify-between text-sm"
              >
                <div className="flex items-center gap-3">
                  <span className="w-6 h-6 rounded-full bg-indigo-50 text-indigo-700 font-bold text-xs flex items-center justify-center">
                    {idx + 1}
                  </span>
                  <span className="font-mono font-bold text-indigo-600">
                    [{item.codigoCorto}]
                  </span>
                  <span className="font-semibold text-slate-900">{item.nombre}</span>
                </div>
                <div className="text-right">
                  <span className="font-bold text-slate-900">
                    {item.unidadesVendidas} unid.
                  </span>
                  <span className="text-xs text-slate-500 ml-3">
                    S/ {item.montoGenerado.toFixed(2)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};