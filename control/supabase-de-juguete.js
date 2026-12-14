/* supabase-js DE JUGUETE para el control local, con respuestas de la MISMA
   FORMA que las de la base (traidas de la base el 28/10, filtro SAN JUAN
   01/08–27/10/2026). El contenedor no llega al CDN ni a Supabase, asi que esto
   es lo que permite cargar la pantalla en un navegador de verdad ANTES de
   subirla. No reemplaza la prueba en pantalla contra la base: agarra lo que
   mas repeti — un pintar() que corre y no escribe, un id que no existe, una
   declaracion repetida, un SyntaxError. */
(function(){
  /* lo que el servidor de verdad deja pasar por consulta */
  var TOPE_SERVIDOR = 1000;
  var RESUMEN = {"desde":"2026-08-01","hasta":"2026-10-27","total":{"clientes":3,"unidades":4972,"articulos":36,"facturado":24250699.43,"renglones":72,"comprobantes":28},"avisos":{"plata_sin_proveedor":40810901.02,"renglones_sin_proveedor":12,"renglones_sin_prov_consig":1,"plata_sin_prov_consig":661033.06,"plata_prefijo_contra_fiscal_mal":1678489232.84,"clientes_prefijo_contra_zona_mal":1,"renglones_prefijo_contra_zona_ok":72,"renglones_prefijo_contra_zona_mal":43,"clientes_prefijo_contra_fiscal_mal":37},"metodo":"Facturacion: renglones de factura de venta (t_comp = FAC), neto sin IVA, de vista_margen_v2_oc.","por_mes":[{"mes":"2026-08","anio":2026,"mes_nro":8,"facturado":15960270.57,"comprobantes":15},{"mes":"2026-09","anio":2026,"mes_nro":9,"facturado":5003108.45,"comprobantes":6},{"mes":"2026-10","anio":2026,"mes_nro":10,"facturado":3287320.41,"comprobantes":7}],"por_anio":[{"anio":2026,"clientes":3,"facturado":24250699.43,"renglones":72,"comprobantes":28}],"por_cliente":[{"f2024":0,"f2025":0,"f2026":13731678.24,"ultima":"2026-10-26","cliente":"COFARTEST LTDA. (San Juan)","primera":"2026-08-03","facturado":13731678.24,"provincia":"SAN JUAN","renglones":62,"cod_client":"SJ0014","comprobantes":22,"provincia_fiscal":"SAN JUAN"},{"f2024":0,"f2025":0,"f2026":7295600,"ultima":"2026-08-20","cliente":"LUM MEDICAL SRL","primera":"2026-08-20","facturado":7295600,"provincia":"SAN JUAN","renglones":2,"cod_client":"SJ0017","comprobantes":2,"provincia_fiscal":"CAPITAL FEDERAL"},{"f2024":0,"f2025":0,"f2026":3223421.19,"ultima":"2026-10-13","cliente":"SANATORIO DE PRUEBA S.R.L.","primera":"2026-08-07","facturado":3223421.19,"provincia":"SAN JUAN","renglones":8,"cod_client":"SJ0011","comprobantes":4,"provincia_fiscal":"SAN JUAN"}],"por_proveedor":[{"f2024":0,"f2025":0,"f2026":7295600,"articulos":1,"facturado":7295600,"proveedor":"IMATESTIA SA","renglones":2,"comprobantes":2,"cod_proveedor":"1110"},{"f2024":0,"f2025":0,"f2026":6520437.96,"articulos":11,"facturado":6520437.96,"proveedor":"7X ARGENTINA SACIFIA","renglones":26,"comprobantes":9,"cod_proveedor":"112"},{"f2024":0,"f2025":0,"f2026":5872038.38,"articulos":10,"facturado":5872038.38,"proveedor":"COLOTESTA DE ARGENTINA S A","renglones":23,"comprobantes":12,"cod_proveedor":"111"},{"f2024":0,"f2025":0,"f2026":2487272.73,"articulos":4,"facturado":2487272.73,"proveedor":"BERTONI DIKSON ARGENTINA S R L","renglones":5,"comprobantes":3,"cod_proveedor":"115"},{"f2024":0,"f2025":0,"f2026":1730722.26,"articulos":8,"facturado":1730722.26,"proveedor":"LABORATORIO GAVATEST S.A.","renglones":14,"comprobantes":8,"cod_proveedor":"00151"},{"f2024":0,"f2025":0,"f2026":344628.1,"articulos":2,"facturado":344628.1,"proveedor":"SUTEST S.A.","renglones":2,"comprobantes":1,"cod_proveedor":"00218"},{"f2024":0,"f2025":0,"f2026":40810901.02,"articulos":12,"facturado":40810901.02,"proveedor":"SIN PROVEEDOR EN EL SINONIMO","renglones":12,"comprobantes":9,"cod_proveedor":"(sin proveedor)"}],"por_provincia":[{"clientes":3,"facturado":24250699.43,"provincia":"SAN JUAN","renglones":72,"comprobantes":28}],"clientes_distintos":3,"por_provincia_anio":[{"anio":2026,"facturado":24250699.43,"provincia":"SAN JUAN"}],"por_provincia_fiscal":[{"clientes":2,"facturado":16955099.43,"renglones":70,"provincia_fiscal":"SAN JUAN"},{"clientes":1,"facturado":7295600,"renglones":2,"provincia_fiscal":"CAPITAL FEDERAL"}]};

  var DETALLE = [{"fecha":"2026-10-26","cliente":"COFARTEST LTDA. (San Juan)","articulo":"Apositpr 33120 Hidroc. 20x20","cantidad":15,"vendedor":"MENDOZA S/V","facturado":336725.55,"localidad":"SAN JUAN","proveedor":"COLOTESTA DE ARGENTINA S A","provincia":"SAN JUAN","cod_articu":"PRBA0209","cod_client":"SJ0014","comprobante":"FAC A0000999907921","cod_proveedor":"111","precio_unitario":22448.37,"provincia_fiscal":"SAN JUAN"},{"fecha":"2026-10-26","cliente":"COFARTEST LTDA. (San Juan)","articulo":"Biatain 3710 alginato10x10","cantidad":30,"vendedor":"MENDOZA S/V","facturado":230919.6,"localidad":"SAN JUAN","proveedor":"COLOTESTA DE ARGENTINA S A","provincia":"SAN JUAN","cod_articu":"PRBA0232","cod_client":"SJ0014","comprobante":"FAC A0000999907921","cod_proveedor":"111","precio_unitario":7697.32,"provincia_fiscal":"SAN JUAN"},{"fecha":"2026-10-26","cliente":"COFARTEST LTDA. (San Juan)","articulo":"CA31 Sond nasog. L105cm-D2.3m","cantidad":10,"vendedor":"MENDOZA S/V","facturado":14057,"localidad":"SAN JUAN","proveedor":"LABORATORIO GAVATEST S.A.","provincia":"SAN JUAN","cod_articu":"PRBB0047","cod_client":"SJ0014","comprobante":"FAC A0000999907921","cod_proveedor":"00151","precio_unitario":1405.7,"provincia_fiscal":"SAN JUAN"},{"fecha":"2026-10-20","cliente":"COFARTEST LTDA. (San Juan)","articulo":"Pruebr 2650 Pasta c/ alcohol","cantidad":3,"vendedor":"MENDOZA S/V","facturado":98900.13,"localidad":"SAN JUAN","proveedor":"COLOTESTA DE ARGENTINA S A","provincia":"SAN JUAN","cod_articu":"PRBA0142","cod_client":"SJ0014","comprobante":"FAC A0000999907898","cod_proveedor":"111","precio_unitario":32966.71,"provincia_fiscal":"SAN JUAN"},{"fecha":"2026-10-15","cliente":"COFARTEST LTDA. (San Juan)","articulo":"Apositpr 33120 Hidroc. 20x20","cantidad":10,"vendedor":"MENDOZA S/V","facturado":224483.7,"localidad":"SAN JUAN","proveedor":"COLOTESTA DE ARGENTINA S A","provincia":"SAN JUAN","cod_articu":"PRBA0209","cod_client":"SJ0014","comprobante":"FAC A0000999907865","cod_proveedor":"111","precio_unitario":22448.37,"provincia_fiscal":"SAN JUAN"},{"fecha":"2026-10-15","cliente":"COFARTEST LTDA. (San Juan)","articulo":"CA33 Sonda nasog. L45cm-D2.0mm","cantidad":20,"vendedor":"MENDOZA S/V","facturado":24675,"localidad":"SAN JUAN","proveedor":"LABORATORIO GAVATEST S.A.","provincia":"SAN JUAN","cod_articu":"PRBB0046","cod_client":"SJ0014","comprobante":"FAC A0000999907865","cod_proveedor":"00151","precio_unitario":1233.75,"provincia_fiscal":"SAN JUAN"}];

  var OPCIONES = { desde:'2024-01-01', hasta:'2026-10-27',
    provincias:['MENDOZA','SAN JUAN','SAN LUIS'],
    clientes:[{cod:'SL0011',nombre:'DROGUERIA AUSTRAL',provincia:'SAN LUIS',facturado:2581653928.03},
              {cod:'SJ0014',nombre:'COFARTEST LTDA. (San Juan)',provincia:'SAN JUAN',facturado:13731678.24},
              {cod:'MZ0366',nombre:'I.N.T.E.S.T UGL 99 Prueba',provincia:'MENDOZA',facturado:598786313.25}],
    proveedores:[{cod:'00143',nombre:'JONATAN & JONATAN Medical SA',facturado:3782011587.47},
                 {cod:'111',nombre:'COLOTESTA DE ARGENTINA S A',facturado:3702551121.25}] };

  var CONTROL = { desde:'2024-01-01', hasta:'2026-10-27', facturas:10001, en_los_dos:9258,
    contable:15003517657.96, sistema:15009073398.47, diferencia:-5555740.51,
    iguales_al_peso:9024, dentro_del_1_pct:9254, facturas_sin_asiento:743,
    plata_sin_asiento:3184022830.59, facturas_sin_renglones:4,
    cuentas:'Cuentas 411001 Ventas Gravadas y 411002 Ventas Exentas de la contabilidad de DISSAN.' };

  /* 02/11: el menu paso a ser un ARBOL (cabeza + submenu), asi que el juguete
     tiene que devolver `grupo` como lo devuelve api_mis_modulos_v2. Si el
     juguete se queda con la forma vieja, el control mide una pantalla que no
     es la que se publica — que es exactamente lo que un juguete no puede
     hacer. Incluye una en construccion a proposito, para que el control vea
     el renglon apagado tambien. */
  var MODULOS = [{clave:'Dashboard',nombre:'Tablero General',grupo:null},
                 {clave:'Ayuda',nombre:'Ayuda Inteligente',grupo:null},
                 {clave:'Cotizador',nombre:'Cotizador (en desarrollo)',grupo:null},
                 {clave:'MargenDeVentas',nombre:'Márgenes de Ventas Reales (Pedidos – OC)',grupo:'CONSULTAS'},
                 {clave:'Ventas',nombre:'Ventas Facturadas y Costos (Detalle - Filtros)',grupo:'CONSULTAS'},
                 /* 20/11/2026. En la base de verdad este modulo esta apagado para
                    todos menos `pruebas` -eso lo decide `modulos`, no esto-; aca
                    tiene que estar para poder PROBAR la pantalla. Es el mismo
                    motivo por el que estan los dos subdiarios: sin el, el portero
                    la tapa y la puerta la mide como "abre limpia" sin haber
                    pintado nunca una grilla. */
                 {clave:'VentasDetalle',nombre:'Detalle de Ventas',grupo:'CONSULTAS'},
                 {clave:'DashboardVentas',nombre:'Dashboard de Ventas',grupo:'CONSULTAS'},
                 /* LOS DOS DEL SUBDIARIO, agregados el 10/11/2026.
                    No estaban, asi que el portero tapaba las dos pantallas y la
                    puerta de pantallas las media como "abren limpias" sin haber
                    pintado nunca una grilla. Estan apagadas para dissan y super
                    en la base de verdad -eso lo decide `modulos`, no esto-; aca
                    tienen que estar para poder PROBARLAS. */
                 /* EL GRUPO SALE DE LA BASE, NO DE LO QUE ME PAREZCA.
                    Hasta el 20/11 los dos decian 'IMPUESTOS' aca y en `modulos`
                    dicen 'COMPRAS' y 'VENTAS'. core.js arma las cabezas del menu
                    con comparacion EXACTA de texto, asi que durante diez dias las
                    18 puertas midieron un menu con una cabeza IMPUESTOS que DISSAN
                    nunca vio. Lo encontro la puerta del alcance al comparar el
                    juguete contra la base; antes no lo miraba nadie. */
                 {clave:'SubdiarioCompras',nombre:'Subdiario de IVA — Compras',grupo:'COMPRAS'},
                 {clave:'SubdiarioVentas',nombre:'Subdiario de IVA — Ventas',grupo:'VENTAS'},
                 {clave:'Listas',nombre:'Listas de Precios Proveedores',grupo:'COMPRAS'},
                 {clave:'Informe',nombre:'Informe de Base Verificada',grupo:'HERRAMIENTAS DE CONTROL'},
                 {clave:'Hilo',nombre:'Hilo Conductor',grupo:'HERRAMIENTAS DE CONTROL'},
                 {clave:'Bitacora',nombre:'Bitácora',grupo:'HERRAMIENTAS DE CONTROL'},
                 {clave:'Agenda',nombre:'Agenda de Control',grupo:'HERRAMIENTAS DE CONTROL'},
                 {clave:'Seguridad',nombre:'Usuarios y Permisos',grupo:'HERRAMIENTAS DE CONTROL'},
                 /* 11/12/2026 — la ficha de las 598 tablas. El `nombre` y el
                    `grupo` son LOS DE `modulos`, copiados de la base y no de lo
                    que me parezca: la puerta del alcance compara estos dos
                    textos contra la base justamente porque el 20/11 estuvieron
                    diez dias distintos y las puertas midieron un menu que DISSAN
                    nunca vio. */
                 {clave:'BaseFicha',nombre:'La base, tabla por tabla',grupo:'HERRAMIENTAS DE CONTROL'},
                 {clave:'Pruebas',nombre:'Pruebas',grupo:'HERRAMIENTAS DE CONTROL'}];

  /* traidos de la base el 28/10, filtro SAN JUAN 01/08-27/10/2026: hay filas CON
     costo, filas SIN costo con dos motivos distintos, y una con pedido y OC */
  var INFORME = [{"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 2, "articulo": "Apositpr 33120 Hidroc. 20x20", "cantidad": 15, "vendedor": "MENDOZA S/V", "facturado": 336725.55, "localidad": "SAN JUAN", "n_partida": "10692011", "proveedor": "COLOTESTA DE ARGENTINA S A", "provincia": "SAN JUAN", "cod_articu": "PRBA0209", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": 33.33, "markup_pct": 50, "nro_pedido": null, "comprobante": "FAC A0000999907921-0", "costo_total": 224483.73, "margen_pesos": 112241.82, "metodo_costo": "lote", "cod_proveedor": "111", "costo_unitario": 14965.582, "n_orden_compra": null, "precio_unitario": 22448.37, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 1, "articulo": "Biatain 3710 alginato10x10", "cantidad": 30, "vendedor": "MENDOZA S/V", "facturado": 230919.6, "localidad": "SAN JUAN", "n_partida": "W00080033", "proveedor": "COLOTESTA DE ARGENTINA S A", "provincia": "SAN JUAN", "cod_articu": "PRBA0232", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": 33.33, "markup_pct": 50, "nro_pedido": null, "comprobante": "FAC A0000999907921-0", "costo_total": 153946.32, "margen_pesos": 76973.28, "metodo_costo": "lote", "cod_proveedor": "111", "costo_unitario": 5131.544, "n_orden_compra": null, "precio_unitario": 7697.32, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 3, "articulo": "CA31 Sond nasog. L105cm-D2.3m", "cantidad": 10, "vendedor": "MENDOZA S/V", "facturado": 14057, "localidad": "SAN JUAN", "n_partida": "25/121570", "proveedor": "LABORATORIO GAVATEST S.A.", "provincia": "SAN JUAN", "cod_articu": "PRBB0047", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": null, "markup_pct": null, "nro_pedido": null, "comprobante": "FAC A0000999907921-0", "costo_total": null, "margen_pesos": null, "metodo_costo": null, "cod_proveedor": "00151", "costo_unitario": null, "n_orden_compra": null, "precio_unitario": 1405.7, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": "Se compra por caja y falta el factor de envase: el costo saldria multiplicado"}, {"fecha": "2026-10-13", "cliente": "SANATORIO DE PRUEBA S.R.L.", "renglon": 1, "articulo": "Prueba 22GA Dual Port", "cantidad": 18, "vendedor": "MENDOZA S/V", "facturado": 229923.97, "localidad": "CIUDAD", "n_partida": "5329057", "proveedor": "BERTONI DIKSON ARGENTINA S R L", "provincia": "SAN JUAN", "cod_articu": "BD00047", "cod_client": "SJ0011", "cod_vended": "01", "margen_pct": null, "markup_pct": null, "nro_pedido": null, "comprobante": "FAC A0000999907853-0", "costo_total": null, "margen_pesos": null, "metodo_costo": null, "cod_proveedor": "115", "costo_unitario": null, "n_orden_compra": null, "precio_unitario": 12773.553719, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": "El costo es menor al 5% del precio de venta: no es un costo, es un error de carga"}, {"fecha": "2026-10-02", "cliente": "SANATORIO DE PRUEBA S.R.L.", "renglon": 3, "articulo": "Equipo Pruebg.s/ag TK14", "cantidad": 874, "vendedor": "MENDOZA S/V", "facturado": 391520.36, "localidad": "CIUDAD", "n_partida": "2209TK01", "proveedor": "LABORATORIO GAVATEST S.A.", "provincia": "SAN JUAN", "cod_articu": "PRBB0078", "cod_client": "SJ0011", "cod_vended": "01", "margen_pct": 51.18, "markup_pct": 104.85, "nro_pedido": 14709, "comprobante": "FAC A0000999907823-0", "costo_total": 191129.16, "margen_pesos": 200391.2, "metodo_costo": "orden de compra del pedido", "cod_proveedor": "00151", "costo_unitario": 218.6832, "n_orden_compra": "0000000005367", "precio_unitario": 447.963801, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 2, "articulo": "Apositpr 33120 Hidroc. 20x20", "cantidad": 15, "vendedor": "MENDOZA S/V", "facturado": 336725.55, "localidad": "SAN JUAN", "n_partida": "10692011", "proveedor": "COLOTESTA DE ARGENTINA S A", "provincia": "SAN JUAN", "cod_articu": "PRBA0209", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": 33.33, "markup_pct": 50, "nro_pedido": null, "comprobante": "FAC A0000999907921-1", "costo_total": 224483.73, "margen_pesos": 112241.82, "metodo_costo": "lote", "cod_proveedor": "111", "costo_unitario": 14965.582, "n_orden_compra": null, "precio_unitario": 22448.37, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 1, "articulo": "Biatain 3710 alginato10x10", "cantidad": 30, "vendedor": "MENDOZA S/V", "facturado": 230919.6, "localidad": "SAN JUAN", "n_partida": "W00080033", "proveedor": "COLOTESTA DE ARGENTINA S A", "provincia": "SAN JUAN", "cod_articu": "PRBA0232", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": 33.33, "markup_pct": 50, "nro_pedido": null, "comprobante": "FAC A0000999907921-1", "costo_total": 153946.32, "margen_pesos": 76973.28, "metodo_costo": "lote", "cod_proveedor": "111", "costo_unitario": 5131.544, "n_orden_compra": null, "precio_unitario": 7697.32, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 3, "articulo": "CA31 Sond nasog. L105cm-D2.3m", "cantidad": 10, "vendedor": "MENDOZA S/V", "facturado": 14057, "localidad": "SAN JUAN", "n_partida": "25/121570", "proveedor": "LABORATORIO GAVATEST S.A.", "provincia": "SAN JUAN", "cod_articu": "PRBB0047", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": null, "markup_pct": null, "nro_pedido": null, "comprobante": "FAC A0000999907921-1", "costo_total": null, "margen_pesos": null, "metodo_costo": null, "cod_proveedor": "00151", "costo_unitario": null, "n_orden_compra": null, "precio_unitario": 1405.7, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": "Se compra por caja y falta el factor de envase: el costo saldria multiplicado"}, {"fecha": "2026-10-13", "cliente": "SANATORIO DE PRUEBA S.R.L.", "renglon": 1, "articulo": "Prueba 22GA Dual Port", "cantidad": 18, "vendedor": "MENDOZA S/V", "facturado": 229923.97, "localidad": "CIUDAD", "n_partida": "5329057", "proveedor": "BERTONI DIKSON ARGENTINA S R L", "provincia": "SAN JUAN", "cod_articu": "BD00047", "cod_client": "SJ0011", "cod_vended": "01", "margen_pct": null, "markup_pct": null, "nro_pedido": null, "comprobante": "FAC A0000999907853-1", "costo_total": null, "margen_pesos": null, "metodo_costo": null, "cod_proveedor": "115", "costo_unitario": null, "n_orden_compra": null, "precio_unitario": 12773.553719, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": "El costo es menor al 5% del precio de venta: no es un costo, es un error de carga"}, {"fecha": "2026-10-02", "cliente": "SANATORIO DE PRUEBA S.R.L.", "renglon": 3, "articulo": "Equipo Pruebg.s/ag TK14", "cantidad": 874, "vendedor": "MENDOZA S/V", "facturado": 391520.36, "localidad": "CIUDAD", "n_partida": "2209TK01", "proveedor": "LABORATORIO GAVATEST S.A.", "provincia": "SAN JUAN", "cod_articu": "PRBB0078", "cod_client": "SJ0011", "cod_vended": "01", "margen_pct": 51.18, "markup_pct": 104.85, "nro_pedido": 14709, "comprobante": "FAC A0000999907823-1", "costo_total": 191129.16, "margen_pesos": 200391.2, "metodo_costo": "orden de compra del pedido", "cod_proveedor": "00151", "costo_unitario": 218.6832, "n_orden_compra": "0000000005367", "precio_unitario": 447.963801, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 2, "articulo": "Apositpr 33120 Hidroc. 20x20", "cantidad": 15, "vendedor": "MENDOZA S/V", "facturado": 336725.55, "localidad": "SAN JUAN", "n_partida": "10692011", "proveedor": "COLOTESTA DE ARGENTINA S A", "provincia": "SAN JUAN", "cod_articu": "PRBA0209", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": 33.33, "markup_pct": 50, "nro_pedido": null, "comprobante": "FAC A0000999907921-2", "costo_total": 224483.73, "margen_pesos": 112241.82, "metodo_costo": "lote", "cod_proveedor": "111", "costo_unitario": 14965.582, "n_orden_compra": null, "precio_unitario": 22448.37, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 1, "articulo": "Biatain 3710 alginato10x10", "cantidad": 30, "vendedor": "MENDOZA S/V", "facturado": 230919.6, "localidad": "SAN JUAN", "n_partida": "W00080033", "proveedor": "COLOTESTA DE ARGENTINA S A", "provincia": "SAN JUAN", "cod_articu": "PRBA0232", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": 33.33, "markup_pct": 50, "nro_pedido": null, "comprobante": "FAC A0000999907921-2", "costo_total": 153946.32, "margen_pesos": 76973.28, "metodo_costo": "lote", "cod_proveedor": "111", "costo_unitario": 5131.544, "n_orden_compra": null, "precio_unitario": 7697.32, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 3, "articulo": "CA31 Sond nasog. L105cm-D2.3m", "cantidad": 10, "vendedor": "MENDOZA S/V", "facturado": 14057, "localidad": "SAN JUAN", "n_partida": "25/121570", "proveedor": "LABORATORIO GAVATEST S.A.", "provincia": "SAN JUAN", "cod_articu": "PRBB0047", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": null, "markup_pct": null, "nro_pedido": null, "comprobante": "FAC A0000999907921-2", "costo_total": null, "margen_pesos": null, "metodo_costo": null, "cod_proveedor": "00151", "costo_unitario": null, "n_orden_compra": null, "precio_unitario": 1405.7, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": "Se compra por caja y falta el factor de envase: el costo saldria multiplicado"}, {"fecha": "2026-10-13", "cliente": "SANATORIO DE PRUEBA S.R.L.", "renglon": 1, "articulo": "Prueba 22GA Dual Port", "cantidad": 18, "vendedor": "MENDOZA S/V", "facturado": 229923.97, "localidad": "CIUDAD", "n_partida": "5329057", "proveedor": "BERTONI DIKSON ARGENTINA S R L", "provincia": "SAN JUAN", "cod_articu": "BD00047", "cod_client": "SJ0011", "cod_vended": "01", "margen_pct": null, "markup_pct": null, "nro_pedido": null, "comprobante": "FAC A0000999907853-2", "costo_total": null, "margen_pesos": null, "metodo_costo": null, "cod_proveedor": "115", "costo_unitario": null, "n_orden_compra": null, "precio_unitario": 12773.553719, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": "El costo es menor al 5% del precio de venta: no es un costo, es un error de carga"}, {"fecha": "2026-10-02", "cliente": "SANATORIO DE PRUEBA S.R.L.", "renglon": 3, "articulo": "Equipo Pruebg.s/ag TK14", "cantidad": 874, "vendedor": "MENDOZA S/V", "facturado": 391520.36, "localidad": "CIUDAD", "n_partida": "2209TK01", "proveedor": "LABORATORIO GAVATEST S.A.", "provincia": "SAN JUAN", "cod_articu": "PRBB0078", "cod_client": "SJ0011", "cod_vended": "01", "margen_pct": 51.18, "markup_pct": 104.85, "nro_pedido": 14709, "comprobante": "FAC A0000999907823-2", "costo_total": 191129.16, "margen_pesos": 200391.2, "metodo_costo": "orden de compra del pedido", "cod_proveedor": "00151", "costo_unitario": 218.6832, "n_orden_compra": "0000000005367", "precio_unitario": 447.963801, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 2, "articulo": "Apositpr 33120 Hidroc. 20x20", "cantidad": 15, "vendedor": "MENDOZA S/V", "facturado": 336725.55, "localidad": "SAN JUAN", "n_partida": "10692011", "proveedor": "COLOTESTA DE ARGENTINA S A", "provincia": "SAN JUAN", "cod_articu": "PRBA0209", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": 33.33, "markup_pct": 50, "nro_pedido": null, "comprobante": "FAC A0000999907921-3", "costo_total": 224483.73, "margen_pesos": 112241.82, "metodo_costo": "lote", "cod_proveedor": "111", "costo_unitario": 14965.582, "n_orden_compra": null, "precio_unitario": 22448.37, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 1, "articulo": "Biatain 3710 alginato10x10", "cantidad": 30, "vendedor": "MENDOZA S/V", "facturado": 230919.6, "localidad": "SAN JUAN", "n_partida": "W00080033", "proveedor": "COLOTESTA DE ARGENTINA S A", "provincia": "SAN JUAN", "cod_articu": "PRBA0232", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": 33.33, "markup_pct": 50, "nro_pedido": null, "comprobante": "FAC A0000999907921-3", "costo_total": 153946.32, "margen_pesos": 76973.28, "metodo_costo": "lote", "cod_proveedor": "111", "costo_unitario": 5131.544, "n_orden_compra": null, "precio_unitario": 7697.32, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 3, "articulo": "CA31 Sond nasog. L105cm-D2.3m", "cantidad": 10, "vendedor": "MENDOZA S/V", "facturado": 14057, "localidad": "SAN JUAN", "n_partida": "25/121570", "proveedor": "LABORATORIO GAVATEST S.A.", "provincia": "SAN JUAN", "cod_articu": "PRBB0047", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": null, "markup_pct": null, "nro_pedido": null, "comprobante": "FAC A0000999907921-3", "costo_total": null, "margen_pesos": null, "metodo_costo": null, "cod_proveedor": "00151", "costo_unitario": null, "n_orden_compra": null, "precio_unitario": 1405.7, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": "Se compra por caja y falta el factor de envase: el costo saldria multiplicado"}, {"fecha": "2026-10-13", "cliente": "SANATORIO DE PRUEBA S.R.L.", "renglon": 1, "articulo": "Prueba 22GA Dual Port", "cantidad": 18, "vendedor": "MENDOZA S/V", "facturado": 229923.97, "localidad": "CIUDAD", "n_partida": "5329057", "proveedor": "BERTONI DIKSON ARGENTINA S R L", "provincia": "SAN JUAN", "cod_articu": "BD00047", "cod_client": "SJ0011", "cod_vended": "01", "margen_pct": null, "markup_pct": null, "nro_pedido": null, "comprobante": "FAC A0000999907853-3", "costo_total": null, "margen_pesos": null, "metodo_costo": null, "cod_proveedor": "115", "costo_unitario": null, "n_orden_compra": null, "precio_unitario": 12773.553719, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": "El costo es menor al 5% del precio de venta: no es un costo, es un error de carga"}, {"fecha": "2026-10-02", "cliente": "SANATORIO DE PRUEBA S.R.L.", "renglon": 3, "articulo": "Equipo Pruebg.s/ag TK14", "cantidad": 874, "vendedor": "MENDOZA S/V", "facturado": 391520.36, "localidad": "CIUDAD", "n_partida": "2209TK01", "proveedor": "LABORATORIO GAVATEST S.A.", "provincia": "SAN JUAN", "cod_articu": "PRBB0078", "cod_client": "SJ0011", "cod_vended": "01", "margen_pct": 51.18, "markup_pct": 104.85, "nro_pedido": 14709, "comprobante": "FAC A0000999907823-3", "costo_total": 191129.16, "margen_pesos": 200391.2, "metodo_costo": "orden de compra del pedido", "cod_proveedor": "00151", "costo_unitario": 218.6832, "n_orden_compra": "0000000005367", "precio_unitario": 447.963801, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 2, "articulo": "Apositpr 33120 Hidroc. 20x20", "cantidad": 15, "vendedor": "MENDOZA S/V", "facturado": 336725.55, "localidad": "SAN JUAN", "n_partida": "10692011", "proveedor": "COLOTESTA DE ARGENTINA S A", "provincia": "SAN JUAN", "cod_articu": "PRBA0209", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": 33.33, "markup_pct": 50, "nro_pedido": null, "comprobante": "FAC A0000999907921-4", "costo_total": 224483.73, "margen_pesos": 112241.82, "metodo_costo": "lote", "cod_proveedor": "111", "costo_unitario": 14965.582, "n_orden_compra": null, "precio_unitario": 22448.37, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 1, "articulo": "Biatain 3710 alginato10x10", "cantidad": 30, "vendedor": "MENDOZA S/V", "facturado": 230919.6, "localidad": "SAN JUAN", "n_partida": "W00080033", "proveedor": "COLOTESTA DE ARGENTINA S A", "provincia": "SAN JUAN", "cod_articu": "PRBA0232", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": 33.33, "markup_pct": 50, "nro_pedido": null, "comprobante": "FAC A0000999907921-4", "costo_total": 153946.32, "margen_pesos": 76973.28, "metodo_costo": "lote", "cod_proveedor": "111", "costo_unitario": 5131.544, "n_orden_compra": null, "precio_unitario": 7697.32, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 3, "articulo": "CA31 Sond nasog. L105cm-D2.3m", "cantidad": 10, "vendedor": "MENDOZA S/V", "facturado": 14057, "localidad": "SAN JUAN", "n_partida": "25/121570", "proveedor": "LABORATORIO GAVATEST S.A.", "provincia": "SAN JUAN", "cod_articu": "PRBB0047", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": null, "markup_pct": null, "nro_pedido": null, "comprobante": "FAC A0000999907921-4", "costo_total": null, "margen_pesos": null, "metodo_costo": null, "cod_proveedor": "00151", "costo_unitario": null, "n_orden_compra": null, "precio_unitario": 1405.7, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": "Se compra por caja y falta el factor de envase: el costo saldria multiplicado"}, {"fecha": "2026-10-13", "cliente": "SANATORIO DE PRUEBA S.R.L.", "renglon": 1, "articulo": "Prueba 22GA Dual Port", "cantidad": 18, "vendedor": "MENDOZA S/V", "facturado": 229923.97, "localidad": "CIUDAD", "n_partida": "5329057", "proveedor": "BERTONI DIKSON ARGENTINA S R L", "provincia": "SAN JUAN", "cod_articu": "BD00047", "cod_client": "SJ0011", "cod_vended": "01", "margen_pct": null, "markup_pct": null, "nro_pedido": null, "comprobante": "FAC A0000999907853-4", "costo_total": null, "margen_pesos": null, "metodo_costo": null, "cod_proveedor": "115", "costo_unitario": null, "n_orden_compra": null, "precio_unitario": 12773.553719, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": "El costo es menor al 5% del precio de venta: no es un costo, es un error de carga"}, {"fecha": "2026-10-02", "cliente": "SANATORIO DE PRUEBA S.R.L.", "renglon": 3, "articulo": "Equipo Pruebg.s/ag TK14", "cantidad": 874, "vendedor": "MENDOZA S/V", "facturado": 391520.36, "localidad": "CIUDAD", "n_partida": "2209TK01", "proveedor": "LABORATORIO GAVATEST S.A.", "provincia": "SAN JUAN", "cod_articu": "PRBB0078", "cod_client": "SJ0011", "cod_vended": "01", "margen_pct": 51.18, "markup_pct": 104.85, "nro_pedido": 14709, "comprobante": "FAC A0000999907823-4", "costo_total": 191129.16, "margen_pesos": 200391.2, "metodo_costo": "orden de compra del pedido", "cod_proveedor": "00151", "costo_unitario": 218.6832, "n_orden_compra": "0000000005367", "precio_unitario": 447.963801, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 2, "articulo": "Apositpr 33120 Hidroc. 20x20", "cantidad": 15, "vendedor": "MENDOZA S/V", "facturado": 336725.55, "localidad": "SAN JUAN", "n_partida": "10692011", "proveedor": "COLOTESTA DE ARGENTINA S A", "provincia": "SAN JUAN", "cod_articu": "PRBA0209", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": 33.33, "markup_pct": 50, "nro_pedido": null, "comprobante": "FAC A0000999907921-5", "costo_total": 224483.73, "margen_pesos": 112241.82, "metodo_costo": "lote", "cod_proveedor": "111", "costo_unitario": 14965.582, "n_orden_compra": null, "precio_unitario": 22448.37, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 1, "articulo": "Biatain 3710 alginato10x10", "cantidad": 30, "vendedor": "MENDOZA S/V", "facturado": 230919.6, "localidad": "SAN JUAN", "n_partida": "W00080033", "proveedor": "COLOTESTA DE ARGENTINA S A", "provincia": "SAN JUAN", "cod_articu": "PRBA0232", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": 33.33, "markup_pct": 50, "nro_pedido": null, "comprobante": "FAC A0000999907921-5", "costo_total": 153946.32, "margen_pesos": 76973.28, "metodo_costo": "lote", "cod_proveedor": "111", "costo_unitario": 5131.544, "n_orden_compra": null, "precio_unitario": 7697.32, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 3, "articulo": "CA31 Sond nasog. L105cm-D2.3m", "cantidad": 10, "vendedor": "MENDOZA S/V", "facturado": 14057, "localidad": "SAN JUAN", "n_partida": "25/121570", "proveedor": "LABORATORIO GAVATEST S.A.", "provincia": "SAN JUAN", "cod_articu": "PRBB0047", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": null, "markup_pct": null, "nro_pedido": null, "comprobante": "FAC A0000999907921-5", "costo_total": null, "margen_pesos": null, "metodo_costo": null, "cod_proveedor": "00151", "costo_unitario": null, "n_orden_compra": null, "precio_unitario": 1405.7, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": "Se compra por caja y falta el factor de envase: el costo saldria multiplicado"}, {"fecha": "2026-10-13", "cliente": "SANATORIO DE PRUEBA S.R.L.", "renglon": 1, "articulo": "Prueba 22GA Dual Port", "cantidad": 18, "vendedor": "MENDOZA S/V", "facturado": 229923.97, "localidad": "CIUDAD", "n_partida": "5329057", "proveedor": "BERTONI DIKSON ARGENTINA S R L", "provincia": "SAN JUAN", "cod_articu": "BD00047", "cod_client": "SJ0011", "cod_vended": "01", "margen_pct": null, "markup_pct": null, "nro_pedido": null, "comprobante": "FAC A0000999907853-5", "costo_total": null, "margen_pesos": null, "metodo_costo": null, "cod_proveedor": "115", "costo_unitario": null, "n_orden_compra": null, "precio_unitario": 12773.553719, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": "El costo es menor al 5% del precio de venta: no es un costo, es un error de carga"}, {"fecha": "2026-10-02", "cliente": "SANATORIO DE PRUEBA S.R.L.", "renglon": 3, "articulo": "Equipo Pruebg.s/ag TK14", "cantidad": 874, "vendedor": "MENDOZA S/V", "facturado": 391520.36, "localidad": "CIUDAD", "n_partida": "2209TK01", "proveedor": "LABORATORIO GAVATEST S.A.", "provincia": "SAN JUAN", "cod_articu": "PRBB0078", "cod_client": "SJ0011", "cod_vended": "01", "margen_pct": 51.18, "markup_pct": 104.85, "nro_pedido": 14709, "comprobante": "FAC A0000999907823-5", "costo_total": 191129.16, "margen_pesos": 200391.2, "metodo_costo": "orden de compra del pedido", "cod_proveedor": "00151", "costo_unitario": 218.6832, "n_orden_compra": "0000000005367", "precio_unitario": 447.963801, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 2, "articulo": "Apositpr 33120 Hidroc. 20x20", "cantidad": 15, "vendedor": "MENDOZA S/V", "facturado": 336725.55, "localidad": "SAN JUAN", "n_partida": "10692011", "proveedor": "COLOTESTA DE ARGENTINA S A", "provincia": "SAN JUAN", "cod_articu": "PRBA0209", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": 33.33, "markup_pct": 50, "nro_pedido": null, "comprobante": "FAC A0000999907921-6", "costo_total": 224483.73, "margen_pesos": 112241.82, "metodo_costo": "lote", "cod_proveedor": "111", "costo_unitario": 14965.582, "n_orden_compra": null, "precio_unitario": 22448.37, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 1, "articulo": "Biatain 3710 alginato10x10", "cantidad": 30, "vendedor": "MENDOZA S/V", "facturado": 230919.6, "localidad": "SAN JUAN", "n_partida": "W00080033", "proveedor": "COLOTESTA DE ARGENTINA S A", "provincia": "SAN JUAN", "cod_articu": "PRBA0232", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": 33.33, "markup_pct": 50, "nro_pedido": null, "comprobante": "FAC A0000999907921-6", "costo_total": 153946.32, "margen_pesos": 76973.28, "metodo_costo": "lote", "cod_proveedor": "111", "costo_unitario": 5131.544, "n_orden_compra": null, "precio_unitario": 7697.32, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 3, "articulo": "CA31 Sond nasog. L105cm-D2.3m", "cantidad": 10, "vendedor": "MENDOZA S/V", "facturado": 14057, "localidad": "SAN JUAN", "n_partida": "25/121570", "proveedor": "LABORATORIO GAVATEST S.A.", "provincia": "SAN JUAN", "cod_articu": "PRBB0047", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": null, "markup_pct": null, "nro_pedido": null, "comprobante": "FAC A0000999907921-6", "costo_total": null, "margen_pesos": null, "metodo_costo": null, "cod_proveedor": "00151", "costo_unitario": null, "n_orden_compra": null, "precio_unitario": 1405.7, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": "Se compra por caja y falta el factor de envase: el costo saldria multiplicado"}, {"fecha": "2026-10-13", "cliente": "SANATORIO DE PRUEBA S.R.L.", "renglon": 1, "articulo": "Prueba 22GA Dual Port", "cantidad": 18, "vendedor": "MENDOZA S/V", "facturado": 229923.97, "localidad": "CIUDAD", "n_partida": "5329057", "proveedor": "BERTONI DIKSON ARGENTINA S R L", "provincia": "SAN JUAN", "cod_articu": "BD00047", "cod_client": "SJ0011", "cod_vended": "01", "margen_pct": null, "markup_pct": null, "nro_pedido": null, "comprobante": "FAC A0000999907853-6", "costo_total": null, "margen_pesos": null, "metodo_costo": null, "cod_proveedor": "115", "costo_unitario": null, "n_orden_compra": null, "precio_unitario": 12773.553719, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": "El costo es menor al 5% del precio de venta: no es un costo, es un error de carga"}, {"fecha": "2026-10-02", "cliente": "SANATORIO DE PRUEBA S.R.L.", "renglon": 3, "articulo": "Equipo Pruebg.s/ag TK14", "cantidad": 874, "vendedor": "MENDOZA S/V", "facturado": 391520.36, "localidad": "CIUDAD", "n_partida": "2209TK01", "proveedor": "LABORATORIO GAVATEST S.A.", "provincia": "SAN JUAN", "cod_articu": "PRBB0078", "cod_client": "SJ0011", "cod_vended": "01", "margen_pct": 51.18, "markup_pct": 104.85, "nro_pedido": 14709, "comprobante": "FAC A0000999907823-6", "costo_total": 191129.16, "margen_pesos": 200391.2, "metodo_costo": "orden de compra del pedido", "cod_proveedor": "00151", "costo_unitario": 218.6832, "n_orden_compra": "0000000005367", "precio_unitario": 447.963801, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 2, "articulo": "Apositpr 33120 Hidroc. 20x20", "cantidad": 15, "vendedor": "MENDOZA S/V", "facturado": 336725.55, "localidad": "SAN JUAN", "n_partida": "10692011", "proveedor": "COLOTESTA DE ARGENTINA S A", "provincia": "SAN JUAN", "cod_articu": "PRBA0209", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": 33.33, "markup_pct": 50, "nro_pedido": null, "comprobante": "FAC A0000999907921-7", "costo_total": 224483.73, "margen_pesos": 112241.82, "metodo_costo": "lote", "cod_proveedor": "111", "costo_unitario": 14965.582, "n_orden_compra": null, "precio_unitario": 22448.37, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 1, "articulo": "Biatain 3710 alginato10x10", "cantidad": 30, "vendedor": "MENDOZA S/V", "facturado": 230919.6, "localidad": "SAN JUAN", "n_partida": "W00080033", "proveedor": "COLOTESTA DE ARGENTINA S A", "provincia": "SAN JUAN", "cod_articu": "PRBA0232", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": 33.33, "markup_pct": 50, "nro_pedido": null, "comprobante": "FAC A0000999907921-7", "costo_total": 153946.32, "margen_pesos": 76973.28, "metodo_costo": "lote", "cod_proveedor": "111", "costo_unitario": 5131.544, "n_orden_compra": null, "precio_unitario": 7697.32, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 3, "articulo": "CA31 Sond nasog. L105cm-D2.3m", "cantidad": 10, "vendedor": "MENDOZA S/V", "facturado": 14057, "localidad": "SAN JUAN", "n_partida": "25/121570", "proveedor": "LABORATORIO GAVATEST S.A.", "provincia": "SAN JUAN", "cod_articu": "PRBB0047", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": null, "markup_pct": null, "nro_pedido": null, "comprobante": "FAC A0000999907921-7", "costo_total": null, "margen_pesos": null, "metodo_costo": null, "cod_proveedor": "00151", "costo_unitario": null, "n_orden_compra": null, "precio_unitario": 1405.7, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": "Se compra por caja y falta el factor de envase: el costo saldria multiplicado"}, {"fecha": "2026-10-13", "cliente": "SANATORIO DE PRUEBA S.R.L.", "renglon": 1, "articulo": "Prueba 22GA Dual Port", "cantidad": 18, "vendedor": "MENDOZA S/V", "facturado": 229923.97, "localidad": "CIUDAD", "n_partida": "5329057", "proveedor": "BERTONI DIKSON ARGENTINA S R L", "provincia": "SAN JUAN", "cod_articu": "BD00047", "cod_client": "SJ0011", "cod_vended": "01", "margen_pct": null, "markup_pct": null, "nro_pedido": null, "comprobante": "FAC A0000999907853-7", "costo_total": null, "margen_pesos": null, "metodo_costo": null, "cod_proveedor": "115", "costo_unitario": null, "n_orden_compra": null, "precio_unitario": 12773.553719, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": "El costo es menor al 5% del precio de venta: no es un costo, es un error de carga"}, {"fecha": "2026-10-02", "cliente": "SANATORIO DE PRUEBA S.R.L.", "renglon": 3, "articulo": "Equipo Pruebg.s/ag TK14", "cantidad": 874, "vendedor": "MENDOZA S/V", "facturado": 391520.36, "localidad": "CIUDAD", "n_partida": "2209TK01", "proveedor": "LABORATORIO GAVATEST S.A.", "provincia": "SAN JUAN", "cod_articu": "PRBB0078", "cod_client": "SJ0011", "cod_vended": "01", "margen_pct": 51.18, "markup_pct": 104.85, "nro_pedido": 14709, "comprobante": "FAC A0000999907823-7", "costo_total": 191129.16, "margen_pesos": 200391.2, "metodo_costo": "orden de compra del pedido", "cod_proveedor": "00151", "costo_unitario": 218.6832, "n_orden_compra": "0000000005367", "precio_unitario": 447.963801, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 2, "articulo": "Apositpr 33120 Hidroc. 20x20", "cantidad": 15, "vendedor": "MENDOZA S/V", "facturado": 336725.55, "localidad": "SAN JUAN", "n_partida": "10692011", "proveedor": "COLOTESTA DE ARGENTINA S A", "provincia": "SAN JUAN", "cod_articu": "PRBA0209", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": 33.33, "markup_pct": 50, "nro_pedido": null, "comprobante": "FAC A0000999907921-8", "costo_total": 224483.73, "margen_pesos": 112241.82, "metodo_costo": "lote", "cod_proveedor": "111", "costo_unitario": 14965.582, "n_orden_compra": null, "precio_unitario": 22448.37, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 1, "articulo": "Biatain 3710 alginato10x10", "cantidad": 30, "vendedor": "MENDOZA S/V", "facturado": 230919.6, "localidad": "SAN JUAN", "n_partida": "W00080033", "proveedor": "COLOTESTA DE ARGENTINA S A", "provincia": "SAN JUAN", "cod_articu": "PRBA0232", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": 33.33, "markup_pct": 50, "nro_pedido": null, "comprobante": "FAC A0000999907921-8", "costo_total": 153946.32, "margen_pesos": 76973.28, "metodo_costo": "lote", "cod_proveedor": "111", "costo_unitario": 5131.544, "n_orden_compra": null, "precio_unitario": 7697.32, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 3, "articulo": "CA31 Sond nasog. L105cm-D2.3m", "cantidad": 10, "vendedor": "MENDOZA S/V", "facturado": 14057, "localidad": "SAN JUAN", "n_partida": "25/121570", "proveedor": "LABORATORIO GAVATEST S.A.", "provincia": "SAN JUAN", "cod_articu": "PRBB0047", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": null, "markup_pct": null, "nro_pedido": null, "comprobante": "FAC A0000999907921-8", "costo_total": null, "margen_pesos": null, "metodo_costo": null, "cod_proveedor": "00151", "costo_unitario": null, "n_orden_compra": null, "precio_unitario": 1405.7, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": "Se compra por caja y falta el factor de envase: el costo saldria multiplicado"}, {"fecha": "2026-10-13", "cliente": "SANATORIO DE PRUEBA S.R.L.", "renglon": 1, "articulo": "Prueba 22GA Dual Port", "cantidad": 18, "vendedor": "MENDOZA S/V", "facturado": 229923.97, "localidad": "CIUDAD", "n_partida": "5329057", "proveedor": "BERTONI DIKSON ARGENTINA S R L", "provincia": "SAN JUAN", "cod_articu": "BD00047", "cod_client": "SJ0011", "cod_vended": "01", "margen_pct": null, "markup_pct": null, "nro_pedido": null, "comprobante": "FAC A0000999907853-8", "costo_total": null, "margen_pesos": null, "metodo_costo": null, "cod_proveedor": "115", "costo_unitario": null, "n_orden_compra": null, "precio_unitario": 12773.553719, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": "El costo es menor al 5% del precio de venta: no es un costo, es un error de carga"}, {"fecha": "2026-10-02", "cliente": "SANATORIO DE PRUEBA S.R.L.", "renglon": 3, "articulo": "Equipo Pruebg.s/ag TK14", "cantidad": 874, "vendedor": "MENDOZA S/V", "facturado": 391520.36, "localidad": "CIUDAD", "n_partida": "2209TK01", "proveedor": "LABORATORIO GAVATEST S.A.", "provincia": "SAN JUAN", "cod_articu": "PRBB0078", "cod_client": "SJ0011", "cod_vended": "01", "margen_pct": 51.18, "markup_pct": 104.85, "nro_pedido": 14709, "comprobante": "FAC A0000999907823-8", "costo_total": 191129.16, "margen_pesos": 200391.2, "metodo_costo": "orden de compra del pedido", "cod_proveedor": "00151", "costo_unitario": 218.6832, "n_orden_compra": "0000000005367", "precio_unitario": 447.963801, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 2, "articulo": "Apositpr 33120 Hidroc. 20x20", "cantidad": 15, "vendedor": "MENDOZA S/V", "facturado": 336725.55, "localidad": "SAN JUAN", "n_partida": "10692011", "proveedor": "COLOTESTA DE ARGENTINA S A", "provincia": "SAN JUAN", "cod_articu": "PRBA0209", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": 33.33, "markup_pct": 50, "nro_pedido": null, "comprobante": "FAC A0000999907921-9", "costo_total": 224483.73, "margen_pesos": 112241.82, "metodo_costo": "lote", "cod_proveedor": "111", "costo_unitario": 14965.582, "n_orden_compra": null, "precio_unitario": 22448.37, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 1, "articulo": "Biatain 3710 alginato10x10", "cantidad": 30, "vendedor": "MENDOZA S/V", "facturado": 230919.6, "localidad": "SAN JUAN", "n_partida": "W00080033", "proveedor": "COLOTESTA DE ARGENTINA S A", "provincia": "SAN JUAN", "cod_articu": "PRBA0232", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": 33.33, "markup_pct": 50, "nro_pedido": null, "comprobante": "FAC A0000999907921-9", "costo_total": 153946.32, "margen_pesos": 76973.28, "metodo_costo": "lote", "cod_proveedor": "111", "costo_unitario": 5131.544, "n_orden_compra": null, "precio_unitario": 7697.32, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}, {"fecha": "2026-10-26", "cliente": "COFARTEST LTDA. (San Juan)", "renglon": 3, "articulo": "CA31 Sond nasog. L105cm-D2.3m", "cantidad": 10, "vendedor": "MENDOZA S/V", "facturado": 14057, "localidad": "SAN JUAN", "n_partida": "25/121570", "proveedor": "LABORATORIO GAVATEST S.A.", "provincia": "SAN JUAN", "cod_articu": "PRBB0047", "cod_client": "SJ0014", "cod_vended": "01", "margen_pct": null, "markup_pct": null, "nro_pedido": null, "comprobante": "FAC A0000999907921-9", "costo_total": null, "margen_pesos": null, "metodo_costo": null, "cod_proveedor": "00151", "costo_unitario": null, "n_orden_compra": null, "precio_unitario": 1405.7, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": "Se compra por caja y falta el factor de envase: el costo saldria multiplicado"}, {"fecha": "2026-10-13", "cliente": "SANATORIO DE PRUEBA S.R.L.", "renglon": 1, "articulo": "Prueba 22GA Dual Port", "cantidad": 18, "vendedor": "MENDOZA S/V", "facturado": 229923.97, "localidad": "CIUDAD", "n_partida": "5329057", "proveedor": "BERTONI DIKSON ARGENTINA S R L", "provincia": "SAN JUAN", "cod_articu": "BD00047", "cod_client": "SJ0011", "cod_vended": "01", "margen_pct": null, "markup_pct": null, "nro_pedido": null, "comprobante": "FAC A0000999907853-9", "costo_total": null, "margen_pesos": null, "metodo_costo": null, "cod_proveedor": "115", "costo_unitario": null, "n_orden_compra": null, "precio_unitario": 12773.553719, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": "El costo es menor al 5% del precio de venta: no es un costo, es un error de carga"}, {"fecha": "2026-10-02", "cliente": "SANATORIO DE PRUEBA S.R.L.", "renglon": 3, "articulo": "Equipo Pruebg.s/ag TK14", "cantidad": 874, "vendedor": "MENDOZA S/V", "facturado": 391520.36, "localidad": "CIUDAD", "n_partida": "2209TK01", "proveedor": "LABORATORIO GAVATEST S.A.", "provincia": "SAN JUAN", "cod_articu": "PRBB0078", "cod_client": "SJ0011", "cod_vended": "01", "margen_pct": 51.18, "markup_pct": 104.85, "nro_pedido": 14709, "comprobante": "FAC A0000999907823-9", "costo_total": 191129.16, "margen_pesos": 200391.2, "metodo_costo": "orden de compra del pedido", "cod_proveedor": "00151", "costo_unitario": 218.6832, "n_orden_compra": "0000000005367", "precio_unitario": 447.963801, "provincia_fiscal": "SAN JUAN", "por_que_sin_costo": null}];

  var PORMES = [{"mes": "08/2026", "anio": 2026, "costo": 4321764.97, "mes_nro": 8, "facturado": 15960270.57, "renglones": 36, "margen_pct": 31.05, "markup_pct": 45.03, "comprobantes": 15, "margen_pesos": 1945940.27, "cobertura_pct": 39.27, "venta_con_costo": 6267705.21, "renglones_con_costo": 29}, {"mes": "09/2026", "anio": 2026, "costo": 3235767.11, "mes_nro": 9, "facturado": 5003108.45, "renglones": 22, "margen_pct": 34.4, "markup_pct": 52.43, "comprobantes": 6, "margen_pesos": 1696572.86, "cobertura_pct": 98.59, "venta_con_costo": 4932339.95, "renglones_con_costo": 20}, {"mes": "10/2026", "anio": 2026, "costo": 1297859.03, "mes_nro": 10, "facturado": 3287320.41, "renglones": 14, "margen_pct": 34.16, "markup_pct": 51.88, "comprobantes": 7, "margen_pesos": 673374.01, "cobertura_pct": 59.96, "venta_con_costo": 1971233.04, "renglones_con_costo": 8}];

  var BITACORA = [{"cuando": "2026-10-28T16:40:00+00:00", "fecha": "28/10/2026", "hora": "13:40", "quien": "claude", "tipo": "accion", "titulo": "Creada la bitacora: ema.bitacora, ema.anotar, api_bitacora y api_bitacora_resumen", "detalle": "Con los modulos Bitacora y Agenda para el rol pruebas. La funcion de anotacion rechaza cualquier cosa que parezca una contrasena o una clave de API.", "objeto": "ema.bitacora"}, {"cuando": "2026-10-28T16:35:00+00:00", "fecha": "28/10/2026", "hora": "13:35", "quien": "usuario", "tipo": "pedido", "titulo": "Agregá la agenda al usuario anibal, poder bajar a PDF, y una bitácora en la base", "detalle": "Textual: no quiero perder mas el hilo de nada, fecha, hora, y lo que hacemos exacto.", "objeto": null}, {"cuando": "2026-10-28T16:32:00+00:00", "fecha": "28/10/2026", "hora": "13:32", "quien": "claude", "tipo": "error", "titulo": "ERROR REAL: cree el usuario con SQL directo y quedo mal armado", "detalle": "Cuatro columnas en NULL que el Auth lee como cadena y le faltaba la fila en auth.identities: los que andan tienen 1, el mio 0.", "objeto": "auth.users · auth.identities"}, {"cuando": "2026-10-28T15:28:00+00:00", "fecha": "28/10/2026", "hora": "12:28", "quien": "claude", "tipo": "error", "titulo": "ERROR REAL: las funciones nuevas publicaban un costo de un cuarto de centavo", "detalle": "id 70098, PRBA0138, 1 unidad a 95.231,40 con costo 0,0025: 100% de margen. Medibles 4.459 a 4.043.", "objeto": "api_ventas_fact_informe"}, {"cuando": "2026-10-28T15:32:00+00:00", "fecha": "28/10/2026", "hora": "12:32", "quien": "claude", "tipo": "entrega", "titulo": "Pantalla de Ventas con el diseno del informe del usuario, subida", "detalle": "11 filtros, 7 grillas con Excel y PDF, 30 filas en pantalla y 50 en el archivo bajado.", "objeto": "commit 1d2deb2"}, {"cuando": "2026-10-28T13:38:00+00:00", "fecha": "28/10/2026", "hora": "10:38", "quien": "usuario", "tipo": "pedido", "titulo": "Ya mandé los HTML: ¿qué es ahora?", "detalle": null, "objeto": null}, {"cuando": "2026-10-28T14:25:00+00:00", "fecha": "28/10/2026", "hora": "11:25", "quien": "claude", "tipo": "medicion", "titulo": "Barrido de la clase entera, no del defecto del dia", "detalle": "52 funciones con limite y 17 vistas con la llave del renglon: 15 limpias, 2 con defecto.", "objeto": null}, {"cuando": "2026-10-28T14:40:00+00:00", "fecha": "28/10/2026", "hora": "11:40", "quien": "claude", "tipo": "decision", "titulo": "Las reglas escritas no frenan nada: las cinco clases pasan a ser una consulta", "detalle": "control_defectos_conocidos() devuelve una fila por objeto que falla.", "objeto": "control_defectos_conocidos"}];

  var BITRES = {"anotaciones": 42, "dias": 1, "primera": "28/10/2026 10:38", "ultima": "28/10/2026 13:40", "por_tipo": [{"tipo": "pedido", "cuantas": 17}, {"tipo": "accion", "cuantas": 9}, {"tipo": "error", "cuantas": 6}, {"tipo": "medicion", "cuantas": 5}, {"tipo": "decision", "cuantas": 2}, {"tipo": "entrega", "cuantas": 2}, {"tipo": "respuesta", "cuantas": 1}], "por_dia": [{"dia": "28/10", "cuantas": 42}]};

  /* EL TABLERO Y MARGEN DE VENTAS. Agregado el 10/11/2026.
     HASTA HOY EL JUGUETE NO TENIA ESTA FUNCION, asi que las dos pantallas que
     la leen -tablero.html e index.html- pintaban su cartel de error y el
     control las daba por buenas: nunca se probaron CON DATOS. El 10/11 las dos
     estuvieron caidas en produccion por un timeout y ninguna puerta lo vio.
     Respuesta traida de la base ese dia, 2026-01-01 a 2026-12-31, las cuatro
     calidades firmes. Si se agrega un campo al resumen, se agrega aca o el
     control no puede ver que la pantalla lo pinta como undefined. */
  var TABLERO = {"desde":"2026-01-01","hasta":"2026-12-31","metodo":"Costo de la ORDEN DE COMPRA que Compras asocia al pedido de venta (numero de pedido en observaciones del renglon de la OC); donde no hay OC, costo por identificacion de lote o PEPS con restriccion de fecha. Nunca una compra posterior a la venta. Costo >= 4x el precio, o menor al 5% del precio, se aparta y no se suma. La factura se liga a su renglon de pedido por gva107: 91,6% de los renglones, con el articulo coincidiendo en 28.909 de 28.909.","actualizado":{"ok":true,"horas":9,"cuando":"10/11/2026 05:53","segundos":32.2},"resumen":{"costo":2816585940,"medidos":4257,"perdida":16341928,"articulos":46,"facturado":4359520935,"margen_pct":35.4,"denominador":"El margen se mide sobre lo que DISSAN compra y stockea. La consignacion (sta11.stock=false, en la vista es_producto=false: el proveedor deja el material y DISSAN no lo compra) no tiene costo de compra y queda afuera.","bajo_costo_n":130,"con_prueba_n":4219,"cuarentena_n":243,"margen_bruto":1542934996,"cobertura_pct":98.1,"cuarentena_caja":228,"cuarentena_cero":14,"facturado_total":4441857795,"consignacion_pct":32.4,"cuarentena_monto":190176,"renglones_totales":4500,"consignacion_monto":2285716252,"cuarentena_absurdo":1,"facturado_universo":7051595064,"margen_sobre_costo":54.8,"perdida_con_prueba":16283965,"renglones_universo":5358,"consignacion_renglones":576,"stock_propio_sin_costo":41389664,"cobertura_sobre_todo_pct":61.8},"calidad":[{"venta":2374948969,"calidad":"A. lote exacto","apartados":211,"pct_venta":53.5,"renglones":2178,"margen_pct":37.9},{"venta":2055443896,"calidad":"A. orden de compra del pedido","apartados":24,"pct_venta":46.3,"renglones":2276,"margen_pct":32.4},{"venta":6477503,"calidad":"A. peps","apartados":6,"pct_venta":0.1,"renglones":22,"margen_pct":57.7},{"venta":4987428,"calidad":"A. ultimo costo reciente","apartados":2,"pct_venta":0.1,"renglones":24,"margen_pct":35.6}],"por_cliente":[{"pct":35.9,"ventas":8,"cliente":"HOSPITAL AUSTRAL","perdida":5867399},{"pct":16.3,"ventas":12,"cliente":"HOSPITAL TEODORO DE PRUEBA","perdida":2658361},{"pct":9.3,"ventas":16,"cliente":"O.T.S.P.","perdida":1525752},{"pct":9.1,"ventas":20,"cliente":"OSPR  Org.de Serv.Prb.Empr.","perdida":1481315}],"por_mes":[{"n":457,"mes":"2026-01","vacio":false,"margen":28.8,"perdida":5276262},{"n":264,"mes":"2026-02","vacio":false,"margen":35.4,"perdida":1241046},{"n":439,"mes":"2026-03","vacio":false,"margen":33.8,"perdida":1417554},{"n":405,"mes":"2026-04","vacio":false,"margen":38.6,"perdida":161611},{"n":360,"mes":"2026-05","vacio":false,"margen":34.1,"perdida":268971},{"n":482,"mes":"2026-06","vacio":false,"margen":35.1,"perdida":1101722},{"n":400,"mes":"2026-07","vacio":false,"margen":34.9,"perdida":1057345},{"n":419,"mes":"2026-08","vacio":false,"margen":35.7,"perdida":1406680},{"n":347,"mes":"2026-09","vacio":false,"margen":33.8,"perdida":1399951},{"n":509,"mes":"2026-10","vacio":false,"margen":37.8,"perdida":1977173},{"n":175,"mes":"2026-11","vacio":false,"margen":32,"perdida":1033613}],"peores":[{"costo":474804,"fecha":"06/01/26","metodo":"orden_compra_pedido","perdio":2001017,"prueba":true,"vendio":363636,"cliente":"HOSPITAL AUSTRAL","detalle":"Harmonic ACE 36mm  HAR36","partida":"A98K28","articulo":"PRBCE0021","cantidad":18,"costo_viejo":0},{"costo":474804,"fecha":"06/01/26","metodo":"orden_compra_pedido","perdio":1445179,"prueba":true,"vendio":363636,"cliente":"HOSPITAL AUSTRAL","detalle":"Harmonic ACE 36mm  HAR36","partida":"A98A2M","articulo":"PRBCE0021","cantidad":13,"costo_viejo":0},{"costo":10896,"fecha":"05/06/26","metodo":"orden_compra_pedido","perdio":939227,"prueba":true,"vendio":3939,"cliente":"O.T.S.P.","detalle":"Bolsapr 11045 2p/cv Light 70","partida":"10776297","articulo":"PRBA0063","cantidad":135,"costo_viejo":8191}],"mejores":[{"gano":70173575,"costo":2598980,"fecha":"07/10/26","margen":47.37,"metodo":"lote_exacto","vendio":4938099,"cliente":"DROGUERIA AUSTRAL","detalle":"Picc intracran.1104B","articulo":"PRBFEE0001","cantidad":30},{"gano":35590103,"costo":7939,"fecha":"07/10/26","margen":35.91,"metodo":"lote_exacto","vendio":12388,"cliente":"DROGUERIA AUSTRAL","detalle":"Prueba 20GA Dual Port","articulo":"BD00048","cantidad":8000},{"gano":35125358,"costo":7997,"fecha":"07/10/26","margen":35.44,"metodo":"lote_exacto","vendio":12388,"cliente":"DROGUERIA AUSTRAL","detalle":"Prueba 24GA Dual Port","articulo":"BD00046","cantidad":8000}],"cuarentena":[{"costo":2216,"fecha":"07/04/26","veces":1,"metodo":"lote_exacto","motivo":"comprado por caja, falta la equivalencia caja-unidad en Tango","vendio":1570,"cliente":"SANATORIO DE PRUEBA S.R.L.","detalle":"CA67 Can. aspirac L2m-D9.5mm","partida":"23/117461","articulo":"PRBB0050","dice_perder":155090},{"costo":2216,"fecha":"13/02/26","veces":1,"metodo":"lote_exacto","motivo":"comprado por caja, falta la equivalencia caja-unidad en Tango","vendio":1727,"cliente":"MUTUAL CLINICA SANTA PRUEBA","detalle":"CA67 Can. aspirac L2m-D9.5mm","partida":"23/117461","articulo":"PRBB0050","dice_perder":24459},{"costo":650,"fecha":"05/05/26","veces":5,"metodo":"lote_exacto","motivo":"costo 5 veces el precio","vendio":119,"cliente":"FINATEST S.A.","detalle":"Suction Mini (125ml)","partida":"200125","articulo":"PCB002","dice_perder":10627}],"listas":{"zonas":["MENDOZA","SAN JUAN","SAN LUIS"],"clientes":[" FARMACIA QUEBRADA SCS","ALERCE SALUD S.R.L.( Biomed )","APELLIDO NOMBRE DE PRUEBA UNO","AMTST","AMPLIAR SALUD SOCIEDAD ANONIMA"],"articulos":["3M00016 — Tegaderm 1629 20x30cm","3M00017 — Tegaderm 1624 6x7cm","3M00018 — Tegaderm 1626 10x12cm","3M00019 — Tegaderm 1627 10x25cm","3M00024 — Durapore 1538-1 2,5cm x 9m"],"calidades":["A. lote exacto","A. orden de compra del pedido","A. peps","A. ultimo costo reciente","B. costo de mas de 180 dias","B. lote exacto con capa estimada","C. sin costo"],"provincias":["BUENOS AIRES","CAPITAL FEDERAL","CORDOBA","Mza","SAN JUAN","SAN LUIS","SANTA FE"],"talonarios":["FACTURAS ELECTRONICAS A","FACTURAS ELECTRONICAS A MiPyme","FACTURAS ELECTRONICAS B","MULTIPROPOSITO B ELECTRONICA"],"vendedores":["COLO","DISSAN S.R.L","GUERRA","MENDOZA S/V","TRAUMA"],"localidades":["BARRIO CENTRO NORTE","BARRIO GUEMES","BERAZATEGUI","C.A.B.A.","CAPITAL"]}};

  /* EL DETALLE DE ORDENES DE COMPRA DEL MARGEN.                  11/12/2026
     El juguete NO tenia api_oc_pedido_reporte_v3 ni v4, asi que la tabla de 23
     columnas de abajo de index.html nunca se probo CON DATOS: es el golpe del
     10/11 con el Tablero, vivo en la misma pantalla. Las 23 claves son las que
     declara `returns table` de la funcion, leidas del catalogo con
     pg_get_function_result, no tipeadas de memoria (14/11). Los nombres son
     inventados a proposito: este archivo se sirve PUBLICO en github.io (24/11),
     y los largos se dejan largos para que la puerta de los rotulos pueda ver un
     texto cortado (24/11). Tres renglones: uno comparable, uno no comparable con
     su observacion, y uno bajo costo. */
  var OCPED = [
    {oc_nro:'0001-00012345', fecha_oc:'2026-10-07', proveedor:'LABORATORIO DE PRUEBA SOCIEDAD ANONIMA',
     pedido_nro:9253, fecha_pedido:'2026-10-02', cliente:'HOSPITAL TEODORO DE PRUEBA',
     codigo_articulo:'AKONIC0004', descripcion:'Picc intracraneal 1104B Dual Port 20GA',
     cant_pedido:30, precio_venta_unit:11743.80, cant_oc:30, precio_oc_unit:6200.00,
     porc_bonif:0, precio_oc_neto:6200.00, moneda:'PESOS', cant_comparable:30,
     venta_comparable:352314.05, costo_comparable:186000.00, margen_pesos:166314.05,
     margen_unitario:5543.80, margen_pct:47.21, comparable:'SI', observacion:''},
    {oc_nro:'0001-00012346', fecha_oc:'2026-10-09', proveedor:'DROGUERIA AUSTRAL',
     pedido_nro:9254, fecha_pedido:'2026-10-03', cliente:'MUTUAL CLINICA SANTA PRUEBA',
     codigo_articulo:'PRBA0063', descripcion:'Bolsa 11045 2p/cv Light 70mm',
     cant_pedido:135, precio_venta_unit:3939.00, cant_oc:0, precio_oc_unit:null,
     porc_bonif:null, precio_oc_neto:null, moneda:'PESOS', cant_comparable:0,
     venta_comparable:null, costo_comparable:null, margen_pesos:null,
     margen_unitario:null, margen_pct:null, comparable:'NO',
     observacion:'La orden de compra no tiene este articulo, asi que el renglon no se puede comparar'},
    {oc_nro:'0001-00012347', fecha_oc:'2026-10-10', proveedor:'LABORATORIO DE PRUEBA SOCIEDAD ANONIMA',
     pedido_nro:9255, fecha_pedido:'2026-10-05', cliente:'OBRA SOCIAL DE PRUEBA DE LAS FUERZAS ARMADAS',
     codigo_articulo:'PRBCE0021', descripcion:'Harmonic ACE 36mm HAR36',
     cant_pedido:18, precio_venta_unit:363636.00, cant_oc:18, precio_oc_unit:474804.00,
     porc_bonif:0, precio_oc_neto:474804.00, moneda:'DOLAR', cant_comparable:18,
     venta_comparable:6545448.00, costo_comparable:8546472.00, margen_pesos:-2001024.00,
     margen_unitario:-111168.00, margen_pct:-30.57, comparable:'SI',
     observacion:'El costo de la orden de compra es mayor que el precio de venta'}
  ];

  var RPC = {
    api_margen_tablero_v3: TABLERO,
    /* EL REGISTRO DE LA AYUDA.                                  12/12/2026
       La pantalla lo llama al final de cada respuesta. Devuelve lo mismo que
       la funcion de la base: si el modelo no tiene precio cargado, costo_usd
       viaja NULO y la pantalla no inventa dolares. */
    api_ayuda_anotar_v1: { ok: true, costo_usd: null, tiene_precio: false },
    api_oc_pedido_reporte_v3: OCPED,
    api_oc_pedido_reporte_v4: OCPED,
    /* EL CASO VACIO VA SIEMPRE CON EL LLENO (16/11): un caso de prueba que
       siempre trae datos no prueba la pantalla vacia, y la vacia es la que
       asusta. Aca pasa cuando los filtros no dejan ningun renglon. */
    api_oc_pedido_reporte_v3_vacia: [],
    api_oc_pedido_reporte_v4_vacia: [],
    api_mis_modulos: MODULOS,
    api_mis_modulos_v2: MODULOS,
    /* v3 agrega `puede_entrar`: el estado del medio, ver sin entrar.
       El juguete devuelve uno de cada clase para que el control vea las
       tres: enlace, 'sin acceso' y 'en desarrollo'. */
    /* v4 agrega `aviso`: el cartel que ve el que NO puede entrar, que sale
       de la fila del modulo y no es el mismo para todos. */
    api_mis_modulos_v4: MODULOS.map(function(m){
      var o = {clave:m.clave, nombre:m.nombre, grupo:m.grupo};
      o.puede_entrar = (m.clave !== 'Bitacora' && m.clave !== 'Cotizador');
      /* los tres textos que de verdad hay en la base: el que esta hecho y
         espera, el que no existe todavia, y el que no le corresponde. */
      o.aviso = o.puede_entrar ? null
        : (m.clave === 'Bitacora'
            ? 'Todavía no tenés acceso a este módulo. Está pronto a activarse.'
            : m.clave === 'Cotizador'
            ? 'En desarrollo: todavía no está hecho.'
            : 'No tenés acceso a este módulo. Tu usuario no lo permite.');
      return o;
    }),
    api_mis_modulos_v3: MODULOS.map(function(m){
      var o = {clave:m.clave, nombre:m.nombre, grupo:m.grupo};
      o.puede_entrar = (m.clave !== 'Bitacora' && m.clave !== 'Cotizador');
      return o;
    }),
    api_mi_perfil: [{nombre:'ANIBAL', email:'super@dissan.com.ar', rol:'pruebas'}],
    api_ventas_fact_resumen: RESUMEN,
    api_ventas_fact_detalle: DETALLE,
    api_ventas_fact_opciones: OPCIONES,
    api_ventas_fact_control: CONTROL,
    api_bitacora: BITACORA,
    api_bitacora_resumen: BITRES,
    api_ventas_fact_informe: INFORME,
    api_ventas_fact_por_mes_v2: PORMES,
    /* Las _json devuelven lo MISMO en una sola fila: el 10/11 la pantalla paso
       a pedirlas asi para no reejecutar la funcion una vez por pagina. El
       juguete las sirve con los mismos datos, porque si no el control veria
       la pantalla vacia y la daria por buena. */
    api_ventas_fact_informe_json: INFORME,
    api_ventas_fact_por_mes_v2_json: PORMES,

    /* LA VENTA NETA.                                            19/11/2026
       Los valores son los MEDIDOS en la base ese dia para 2026: facturas
       2.927 por 7.439.851.057,69, notas de credito 64 por -83.383.873,90,
       notas de debito 3 por 496.233,90, neto 7.356.963.417,69. Las dos rutas
       independientes dieron 0,99 de diferencia.
       Hasta ese dia la pantalla publicaba SOLO las facturas: 82,9 millones de
       mas contra Tango. */
    api_ventas_netas_v1: [{
      comprobantes: 2994, facturas: 2927, facturas_neto: 7439851057.69,
      notas_credito: 64, notas_credito_neto: -83383873.90,
      notas_debito: 3, notas_debito_neto: 496233.90,
      otros: 0, otros_neto: 0,
      neto: 7356963417.69, clientes: 113,
      desde: '2026-01-01', hasta: '2026-12-31',
      lectura: 'Venta neta sin IVA: facturas mas notas de debito MENOS notas de credito.'
    }],

    /* LAS NOTAS DE CREDITO, POR CLIENTE.                        19/11/2026
       Valores MEDIDOS en la base ese dia para 2026 (los cinco clientes que
       mas devolvieron, de 32 con nota de credito). HOSPITAL ITALO DE PRUEBA
       y ENTE HOSPITAL RAMON CARRILLO estan a proposito: el segundo devolvio
       el 23,2% de lo que se le facturo, que es el caso que la pantalla tiene
       que marcar. */
    api_ventas_notas_credito_v1: [
      { cod_client:'00000090', cliente:'HOSPITAL AUSTRAL', notas:4,
        nc_monto:20764000.00, facturas:260, facturado:1394022727.96,
        pct_sobre_facturado:1.49 },
      { cod_client:'00000731', cliente:'ENTE HOSPITAL RAMON PRUEBAS O. P.', notas:5,
        nc_monto:11601960.87, facturas:41, facturado:50063638.48,
        pct_sobre_facturado:23.17 },
      { cod_client:'00000001', cliente:'PARTICULAR', notas:11,
        nc_monto:9598128.07, facturas:318, facturado:124991763.68,
        pct_sobre_facturado:7.68 },
      { cod_client:'00000214', cliente:'HOSPITAL ITALO DE PRUEBA', notas:3,
        nc_monto:7692796.69, facturas:52, facturado:172550213.54,
        pct_sobre_facturado:4.46 },
      { cod_client:'00000502', cliente:'LA TERCERA ASEG.RIESGO DE PRUEBA.SA', notas:2,
        nc_monto:5400100.00, facturas:19, facturado:17788465.32,
        pct_sobre_facturado:30.36 }
    ]
  };

  /* Y SU CASO VACIO: el periodo sin una sola nota de credito. La seccion
     tiene que seguir estando y decir «Ninguna» con el motivo. */
  RPC['api_ventas_notas_credito_v1_vacia'] = [];

  /* EL CASO SIN NINGUNA NOTA DE CREDITO, que es el que asusta.  19/11/2026
     Al agregar una respuesta al juguete va tambien su caso vacio: si no, el
     control nunca ve como queda la pantalla cuando una seccion no tiene nada,
     y la vacia es la que se lee como "falta algo" (16/11/2026). */
  RPC['api_ventas_netas_v1_vacia'] = [{
    comprobantes: 120, facturas: 120, facturas_neto: 51000000,
    notas_credito: 0, notas_credito_neto: 0,
    notas_debito: 0, notas_debito_neto: 0,
    otros: 0, otros_neto: 0,
    neto: 51000000, clientes: 9,
    desde: '2026-01-01', hasta: '2026-12-31',
    lectura: 'Venta neta sin IVA: facturas mas notas de debito MENOS notas de credito.'
  }];

  /* ===================================================================
     EL DETALLE DE VENTAS — 20/11/2026
     ===================================================================
     Devuelve un OBJETO, no un arreglo: el juguete ya lo contempla
     (`if (!Array.isArray(d))`).

     Los numeros del resumen son los MEDIDOS en la base ese dia para la
     ventana del Excel que exporta Tango (02/09/2024 a 07/10/2026), y las
     filas son filas REALES, copiadas de ema.mv_ventas_detalle. No se
     inventa ninguna: una cifra escrita a mano en el juguete hace que el
     control de cifras mida mi tipeo.

     LAS CUATRO CLASES QUE TIENEN QUE ESTAR, porque son las que la
     pantalla declara y ninguna otra respuesta del juguete las trae:
       1. una FACTURA comun;
       2. EL MISMO ARTICULO DOS VECES en un comprobante, identico en
          precio y cantidad -B0000800002071 PRBA0208, medido: es por lo
          que el Excel muestra 14.652 renglones donde Tango tiene 14.906-;
       3. una NOTA DE CREDITO, que va en NEGATIVO;
       4. una fila con sinonimo, linea, sublinea y vendedor NULOS, que es
          lo que rompe una pantalla que da por hecho que siempre hay. */
  RPC['api_ventas_detalle_v1'] = {
    ok: true, ms: 72, agrupado: false, traidos: 5, limite: 2000,
    resumen: {
      renglones_tango: 14906, claves: 14613, comprobantes: 7503,
      clientes: 164, articulos: 1119,
      cantidad: 2337926, total: 14045541520.62,
      importe_tango: 14045542044.94, control_importe: -524.32,
      notas_credito: 491, nc_importe: -689817979.40,
      desde: '2024-09-02', hasta: '2026-10-07'
    },
    filas: [
      { fecha:'2026-10-07', mes:10, anio:2026, cod_zona:'2', zona:'MENDOZA',
        t_comp:'FAC', clase_operacion:'F', n_comp:'A0000999907837',
        cod_client:'MZ0072', razon_social:'HOSPITALES PRIVADOS DE PRUEBA SA',
        cod_articu:'PRBEE0015', descripcion:'Pruebflo Hemost Matrix MS0010',
        sinonimo:'MS0010', cantidad:1, precio_unitario:433884.2975,
        total:433884.2975, importe_tango:433884.30, control_importe:-0.0025,
        proveedor:'JONATAN', vendedor:'JNOATAN', linea:'BIO', sublinea:'SURGIFLO',
        entidad:'PRIVADO', tipo_cliente:'HOSPITAL', renglones_fusionados:1 },
      { fecha:'2023-11-08', mes:11, anio:2023, cod_zona:'1', zona:'SAN LUIS',
        t_comp:'FAC', clase_operacion:'F', n_comp:'B0000800002071',
        cod_client:'SL0011', razon_social:'DROGUERIA AUSTRAL',
        cod_articu:'PRBA0208', descripcion:'Apositpr 33115 Hidroc 15x15',
        sinonimo:'33115', cantidad:350, precio_unitario:1211.5867769,
        total:424055.371915, importe_tango:424055.37, control_importe:0.001915,
        proveedor:'COLOTESTA', vendedor:'COLOTESTA1', linea:'HERIDAS', sublinea:'CONFEEL',
        entidad:'PUBLICO', tipo_cliente:'OTROS', renglones_fusionados:1 },
      { fecha:'2023-11-08', mes:11, anio:2023, cod_zona:'1', zona:'SAN LUIS',
        t_comp:'FAC', clase_operacion:'F', n_comp:'B0000800002071',
        cod_client:'SL0011', razon_social:'DROGUERIA AUSTRAL',
        cod_articu:'PRBA0208', descripcion:'Apositpr 33115 Hidroc 15x15',
        sinonimo:'33115', cantidad:350, precio_unitario:1211.5867769,
        total:424055.371915, importe_tango:424055.37, control_importe:0.001915,
        proveedor:'COLOTESTA', vendedor:'COLOTESTA1', linea:'HERIDAS', sublinea:'CONFEEL',
        entidad:'PUBLICO', tipo_cliente:'OTROS', renglones_fusionados:1 },
      { fecha:'2026-11-16', mes:11, anio:2026, cod_zona:'2', zona:'MENDOZA',
        t_comp:'DVM', clase_operacion:'NC', n_comp:'B0000800000253',
        cod_client:'MZ0368', razon_social:'HOSPITAL TEODORO DE PRUEBA',
        cod_articu:'PRBD00260', descripcion:'AYEP ven.enyes. G/R Lic10cmx4m',
        sinonimo:'1LAR410', cantidad:-150, precio_unitario:1357.0247934,
        total:-203553.71901, importe_tango:-203552.48, control_importe:-1.23901,
        proveedor:'POTENZA', vendedor:null, linea:'AYEP', sublinea:null,
        entidad:'PUBLICO', tipo_cliente:'HOSPITAL', renglones_fusionados:1 },
      { fecha:'2026-10-27', mes:10, anio:2026, cod_zona:'2', zona:'MENDOZA',
        t_comp:'N/D', clase_operacion:'ND', n_comp:'B0000800000005',
        cod_client:'MZ0051', razon_social:'HOSP ENFERMEROS DE PRUEBA GRAL SUR',
        cod_articu:'SLGR002', descripcion:'Mercaderia Gravada San Jose',
        sinonimo:null, cantidad:108, precio_unitario:451.2396694,
        total:48733.8842952, importe_tango:48733.88, control_importe:0.0042952,
        proveedor:'DISSAN', vendedor:null, linea:null, sublinea:null,
        entidad:'PUBLICO', tipo_cliente:'HOSPITAL', renglones_fusionados:1 }
    ]
  };

  /* Y SU CASO VACIO, que es el que asusta: la pantalla tiene que seguir
     mostrando sus secciones y decir «Ninguno» con el motivo, no esfumarse
     (16/11/2026). Sin esto el control nunca mira el caso que importa. */
  RPC['api_ventas_detalle_v1_vacia'] = {
    ok: true, ms: 1, agrupado: false, traidos: 0, limite: 2000,
    resumen: {
      renglones_tango: 0, claves: 0, comprobantes: 0, clientes: 0, articulos: 0,
      cantidad: 0, total: 0, importe_tango: 0, control_importe: 0,
      notas_credito: 0, nc_importe: 0, desde: null, hasta: null
    },
    filas: []
  };

  /* LA HOJA «RESUMEN» DEL EXCEL, REPLICADA.                   20/11/2026
     Los valores son los MEDIDOS contra el archivo, no inventados: las tres
     zonas por los tres anios, y el total que da 14.045.541.520,62, que es
     la fila de totales del Excel de Tango. */
  RPC['api_ventas_detalle_resumen_v1'] = {
    ok: true, ms: 42, total: 14045541520.62, clientes: 3,
    anios: [2024, 2025, 2026],
    por_zona: [
      {zona:'MENDOZA', anio:2024, neto:1139355877.99, renglones:1200},
      {zona:'MENDOZA', anio:2025, neto:4164093681.91, renglones:4300},
      {zona:'MENDOZA', anio:2026, neto:4057352130.62, renglones:4100},
      {zona:'SAN JUAN',anio:2024, neto:31599029.03,   renglones:90},
      {zona:'SAN JUAN',anio:2025, neto:152856652.13,  renglones:260},
      {zona:'SAN JUAN',anio:2026, neto:102493183.80,  renglones:180},
      {zona:'SAN LUIS',anio:2024, neto:578037009.60,  renglones:700},
      {zona:'SAN LUIS',anio:2025, neto:2080119450.55, renglones:2300},
      {zona:'SAN LUIS',anio:2026, neto:1739634504.99, renglones:1900}
    ],
    por_cliente: [
      {razon_social:'DROGUERIA AUSTRAL', cod_client:'SL0004', neto:2400725782.15, renglones:980},
      {razon_social:'HOSPITAL AUSTRAL',  cod_client:'MZ0055', neto:1726636296.02, renglones:760},
      /* uno sin codigo, para que la celda vacia se pinte con el guion largo
         y no con «undefined» */
      {razon_social:'(sin cliente)',     cod_client:null,     neto:0,            renglones:1}
    ]
  };

  /* Y SU CASO VACIO: las dos secciones tienen que seguir estando y decir
     «Ninguno» con el motivo. */
  RPC['api_ventas_detalle_resumen_v1_vacia'] = {
    ok: true, ms: 1, total: 0, clientes: 0,
    anios: [], por_zona: [], por_cliente: []
  };

  /* EL DASHBOARD DE VENTAS — SEIS PESTAÑAS.                    20/11/2026
     DE DONDE SALE ESTA RESPUESTA, para que nadie la confunda con datos de
     DISSAN. Las CLAVES son las que devuelve la funcion de verdad, medidas
     llamandola hoy (`jsonb_object_keys`): ok · ms · resumen · meses · zona ·
     provincia · proveedor · linea · cliente · denominador, y adentro de cada
     corte `totales` y `serie` con esos nombres de campo y no otros. Los
     VALORES los GENERA este codigo a partir de cuatro anclas medidas en la
     corrida de hoy —el universo $7.439.850.978,05, la venta medida
     $4.509.380.029,02, el costo $2.919.663.231,05 y los 11 meses de 2026—
     repartidas por una progresion, no transcritas a mano (la falta del 13/11).

     LO QUE TIENE QUE CUMPLIR, que es lo unico que los controles miran:
       - cada corte tiene al menos dos claves MAS «Otros», para que la matriz
         mes a mes tenga columnas de verdad;
       - la serie de cada corte SUMA EXACTAMENTE el `venta_universo` del mes,
         porque la columna «Total del mes» sale de `meses` y no de la fila:
         si no cerraran, la puerta del archivo bajado cortaria con razon;
       - hay cobertura PARCIAL (venta medida < universo), que es el caso real
         y el que obliga a que la pantalla escriba el denominador. */
  RPC['api_ventas_dashboard_v1'] = (function(){
    var MESES = [], i;
    for (i = 1; i <= 11; i++) MESES.push('2026-' + (i < 10 ? '0' + i : i) + '-01');
    var U = 7439850978.05, VM = 4509380029.02, CO = 2919663231.05;

    /* el reparto por mes: una progresion suave, normalizada para que la suma
       de los 11 de EXACTAMENTE el universo. El ultimo absorbe el redondeo. */
    var peso = [], suma = 0;
    for (i = 0; i < MESES.length; i++){ peso.push(80 + i * 7); suma += peso[i]; }
    function repartir(total){
      var a = [], acum = 0, v;
      for (var j = 0; j < MESES.length; j++){
        v = (j === MESES.length - 1) ? Math.round((total - acum) * 100) / 100
                                     : Math.round(total * peso[j] / suma * 100) / 100;
        acum = Math.round((acum + v) * 100) / 100;
        a.push(v);
      }
      return a;
    }
    var uM = repartir(U), vM = repartir(VM), cM = repartir(CO);

    var meses = MESES.map(function(m, j){
      return { mes: m, venta_universo: uM[j], venta: vM[j], costo: cM[j],
               margen: Math.round((vM[j] - cM[j]) * 100) / 100,
               margen_pct: Math.round(1e4 * (vM[j] - cM[j]) / vM[j]) / 100,
               renglones: 420 + j * 13 };
    });

    /* un corte: N claves con nombre + «Otros», repartiendo cada mes en
       proporciones fijas; la ultima columna toma el resto para que CIERRE. */
    function corte(nombres, prop){
      var serie = [], totales = [], tot = {};
      for (var j = 0; j < MESES.length; j++){
        var restoU = uM[j], restoV = vM[j], restoC = cM[j];
        for (var k = 0; k < nombres.length; k++){
          var ultimo = (k === nombres.length - 1);
          var u = ultimo ? Math.round(restoU * 100) / 100
                         : Math.round(uM[j] * prop[k] * 100) / 100;
          var v = ultimo ? Math.round(restoV * 100) / 100
                         : Math.round(vM[j] * prop[k] * 100) / 100;
          var c = ultimo ? Math.round(restoC * 100) / 100
                         : Math.round(cM[j] * prop[k] * 100) / 100;
          restoU = Math.round((restoU - u) * 100) / 100;
          restoV = Math.round((restoV - v) * 100) / 100;
          restoC = Math.round((restoC - c) * 100) / 100;
          serie.push({ clave: nombres[k], mes: MESES[j], venta_universo: u,
                       venta: v, costo: c, margen: Math.round((v - c) * 100) / 100 });
          var t = tot[nombres[k]] || (tot[nombres[k]] = { u:0, v:0, c:0, n:0 });
          t.u = Math.round((t.u + u) * 100) / 100;
          t.v = Math.round((t.v + v) * 100) / 100;
          t.c = Math.round((t.c + c) * 100) / 100;
          t.n += 30 + k * 7;
        }
      }
      for (var nn = 0; nn < nombres.length; nn++){
        var x = tot[nombres[nn]];
        totales.push({ clave: nombres[nn], venta_universo: x.u, venta: x.v,
                       costo: x.c, margen: Math.round((x.v - x.c) * 100) / 100,
                       margen_pct: Math.round(1e4 * (x.v - x.c) / x.v) / 100,
                       renglones: x.n });
      }
      totales.sort(function(a, b){ return b.venta_universo - a.venta_universo; });
      return { totales: totales, serie: serie };
    }

    /* DE DONDE SALE EL COSTO: los seis grupos. Los NOMBRES son los que
       devuelve la funcion de verdad, medidos llamandola hoy; los VALORES se
       generan de las mismas anclas. Lo unico que tienen que cumplir, que es
       lo que la pantalla y los controles miran: que los seis SUMEN el
       facturado entero, y que DOS de ellos vengan con `costo: null`, que es
       el caso que la pantalla tiene que saber pintar sin escribir
       «undefined» ni inventar un cero. */
    var GRUPOS = [
      { orden:1, de_donde:'A — costo firme (es el que se publica)',      p:0.6061, m:0.3525 },
      { orden:2, de_donde:'B — costo estimado o de más de 180 días',     p:0.0375, m:0.4420 },
      { orden:3, de_donde:'Consignación, con costo de compras anteriores', p:0.1200, m:0.6515 },
      { orden:4, de_donde:'Costo apartado en cuarentena',                p:0.0129, m:0.3221 },
      { orden:5, de_donde:'Stock propio sin costo encontrado',           p:0.0084, m:null },
      { orden:6, de_donde:'Consignación sin costo: nunca se compró',     p:0.2150, m:null }
    ];
    var costos = [], restoU = U, restoR = 5575;
    for (i = 0; i < GRUPOS.length; i++){
      var g = GRUPOS[i], ultimo = (i === GRUPOS.length - 1);
      var ve = ultimo ? Math.round(restoU * 100) / 100 : Math.round(U * g.p * 100) / 100;
      var re = ultimo ? restoR : Math.round(5575 * g.p);
      restoU = Math.round((restoU - ve) * 100) / 100; restoR -= re;
      costos.push({ orden:g.orden, de_donde:g.de_donde, renglones:re, venta:ve,
        costo:  g.m === null ? null : Math.round(ve * (1 - g.m) * 100) / 100,
        margen: g.m === null ? null : Math.round(ve * g.m * 100) / 100,
        margen_pct: g.m === null ? null : Math.round(g.m * 1e4) / 100,
        pct_facturado: Math.round(1e4 * ve / U) / 100 });
    }

    /* LAS NOTAS DE CREDITO, por la misma ruta que usa ventas.html. Las claves
       son las que devuelve `ema.ventas_netas` medidas hoy; los valores salen
       de las anclas. Lo que el control mira: que el neto sea DISTINTO del
       bruto -si fueran iguales, la pantalla no podria mostrar nunca la
       diferencia que existe de verdad, y seria el juguete que siempre cierra
       del 16/11-. */
    var NC = Math.round(U * 0.01121 * 100) / 100, ND = Math.round(U * 0.0000667 * 100) / 100;
    var netas = { facturas: 2927, facturas_neto: Math.round((U + 79.64) * 100) / 100,
                  notas_credito: 64, notas_credito_neto: -NC,
                  notas_debito: 3,  notas_debito_neto: ND,
                  neto: Math.round((U - NC + ND) * 100) / 100,
                  contra_el_universo: 79.64 };

    return {
      ok: true, ms: 864,
      costos: costos,
      netas: netas,
      resumen: { desde:'2026-01-01', hasta:'2026-12-31',
                 renglones_universo: 5575, venta_universo: U,
                 renglones_medidos: 4414,  venta_medida: VM, costo: CO,
                 margen: Math.round((VM - CO) * 100) / 100,
                 margen_pct: 35.25,
                 cobertura_renglones_pct: 79.17, cobertura_plata_pct: 60.61 },
      meses: meses,
      zona:      corte(['MENDOZA','SAN LUIS','SAN JUAN'],            [0.71, 0.27]),
      /* LOS NOMBRES LARGOS SON EL CASO QUE IMPORTA: la puerta de rotulos corrio
         limpia sobre el arbol local y en la pantalla PUBLICADA habia DOS chips
         cortados, porque aca solo habia nombres de 8 letras. Es el 14/11 y el
         16/11 otra vez: al agregar una respuesta al juguete va tambien el caso
         raro, no solo el comodo. Los seis son los que la base publica de verdad. */
      provincia: corte(['MENDOZA','SAN LUIS','SAN JUAN','BUENOS AIRES','CAPITAL FEDERAL','SANTA FE','Otros'],        [0.63, 0.33, 0.02]),
      proveedor: corte(['PROVEEDOR A','PROVEEDOR B','Otros'],        [0.45, 0.30]),
      linea:     corte(['LINEA UNO','LINEA DOS','Otros'],            [0.52, 0.28]),
      cliente:   corte(['CLIENTE UNO','CLIENTE DOS','Otros'],        [0.40, 0.25]),
      denominador: 'El margen se mide sobre lo que DISSAN compra y stockea, con ' +
                   'costo de calidad firme y fuera de cuarentena. La consignación no ' +
                   'tiene costo de compra y queda afuera: por eso va la cobertura al lado.'
    };
  })();

  /* Y SU CASO VACIO, que es el que asusta: las SEIS pestañas tienen que
     seguir estando y decir «Ninguno» con el motivo (la regla del 16/11, que
     salio de que la pantalla de Listas se quedara muda con ICU). */
  RPC['api_ventas_dashboard_v1_vacia'] = {
    ok: true, ms: 1,
    costos: [],
    /* EN CERO, NO EN `null`: `ema.ventas_netas` devuelve SIEMPRE una fila, asi
       que un null aca seria un caso que la funcion de verdad no puede producir
       —y de paso dejaria la tarjeta «Venta neta» sin aparecer, que es
       exactamente lo que el 16/11 quedo prohibido: una tarjeta que se esfuma
       se lee como «falta algo»—. */
    netas: { facturas:0, facturas_neto:0, notas_credito:0, notas_credito_neto:0,
             notas_debito:0, notas_debito_neto:0, neto:0, contra_el_universo:0 },
    resumen: { desde:'2026-01-01', hasta:'2026-12-31',
               renglones_universo: 0, venta_universo: 0,
               renglones_medidos: 0, venta_medida: 0, costo: 0, margen: 0,
               margen_pct: null, cobertura_renglones_pct: null,
               cobertura_plata_pct: null },
    meses: [],
    zona:      { totales: [], serie: [] },
    provincia: { totales: [], serie: [] },
    proveedor: { totales: [], serie: [] },
    linea:     { totales: [], serie: [] },
    cliente:   { totales: [], serie: [] },
    denominador: 'El margen se mide sobre lo que DISSAN compra y stockea, con ' +
                 'costo de calidad firme y fuera de cuarentena. La consignación no ' +
                 'tiene costo de compra y queda afuera: por eso va la cobertura al lado.'
  };

  /* =====================================================================
     api_ventas_dashboard_v2 — EL MISMO, CON SEGMENTADORES.   23/11/2026
     =====================================================================
     SE DERIVA DE LA v1 YA ARMADA, no se vuelve a tipear: dos copias de la
     misma cosa se separan con el tiempo (el 30/10 con `listas`, dentro del
     archivo que lo prohibe). Lo unico propio son las claves nuevas.

     Y TRAE LOS TRES CASOS, no solo el comodo:
       `_v2`        las listas LARGAS (proveedor 46, cliente 119) para que el
                    control ejercite el campo que filtra tipeando, y las
                    CORTAS (zona 3) para que ejercite los botones. Con todas
                    cortas, la mitad de la pantalla no se mira nunca — el
                    golpe del 14/11 con la fila de totales.
       `_v2_filtrado` con un segmentador PUESTO y `netas: null`: es el unico
                    caso donde la tarjeta «Venta neta» tiene que decir «no se
                    puede acá» en vez de un numero. Sin el, ese renglon no lo
                    ve nadie.
       `_v2_vacia`  las opciones VACIAS: las cinco cajas tienen que seguir
                    estando y decir «Ninguno» con el motivo (16/11). */
  /* MOVIMIENTO DE CLIENTES — y su caso VACIO al lado, que es la regla de la
     casa desde el 16/11: un caso de prueba que siempre trae datos no prueba
     la pantalla vacia, y la vacia es la que asusta. Los valores salen de lo
     MEDIDO en la base el 24/11 (21 se fueron, 30 cayeron, 27 nuevos), con los
     nombres cambiados: el juguete vive en un repositorio PUBLICO.
     Y va el caso que importa: UN MISMO CLIENTE con DOS codigos, en «cayeron»
     y en «nuevos» a la vez —como LUM MEDICAL SRL, SL0017 y SJ0017—, que es lo
     que se lee como un defecto si el codigo no esta al lado del nombre. */
  /* PESOS CONSTANTES — y su caso «no se puede», que es el que importa:
     el INDEC publica con atraso y el dia que falte el indice la pantalla
     tiene que DECLARARLO, no mostrar un derrumbe inventado (13/11).
     Las cifras salen de lo MEDIDO el 24/11 contra ema.indice_precios. */
  RPC['api_ventas_pesos_constantes_v1'] = {
    ok: true, se_puede: true, ms: 184,
    /* LO MEDIDO EL 24/11 DESPUES DE CARGAR SEPTIEMBRE Y OCTUBRE DEL INDEC.
       Y queda escrito por que importa: con la serie cortada en AGOSTO el
       mismo cuadro decia 2025 -15,5% y 2026 -16,9%; con octubre adentro dice
       2025 +2,4% y 2026 -11,4%. La ventana no era una decision: era el
       indice que faltaba, y cambiaba el veredicto de un año entero. */
    base: { mes: '2026-10-01', indice: 12785.9321 },
    corte: '2026-10-31',
    mismo_tramo: 'Todos los años se cortan al día 304 del año, que es el 31/10: se comparan tramos iguales, no un año entero contra uno de diez meses.',
    afuera_meses: 1, afuera_plata: 1246561951, afuera_desde: '10/2026',
    anios: [
      { anio: 2024, nominal: 3660197904, constante: 7808117549, meses: 10, meses_sin_indice: 0, plata_sin_indice: 0 },
      { anio: 2025, nominal: 5533237336, constante: 7994669033, meses: 10, meses_sin_indice: 0, plata_sin_indice: 0 },
      { anio: 2026, nominal: 6597873289, constante: 7086266394, meses: 10, meses_sin_indice: 0, plata_sin_indice: 0 }
    ]
  };
  RPC['api_ventas_pesos_constantes_v1_vacia'] = {
    ok: true, se_puede: false,
    por_que: 'No hay ni un índice de precios cargado en ema.indice_precios.'
  };

  /* CUANTO DEL MARGEN SE APOYA EN UN COSTO VIEJO.               10/12/2026
     Los numeros son los MEDIDOS hoy contra la base de verdad, para que la
     puerta vea la pantalla con las cifras que el usuario va a leer.
     Y VA SU CASO VACIO, porque el 16/11 el juguete contestaba SIEMPRE el caso
     lleno y por eso ninguna puerta pudo ver nunca como queda la pantalla
     cuando una seccion no tiene nada — que es justo el caso que asusta. */
  RPC['api_margen_calidad_v1'] = {
    desde: '2026-01-01', hasta: '2026-12-31', ipc_hasta: '2026-10-01',
    todo: {
      renglones: 5695, facturado_con_costo: 6168566034.95,
      costo_publicado: 3760187157.33, margen_publicado_pct: 39.04,
      costo_con_los_viejos_a_hoy: 4147071253.74, margen_con_los_viejos_a_hoy_pct: 32.77
    },
    costo_viejo: {
      renglones: 996, facturado: 1131114818.36, dias_promedio: 660, dias_peor: 82824,
      costo_publicado: 461588121.04, costo_en_pesos_de_hoy: 848472217.45,
      margen_publicado_pct: 59.19, margen_en_pesos_de_hoy_pct: 24.99,
      sin_indice_no_ajustables: 1
    },
    sin_capa: { renglones: 45, facturado: 28402617.85, costo_publicado: 82822126.63 }
  };
  /* El caso que importa: NINGUN costo viejo. La seccion tiene que aparecer
     igual y decir «Ninguno» con el motivo, no esfumarse. */
  RPC['api_margen_calidad_v1_vacia'] = {
    desde: '2026-01-01', hasta: '2026-12-31', ipc_hasta: '2026-10-01',
    todo: {
      renglones: 120, facturado_con_costo: 100000000, costo_publicado: 60000000,
      margen_publicado_pct: 40.00, costo_con_los_viejos_a_hoy: 60000000,
      margen_con_los_viejos_a_hoy_pct: 40.00
    },
    costo_viejo: {
      renglones: 0, facturado: 0, dias_promedio: null, dias_peor: null,
      costo_publicado: 0, costo_en_pesos_de_hoy: 0,
      margen_publicado_pct: null, margen_en_pesos_de_hoy_pct: null,
      sin_indice_no_ajustables: 0
    },
    sin_capa: { renglones: 0, facturado: 0, costo_publicado: 0 }
  };

  RPC['api_ventas_clientes_movimiento_v1'] = {
    ok: true, corte: '2026-11-24', ms: 476,
    umbrales: { meses_sin_comprar: 6, habitual_meses_de_los_ultimos_24: 3, caida_pct: 30 },
    denominador: 'Facturas (t_comp = FAC): NO netea notas de crédito.',
    se_fueron: { cuantos: 21, compraban: 321508525.59, filas: [
      { codigo:'SL0024', cliente:'HOSPITAL DEL SUR S.E.', ultima:'2025-03-27', dias_sin_comprar:607, compraba:102464107.12, meses_24:7 },
      { codigo:'SJ0013', cliente:'FARMACIA DEL LLANO S.R.L.', ultima:'2025-12-23', dias_sin_comprar:336, compraba:73522650.40, meses_24:5 },
      { codigo:'MZ0031', cliente:'INST. DE O.SOCIAL DE LAS FUERZAS DE PRUEBA (IOSPR)', ultima:'2025-05-28', dias_sin_comprar:545, compraba:65227799.03, meses_24:4 } ] },
    cayeron: { cuantos: 30, perdido: -801265329.67, filas: [
      { codigo:'SL0013', cliente:'GOBIERNO DE SAN JOSE', antes:411963110.55, ahora:97016449.22, diferencia:-314946661.33, pct:-76.44 },
      { codigo:'SL0017', cliente:'LUM MEDICAL SRL', antes:303871204.18, ahora:179438412.07, diferencia:-124432792.11, pct:-40.95 },
      { codigo:'MZ0004', cliente:'ENTE HOSPITAL RAMON PRUEBAS O. P.', antes:132351985.44, ahora:55874350.09, diferencia:-76477635.35, pct:-57.78 } ] },
    nuevos: { cuantos: 27, trajeron: 166294636.33, filas: [
      { codigo:'MZ0016', cliente:'CIRCULO MEDICO DEL SUR', primera:'2026-02-11', compro:87271600.00 },
      { codigo:'SJ0017', cliente:'LUM MEDICAL SRL', primera:'2026-06-30', compro:26751900.00 },
      { codigo:'MZ0044', cliente:'OSPRUEBA Obra Social del Personal de Empresa de Prueba ser', primera:'2026-04-02', compro:6909207.45 } ] }
  };
  RPC['api_ventas_clientes_movimiento_v1_vacia'] = {
    ok: true, corte: '2026-11-24', ms: 311,
    umbrales: { meses_sin_comprar: 6, habitual_meses_de_los_ultimos_24: 3, caida_pct: 30 },
    denominador: 'Facturas (t_comp = FAC): NO netea notas de crédito.',
    se_fueron: { cuantos: 0, compraban: 0, filas: [] },
    cayeron:   { cuantos: 0, perdido: 0,   filas: [] },
    nuevos:    { cuantos: 0, trajeron: 0,  filas: [] }
  };

  /* LO QUE HAY QUE MIRAR — las tres alertas.                 24/11/2026
     NOMBRES INVENTADOS A PROPOSITO. El 24/11 medi que este archivo se sirve
     PUBLICO en github.io (HTTP 200, 123 KB) con nombres y montos reales de
     DISSAN adentro. Es la regla del 15/11 —«el fixture NO va al repositorio:
     el repo se sirve PUBLICO»— que yo mismo escribi y no aplique aca. Las
     FORMAS son las de verdad (nombres largos con comillas y puntos, precios
     con muchos decimales, cantidades grandes) porque eso es lo que la puerta
     22 tiene que poder romper: el 24/11 la puerta corrio limpia porque el
     juguete tenia nombres de 8 letras y el caso que importa no existia. */
  /* EL TIMON: el sello de control de cada cifra.             24/11/2026
     Las FORMAS son las de verdad -dos fuentes largas, dos valores grandes,
     una diferencia de centavos- porque eso es lo que la puerta 22 tiene que
     poder romper. Los nombres de las identidades si son los reales: son
     nombres de CONTROLES del proyecto, no datos de DISSAN. */
  RPC['api_ventas_sellos_v1'] = {
    ok: true,
    timon: { identidades: 104, verde: 102, ambar: 2, rojo: 0,
             cuando: '2026-11-24T15:18:59Z', horas: 4.4 },
    como_se_lee: 'Cada cifra de este tablero se compara contra una fuente que NO es la ' +
      'que la calcula. El sello dice contra qué, cuánto dio cada lado y cuándo se midió.',
    cifras: {
      facturado: [
        { identidad:'ventas_vs_contabilidad', contra_que:'la contabilidad de DISSAN',
          nombre:'Lo facturado contra la contabilidad de DISSAN',
          que_prueba:'Que lo facturado cierra contra la CONTABILIDAD de DISSAN: las cuentas 411001/411002/411003 de los asientos de Tango.',
          fuente_a:'vista_margen_v2_oc', fuente_b:'asiento_gv, cuentas 411001/411002/411003',
          valor_a:16786499034.57, valor_b:16786498819.49, diferencia:215.08, unidad:'pesos',
          semaforo:'verde', horas:7.3 },
        { identidad:'margen_denominador', contra_que:'la suma de todas sus partes',
          nombre:'El denominador del margen: las partes dan el todo',
          que_prueba:'Que el facturado del tablero es EXACTAMENTE la suma de sus partes: lo que tiene costo medido, mas la consignacion, mas el resto.',
          fuente_a:'facturado total del anio', fuente_b:'medido + consignacion + resto',
          valor_a:7445554383.01, valor_b:7445554383.01, diferencia:0, unidad:'pesos',
          semaforo:'verde', horas:7.3 }
      ],
      neto: [
        { identidad:'ventas_netas_anio_dos_rutas', contra_que:'un segundo cálculo independiente',
          nombre:'La venta neta del anio, por dos caminos distintos',
          que_prueba:'Que la venta neta da lo mismo por DOS caminos que no comparten una sola linea de codigo.',
          fuente_a:'ema.ventas_netas (el calculo del subdiario de IVA, que cierra contra la cuenta 214005)',
          fuente_b:'gva12.importe_gr + gva12.importe_ex, con el signo que da gva15.clase_operacion',
          valor_a:7362666822.50, valor_b:7362666821.52, diferencia:0.98, unidad:'pesos',
          semaforo:'verde', horas:7.3 }
      ],
      margen: [
        { identidad:'costo_oc_vs_factura_proveedor', contra_que:'lo que el proveedor facturó de verdad',
          nombre:'El costo que publica el tablero contra la factura del proveedor',
          que_prueba:'Que el costo que publica el tablero es el que el PROVEEDOR facturo de verdad, renglon por renglon.',
          fuente_a:'el costo que PUBLICA el tablero (con la cuarentena aplicada), renglon por renglon',
          fuente_b:'cpa46 + cpa04: lo que el proveedor facturo de verdad, pasado a pesos',
          valor_a:0, valor_b:0, diferencia:0, unidad:'renglones',
          semaforo:'verde', horas:7.3 }
      ],
      margen_pct: [
        { identidad:'margen_denominador', contra_que:'la suma de todas sus partes',
          nombre:'Sobre que denominador se calcula el porcentaje',
          que_prueba:'Que el facturado total es igual a lo medido mas la consignacion mas el resto.',
          fuente_a:'facturado total del anio', fuente_b:'medido + consignacion + resto',
          valor_a:7445554383.01, valor_b:7445554383.01, diferencia:0, unidad:'pesos',
          semaforo:'verde', horas:7.3 }
      ]
    }
  };
  /* EL CASO VACIO: ninguna cifra tiene control. La pantalla NO se calla: cada
     tarjeta dice «sin control independiente todavia» (16/11). */
  RPC['api_ventas_sellos_v1_vacia'] = {
    ok: true,
    timon: { identidades: 0, verde: 0, ambar: 0, rojo: 0, cuando: null, horas: 0 },
    como_se_lee: 'Ninguna cifra tiene control independiente todavia.',
    cifras: {}
  };

  RPC['api_ventas_alertas_v1'] = {
    ok: true, desde: '2026-01-01', hasta: '2026-12-31',
    facturado: 7445554383.01, cobertura_pct: 74.99, margen_general_pct: 42.59,
    como_se_mide: 'El margen se mide solo sobre los renglones que tienen costo: 75,0% ' +
      'de lo facturado en este periodo. La dispersion de precio se mide DENTRO DE CADA ' +
      'MES, porque entre meses la diferencia seria inflacion y no descuento.',
    buenas: [
      { clave:'crecieron', buena:true, cuantos:40, plata:1873681778.83,
        contra:'01/01/2025 a 31/12/2025', filas:[
        { orden:' 001', codigo:'MZ0055', cliente:'HOSPITAL DE PRUEBA REGIONAL',
          antes:439983033.41, ahora:1394022674.81, mas:954039641.40, pct:216.84 },
        { orden:' 002', codigo:'SL0011', cliente:'DISTRIBUIDORA DE PRUEBA CENTRAL',
          antes:1057504532.73, ahora:1397185705.17, mas:339681172.44, pct:32.12 },
        { orden:' 003', codigo:'MZ0012', cliente:'OBRA SOCIAL DE PRUEBA PROVINCIAL',
          antes:88112044.90, ahora:212440318.55, mas:124328273.65, pct:141.10 } ] },
      { clave:'mas_deja', buena:true, cuantos:15, de_cuantos:35, plata:913674627.02,
        facturado:2541828394.11, pct_de_la_ganancia:55.0, margen_general_pct:35.94, filas:[
        { orden:' 001', proveedor:'PROVEEDOR DE PRUEBA OSTOMIA S.A.', facturado:1203044205.00,
          gano:441476778.00, margen_pct:36.70, pct_de_la_ganancia:26.6 },
        { orden:' 002', proveedor:'PROVEEDOR DE PRUEBA VASCULAR S.R.L.', facturado:451957122.00,
          gano:165256229.00, margen_pct:36.56, pct_de_la_ganancia:9.9 },
        { orden:' 003', proveedor:'PROVEEDOR DE PRUEBA IMAGENES S.A.', facturado:262996756.00,
          gano:132764965.00, margen_pct:50.48, pct_de_la_ganancia:8.0 } ] },
      { clave:'de_donde_sale', buena:true, cuantos:23, de_cuantos:669, plata:1191477859.96,
        facturado:2374580920.66, ganancia_total:2380552810.34, filas:[
        { orden:' 001', codigo:'PRUE002', articulo:'Set Primario de prueba 14001-32 blister',
          facturado:363963971.91, gano:112676443.40, margen_pct:30.96, pct_de_la_ganancia:4.73 },
        { orden:' 002', codigo:'PRUETR0028', articulo:'Placa de prueba 3,5 Sinfisis Pelvis',
          facturado:116482811.00, gano:108849951.76, margen_pct:93.45, pct_de_la_ganancia:4.57 },
        { orden:' 003', codigo:'PRUE0170', articulo:'Sonda de prueba 28412 Masc. Fr:12',
          facturado:98455120.30, gano:61233880.11, margen_pct:62.19, pct_de_la_ganancia:2.57 } ] }
    ],
    alertas: [
      { clave:'bajo_costo', cuantos:139, plata:-16169518.50, facturado:54879777.27,
        clientes:30, articulos:47, filas:[
        { orden:' 001', fecha:'2026-01-06', comprobante:'FAC B0000800005469',
          cliente:'SANATORIO DE PRUEBA DEL ESTE S.A.', articulo:'Pinza de prueba 36mm  PRU36',
          codigo:'PRUE0021', cantidad:18, precio:363636.3636364, costo:474804.00,
          venta:6545454.55, perdio:-2001017.45 },
        { orden:' 002', fecha:'2026-01-06', comprobante:'FAC B0000800005467',
          cliente:'SANATORIO DE PRUEBA DEL ESTE S.A.', articulo:'Pinza de prueba 36mm  PRU36',
          codigo:'PRUE0021', cantidad:13, precio:363636.3636364, costo:474804.00,
          venta:4727272.73, perdio:-1445179.27 },
        { orden:' 003', fecha:'2026-06-05', comprobante:'FAC B0000800006111',
          cliente:'OBRA SOCIAL DE PRUEBA PROVINCIAL', articulo:'Bolsa de prueba 11045 2p/cv Light 70',
          codigo:'PRUE0063', cantidad:135, precio:3938.8429752, costo:10896.08,
          venta:531743.80, perdio:-939226.60 } ] },
      { clave:'precio_disperso', cuantos:129, articulos:47, facturado:852937871.25,
        plata:64310006.24, filas:[
        { orden:' 001', mes:'2026-05-01', codigo:'PRUE0170',
          articulo:'Sonda de prueba 28412 Masc. Fr:12', clientes:5, unidades:4110,
          facturado:14491601.02, mas_barato:2194.1983459119496855,
          promedio:3525.9369878345498783, mas_caro:8593.3903333333333333, veces:3.92,
          quien_barato:'PROGRAMA DE PRUEBA PROVINCIAL',
          quien_caro:'SINDICATO DE PRUEBA ALIMENTACION "SPA"',
          pago_de_menos:4234928.88 },
        { orden:' 002', mes:'2026-07-01', codigo:'PRUE0088',
          articulo:'Bolsa de prueba 15580 ab/op', clientes:5, unidades:13830,
          facturado:40915388.43, mas_barato:2643.8016530054644809,
          promedio:2958.4518026030368764, mas_caro:9595.0413333333333333, veces:3.63,
          quien_barato:'OBRA SOCIAL DE PRUEBA PROVINCIAL',
          quien_caro:'DROGUERIA DE PRUEBA DEL NORTE S.A.',
          pago_de_menos:3454858.64 },
        { orden:' 003', mes:'2026-10-01', codigo:'PRUE0108',
          articulo:'Bolsa de prueba 5787 cerr/op 10-70 (P)', clientes:6, unidades:30460,
          facturado:45922716.38, mas_barato:1404.9586776470588235,
          promedio:1507.6400650032829941, mas_caro:3822.84, veces:2.72,
          quien_barato:'DISTRIBUIDORA DE PRUEBA CENTRAL',
          quien_caro:'COOPERATIVA DE PRUEBA FARMACEUTICA LTDA.',
          pago_de_menos:2618375.38 } ] },
      { clave:'grandes_margen_flaco', cuantos:8, facturado:3726494084.15,
        plata:156349653.26, margen_general_pct:42.59, filas:[
        { orden:' 001', cliente:'DISTRIBUIDORA DE PRUEBA CENTRAL', facturado:1397185705.17,
          facturas:29, con_costo:1392241035.75, gano:558063493.92, margen_pct:40.08,
          falta_para_el_promedio:34937221.60 },
        { orden:' 002', cliente:'HOSPITAL DE PRUEBA SAN MARTIN DEL SUR', facturado:240945137.78,
          facturas:189, con_costo:229243526.19, gano:68710996.03, margen_pct:29.97,
          falta_para_el_promedio:28931273.93 },
        { orden:' 003', cliente:'HOSPITAL DE PRUEBA PEDIATRICO', facturado:1003223422.71,
          facturas:149, con_costo:720144301.22, gano:281861751.14, margen_pct:39.14,
          falta_para_el_promedio:24871116.90 } ] }
    ]
  };
  /* EL CASO VACIO VA SIEMPRE CON SU RESPUESTA (16/11): es el que asusta, y la
     pantalla tiene que decir «Ninguno. Es una buena noticia» en vez de
     esfumar la banda entera. */
  RPC['api_ventas_alertas_v1_vacia'] = {
    ok: true, desde: '2026-01-01', hasta: '2026-12-31',
    facturado: 0, cobertura_pct: 0, margen_general_pct: 0,
    como_se_mide: 'El margen se mide solo sobre los renglones que tienen costo: 0,0% ' +
      'de lo facturado en este periodo.',
    buenas: [
      { clave:'crecieron', buena:true, cuantos:0, plata:0, contra:'01/01/2025 a 31/12/2025', filas:[] },
      { clave:'mas_deja', buena:true, cuantos:0, de_cuantos:0, plata:0, facturado:0,
        pct_de_la_ganancia:0, margen_general_pct:0, filas:[] },
      { clave:'de_donde_sale', buena:true, cuantos:0, de_cuantos:0, plata:0, facturado:0,
        ganancia_total:0, filas:[] }
    ],
    alertas: [
      { clave:'bajo_costo', cuantos:0, plata:0, facturado:0, clientes:0, articulos:0, filas:[] },
      { clave:'precio_disperso', cuantos:0, articulos:0, facturado:0, plata:0, filas:[] },
      { clave:'grandes_margen_flaco', cuantos:0, facturado:0, plata:0,
        margen_general_pct:0, filas:[] }
    ]
  };

  RPC['api_ventas_dashboard_v2'] = (function(){
    var b = RPC['api_ventas_dashboard_v1'];

    /* los AÑOS: tres, con el ultimo en curso. Salen de las mismas anclas que
       los meses y el ultimo absorbe el redondeo, asi que SUMAN. */
    var U = b.resumen.venta_universo, VM = b.resumen.venta_medida, CO = b.resumen.costo;
    var pesoA = [0.52, 0.81, 1], sumaA = pesoA[0] + pesoA[1] + pesoA[2], anios = [];
    var rU = U * 2.37, rV = VM * 2.37, rC = CO * 2.37, acU = 0, acV = 0, acC = 0;
    for (var a = 0; a < 3; a++){
      var ult = (a === 2);
      var u = ult ? Math.round((rU - acU) * 100) / 100 : Math.round(rU * pesoA[a] / sumaA * 100) / 100;
      var v = ult ? Math.round((rV - acV) * 100) / 100 : Math.round(rV * pesoA[a] / sumaA * 100) / 100;
      var c = ult ? Math.round((rC - acC) * 100) / 100 : Math.round(rC * pesoA[a] / sumaA * 100) / 100;
      acU = Math.round((acU + u) * 100) / 100; acV = Math.round((acV + v) * 100) / 100;
      acC = Math.round((acC + c) * 100) / 100;
      anios.push({ anio: 2024 + a, venta_universo: u, venta: v, costo: c,
                   margen: Math.round((v - c) * 100) / 100,
                   margen_pct: Math.round(1e4 * (v - c) / v) / 100,
                   renglones: 3100 + a * 1240 });
    }

    /* LAS OPCIONES SALEN DE LOS PROPIOS CORTES, para que un nombre que esta
       en el segmentador este tambien en la tabla de abajo. Y se rellenan
       hasta pasar las 20 en proveedor y cliente: ese es el umbral con el que
       la pantalla decide botones o campo de busqueda, asi que un juguete que
       no lo pase deja ese camino sin probar. */
    function opsDe(corte, cuantas, prefijo){
      var o = corte.totales.map(function(t){
        return { clave: t.clave, venta_universo: t.venta_universo, renglones: t.renglones };
      });
      var base = o.length ? o[o.length - 1].venta_universo : 1000;
      for (var i = o.length; i < cuantas; i++)
        o.push({ clave: prefijo + ' ' + (i + 1),
                 venta_universo: Math.round(base / (i + 1) * 100) / 100,
                 renglones: Math.max(1, 40 - i) });
      return o;
    }

    var opciones = {
      zona:      opsDe(b.zona, 0, ''),                 /* 3  -> botones  */
      provincia: opsDe(b.provincia, 0, ''),            /* 4  -> botones  */
      proveedor: opsDe(b.proveedor, 46, 'PROVEEDOR'),  /* 46 -> se escribe */
      linea:     opsDe(b.linea, 21, 'LINEA'),          /* 21 -> se escribe */
      cliente:   opsDe(b.cliente, 119, 'CLIENTE')      /* 119 -> se escribe */
    };

    /* EL NETO, QUE ES LA CIFRA DE SU RESUMEN.                 23/11/2026
       Se DERIVA del bruto con una proporcion fija de notas de credito y otra
       de debito, y se escribe en los MISMOS lugares que la funcion de verdad:
       el resumen, cada mes, cada anio y cada clave de los cinco cortes. Si el
       juguete no lo trajera, la columna «Venta neta» de las tablas saldria
       `undefined` y ninguna puerta podria verlo — el golpe del 10/11 con el
       Tablero, escrito en el CLAUDE.md desde entonces.
       Lo que las puertas pueden mirar con esto: que neto = facturado + notas
       en cada renglon, y que las notas de credito sean NEGATIVAS. */
    var P_NC = -0.01121, P_ND = 0.0000667;
    function conNotas(o, bruto){
      var nc = Math.round(bruto * P_NC * 100) / 100;
      var nd = Math.round(bruto * P_ND * 100) / 100;
      o.notas_credito = nc; o.notas_debito = nd;
      o.notas = Math.round((nc + nd) * 100) / 100;
      o.neto  = Math.round((bruto + nc + nd) * 100) / 100;
      return o;
    }

    var r = {}; for (var k in b) if (Object.prototype.hasOwnProperty.call(b, k)) r[k] = b[k];
    r.anios = anios.map(function(x){ return conNotas(x, x.venta_universo); });
    r.resumen = conNotas(Object.assign({}, b.resumen), b.resumen.venta_universo);
    r.meses = b.meses.map(function(m){
      return conNotas(Object.assign({}, m), m.venta_universo); });
    /* LA MATRIZ clave x anio, que es la tabla de su hoja RESUMEN.  23/11/2026
       Se reparte el neto de cada clave entre los MISMOS tres anios que ya usa
       el bloque `anios`, con el ultimo absorbiendo el redondeo para que las
       filas SUMEN su total. Sin esto la pantalla pintaria «Ninguno» y ninguna
       puerta podria verlo — el golpe del 10/11 con el Tablero, textual. */
    for (var dd = 0; dd < 5; dd++){
      var cl = ['zona','provincia','proveedor','linea','cliente'][dd];
      var tt = b[cl].totales.map(function(t){
                 return conNotas(Object.assign({}, t), t.venta_universo); });
      var mx = [];
      tt.forEach(function(t){
        var ac = 0;
        anios.forEach(function(x, i){
          var ult = (i === anios.length - 1);
          var v = ult ? Math.round((t.neto - ac) * 100) / 100
                      : Math.round(t.neto * pesoA[i] / sumaA * 100) / 100;
          ac = Math.round((ac + v) * 100) / 100;
          mx.push({ clave: t.clave, anio: x.anio,
                    facturado: v, notas: 0, neto: v });
        });
      });
      r[cl] = { serie: b[cl].serie, totales: tt, matriz: mx };
    }
    r.opciones = opciones;
    r.netas_por_que = null;
    r.tramo_igual = false;
    /* COBERTURA DESPAREJA A PROPOSITO: el primer anio corto y los otros dos
       enteros, que es el caso de SU hoja RESUMEN -4 meses contra 12- y el
       unico en el que la pantalla tiene que pintar el aviso. Con los tres
       iguales ese renglon no lo mira nadie: el golpe del 14/11 con la fila de
       totales, que paso «0 fallas» sin haber mirado una sola. */
    r.cobertura = anios.map(function(x, i){
      return { anio: x.anio,
               desde: (i === 0 ? x.anio + '-09-02' : x.anio + '-01-02'),
               hasta: x.anio + '-12-31',
               meses: (i === 0 ? 4.0 : 12.0) };
    });
    r.elegido = { zona: [], provincia: [], proveedor: [], linea: [], cliente: [] };
    return r;
  })();

  RPC['api_ventas_dashboard_v2_filtrado'] = (function(){
    var b = RPC['api_ventas_dashboard_v2'];
    var r = {}; for (var k in b) if (Object.prototype.hasOwnProperty.call(b, k)) r[k] = b[k];
    /* con un segmentador puesto la base NO puede dar la venta neta: una
       cabecera de comprobante no tiene proveedor ni linea. */
    r.netas = null;
    r.netas_por_que = 'Con un segmentador puesto no se puede mostrar la venta neta: ' +
      'las notas de credito se miden por las cabeceras de los comprobantes, y una ' +
      'cabecera no tiene proveedor ni linea. Saca los segmentadores para verla.';
    r.elegido = { zona: [b.opciones.zona[0].clave], provincia: [],
                  proveedor: [b.opciones.proveedor[0].clave], linea: [], cliente: [] };
    return r;
  })();

  RPC['api_ventas_dashboard_v2_vacia'] = (function(){
    var b = RPC['api_ventas_dashboard_v1_vacia'];
    var r = {}; for (var k in b) if (Object.prototype.hasOwnProperty.call(b, k)) r[k] = b[k];
    r.anios = [];
    r.cobertura = [];
    r.tramo_igual = false;
    /* EN CERO, NO EN `undefined`: la funcion de verdad devuelve estas cuatro
       SIEMPRE, aunque no haya una sola venta. Dejarlas afuera haria que la
       tarjeta «Venta neta» pintara «sin costo» en el caso vacio, que es un
       caso que la base no puede producir. */
    r.resumen = Object.assign({}, b.resumen,
      { notas: 0, notas_credito: 0, notas_debito: 0, neto: 0 });
    /* y los cinco cortes con la matriz VACIA: la tabla tiene que decir
       «Ninguno» con el motivo, no esfumarse (16/11). */
    for (var dv = 0; dv < 5; dv++){
      var cv = ['zona','provincia','proveedor','linea','cliente'][dv];
      r[cv] = Object.assign({}, b[cv] || {}, { matriz: [] });
    }
    r.opciones = { zona: [], provincia: [], proveedor: [], linea: [], cliente: [] };
    r.netas_por_que = null;
    r.elegido = { zona: [], provincia: [], proveedor: [], linea: [], cliente: [] };
    return r;
  })();

  window.__LLAMADAS = [];

  /* FIXTURES DEL CONTROL — 29/10/2026.
     Para que el control pueda VER el recorte hay que darle algo mas grande
     que el tope. Dos cosas:
       1. `__prueba_tope__`: 2.500 filas minimas, para probar el puente
          `rpcTodo` solo, sin depender de ninguna pantalla.
       2. el detalle de Ventas inflado a 2.500 renglones, para probarlo
          de punta a punta: la grilla tiene que mostrar los 2.500 y el
          Excel tiene que bajarlos.
     Sin esto el juguete tenia 50 filas y jamas podia pasar el tope. */
  /* 5.108 = los renglones REALES de 2026 que devuelve la base. El juguete
     tiene que ser tan grande como la realidad, o el control no prueba nada. */
  var TOPE_PRUEBA = 5108;
  RPC['__prueba_tope__'] = (function(){
    var a = [];
    for (var i = 0; i < TOPE_PRUEBA; i++) a.push({ n: i });
    return a;
  })();
  if (Array.isArray(RPC['api_ventas_fact_informe']) && RPC['api_ventas_fact_informe'].length){
    var base = RPC['api_ventas_fact_informe'], inflado = [];
    for (var k = 0; k < TOPE_PRUEBA; k++){
      var f = {}, o = base[k % base.length];
      for (var c in o) if (Object.prototype.hasOwnProperty.call(o, c)) f[c] = o[c];
      f.renglon = k + 1;
      inflado.push(f);
    }
    RPC['api_ventas_fact_informe'] = inflado;
  }

  /* LOS DOS SUBDIARIOS — EL JUGUETE NO LOS TENIA.            14/11/2026
     Y por eso la puerta 12 paso hoy con 0 fallas SIN HABER MIRADO UNA SOLA
     FILA DE TOTALES: las dos unicas pantallas del panel que tienen <tfoot>
     son estas, el juguete no contestaba su funcion, la pantalla pintaba su
     cartel de error, no aparecia ningun boton de Excel, y la puerta las dio
     por buenas. Es textual el golpe del 10/11 -el Tablero nueve horas caido
     con doce puertas alrededor- y esta escrito en CLAUDE.md: "Si agregas un
     campo al resumen, agregalo tambien al juguete, o el control no puede ver
     que la pantalla lo pinta como undefined".

     DE DONDE SALEN ESTAS FILAS, PARA QUE NADIE LAS CONFUNDA CON DATOS. Los
     NOMBRES de las columnas son los medidos en el catalogo de la base hoy
     (pg_get_function_result de api_subdiario_compras_v3 y _ventas_v4): 23 y
     18 columnas, esos nombres y no otros. Los VALORES los genera este codigo
     -no son de DISSAN y no se transcribieron a mano, que es la falta del
     13/11-. Lo que tienen que cumplir es lo unico que el control mira: que la
     columna sea del tipo que la pantalla espera, que haya plata en todas las
     numericas para que el total no de cero, y que los controles den distinto
     de cero en algunos renglones para que las tarjetas no queden todas en
     verde por falta de datos. La cantidad de renglones es la real de octubre
     2024 medida contra la base: 289 en compras. */
  var SD_COLS_COMPRAS = ['exento','neto_21','neto_27','neto_105','iva_21','iva_27',
    'iva_105','perc_iva_3','perc_ib_mza','perc_ib_sl','imp_debitos','imp_creditos',
    'sircreb','otros_imp'];
  var SD_COLS_VENTAS  = ['exento','neto_21','neto_105','iva_21','iva_105',
    'perc_iibb_sl','perc_iibb_mza'];

  function sdRedondo(n){ return Math.round(n * 100) / 100; }

  RPC['api_subdiario_compras_v3'] = (function(){
    var a = [], i;
    for (i = 0; i < 289; i++){
      var f = { fecha: '2024-10-' + String((i % 28) + 1).padStart(2,'0'),
                proveedor: 'PROVEEDOR DE PRUEBA ' + (i % 37),
                cuit: '30-' + String(10000000 + i * 7919).slice(0,8) + '-' + (i % 10),
                tipo: (i % 23 === 0) ? 'N/C' : 'FAC',
                numero: 'A' + String(1 + (i % 9)).padStart(4,'0')
                      + String(100000 + i * 13).slice(0,10) };
      for (var c = 0; c < SD_COLS_COMPRAS.length; c++) f[SD_COLS_COMPRAS[c]] = 0;
      var neto = sdRedondo(1000 + (i * 7919) % 2800000 + (i % 100) / 100);
      if (i % 11 === 0){ f.neto_105 = neto; f.iva_105 = sdRedondo(neto * 0.105); }
      else if (i % 17 === 0){ f.exento = neto; }
      else { f.neto_21 = neto; f.iva_21 = sdRedondo(neto * 0.21); }
      if (i % 29 === 0) f.perc_ib_mza = sdRedondo(neto * 0.015);
      if (i % 31 === 0) f.perc_iva_3  = sdRedondo(neto * 0.03);
      if (i % 41 === 0) f.sircreb     = sdRedondo(neto * 0.005);
      f.imp_total = sdRedondo(f.exento + f.neto_21 + f.neto_27 + f.neto_105
                            + f.iva_21 + f.iva_27 + f.iva_105
                            + f.perc_iva_3 + f.perc_ib_mza + f.perc_ib_sl
                            + f.imp_debitos + f.imp_creditos + f.sircreb + f.otros_imp);
      if (f.tipo === 'N/C'){
        for (var d = 0; d < SD_COLS_COMPRAS.length; d++)
          f[SD_COLS_COMPRAS[d]] = sdRedondo(-f[SD_COLS_COMPRAS[d]]);
        f.imp_total = sdRedondo(-f.imp_total);
      }
      f.control_iva   = 0;
      f.control_total = (i % 53 === 0) ? 0.01 : 0;      /* alguno que grite */
      f.control_neto  = (i % 7  === 0) ? -0.02 : 0;     /* la deriva explicada */
      a.push(f);
    }
    return a;
  })();

  /* LA v4: EL SUBDIARIO CON LA IMPUTACION ADENTRO.               16/11/2026
     Pedido por DISSAN: la imputacion EN el subdiario y no en un reporte
     aparte. La v4 devuelve lo mismo que la v3 mas `imputacion` y
     `imputacion_de_donde`, asi que el juguete la arma DE la v3 y le agrega
     las dos: si maniana cambia el subdiario, cambian las dos juntas y no se
     separan con el tiempo (30/10).
     LAS TRES PROCEDENCIAS MEDIDAS EN LA BASE, en esta proporcion, para que el
     control vea las tres y no solo la comoda: tipo de gasto · cuenta del
     asiento · sin contabilizar. */
  RPC['api_subdiario_compras_v4'] = (function(){
    var G = ['AGUA','LIMPIEZA','FLETES','PAPELERIA','ENERGIA ELECTRICA'];
    var C = ['Mercadería Gravada','Combustibles y Lubricantes','Estacionamiento',
             'Comidas','Refrigerios al Personal'];
    return RPC['api_subdiario_compras_v3'].map(function(f, i){
      var o = {}, k;
      for (k in f) if (Object.prototype.hasOwnProperty.call(f, k)) o[k] = f[k];
      /* LAS DOS COLUMNAS NO DICEN LO MISMO: `de_donde` es la FUENTE, y si no
         hay imputacion no hay fuente, asi que va «—». La primera version
         repetia «sin contabilizar» en las dos y se veia como ruido apenas
         abri la pantalla. */
      if (i % 13 === 0){ o.imputacion = 'sin contabilizar'; o.imputacion_de_donde = '—'; }
      else if (i % 5 === 0){ o.imputacion = C[i % C.length];
                             o.imputacion_de_donde = 'cuenta del asiento'; }
      else { o.imputacion = G[i % G.length]; o.imputacion_de_donde = 'tipo de gasto'; }
      return o;
    });
  })();
  /* Y SU CASO VACIO, que es la regla desde hoy: al agregar una respuesta al
     juguete va tambien la vacia, o el control nunca ve la pantalla sin datos
     -que es la que asusta-. */
  RPC['api_subdiario_compras_v4_vacia'] = [];

  /* LA v5: EL COMPROBANTE SIN NADA DE IVA VA ENTERO A EXENTO.    16/11/2026
     Se arma DE la v4 -una sola copia, 30/10- y le PLANTA el caso que el
     juguete nunca habia tenido y que por eso ninguna puerta podia ver: un
     comprobante exento mal tipeado en Tango, con los tres netos y los tres
     IVA en cero y toda la plata en EXENTO. Sin esta fila el control pasa sin
     haber mirado nunca el renglon que origino el arreglo -es el golpe del
     10/11 con el Tablero y el del 14/11 con la fila de totales-.
     control_neto y control_total van en CERO en esa fila, que es justamente
     lo que el arreglo tiene que lograr. */
  RPC['api_subdiario_compras_v5'] = (function(){
    return RPC['api_subdiario_compras_v4'].map(function(f, i){
      var o = {}, k;
      for (k in f) if (Object.prototype.hasOwnProperty.call(f, k)) o[k] = f[k];
      if (i % 29 === 0){
        o.exento = sdRedondo(o.neto_21 + o.neto_27 + o.neto_105 + o.exento
                             + o.iva_21 + o.iva_27 + o.iva_105);
        o.neto_21 = 0; o.neto_27 = 0; o.neto_105 = 0;
        o.iva_21  = 0; o.iva_27  = 0; o.iva_105  = 0;
        o.imp_total = sdRedondo(o.exento + o.perc_iva_3 + o.perc_ib_mza + o.perc_ib_sl
                                + o.imp_debitos + o.imp_creditos + o.sircreb + o.otros_imp);
        o.control_iva = 0; o.control_total = 0; o.control_neto = 0;
      }
      return o;
    });
  })();
  RPC['api_subdiario_compras_v5_vacia'] = [];

  /* el detalle por tipo de gasto, misma regla: nombres medidos del catalogo,
     valores generados. 171 = los renglones reales de octubre 2024. */
  RPC['api_subdiario_compras_gastos_v1'] = (function(){
    var G = ['AGUA','LIMPIEZA','FLETES','PAPELERIA','ENERGIA ELECTRICA','TELEFONIA',
             'HONORARIOS PROFESIONALES','MANTENIMIENTO DE RODADOS','SEGUROS','ALQUILERES'];
    var a = [], i;
    for (i = 0; i < 171; i++){
      var sin = sdRedondo(2000 + (i * 5209) % 1900000 + (i % 100) / 100);
      var iva = sdRedondo(sin * 0.21);
      var otr = (i % 6 === 0) ? sdRedondo(sin * 0.02) : 0;
      a.push({ imputacion: G[i % G.length],
               fecha: '2024-10-' + String((i % 28) + 1).padStart(2,'0'),
               tipo: (i % 21 === 0) ? 'N/C' : 'FAC',
               numero: 'A' + String(1 + (i % 7)).padStart(4,'0')
                     + String(300000 + i * 19).slice(0,10),
               n_interno: String(8000 + i),
               cod_pro: String(100 + (i % 83)),
               razon_social: 'PROVEEDOR DE PRUEBA ' + (i % 83),
               sin_imp: sin, iva: iva, otros_imp: otr,
               tot_gral: sdRedondo(sin + iva + otr) });
    }
    return a;
  })();

  /* LA v2 DEL DETALLE: LAS DOS FECHAS.                          04/12/2026
     Se arma DE la v1 -una sola copia, 30/10- y le cambia la columna `fecha`
     por las dos que pidio DISSAN: `fecha_emis` y `fecha_cont`. Y le PLANTA
     el caso que origina el cambio y que la v1 no podia tener: un comprobante
     cuya EMISION cae en un mes ANTERIOR al del recorte -1 de cada 9, que es
     la proporcion real medida: 18 de 171 en octubre 2024-. Sin esa fila el
     control pasa sin haber visto nunca el renglon del que se trata todo
     esto. La fecha contable es siempre >= la de emision: medido sobre los
     15.657 comprobantes de compra, la emision NUNCA es posterior. */
  RPC['api_subdiario_compras_gastos_v2'] = (function(){
    return RPC['api_subdiario_compras_gastos_v1'].map(function(f, i){
      var o = {}, k;
      for (k in f) if (Object.prototype.hasOwnProperty.call(f, k)) o[k] = f[k];
      o.fecha_cont = f.fecha;
      o.fecha_emis = (i % 9 === 0)
        ? '2024-0' + (8 + (i % 2)) + '-' + String((i % 28) + 1).padStart(2,'0')
        : f.fecha;
      delete o.fecha;
      return o;
    });
  })();
  /* Y SU CASO VACIO, que es la regla desde el 16/11: al agregar una
     respuesta al juguete va tambien la vacia, o el control nunca ve la
     pantalla sin datos -que es la que asusta-. */
  RPC['api_subdiario_compras_gastos_v2_vacia'] = [];

  RPC['api_subdiario_ventas_v4'] = (function(){
    var a = [], i;
    var JUR = ['MENDOZA','SAN JUAN','SAN LUIS','BUENOS AIRES'];
    for (i = 0; i < 250; i++){
      var f = { fecha: '2024-10-' + String((i % 28) + 1).padStart(2,'0'),
                jurisdiccion: JUR[i % JUR.length],
                mayor_menor: (i % 9 === 0) ? 'Menor' : 'Mayor',
                cliente: 'CLIENTE DE PRUEBA ' + (i % 29),
                cuit: '30-' + String(20000000 + i * 6007).slice(0,8) + '-' + (i % 10),
                tipo: (i % 19 === 0) ? 'DVM' : 'FAC',
                comprobante: String(1 + (i % 5)).padStart(4,'0')
                           + String(200000 + i * 17).slice(0,8) };
      for (var c = 0; c < SD_COLS_VENTAS.length; c++) f[SD_COLS_VENTAS[c]] = 0;
      var neto = sdRedondo(5000 + (i * 6007) % 4200000 + (i % 100) / 100);
      if (i % 13 === 0){ f.neto_105 = neto; f.iva_105 = sdRedondo(neto * 0.105); }
      else { f.neto_21 = neto; f.iva_21 = sdRedondo(neto * 0.21); }
      if (i % 23 === 0) f.perc_iibb_mza = sdRedondo(neto * 0.02);
      if (i % 37 === 0) f.perc_iibb_sl  = sdRedondo(neto * 0.01);
      f.importe = sdRedondo(f.exento + f.neto_21 + f.neto_105 + f.iva_21 + f.iva_105
                          + f.perc_iibb_sl + f.perc_iibb_mza);
      if (f.tipo === 'DVM'){
        for (var d = 0; d < SD_COLS_VENTAS.length; d++)
          f[SD_COLS_VENTAS[d]] = sdRedondo(-f[SD_COLS_VENTAS[d]]);
        f.importe = sdRedondo(-f.importe);
      }
      f.control_iva     = 0;
      f.control_importe = (i % 5 === 0) ? 0.03 : 0;     /* los B redondos */
      f.control_neto    = (i % 6 === 0) ? -0.01 : 0;
      a.push(f);
    }
    return a;
  })();

  /* LA v5 DE VENTAS: EL IMPORTE ES EL TOTAL PROPIO DE TANGO.     16/11/2026
     Se arma DE la v4 -una sola copia, 30/10- y le PLANTA el caso que el
     juguete no tenia: el comprobante B con total REDONDO, donde las partes
     NO vuelven a dar el total porque Tango fija el precio al consumidor
     final y despeja el neto hacia atras. Hasta hoy el juguete componia el
     importe sumando las partes, asi que SIEMPRE cerraba y el control nunca
     veia el unico caso en que no cierra.
     El desvio va de pocos pesos a proposito: tiene que quedar MUY por debajo
     del corte de la puerta (hueco > $1 Y > 1% del renglon). Medido sobre la
     base real, el peor de 2026 es 0,0062% del comprobante. */
  RPC['api_subdiario_ventas_v5'] = (function(){
    return RPC['api_subdiario_ventas_v4'].map(function(f, i){
      var o = {}, k;
      for (k in f) if (Object.prototype.hasOwnProperty.call(f, k)) o[k] = f[k];
      if (i % 5 === 0){
        var desvio = sdRedondo(((i % 7) + 1) * 1.37);
        o.importe = sdRedondo(o.importe - desvio);
        o.control_importe = desvio;
      }
      return o;
    });
  })();
  RPC['api_subdiario_ventas_v5_vacia'] = [];

  /* api_listas_armar_v2 — el armado del archivo para Tango.      15/11/2026
     POR QUE EXISTE. Hasta hoy el juguete NO contestaba ninguna funcion de
     listas.html, asi que el bloque "Los articulos que vienen por bulto" no lo
     pintaba ninguna puerta: es textual el golpe del 10/11 —una pantalla que
     ninguna puerta abre CON DATOS no esta controlada— y el del 14/11 con la
     fila de totales. Si maniana alguien le cambia el nombre a una clave del
     resumen, la pantalla pinta `undefined` y nadie se entera.
     Las CLAVES salen medidas de la funcion viva (su salida leida el 15/11 con
     la sesion del usuario); los VALORES los genera este codigo, y queda
     declarado aca: transcribir no es copiar (13/11).
     Las tres ramas del bloque, a proposito, una por renglon: uno que Tango
     tiene POR BULTO (el precio se corrige), uno SIN precio previo (viaja por
     unidad y se declara sin control) y uno normal por unidad. */
  /* EL CASO VACIO, QUE NINGUNA PUERTA HABIA VISTO NUNCA.        16/11/2026
     POR QUE EXISTE. El juguete contestaba SIEMPRE el caso lleno —por_caja con
     3 filas y avisos con 1— asi que la puerta 17 jamas vio como queda la
     pantalla cuando una seccion esta VACIA. El 16/11 el usuario abrio Listas
     con ICU (42 de 42 entran, 0 por bulto, 0 afuera), las dos secciones se
     esfumaron, y pregunto que le habia sacado. No le habia sacado nada: la
     pantalla callaba. Es textual el golpe del 14/11 con la fila de totales —un
     control que pasa sin haber mirado nunca el caso que importa— y el del
     10/11. Con CONTROL_LISTA=vacia el juguete contesta el caso de ICU. */
  RPC['api_listas_armar_v2_vacia'] = (function(){
    var enc = ['Cód. Artículo','Descripción artículo','Descripción adicional artículo',
               'Sinónimo','Cód. Lista','Desc. Lista','Moneda','Unidad','Precio','Bonif.',
               'Fecha vigencia desde','Fecha vigencia hasta'];
    var VIG = '01/11/2026', HASTA = '31/12/2026', filas = [], i;
    for (i = 0; i < 42; i++){
      filas.push(['ICU' + String(1000 + i), 'Set Primario de juguete ' + i, 'IXU MEDICAL',
                  String(14000 + i), '8', 'IXU MEDICAL', 'PESOS', 'UNI',
                  sdRedondo(900 + (i * 4567) % 60000), 0, VIG, HASTA]);
    }
    return {
      ok: true,
      lista: { id: 9, proveedor: 'IXU MEDICAL', cuit: '30-71168743-9', codigo_lista: '8',
               desc_lista: 'IXU MEDICAL', moneda: 'PESOS', moneda_tango: 'PESOS',
               vigencia: VIG, vigencia_hasta: HASTA, regla: 'precio de lista',
               tipo_regla: 'directo', factor: 1 },
      encabezado: enc,
      filas: filas,
      avisos: [],       /* 0 afuera */
      por_caja: [],     /* 0 por bulto */
      /* 0 gemelos y 0 sinonimos con espacio, A PROPOSITO: este es el caso
         VACIO, y existe para que la puerta vea como queda la pantalla cuando
         una seccion no tiene nada. Medido el 08/12 con ICU: 42 de 42 entran,
         0 por bulto, 0 gemelos. La seccion «los que van dos veces» tiene que
         aparecer igual y decir «ninguno».                        08/12/2026 */
      gemelos: [],
      sinonimo_con_espacio: [],
      resumen: { leidas: filas.length, entran: filas.length, afuera: 0,
                 en_el_archivo: filas.length,
                 por_caja_que_entran: 0, corregidos_por_bulto: 0,
                 gemelos_por_unidad: 0, sinonimos_con_espacio: 0,
                 por_bulto_sin_control: 0, dif_costo_contra_la_lectura: 0,
                 sin_codigo_de_lista: false, vigencia_ya_vencida: false,
                 dias_vencida: 0, regla_pendiente: false },
      por_que_queda_afuera: {}
    };
  })();

  RPC['api_listas_armar_v2'] = (function(){
    var enc = ['Cód. Artículo','Descripción artículo','Descripción adicional artículo',
               'Sinónimo','Cód. Lista','Desc. Lista','Moneda','Unidad','Precio','Bonif.',
               'Fecha vigencia desde','Fecha vigencia hasta'];
    var FACTOR = 0.72, VIG = '01/07/2026', HASTA = '31/07/2026';
    var filas = [], pc = [], gem = [], espacio = [], i, precioUnidad, uBulto, art, sin;
    for (i = 0; i < 40; i++){
      art = 'JUG' + String(1000 + i);
      sin = String(10000 + i * 7);
      precioUnidad = sdRedondo((1500 + (i * 6007) % 90000) * FACTOR);
      uBulto = (i % 7 === 0) ? 30 : ((i % 5 === 0) ? 10 : 1);
      var porBulto = (i === 0), sinControl = (i === 5);
      /* EL PRECIO DEL BULTO LO PUBLICA LA LISTA, Y NO ES unidad x unidades.
                                                               08/12/2026
         Antes el juguete escribia sdRedondo(precioUnidad * uBulto), o sea
         LA REGLA INVENTADA DEL 15/11 que DISSAN encontro: asi la puerta no
         podia ver nunca el camino de verdad. Medido sobre los 240 renglones
         por bulto de COLOPLAST: en 183 el precio de caja que publica el PDF
         NO es la cuenta, y la peor diferencia es $0,58 (33146 publica
         $118.656,32 contra $118.656,90 de la multiplicacion). Asi que acá
         va la cuenta MENOS unos centavos, que es la forma medida del dato.
         Y uno —i === 35— SIN precio de bulto publicado, que es el caso que
         obliga a declarar en vez de inventar. */
      var sinCaja  = (i === 35);
      var precioCaja = (uBulto > 1 && !sinCaja)
        ? sdRedondo(precioUnidad * uBulto - 0.37) : null;
      var viaja = (porBulto && precioCaja !== null) ? precioCaja : precioUnidad;
      filas.push([art, 'Articulo de juguete ' + i, null, sin, '4', 'COLOTESTA', 'PESOS',
                  (uBulto > 1 ? 'CAJ' : 'UNI'), viaja, 0, VIG, HASTA]);
      if (porBulto || sinControl || sinCaja || (uBulto > 1 && i === 10)){
        pc.push({ cod_articulo: art, sinonimo: sin, unidad: (uBulto > 1 ? 'CAJ' : 'UNI'),
                  unidades_caja: uBulto, precio_unidad: precioUnidad,
                  precio_caja: precioCaja,
                  sin_precio_de_caja: (uBulto > 1 && precioCaja === null),
                  /* NI UN PRECIO DE TANGO, IGUAL QUE LA BASE.          10/12/2026
                     El juguete mandaba precio_prev, precio_que_viaja y
                     va_por_bulto, que la base saco hoy porque salian de cpa44 —el
                     precio que Tango ya tenia cargado— y DISSAN dijo «no traigas
                     ningun precio de Tango». Si el juguete siguiera mandandolos,
                     la pantalla los pintaria contra el juguete y las puertas no
                     podrian ver que en produccion ya no estan: es textual el golpe
                     del 20/11, cuando el juguete le mentia al menu diez dias. */
                  veredicto: (uBulto > 1 && precioCaja === null)
                    ? 'la lista NO PUBLICA el precio del bulto: viaja el de la unidad'
                    : (uBulto > 1
                        ? 'la lista publica los dos precios: el de la unidad y el del bulto'
                        : 'la caja trae una sola unidad') });
      }
      /* el hermano por unidad, en los que vienen por bulto: es el caso Brava */
      if (uBulto > 1 && gem.length < 3){
        gem.push({ base_sinonimo: sin, sinonimo: sin + 'U',
                   cod_articulo: art + 'U', unidad: 'UNI',
                   descripcion: 'Articulo de juguete ' + i + ' por unidad',
                   precio_por_unidad: precioUnidad });
      }
    }
    /* y dos con el espacio adentro del codigo, como los guarda Tango en 353
       sinonimos de 37 proveedores (medido el 08/12) */
    espacio.push({ cod_articulo: 'JUG9001', sinonimo: 'CA 9', sin_espacio: 'CA9',
                   descripcion: 'Sonda de juguete con espacio en el codigo' });
    espacio.push({ cod_articulo: 'JUG9002', sinonimo: 'G 63M', sin_espacio: 'G63M',
                   descripcion: 'Tubo de juguete con espacio en el codigo' });
    return {
      ok: true,
      lista: { id: 6, proveedor: 'COLOTESTA', cuit: '30-69161838-9', codigo_lista: '4',
               desc_lista: 'COLOTESTA', moneda: 'PESOS', moneda_tango: 'PESOS',
               vigencia: VIG, vigencia_hasta: HASTA,
               regla: 'precio minorista unitario sin IVA menos 28%',
               tipo_regla: 'descuento', factor: FACTOR },
      encabezado: enc,
      filas: filas.concat(gem.map(function (g){
                 return [g.cod_articulo, g.descripcion, null, g.sinonimo, '4', 'COLOTESTA',
                         'PESOS', g.unidad, g.precio_por_unidad, 0, VIG, HASTA]; }))
             .concat(espacio.map(function (e){
                 return [e.cod_articulo, e.descripcion, null, e.sinonimo, '4', 'COLOTESTA',
                         'PESOS', 'UNI', sdRedondo(1234.5), 0, VIG, HASTA]; })),
      avisos: [{ cod_proveedor: '99999', descripcion: 'Uno que no esta en Tango',
                 precio_lista: 1234.5, cod_articulo: null, porque: 'sin alta en Tango' },
               /* el motivo nuevo del 08/12, para que la puerta lo vea pintado:
                  el codigo engancha con un articulo de OTRO proveedor. */
               { cod_proveedor: '1683', descripcion: 'Uno que es de otro laboratorio',
                 precio_lista: 4541.42, cod_articulo: '3M00020',
                 porque: 'el codigo engancha con un articulo que Tango le da a OTRO proveedor (112): se carga a mano' }],
      por_caja: pc,
      /* LOS DOS CASOS NUEVOS DEL 08/12, EN EL CASO LLENO.
         gemelos: el hermano por unidad, con el sinonimo terminado en U.
         sinonimo_con_espacio: los que Tango guarda con un espacio adentro
         (CA 9, G 63M), que el archivo manda tal cual y la pantalla declara.
         Si el juguete no los trajera, la puerta no podria ver nunca esas dos
         secciones pintadas — es el golpe del 10/11 con el Tablero. */
      gemelos: gem,
      sinonimo_con_espacio: espacio,
      resumen: { leidas: filas.length + 2, entran: filas.length, afuera: 2,
                 en_el_archivo: filas.length + gem.length + espacio.length,
                 por_caja_que_entran: pc.length,
                 /* LOS DOS CONTADORES SALEN DE LO QUE PUBLICA LA LISTA, no de
                    comparar contra cpa44 como hasta hoy.           10/12/2026 */
                 corregidos_por_bulto: pc.filter(function(x){ return x.precio_caja !== null; }).length,
                 gemelos_por_unidad: gem.length,
                 sinonimos_con_espacio: espacio.length,
                 por_bulto_sin_control: pc.filter(function(x){ return x.sin_precio_de_caja; }).length,
                 dif_costo_contra_la_lectura: 0,
                 /* en true a proposito: es la unica forma de que alguna puerta
                    pinte el aviso de "este archivo no se puede subir todavia".
                    Medido sobre LECTUS, que esta en dolares y no tiene lista en
                    Tango: 23 leidos, 18 entran, Cod. Lista en null. 15/11/2026 */
                 sin_codigo_de_lista: true,
                 /* vencida a proposito, por lo mismo: medido el 15/11, las 14
                    listas configuradas salian con la ventana ya cerrada —de 74
                    a 960 dias atras— porque la fecha vivia en una
                    configuracion que nadie movia. Un precio cargado fuera de
                    su ventana entra y no rige. */
                 vigencia_ya_vencida: true, dias_vencida: 108,
                 regla_pendiente: false },
      por_que_queda_afuera: { 'sin alta en Tango': 1,
        'el codigo engancha con un articulo que Tango le da a OTRO proveedor (112): se carga a mano': 1 }
    };
  })();

  /* ===== LA FICHA DE LAS 598 TABLAS DE TANGO =====              11/12/2026
     La pantalla `base.html` muestra una fila por tabla y, al lado, LA COLUMNA
     QUE DICE QUE LE FALTA. El caso que importa de verdad es el que tiene algo
     pendiente, porque es el que pinta el cartel rojo y la seccion «Lo que
     falta»: por eso el caso LLENO trae una tabla con `falta`, una sin control
     («SIN NADA») y una que no lee nadie. Si el juguete contestara siempre
     «todo completo», la puerta nunca veria el cartel rojo — que es el golpe
     del 16/11 con Listas y el del 14/11 con la fila de totales. */
  RPC['api_base_ficha_v1'] = {
    resumen: { tablas:4, filas:265000, campos:140, ficha_completa:3,
               con_algo_que_falta:1, control_directo:1, control_indirecto:1,
               declaradas:1, sin_nada:1, las_lee_el_panel:2, no_las_lee_nadie:1,
               medido_en:'11/12/2026 13:57' },
    tablas: [
      { tabla:'GVA12', filas:23544, campos:141,
        que_registra:'Cabecera de los comprobantes de venta a clientes.',
        clave:'t_comp, n_comp', relaciones:37, relacion_declarada:null, duplicados:0,
        cols_fecha:6, fechas_viejas:23146, fechas_futuras:1,
        como_se_controla:'directo',
        contra_que:'ventas_2026_vs_contabilidad, iva_ventas_01_vs_contabilidad',
        que_seria:null, la_leen:31, la_lee_el_panel:true,
        quien_la_lee:'public.api_ventas_netas_v1, public.vista_margen_v2_oc', falta:null },
      { tabla:'GVA42', filas:19512, campos:22,
        que_registra:'Desglose de impuestos de cada comprobante de venta.',
        clave:'id_gva42', relaciones:8, relacion_declarada:null, duplicados:0,
        cols_fecha:0, fechas_viejas:0, fechas_futuras:0,
        como_se_controla:'indirecto',
        contra_que:'iva_ventas_01_vs_contabilidad',
        que_seria:null, la_leen:4, la_lee_el_panel:true,
        quien_la_lee:'public.api_subdiario_ventas_v3 (paso 1)', falta:null },
      { tabla:'BANCO', filas:78, campos:28,
        que_registra:'Lista maestra de bancos y entidades financieras.',
        clave:'cod_banco', relaciones:4, relacion_declarada:null, duplicados:0,
        cols_fecha:0, fechas_viejas:0, fechas_futuras:0,
        como_se_controla:'declarada',
        contra_que:'MAESTRO: su contenido ES la referencia; no hay papel de afuera contra que compararlo.',
        que_seria:'ninguna. Si algun dia se cruza con el padron del BCRA, ahi hay fuente.',
        la_leen:4, la_lee_el_panel:true, quien_la_lee:'public.api_tesoreria_cuentas_v2', falta:null },
      { tabla:'UNA_TABLA_SIN_CONTROL', filas:1866, campos:9,
        que_registra:'Caso de prueba: una tabla a la que le falta algo.',
        clave:null, relaciones:0, relacion_declarada:null, duplicados:12,
        cols_fecha:1, fechas_viejas:0, fechas_futuras:0,
        como_se_controla:'SIN NADA', contra_que:null, que_seria:null,
        la_leen:0, la_lee_el_panel:false, quien_la_lee:null,
        falta:'12 filas repetidas sin declarar · sin relaciones confirmadas y sin declarar · sin control de afuera y sin declarar por que' }
    ]
  };

  /* EL CASO VACIO ESCRITO A MANO (16/11): vaciar las listas anidadas no
     alcanza, porque `resumen` es una fila de numeros sin ninguna lista
     adentro y «sin datos» quedaria identico a «con datos». Aca el caso vacio
     es el de una base que todavia no se midio: la pantalla tiene que decirlo,
     no pintar ceros como si estuviera todo bien. */
  RPC['api_base_ficha_v1_vacia'] = {
    resumen: { tablas:0, filas:0, campos:0, ficha_completa:0, con_algo_que_falta:0,
               control_directo:0, control_indirecto:0, declaradas:0, sin_nada:0,
               las_lee_el_panel:0, no_las_lee_nadie:0, medido_en:null },
    tablas: []
  };

  /* LAS CLAVES, MEDIDAS Y NO ESCRITAS A MANO.                    16/11/2026
     Para que un control pueda decir "probe estas N respuestas" sin que yo
     tipee la lista -la falta del 14/10 con las calidades, la del 14/11 con
     las tres listas de clases-. */
  window.__RPC_CLAVES = Object.keys(RPC);

  /* ================= EL CASO VACIO =================            16/11/2026
     HOY el usuario abrio Listas con ICU y las dos secciones de abajo NO
     ESTABAN. El armado traia `por_caja` y `avisos` vacios y la pantalla, en
     vez de decir "Ninguno", no pintaba nada: una seccion que desaparece se
     lee como "falta algo", y una pantalla que calla no se distingue de una
     rota.

     NINGUN CONTROL PUDO VERLO NUNCA, y esa es la parte grave: este archivo
     contestaba SIEMPRE el caso lleno, porque las respuestas las escribi yo
     y escribi la que me imaginaba. Es textual el golpe del 10/11 con el
     Tablero -nueve horas caido con doce controles alrededor- y el del 14/11
     con la fila de totales. Un control que nunca vio el caso que importa no
     esta midiendo: esta acompaniando.

     Con `window.__CONTROL_VACIO` puesto ANTES de que cargue la pantalla, se
     sirven las MISMAS respuestas con todas sus listas ANIDADAS vacias.

     POR QUE SOLO LAS ANIDADAS, y esto se penso y no salio solo: la respuesta
     de modulos ES un arreglo de primer nivel, y vaciarla apaga el menu
     entero. Eso no es el caso que se busca -no puede pasar: sin modulos no
     se entra a la pantalla- y haria gritar a las 17 pantallas a la vez. Una
     puerta que grita siempre se apaga.
     Asi no queda NINGUNA lista de nombres escrita por mi: lo que se vacia
     sale de la FORMA de la respuesta, no de mi criterio. */
  if (window.__CONTROL_VACIO){
    var vaciarAnidadas = function(v){
      if (Array.isArray(v)) return v.map(function(x){ return vaciarAnidadas(x); });
      if (v && typeof v === 'object'){
        var o = {};
        for (var k in v) if (Object.prototype.hasOwnProperty.call(v, k)){
          o[k] = Array.isArray(v[k]) ? [] : vaciarAnidadas(v[k]);
        }
        return o;
      }
      return v;
    };
    for (var cl in RPC) if (Object.prototype.hasOwnProperty.call(RPC, cl)){
      RPC[cl] = vaciarAnidadas(RPC[cl]);
    }

    /* Y EL CASO VACIO ESCRITO A MANO LE GANA AL AUTOMATICO.      19/11/2026
       Vaciar las listas ANIDADAS no alcanza para una respuesta que es UNA
       fila de numeros: api_ventas_netas_v1 devuelve
       {facturas, notas_credito, neto, ...} sin ninguna lista adentro, asi que
       "sin datos" quedaba IDENTICO a "con datos" y el control de la pantalla
       vacia la daba por buena sin haber visto nada. Es el golpe del 16/11 con
       Listas, en otra forma.
       La regla es una convencion, no una lista mia: si existe `X_vacia`, esa
       manda. Asi los casos vacios que ya estaban escritos -los subdiarios,
       listas- por fin se ejercitan. */
    var vaciasEscritas = 0;
    for (var cv in RPC) if (Object.prototype.hasOwnProperty.call(RPC, cv)){
      if (/_vacia$/.test(cv)) continue;
      if (Object.prototype.hasOwnProperty.call(RPC, cv + '_vacia')){
        RPC[cv] = RPC[cv + '_vacia'];
        vaciasEscritas++;
      }
    }
    window.__RPC_VACIAS_ESCRITAS = vaciasEscritas;
    window.__RPC_VACIADAS = Object.keys(RPC).length;
  }

  /* UN CASO CUALQUIERA, POR LA MISMA CONVENCION QUE `_vacia`.    23/11/2026
     «Lleno» y «vacio» no son los dos unicos casos que hay que mirar. El
     dashboard con un segmentador PUESTO es un tercero: ahi la base no puede
     dar la venta neta -una cabecera de comprobante no tiene proveedor ni
     linea- y la tarjeta tiene que decir «no se puede acá» en vez de un
     numero. Ese renglon no lo ve nadie si el juguete contesta siempre el caso
     comodo, que es el golpe del 16/11 con ICU y del 14/11 con la fila de
     totales, ya escrito dos veces.
     Con `window.__CONTROL_CASO = 'filtrado'`, toda respuesta que tenga un
     hermano `X_filtrado` pasa a servirlo. Es una CONVENCION, no una lista
     mia: el caso que se agregue maniana no hay que venir a enchufarlo aca. */
  if (window.__CONTROL_CASO){
    var suf = '_' + String(window.__CONTROL_CASO), cambiados = 0;
    for (var cs in RPC) if (Object.prototype.hasOwnProperty.call(RPC, cs)){
      if (cs.slice(-suf.length) === suf) continue;
      if (Object.prototype.hasOwnProperty.call(RPC, cs + suf)){
        RPC[cs] = RPC[cs + suf]; cambiados++;
      }
    }
    window.__RPC_CASO = String(window.__CONTROL_CASO);
    window.__RPC_CASO_CAMBIADOS = cambiados;
  }

  window.supabase = {
    createClient: function(){
      return {
        auth: {
          getSession: function(){
            return Promise.resolve({ data:{ session:{ access_token:'token-de-juguete' } } });
          },
          getUser: function(){
            return Promise.resolve({ data:{ user:{ email:'super@dissan.com.ar' } } });
          },
          signInWithPassword: function(){ return Promise.resolve({ error:null }); },
          signOut: function(){ return Promise.resolve({}); },
          onAuthStateChange: function(){ return { data:{ subscription:{ unsubscribe:function(){} } } }; }
        },
        /* EL JUGUETE AHORA CORTA EN 1.000, COMO EL SERVIDOR DE VERDAD.
           29/10/2026. El "Max rows" de la API de Supabase viene en 1.000 y
           recorta cualquier consulta que devuelva filas, sin error y sin
           aviso. El juguete no lo hacia, asi que el control nunca podia ver
           el defecto que encontro DISSAN: pidio 2026 entero en Ventas y en
           pantalla faltaba ENERO, porque de 5.108 renglones llegaban 1.000.
           Un juguete mas amable que la realidad no sirve de control. */
        rpc: function(fn, args){
          window.__LLAMADAS.push({ fn:fn, args:args });
          if (!(fn in RPC)){
            return Promise.resolve({ data:null, error:{ message:'funcion de juguete sin respuesta: ' + fn } });
          }
          var d = RPC[fn];

          /* EL ESPEJO DE `elegido` — la UNICA cosa que el juguete saca de los
             argumentos.                                          23/11/2026
             El juguete contesta POR NOMBRE DE FUNCION y no mira los
             argumentos (11/11), y eso sigue valiendo para todo lo demas: no
             calcula nada con ellos. Pero `api_ventas_dashboard_v2` DEVUELVE
             por que filtro de verdad, y la pantalla compara eso contra lo que
             pidio: es el control que habria agarrado el defecto del 11/11, con
             `p_proveedores` y `p_provincias` cambiados de orden, filtrando por
             provincia en silencio. Para que ese control se pueda ejercitar, el
             juguete tiene que DEVOLVER lo que le pidieron. Devolver, no
             validar.
             Y el nombre del argumento NO esta escrito a mano: se prueba
             `p_<clave>`, `p_<clave>s` y `p_<clave>es` y tiene que haber
             EXACTAMENTE UNO. Si no, no se inventa: se deja como estaba y se
             anota en `window.__JUGUETE_SIN_ESPEJO`, porque un blanco sin
             explicacion no se distingue de un olvido.
             `window.__JUGUETE_NO_ESPEJA` lo apaga: es la cara ROTA que el
             arnes necesita para probar que el control de la pantalla grita. */
          if (d && !Array.isArray(d) && typeof d === 'object' &&
              Object.prototype.hasOwnProperty.call(d, 'elegido') &&
              !window.__JUGUETE_NO_ESPEJA){
            var copia = {}, kk;
            for (kk in d) if (Object.prototype.hasOwnProperty.call(d, kk)) copia[kk] = d[kk];
            var eleg = {}, sinEspejo = [];
            for (kk in d.elegido) if (Object.prototype.hasOwnProperty.call(d.elegido, kk)){
              var cand = ['p_' + kk, 'p_' + kk + 's', 'p_' + kk + 'es'].filter(function(c){
                return args && Object.prototype.hasOwnProperty.call(args, c); });
              if (cand.length === 1) eleg[kk] = (args[cand[0]] || []).slice();
              else { eleg[kk] = d.elegido[kk]; sinEspejo.push(kk + ':' + cand.length); }
            }
            copia.elegido = eleg;
            if (sinEspejo.length) window.__JUGUETE_SIN_ESPEJO = sinEspejo;
            d = copia;
          }

          var pedir = function(desde, hasta){
            if (!Array.isArray(d)) return Promise.resolve({ data:d, error:null });
            var a = desde || 0;
            var b = (hasta === undefined || hasta === null) ? d.length - 1 : hasta;
            if (b - a + 1 > TOPE_SERVIDOR) b = a + TOPE_SERVIDOR - 1;   /* el corte, igual que el real */
            return Promise.resolve({ data: d.slice(a, b + 1), error:null });
          };
          var p = pedir(0, TOPE_SERVIDOR - 1);
          p.range = function(a, b){ return pedir(a, b); };
          p.then = function(ok, mal){
            return pedir(0, TOPE_SERVIDOR - 1).then(ok, mal);
          };
          return p;
        }
      };
    }
  };
})();
/* 13/12/2026: github.io lo servia VACIO (HTTP 200, 0 bytes) mientras el repositorio lo tenia entero. Esta linea cambia el contenido para que el CDN de Pages lo reponga en todos sus nodos. */
