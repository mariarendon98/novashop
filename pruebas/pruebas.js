/**
 * NovaShop - Pruebas unitarias (41 casos)
 * Cubren M1 Cuentas, M2 Búsqueda básica, M3 Búsqueda avanzada, M4 Catálogo,
 * M5 Compra por artículo y M6 Carrito de compras.
 * Responsable: CCGA (Quality & Testing Manager).
 */
(function (ns) {
  'use strict';

  var resultados = [];

  function prueba(id, modulo, descripcion, fn) {
    try {
      fn();
      resultados.push({ id: id, modulo: modulo, descripcion: descripcion, ok: true, detalle: '' });
    } catch (e) {
      resultados.push({ id: id, modulo: modulo, descripcion: descripcion, ok: false, detalle: e.message });
    }
  }

  function esperar(condicion, mensaje) {
    if (!condicion) { throw new Error(mensaje || 'La condición no se cumplió.'); }
  }

  function igual(obtenido, esperado, mensaje) {
    if (obtenido !== esperado) {
      throw new Error((mensaje || 'Valor distinto') + ': se esperaba ' + JSON.stringify(esperado) +
        ' y se obtuvo ' + JSON.stringify(obtenido));
    }
  }

  // Almacén en memoria para no tocar el localStorage real del navegador.
  function usarAlmacenEnMemoria() {
    var memoria = {};
    ns.almacen = {
      leer: function (clave, porDefecto) {
        return Object.prototype.hasOwnProperty.call(memoria, clave) ? JSON.parse(memoria[clave]) : porDefecto;
      },
      guardar: function (clave, valor) { memoria[clave] = JSON.stringify(valor); return true; },
      borrar: function (clave) { delete memoria[clave]; }
    };
  }

  // Datos de prueba pequeños y controlados.
  var muestra = [
    { id: 'T1', nombre: 'Lápiz grafito HB', categoria: 'Escritura', precio: 1200, stock: 10 },
    { id: 'T2', nombre: 'Cuaderno argollado', categoria: 'Cuadernos', precio: 8500, stock: 0 },
    { id: 'T3', nombre: 'Borrador de nata', categoria: 'Escritura', precio: 800, stock: 5 },
    { id: 'T4', nombre: 'Cuaderno cosido', categoria: 'Cuadernos', precio: 5000, stock: 3 }
  ];

  var valido = { nombre: 'Ana Pérez', correo: 'ana@correo.com', clave: 'clave123', confirmacion: 'clave123' };
  function copiar(extra) {
    var d = {};
    Object.keys(valido).forEach(function (k) { d[k] = valido[k]; });
    Object.keys(extra || {}).forEach(function (k) { d[k] = extra[k]; });
    return d;
  }

  ns.ejecutarPruebas = function () {
    resultados = [];
    usarAlmacenEnMemoria();

    // ---------- Utilidades ----------
    prueba('P01', 'Utilidades', 'normalizarTexto quita tildes y mayúsculas', function () {
      igual(ns.normalizarTexto('  LÁPIZ Ñandú '), 'lapiz nandu');
    });
    prueba('P02', 'Utilidades', 'formatoCOP usa separador de miles sin decimales', function () {
      var t = ns.formatoCOP(8500);
      esperar(t.indexOf('8.500') !== -1, 'Se obtuvo "' + t + '"');
      esperar(t.indexOf(',') === -1, 'No debe mostrar decimales');
    });
    prueba('P03', 'Utilidades', 'escaparHTML neutraliza etiquetas', function () {
      igual(ns.escaparHTML('<b>"x"</b>'), '&lt;b&gt;&quot;x&quot;&lt;/b&gt;');
    });

    // ---------- M1 · Cuentas ----------
    prueba('P04', 'M1', 'SHA-256 de "abc" coincide con el valor estándar', function () {
      igual(ns.sha256('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    });
    prueba('P05', 'M1', 'Registro válido no devuelve errores', function () {
      igual(ns.validarRegistro(valido).length, 0);
    });
    prueba('P06', 'M1', 'Rechaza nombre de menos de 3 caracteres', function () {
      igual(ns.validarRegistro(copiar({ nombre: 'Al' })).length, 1);
    });
    prueba('P07', 'M1', 'Rechaza nombre con números', function () {
      igual(ns.validarRegistro(copiar({ nombre: 'Ana 123' })).length, 1);
    });
    prueba('P08', 'M1', 'Rechaza correo sin dominio', function () {
      igual(ns.validarRegistro(copiar({ correo: 'ana@correo' })).length, 1);
    });
    prueba('P09', 'M1', 'Rechaza contraseña sin números', function () {
      igual(ns.validarRegistro(copiar({ clave: 'soloLetras', confirmacion: 'soloLetras' })).length, 1);
    });
    prueba('P10', 'M1', 'Rechaza contraseña de menos de 8 caracteres', function () {
      igual(ns.validarRegistro(copiar({ clave: 'ab12', confirmacion: 'ab12' })).length, 1);
    });
    prueba('P11', 'M1', 'Rechaza confirmación distinta', function () {
      igual(ns.validarRegistro(copiar({ confirmacion: 'otra1234' })).length, 1);
    });
    prueba('P12', 'M1', 'Registra un usuario y guarda el correo en minúsculas', function () {
      var r = ns.registrarUsuario(copiar({ correo: 'ANA@Correo.com' }));
      esperar(r.ok, 'El registro falló: ' + r.errores.join(' '));
      igual(ns.obtenerUsuarios()[0].correo, 'ana@correo.com');
    });
    prueba('P13', 'M1', 'No guarda la contraseña en texto plano', function () {
      var u = ns.obtenerUsuarios()[0];
      esperar(JSON.stringify(u).indexOf('clave123') === -1, 'La contraseña aparece en claro');
      igual(u.hash.length, 64, 'Longitud del hash');
    });
    prueba('P14', 'M1', 'No permite registrar dos veces el mismo correo', function () {
      var r = ns.registrarUsuario(valido);
      esperar(!r.ok, 'Debió rechazar el correo duplicado');
    });
    prueba('P15', 'M1', 'Inicia sesión con datos correctos', function () {
      esperar(ns.iniciarSesion('ana@correo.com', 'clave123').ok, 'No inició sesión');
      igual(ns.sesionActual().correo, 'ana@correo.com');
    });
    prueba('P16', 'M1', 'Rechaza contraseña incorrecta', function () {
      esperar(!ns.iniciarSesion('ana@correo.com', 'mala1234').ok, 'Aceptó una clave incorrecta');
    });
    prueba('P17', 'M1', 'Cerrar sesión deja la sesión en null', function () {
      ns.cerrarSesion();
      igual(ns.sesionActual(), null);
    });
    prueba('P18', 'M1', 'Una sesión vencida se descarta', function () {
      ns.almacen.guardar('novashop.sesion', { correo: 'ana@correo.com', expira: Date.now() - 1000 });
      igual(ns.sesionActual(), null);
    });

    // ---------- M2 · Búsqueda básica ----------
    prueba('P19', 'M2', 'Encuentra "lapiz" sin tilde ni mayúsculas', function () {
      var r = ns.buscarPorTexto(muestra, 'LAPIZ');
      igual(r.length, 1);
      igual(r[0].id, 'T1');
    });
    prueba('P20', 'M2', 'Texto vacío devuelve todos los artículos', function () {
      igual(ns.buscarPorTexto(muestra, '   ').length, muestra.length);
    });
    prueba('P21', 'M2', 'Varias palabras deben aparecer todas', function () {
      var r = ns.buscarPorTexto(muestra, 'cuaderno cosido');
      igual(r.length, 1);
      igual(r[0].id, 'T4');
    });
    prueba('P22', 'M2', 'Sin coincidencias devuelve lista vacía', function () {
      igual(ns.buscarPorTexto(muestra, 'tijeras').length, 0);
    });

    // ---------- M3 · Búsqueda avanzada ----------
    prueba('P23', 'M3', 'Filtra por categoría', function () {
      igual(ns.filtrarAvanzado(muestra, { categoria: 'Cuadernos' }).length, 2);
    });
    prueba('P24', 'M3', 'Filtra por rango de precio (inclusivo)', function () {
      var r = ns.filtrarAvanzado(muestra, { precioMin: 800, precioMax: 5000 });
      igual(r.length, 3);
    });
    prueba('P25', 'M3', 'Combina categoría y solo disponibles', function () {
      var r = ns.filtrarAvanzado(muestra, { categoria: 'Cuadernos', soloDisponibles: true });
      igual(r.length, 1);
      igual(r[0].id, 'T4');
    });
    prueba('P26', 'M3', 'Valida rango de precio inválido', function () {
      esperar(ns.validarRangoPrecio(5000, 1000) !== '', 'Mínimo > máximo debe dar error');
      esperar(ns.validarRangoPrecio(-1, null) !== '', 'Precio negativo debe dar error');
      igual(ns.validarRangoPrecio(null, null), '');
    });
    prueba('P27', 'M3', 'Ordena por precio ascendente y descendente sin alterar el original', function () {
      igual(ns.ordenarArticulos(muestra, 'precio-asc')[0].id, 'T3');
      igual(ns.ordenarArticulos(muestra, 'precio-desc')[0].id, 'T2');
      igual(muestra[0].id, 'T1', 'La lista original cambió');
    });

    // ---------- M4 · Catálogo ----------
    var catalogo = (typeof productosData !== 'undefined') ? productosData : null;
    prueba('P28', 'M4', 'El catálogo tiene 20 artículos en 5 categorías', function () {
      esperar(catalogo, 'No se cargó js/datos/productos.js');
      igual(catalogo.length, 20, 'Cantidad de artículos');
      var cats = {};
      catalogo.forEach(function (a) { cats[a.categoria] = true; });
      igual(Object.keys(cats).length, 5, 'Cantidad de categorías');
    });
    prueba('P29', 'M4', 'Cada artículo tiene id único, nombre, precio > 0, stock >= 0 e imagen', function () {
      esperar(catalogo, 'No se cargó js/datos/productos.js');
      var ids = {};
      catalogo.forEach(function (a) {
        esperar(!ids[a.id], 'id repetido: ' + a.id);
        ids[a.id] = true;
        esperar(a.nombre && a.precio > 0 && a.stock >= 0 && a.imagen, 'Datos incompletos en ' + a.id);
      });
    });

    // ---------- M5 · Compra por artículo ----------
    // Copia fresca de la muestra para que las compras no alteren los datos de M2-M3.
    function muestraCompra() { return muestra.map(function (a) { return Object.assign({}, a); }); }

    prueba('P30', 'M5', 'cantidadDisponible resta lo que ya está en el carrito y nunca es negativa', function () {
      igual(ns.cantidadDisponible(muestra[0], 3), 7);
      igual(ns.cantidadDisponible(muestra[0], 15), 0);
    });
    prueba('P31', 'M5', 'validarCantidad acepta una cantidad dentro del stock', function () {
      igual(ns.validarCantidad(muestra[0], 10, 0), '');
    });
    prueba('P32', 'M5', 'validarCantidad rechaza cero, negativos, decimales y texto', function () {
      [0, -2, 1.5, 'abc'].forEach(function (c) {
        esperar(ns.validarCantidad(muestra[0], c, 0) !== '', 'Aceptó la cantidad ' + JSON.stringify(c));
      });
    });
    prueba('P33', 'M5', 'validarCantidad rechaza artículos agotados o inexistentes', function () {
      esperar(ns.validarCantidad(muestra[1], 1, 0).indexOf('agotado') !== -1, 'No avisó que está agotado');
      esperar(ns.validarCantidad(null, 1, 0) !== '', 'Aceptó un artículo inexistente');
    });
    prueba('P34', 'M5', 'validarCantidad no deja superar el stock sumando lo del carrito', function () {
      esperar(ns.validarCantidad(muestra[0], 11, 0) !== '', 'Aceptó más unidades que el stock');
      esperar(ns.validarCantidad(muestra[0], 3, 8) !== '', 'No tuvo en cuenta lo que ya hay en el carrito');
    });
    prueba('P35', 'M5', 'No confirma la compra sin sesión iniciada', function () {
      ns.cerrarSesion();
      ns.vaciarCarrito();
      var cat = muestraCompra();
      ns.agregarAlCarrito(cat, 'T1', 1);
      var r = ns.confirmarCompra(cat);
      esperar(!r.ok, 'Confirmó una compra sin sesión');
      igual(ns.obtenerCarrito().length, 1, 'El carrito no debe vaciarse');
    });
    prueba('P36', 'M5', 'Confirma la compra: guarda el pedido, descuenta stock y vacía el carrito', function () {
      ns.iniciarSesion('ana@correo.com', 'clave123');
      ns.vaciarCarrito();
      var cat = muestraCompra();
      ns.agregarAlCarrito(cat, 'T1', 2);
      ns.agregarAlCarrito(cat, 'T4', 1);
      var r = ns.confirmarCompra(cat);
      esperar(r.ok, 'La compra falló: ' + r.mensaje);
      igual(r.pedido.total, 2 * 1200 + 5000, 'Total del pedido');
      igual(r.pedido.cliente, 'ana@correo.com', 'Cliente del pedido');
      igual(cat[0].stock, 8, 'Stock de T1 después de la compra');
      igual(ns.obtenerCarrito().length, 0, 'El carrito debe quedar vacío');
      igual(ns.obtenerPedidos().length, 1, 'Pedidos guardados');
      ns.cerrarSesion();
    });

    // ---------- M6 · Carrito de compras ----------
    prueba('P37', 'M6', 'Agregar el mismo artículo dos veces suma las unidades', function () {
      ns.vaciarCarrito();
      var cat = muestraCompra();
      esperar(ns.agregarAlCarrito(cat, 'T3', 2).ok, 'No agregó la primera vez');
      esperar(ns.agregarAlCarrito(cat, 'T3', 1).ok, 'No agregó la segunda vez');
      igual(ns.obtenerCarrito().length, 1, 'Debe haber una sola línea');
      igual(ns.cantidadEnCarrito('T3'), 3);
    });
    prueba('P38', 'M6', 'No deja agregar más unidades que el stock disponible', function () {
      var cat = muestraCompra();
      esperar(!ns.agregarAlCarrito(cat, 'T3', 3).ok, 'Superó el stock de T3 (5 unidades)');
      igual(ns.cantidadEnCarrito('T3'), 3, 'El carrito no debe cambiar');
    });
    prueba('P39', 'M6', 'cambiarCantidad actualiza la cantidad y con 0 elimina el artículo', function () {
      var cat = muestraCompra();
      esperar(ns.cambiarCantidad(cat, 'T3', 5).ok, 'No actualizó la cantidad');
      igual(ns.cantidadEnCarrito('T3'), 5);
      ns.cambiarCantidad(cat, 'T3', 0);
      igual(ns.cantidadEnCarrito('T3'), 0, 'No eliminó el artículo');
    });
    prueba('P40', 'M6', 'quitarDelCarrito y vaciarCarrito eliminan los artículos', function () {
      var cat = muestraCompra();
      ns.agregarAlCarrito(cat, 'T1', 1);
      ns.agregarAlCarrito(cat, 'T4', 1);
      ns.quitarDelCarrito('T1');
      igual(ns.obtenerCarrito().length, 1, 'Después de quitar T1');
      ns.vaciarCarrito();
      igual(ns.obtenerCarrito().length, 0, 'Después de vaciar');
    });
    prueba('P41', 'M6', 'calcularTotales suma subtotales y unidades e ignora artículos inexistentes', function () {
      var carrito = [{ id: 'T1', cantidad: 3 }, { id: 'T4', cantidad: 2 }, { id: 'XX', cantidad: 9 }];
      var r = ns.calcularTotales(carrito, muestra);
      igual(r.items.length, 2, 'Líneas válidas');
      igual(r.items[0].subtotal, 3600, 'Subtotal de T1');
      igual(r.unidades, 5, 'Unidades');
      igual(r.total, 3600 + 10000, 'Total');
    });

    return resultados;
  };
})(window.NovaShop = window.NovaShop || {});
