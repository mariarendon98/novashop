/**
 * NovaShop - M5 Compra por artículo
 * Parte 08: Selector de cantidades con límite (RF08, RNF05).
 * Parte 11: Simulador de orden y compra.
 * Responsable: JSS (Quality/Process Manager).
 */
(function (ns) {
  'use strict';

  var CLAVE_PEDIDOS = 'novashop.pedidos';
  var CLAVE_VENDIDOS = 'novashop.vendidos';

  /** Unidades que todavía se pueden agregar: stock menos lo que ya está en el carrito. */
  ns.cantidadDisponible = function (articulo, enCarrito) {
    return Math.max(0, articulo.stock - (enCarrito || 0));
  };

  /**
   * Valida la cantidad pedida de un artículo.
   * @returns {string} mensaje de error, o "" si la cantidad es válida.
   */
  ns.validarCantidad = function (articulo, cantidad, enCarrito) {
    if (!articulo) { return 'El artículo no existe en el catálogo.'; }
    var n = Number(cantidad);
    if (!Number.isInteger(n) || n < 1) { return 'La cantidad debe ser un número entero mayor que cero.'; }
    if (articulo.stock <= 0) { return 'El artículo "' + articulo.nombre + '" está agotado.'; }
    var disponible = ns.cantidadDisponible(articulo, enCarrito);
    if (n > disponible) {
      return disponible === 0
        ? 'Ya tienes en el carrito todas las unidades disponibles de "' + articulo.nombre + '".'
        : 'Solo hay ' + disponible + ' unidad(es) disponible(s) de "' + articulo.nombre + '".';
    }
    return '';
  };

  /** Aplica al catálogo las unidades ya vendidas en compras anteriores (simulación de inventario). */
  ns.aplicarVentasAlCatalogo = function (catalogo) {
    var vendidos = ns.almacen.leer(CLAVE_VENDIDOS, {});
    catalogo.forEach(function (a) {
      if (vendidos[a.id]) { a.stock = Math.max(0, a.stock - vendidos[a.id]); }
    });
    return catalogo;
  };

  /** Lista de pedidos confirmados. */
  ns.obtenerPedidos = function () {
    return ns.almacen.leer(CLAVE_PEDIDOS, []);
  };

  /**
   * Confirma la compra del carrito: exige sesión iniciada, vuelve a validar el stock,
   * guarda el pedido, descuenta el inventario y vacía el carrito.
   * @returns {{ok:boolean, mensaje:string, pedido?:object}}
   */
  ns.confirmarCompra = function (catalogo) {
    var sesion = ns.sesionActual ? ns.sesionActual() : null;
    if (!sesion) { return { ok: false, mensaje: 'Debes iniciar sesión o registrarte para confirmar la compra.' }; }
    var resumen = ns.calcularTotales(ns.obtenerCarrito(), catalogo);
    if (resumen.items.length === 0) { return { ok: false, mensaje: 'El carrito está vacío.' }; }
    for (var i = 0; i < resumen.items.length; i++) {
      var it = resumen.items[i];
      var error = ns.validarCantidad(it.articulo, it.cantidad, 0);
      if (error) { return { ok: false, mensaje: error }; }
    }
    var pedidos = ns.obtenerPedidos();
    var pedido = {
      numero: 'NS-' + String(pedidos.length + 1).padStart(4, '0'),
      cliente: sesion.correo,
      fecha: new Date().toISOString(),
      items: resumen.items.map(function (x) {
        return { id: x.articulo.id, nombre: x.articulo.nombre, cantidad: x.cantidad, precio: x.articulo.precio, subtotal: x.subtotal };
      }),
      unidades: resumen.unidades,
      total: resumen.total
    };
    pedidos.push(pedido);
    ns.almacen.guardar(CLAVE_PEDIDOS, pedidos);

    var vendidos = ns.almacen.leer(CLAVE_VENDIDOS, {});
    resumen.items.forEach(function (x) {
      vendidos[x.articulo.id] = (vendidos[x.articulo.id] || 0) + x.cantidad;
      x.articulo.stock -= x.cantidad;
    });
    ns.almacen.guardar(CLAVE_VENDIDOS, vendidos);
    ns.vaciarCarrito();
    return { ok: true, mensaje: 'Compra confirmada. Pedido ' + pedido.numero + ' por ' + ns.formatoCOP(pedido.total) + '.', pedido: pedido };
  };
})(window.NovaShop = window.NovaShop || {});
