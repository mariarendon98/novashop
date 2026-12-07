/**
 * NovaShop - M6 Carrito de compras
 * Parte 09: Estructura de datos del carrito (RF03, RF09).
 * Parte 10: Calculador de subtotales y total (RF10).
 * Parte 12: Persistencia de carrito y pedidos.
 * Responsable: JDPC (Development Manager).
 */
(function (ns) {
  'use strict';

  var CLAVE_CARRITO = 'novashop.carrito';

  /** Devuelve el carrito guardado: lista de { id, cantidad }. */
  ns.obtenerCarrito = function () {
    return ns.almacen.leer(CLAVE_CARRITO, []);
  };

  function guardar(carrito) { ns.almacen.guardar(CLAVE_CARRITO, carrito); }

  function buscar(catalogo, id) {
    return catalogo.find(function (a) { return a.id === id; }) || null;
  }

  /** Unidades de un artículo que ya están en el carrito. */
  ns.cantidadEnCarrito = function (id) {
    var item = ns.obtenerCarrito().find(function (x) { return x.id === id; });
    return item ? item.cantidad : 0;
  };

  /** Agrega un artículo (o suma unidades si ya estaba), validando contra el stock. */
  ns.agregarAlCarrito = function (catalogo, id, cantidad) {
    var articulo = buscar(catalogo, id);
    var enCarrito = ns.cantidadEnCarrito(id);
    var error = ns.validarCantidad(articulo, cantidad, enCarrito);
    if (error) { return { ok: false, mensaje: error }; }
    var carrito = ns.obtenerCarrito();
    var item = carrito.find(function (x) { return x.id === id; });
    if (item) { item.cantidad += Number(cantidad); } else { carrito.push({ id: id, cantidad: Number(cantidad) }); }
    guardar(carrito);
    return { ok: true, mensaje: Number(cantidad) + ' x "' + articulo.nombre + '" agregado(s) al carrito.' };
  };

  /** Cambia la cantidad de un artículo del carrito. Con 0 lo elimina. */
  ns.cambiarCantidad = function (catalogo, id, cantidad) {
    var n = Number(cantidad);
    if (n === 0) { ns.quitarDelCarrito(id); return { ok: true, mensaje: 'Artículo eliminado del carrito.' }; }
    var error = ns.validarCantidad(buscar(catalogo, id), n, 0);
    if (error) { return { ok: false, mensaje: error }; }
    var carrito = ns.obtenerCarrito();
    var item = carrito.find(function (x) { return x.id === id; });
    if (!item) { return { ok: false, mensaje: 'El artículo no está en el carrito.' }; }
    item.cantidad = n;
    guardar(carrito);
    return { ok: true, mensaje: 'Cantidad actualizada.' };
  };

  /** Quita un artículo del carrito. */
  ns.quitarDelCarrito = function (id) {
    guardar(ns.obtenerCarrito().filter(function (x) { return x.id !== id; }));
  };

  /** Vacía el carrito. */
  ns.vaciarCarrito = function () { guardar([]); };

  /**
   * Calcula subtotales por artículo, unidades y total a pagar.
   * Ignora artículos que ya no existen en el catálogo.
   */
  ns.calcularTotales = function (carrito, catalogo) {
    var items = [];
    var unidades = 0;
    var total = 0;
    carrito.forEach(function (x) {
      var articulo = buscar(catalogo, x.id);
      if (!articulo) { return; }
      var subtotal = articulo.precio * x.cantidad;
      items.push({ articulo: articulo, cantidad: x.cantidad, subtotal: subtotal });
      unidades += x.cantidad;
      total += subtotal;
    });
    return { items: items, unidades: unidades, total: total };
  };
})(window.NovaShop = window.NovaShop || {});
