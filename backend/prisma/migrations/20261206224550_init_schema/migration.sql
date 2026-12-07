-- CreateEnum
CREATE TYPE "RolUsuario" AS ENUM ('ADMIN', 'OPERADOR');

-- CreateEnum
CREATE TYPE "EstadoSesionLive" AS ENUM ('PROGRAMADA', 'EN_VIVO', 'CERRADA_VENTA', 'FINALIZADA');

-- CreateEnum
CREATE TYPE "EstadoPedido" AS ENUM ('RESERVADO', 'CON_ADELANTO', 'PAGADO', 'LISTO_ENVIO', 'DESPACHADO', 'VENCIDO', 'CANCELADO');

-- CreateEnum
CREATE TYPE "EstadoReserva" AS ENUM ('ACTIVA', 'CONFIRMADA_PAGO', 'EXPIRADA', 'CANCELADA');

-- CreateEnum
CREATE TYPE "TipoPago" AS ENUM ('ADELANTO', 'SALDO', 'PAGO_TOTAL');

-- CreateEnum
CREATE TYPE "MetodoPago" AS ENUM ('YAPE', 'PLIN', 'TRANSFERENCIA', 'EFECTIVO');

-- CreateEnum
CREATE TYPE "CourierDespacho" AS ENUM ('SHALOM', 'OLVA', 'MOTORIZADO_LIMA', 'RECOJO_TIENDA');

-- CreateEnum
CREATE TYPE "EstadoDespacho" AS ENUM ('PENDIENTE_DATOS', 'LISTO_ENVIO', 'DESPACHADO');

