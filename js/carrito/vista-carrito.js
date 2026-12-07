/**
 * NovaShop - Vista de compra (M5) y carrito (M6)
 * Conecta el detalle del artículo, el botón del carrito y la ventana del carrito
 * con la lógica de js/compra/compra.js y js/carrito/carrito.js.
 * Responsables: JSS (M5) y JDPC (M6).
 */
(function (ns) {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var catalogo = function () { return (typeof productosData !== 'undefined') ? productosData : []; };
  var idActual = null;

  function mensaje(el, texto, ok) {
    el.textContent = texto;
    el.className = 'text-xs p-2 rounded-lg mt-3 font-medium ' +
      (ok ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-red-50 text-red-700 border border-red-200');
    el.classList.remove('hidden');
  }

  function avisarCambio() { document.dispatchEvent(new Event('novashop:actualizar')); }

  // ---------- Contador del encabezado ----------
  function pintarContador() {
    var r = ns.calcularTotales(ns.obtenerCarrito(), catalogo());
    var badge = $('cartCount');
    badge.textContent = r.unidades;
    badge.classList.toggle('hidden', r.unidades === 0);
  }

  // ---------- M5: compra desde el detalle del artículo ----------
  function prepararDetalle(articulo) {
    idActual = articulo.id;
    var disponible = ns.cantidadDisponible(articulo, ns.cantidadEnCarrito(articulo.id));
    $('buyQty').value = disponible > 0 ? 1 : 0;
    $('buyQty').max = disponible;
    $('buyAvailable').textContent = disponible > 0
      ? 'Puedes agregar hasta ' + disponible + ' unidad(es).'
      : (articulo.stock <= 0 ? 'Artículo agotado.' : 'Ya tienes en el carrito todas las unidades disponibles.');
    $('addToCartBtn').disabled = disponible === 0;
    $('addToCartBtn').classList.toggle('opacity-50', disponible === 0);
    $('buyMsg').classList.add('hidden');
  }
  ns.alAbrirDetalle = prepararDetalle;

  function cambiarCantidadDetalle(delta) {
    var input = $('buyQty');
    var max = Number(input.max) || 0;
    var n = Math.min(max, Math.max(1, (Number(input.value) || 0) + delta));
    input.value = max === 0 ? 0 : n;
  }

  function agregarDesdeDetalle() {
    if (!idActual) { return; }
    var r = ns.agregarAlCarrito(catalogo(), idActual, $('buyQty').value);
    mensaje($('buyMsg'), r.mensaje, r.ok);
    if (r.ok) {
      pintarContador();
      var articulo = catalogo().find(function (a) { return a.id === idActual; });
      var msg = $('buyMsg').textContent;
      prepararDetalle(articulo);
      mensaje($('buyMsg'), msg, true);
    }
  }

  // ---------- M6: ventana del carrito ----------
  function abrirCarrito() {
    pintarCarrito();
    $('cartMsg').classList.add('hidden');
    $('cartModal').classList.remove('hidden');
    $('cartModal').classList.add('flex');
  }

  function cerrarCarrito() {
    $('cartModal').classList.add('hidden');
    $('cartModal').classList.remove('flex');
  }
  ns.cerrarCarrito = cerrarCarrito;

  function pintarCarrito() {
    var r = ns.calcularTotales(ns.obtenerCarrito(), catalogo());
    var lista = $('cartItems');
    var e = ns.escaparHTML;
    if (r.items.length === 0) {
      lista.innerHTML = '<div class="text-center py-10 text-slate-500 text-sm">' +
        '<i class="fa-solid fa-cart-shopping text-4xl text-slate-300 mb-3 block"></i>Tu carrito está vacío.<br>' +
        '<span class="text-xs">Abre un artículo y elige la cantidad para agregarlo.</span></div>';
    } else {
      lista.innerHTML = r.items.map(function (x) {
        var a = x.articulo;
        return '<div class="flex items-center gap-3 py-3 border-b border-slate-100" data-id="' + e(a.id) + '">' +
          '<img src="' + e(a.imagen) + '" alt="' + e(a.nombre) + '" class="w-14 h-14 object-contain bg-slate-100 rounded-lg">' +
          '<div class="flex-1 min-w-0">' +
          '  <p class="text-sm font-semibold text-slate-800 truncate">' + e(a.nombre) + '</p>' +
          '  <p class="text-xs text-slate-500">' + ns.formatoCOP(a.precio) + ' c/u · ' + a.stock + ' en stock</p>' +
          '  <div class="flex items-center gap-1 mt-1">' +
          '    <button class="carrito-menos w-6 h-6 rounded bg-slate-200 hover:bg-slate-300 text-sm font-bold" aria-label="Quitar una unidad">−</button>' +
          '    <span class="carrito-cantidad w-8 text-center text-sm font-semibold">' + x.cantidad + '</span>' +
          '    <button class="carrito-mas w-6 h-6 rounded bg-slate-200 hover:bg-slate-300 text-sm font-bold" aria-label="Agregar una unidad">+</button>' +
          '  </div>' +
          '</div>' +
          '<div class="text-right">' +
          '  <p class="text-sm font-bold text-blue-800">' + ns.formatoCOP(x.subtotal) + '</p>' +
          '  <button class="carrito-quitar text-[11px] text-red-600 hover:underline mt-1">Eliminar</button>' +
          '</div></div>';
      }).join('');
    }
    $('cartUnits').textContent = r.unidades;
    $('cartTotal').textContent = ns.formatoCOP(r.total);
    $('checkoutBtn').disabled = r.items.length === 0;
    $('checkoutBtn').classList.toggle('opacity-50', r.items.length === 0);
    $('clearCartBtn').disabled = r.items.length === 0;
    pintarContador();
  }

  function accionEnLista(ev) {
    var fila = ev.target.closest('[data-id]');
    if (!fila) { return; }
    var id = fila.dataset.id;
    var actual = ns.cantidadEnCarrito(id);
    var r = null;
    if (ev.target.closest('.carrito-mas')) { r = ns.cambiarCantidad(catalogo(), id, actual + 1); }
    else if (ev.target.closest('.carrito-menos')) { r = ns.cambiarCantidad(catalogo(), id, actual - 1); }
    else if (ev.target.closest('.carrito-quitar')) { ns.quitarDelCarrito(id); r = { ok: true, mensaje: 'Artículo eliminado del carrito.' }; }
    if (!r) { return; }
    pintarCarrito();
    if (!r.ok) { mensaje($('cartMsg'), r.mensaje, false); } else { $('cartMsg').classList.add('hidden'); }
  }

  function confirmar() {
    var r = ns.confirmarCompra(catalogo());
    pintarCarrito();
    mensaje($('cartMsg'), r.mensaje, r.ok);
    if (r.ok) { avisarCambio(); }
  }

  document.addEventListener('DOMContentLoaded', function () {
    if (ns.aplicarVentasAlCatalogo) { ns.aplicarVentasAlCatalogo(catalogo()); avisarCambio(); }
    $('cartBtn').addEventListener('click', abrirCarrito);
    $('closeCartBtn').addEventListener('click', cerrarCarrito);
    $('cartModal').addEventListener('click', function (ev) { if (ev.target.id === 'cartModal') { cerrarCarrito(); } });
    $('cartItems').addEventListener('click', accionEnLista);
    $('clearCartBtn').addEventListener('click', function () { ns.vaciarCarrito(); pintarCarrito(); });
    $('checkoutBtn').addEventListener('click', confirmar);
    $('buyMinus').addEventListener('click', function () { cambiarCantidadDetalle(-1); });
    $('buyPlus').addEventListener('click', function () { cambiarCantidadDetalle(1); });
    $('addToCartBtn').addEventListener('click', agregarDesdeDetalle);
    pintarContador();
  });
})(window.NovaShop = window.NovaShop || {});
