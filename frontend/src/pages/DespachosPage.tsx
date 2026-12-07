import React, { useEffect, useState } from 'react';
import { Download, CheckCircle2, Edit3, Truck } from 'lucide-react';
import { operacionesService } from '../services/operaciones.service';
import { extraerMensajeError } from '../services/api.client';
import { CourierDespacho, Despacho, EstadoDespacho } from '../types';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Badge } from '../components/ui/Badge';
import { Alert } from '../components/ui/Alert';
import { Modal } from '../components/ui/Modal';
import { Spinner } from '../components/ui/Spinner';

export const DespachosPage: React.FC = () => {
  const [despachos, setDespachos] = useState<Despacho[]>([]);
  const [filtroEstado, setFiltroEstado] = useState<EstadoDespacho | ''>('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);

  // Modal editar ficha de envío
  const [despachoEditando, setDespachoEditando] = useState<Despacho | null>(null);
  const [courier, setCourier] = useState<CourierDespacho>('SHALOM');
  const [destinatario, setDestinatario] = useState('');
  const [dni, setDni] = useState('');
  const [telefono, setTelefono] = useState('');
  const [destinoDetalle, setDestinoDetalle] = useState('');
  const [guardando, setGuardando] = useState(false);

  const cargarDespachos = async () => {
    try {
      const data = await operacionesService.listarDespachos(
        filtroEstado || undefined
      );
      setDespachos(data);
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDespachos();
  }, [filtroEstado]);

  const abrirEditor = (d: Despacho) => {
    setDespachoEditando(d);
    setCourier(d.courier);
    setDestinatario(d.destinatario);
    setDni(d.dni || d.pedido?.cliente.dni || '');
    setTelefono(d.telefono || d.pedido?.cliente.telefonoWa || '');
    setDestinoDetalle(d.destinoDetalle);
  };

  const handleGuardarFicha = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!despachoEditando) return;
    setGuardando(true);
    setError(null);
    try {
      await operacionesService.guardarFichaDespacho(despachoEditando.pedidoId, {
        courier,
        destinatario,
        dni: dni.trim() || undefined,
        telefono,
        destinoDetalle,
        marcarListo: true,
      });
      setDespachoEditando(null);
      setExito('Ficha de envío actualizada y lista para despacho.');
      await cargarDespachos();
    } catch (err) {
      setError(extraerMensajeError(err));
    } finally {
      setGuardando(false);
    }
  };

  const handleMarcarDespachado = async (despachoId: string) => {
    try {
      await operacionesService.marcarDespachado(despachoId);
      setExito('¡Paquete marcado como despachado!');
      await cargarDespachos();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  };

  const handleExportarCsv = async () => {
    try {
      await operacionesService.descargarCsvDespachos();
    } catch (err) {
      setError(extraerMensajeError(err));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-slate-900">Cola de Envíos y Despachos</h2>
          <p className="text-sm text-slate-500">
            Completa los rótulos para Shalom, Olva o Motorizado Lima y exporta tu manifiesto en Excel/CSV
          </p>
        </div>
        <Button variant="secondary" onClick={handleExportarCsv}>
          <Download className="w-4 h-4" />
          Exportar CSV / Excel
        </Button>
      </div>

      {error && <Alert type="error" message={error} onClose={() => setError(null)} />}
      {exito && <Alert type="success" message={exito} onClose={() => setExito(null)} />}

      {/* Filtros de estado */}
      <div className="flex flex-wrap gap-2">
        {[
          { val: '', label: 'Todos' },
          { val: 'PENDIENTE_DATOS', label: 'Faltan Datos' },
          { val: 'LISTO_ENVIO', label: 'Listos para Enviar' },
          { val: 'DESPACHADO', label: 'Despachados' },
        ].map((tab) => (
          <button
            key={tab.val}
            type="button"
            onClick={() => setFiltroEstado(tab.val as EstadoDespacho | '')}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold border min-h-[40px] ${
              filtroEstado === tab.val
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {cargando ? (
        <Spinner texto="Cargando cola logística..." />
      ) : despachos.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <Truck className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="font-semibold text-slate-700">No hay envíos en esta vista</p>
          <p className="text-xs text-slate-500 mt-1">
            Los pedidos aparecen aquí automáticamente cuando registras un adelanto o pago.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {despachos.map((d) => (
            <div
              key={d.id}
              className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-xs bg-slate-900 text-white px-2 py-0.5 rounded">
                    {d.pedido?.codigoOrden}
                  </span>
                  <span className="font-bold text-slate-900">{d.destinatario}</span>
                  <Badge color="indigo">{d.courier}</Badge>
                  <Badge
                    color={
                      d.estado === 'DESPACHADO'
                        ? 'emerald'
                        : d.estado === 'LISTO_ENVIO'
                        ? 'blue'
                        : 'amber'
                    }
                  >
                    {d.estado}
                  </Badge>
                </div>

                <p className="text-xs text-slate-600">
                  DNI: <strong>{d.dni || 'Pendiente'}</strong> • Cel:{' '}
                  <strong>{d.telefono || 'Pendiente'}</strong> • Destino:{' '}
                  <strong>{d.destinoDetalle || 'Sin agencia/dirección'}</strong>
                </p>

                {Number(d.montoCobrar) > 0 && (
                  <p className="text-xs font-bold text-rose-600">
                    Saldo pendiente por cobrar antes de entregar: S/{' '}
                    {Number(d.montoCobrar).toFixed(2)}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button size="sm" variant="secondary" onClick={() => abrirEditor(d)}>
                  <Edit3 className="w-4 h-4" />
                  Completar Rótulo
                </Button>

                {d.estado === 'LISTO_ENVIO' && (
                  <Button
                    size="sm"
                    variant="success"
                    onClick={() => handleMarcarDespachado(d.id)}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Despachar
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal Ficha Logística */}
      <Modal
        open={Boolean(despachoEditando)}
        onClose={() => setDespachoEditando(null)}
        title={`Rótulo de Envío - ${despachoEditando?.pedido?.codigoOrden || ''}`}
      >
        <form onSubmit={handleGuardarFicha} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Courier / Modalidad *
            </label>
            <select
              value={courier}
              onChange={(e) => setCourier(e.target.value as CourierDespacho)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2.5 text-sm min-h-[44px]"
            >
              <option value="SHALOM">Shalom (Agencia Provincia/Lima)</option>
              <option value="OLVA">Olva Courier</option>
              <option value="MOTORIZADO_LIMA">Motorizado Lima Metropolitana</option>
              <option value="RECOJO_TIENDA">Recojo en Tienda / Taller</option>
            </select>
          </div>

          <Input
            label="Nombre completo del destinatario *"
            value={destinatario}
            onChange={(e) => setDestinatario(e.target.value)}
            required
          />

          <div className="grid grid-cols-2 gap-3">
            <Input
              label="DNI (8 dígitos)"
              maxLength={8}
              placeholder="71234567"
              value={dni}
              onChange={(e) => setDni(e.target.value.replace(/\D/g, ''))}
            />
            <Input
              label="Celular (9 dígitos) *"
              maxLength={9}
              placeholder="987654321"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value.replace(/\D/g, ''))}
              required
            />
          </div>

          <Input
            label="Agencia Shalom/Olva o Dirección Exacta *"
            placeholder="Ej. Agencia Shalom Trujillo América Sur / Jr. Unión 450"
            value={destinoDetalle}
            onChange={(e) => setDestinoDetalle(e.target.value)}
            required
          />

          <Button type="submit" fullWidth size="lg" loading={guardando}>
            Guardar y Marcar Listo para Envío
          </Button>
        </form>
      </Modal>
    </div>
  );
};