-- CreateTable
CREATE TABLE "Negocio" (
    "id" TEXT NOT NULL,
    "nombreComercial" TEXT NOT NULL,
    "telefonoYape" TEXT,
    "titularYape" TEXT,
    "ttlMinutosDefault" INTEGER NOT NULL DEFAULT 60,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Negocio_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Usuario" (
    "id" TEXT NOT NULL,
    "negocioId" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "rol" "RolUsuario" NOT NULL DEFAULT 'ADMIN',
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Usuario_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Cliente" (
    "id" TEXT NOT NULL,
    "negocioId" TEXT NOT NULL,
    "nombreCompleto" TEXT NOT NULL,
    "aliasLive" TEXT,
    "aliasSecundarios" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "telefonoWa" TEXT,
    "dni" TEXT,
    "reputacionVencidos" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Cliente_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Producto" (
    "id" TEXT NOT NULL,
    "negocioId" TEXT NOT NULL,
    "codigoCorto" TEXT NOT NULL,
    "nombre" TEXT NOT NULL,
    "precioBase" DECIMAL(10,2) NOT NULL,
    "activo" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Producto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "VarianteProducto" (
    "id" TEXT NOT NULL,
    "productoId" TEXT NOT NULL,
    "talla" TEXT NOT NULL DEFAULT 'ÚNICA',
    "color" TEXT NOT NULL DEFAULT 'ESTÁNDAR',
    "stockDisponible" INTEGER NOT NULL DEFAULT 0,
    "stockReservado" INTEGER NOT NULL DEFAULT 0,
    "stockVendido" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "VarianteProducto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SesionLive" (
    "id" TEXT NOT NULL,
    "negocioId" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "plataforma" TEXT NOT NULL DEFAULT 'TIKTOK',
    "ttlMinutos" INTEGER NOT NULL DEFAULT 60,
    "estado" "EstadoSesionLive" NOT NULL DEFAULT 'PROGRAMADA',
    "iniciadaAt" TIMESTAMP(3),
    "cerradaAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SesionLive_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pedido" (
    "id" TEXT NOT NULL,
    "negocioId" TEXT NOT NULL,
    "sesionLiveId" TEXT NOT NULL,
    "clienteId" TEXT NOT NULL,
    "codigoOrden" TEXT NOT NULL,
    "estado" "EstadoPedido" NOT NULL DEFAULT 'RESERVADO',
    "total" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "pagado" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "saldo" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "notas" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Pedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DetallePedido" (
    "id" TEXT NOT NULL,
    "pedidoId" TEXT NOT NULL,
    "varianteProductoId" TEXT NOT NULL,
    "cantidad" INTEGER NOT NULL,
    "precioUnitario" DECIMAL(10,2) NOT NULL,
    "subtotal" DECIMAL(10,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DetallePedido_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Reserva" (
    "id" TEXT NOT NULL,
    "pedidoId" TEXT NOT NULL,
    "expiraAt" TIMESTAMP(3) NOT NULL,
    "extensiones" INTEGER NOT NULL DEFAULT 0,
    "estado" "EstadoReserva" NOT NULL DEFAULT 'ACTIVA',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Reserva_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Pago" (
    "id" TEXT NOT NULL,
    "pedidoId" TEXT NOT NULL,
    "tipo" "TipoPago" NOT NULL,
    "metodo" "MetodoPago" NOT NULL,
    "monto" DECIMAL(10,2) NOT NULL,
    "referencia" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Pago_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Despacho" (
    "id" TEXT NOT NULL,
    "pedidoId" TEXT NOT NULL,
    "courier" "CourierDespacho" NOT NULL DEFAULT 'SHALOM',
    "destinatario" TEXT NOT NULL,
    "dni" TEXT,
    "telefono" TEXT NOT NULL,
    "destinoDetalle" TEXT NOT NULL,
    "montoCobrar" DECIMAL(10,2) NOT NULL DEFAULT 0,
    "estado" "EstadoDespacho" NOT NULL DEFAULT 'PENDIENTE_DATOS',
    "despachadoAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Despacho_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Usuario_email_key" ON "Usuario"("email");

-- CreateIndex
CREATE INDEX "Usuario_negocioId_idx" ON "Usuario"("negocioId");

-- CreateIndex
CREATE INDEX "Cliente_negocioId_idx" ON "Cliente"("negocioId");

-- CreateIndex
CREATE INDEX "Cliente_negocioId_aliasLive_idx" ON "Cliente"("negocioId", "aliasLive");

-- CreateIndex
CREATE INDEX "Cliente_negocioId_telefonoWa_idx" ON "Cliente"("negocioId", "telefonoWa");

-- CreateIndex
CREATE INDEX "Producto_negocioId_idx" ON "Producto"("negocioId");

-- CreateIndex
CREATE UNIQUE INDEX "Producto_negocioId_codigoCorto_key" ON "Producto"("negocioId", "codigoCorto");

-- CreateIndex
CREATE INDEX "VarianteProducto_productoId_idx" ON "VarianteProducto"("productoId");

-- CreateIndex
CREATE UNIQUE INDEX "VarianteProducto_productoId_talla_color_key" ON "VarianteProducto"("productoId", "talla", "color");

-- CreateIndex
CREATE INDEX "SesionLive_negocioId_estado_idx" ON "SesionLive"("negocioId", "estado");

-- CreateIndex
CREATE INDEX "Pedido_negocioId_sesionLiveId_estado_idx" ON "Pedido"("negocioId", "sesionLiveId", "estado");

-- CreateIndex
CREATE INDEX "Pedido_sesionLiveId_clienteId_estado_idx" ON "Pedido"("sesionLiveId", "clienteId", "estado");

-- CreateIndex
CREATE UNIQUE INDEX "Pedido_sesionLiveId_codigoOrden_key" ON "Pedido"("sesionLiveId", "codigoOrden");

-- CreateIndex
CREATE INDEX "DetallePedido_pedidoId_idx" ON "DetallePedido"("pedidoId");

-- CreateIndex
CREATE UNIQUE INDEX "DetallePedido_pedidoId_varianteProductoId_key" ON "DetallePedido"("pedidoId", "varianteProductoId");

-- CreateIndex
CREATE UNIQUE INDEX "Reserva_pedidoId_key" ON "Reserva"("pedidoId");

-- CreateIndex
CREATE INDEX "Reserva_estado_expiraAt_idx" ON "Reserva"("estado", "expiraAt");

-- CreateIndex
CREATE INDEX "Pago_pedidoId_idx" ON "Pago"("pedidoId");

-- CreateIndex
CREATE UNIQUE INDEX "Despacho_pedidoId_key" ON "Despacho"("pedidoId");

-- CreateIndex
CREATE INDEX "Despacho_estado_idx" ON "Despacho"("estado");

-- AddForeignKey
ALTER TABLE "Usuario" ADD CONSTRAINT "Usuario_negocioId_fkey" FOREIGN KEY ("negocioId") REFERENCES "Negocio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Cliente" ADD CONSTRAINT "Cliente_negocioId_fkey" FOREIGN KEY ("negocioId") REFERENCES "Negocio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Producto" ADD CONSTRAINT "Producto_negocioId_fkey" FOREIGN KEY ("negocioId") REFERENCES "Negocio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "VarianteProducto" ADD CONSTRAINT "VarianteProducto_productoId_fkey" FOREIGN KEY ("productoId") REFERENCES "Producto"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SesionLive" ADD CONSTRAINT "SesionLive_negocioId_fkey" FOREIGN KEY ("negocioId") REFERENCES "Negocio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_negocioId_fkey" FOREIGN KEY ("negocioId") REFERENCES "Negocio"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_sesionLiveId_fkey" FOREIGN KEY ("sesionLiveId") REFERENCES "SesionLive"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pedido" ADD CONSTRAINT "Pedido_clienteId_fkey" FOREIGN KEY ("clienteId") REFERENCES "Cliente"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DetallePedido" ADD CONSTRAINT "DetallePedido_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "Pedido"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DetallePedido" ADD CONSTRAINT "DetallePedido_varianteProductoId_fkey" FOREIGN KEY ("varianteProductoId") REFERENCES "VarianteProducto"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Reserva" ADD CONSTRAINT "Reserva_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "Pedido"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Pago" ADD CONSTRAINT "Pago_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "Pedido"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Despacho" ADD CONSTRAINT "Despacho_pedidoId_fkey" FOREIGN KEY ("pedidoId") REFERENCES "Pedido"("id") ON DELETE CASCADE ON UPDATE CASCADE;
