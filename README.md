# STYLE.BOLT: Iquique (versión web)

Juego de mundo abierto en Iquique, hecho con Three.js. Multijugador gratis sin cuentas (broker MQTT público, hasta 20 por sala).
Abre `index.html` desde GitHub Pages; comparte el link de tu sala por WhatsApp.

## BETA 15.16 (3.5.0-beta.15.16, canal experimental, 02-01-2027): SIEMPRE EN HORIZONTAL
- **Giro propio** (js/girar.js 1.0): en un teléfono en vertical el juego completo se dibuja girado (menú, botones, joystick, cámara, mapa). Sirve con el giro del teléfono bloqueado o dentro de otra app: se pone el teléfono de lado y se juega. Si el teléfono sí gira, vuelve solo a lo normal.
- **Corregido**: antes salía el aviso "Gira el celular" y quien tenía el giro bloqueado quedaba jugando en vertical.
- **Qué falta**: confirmarlo en un iPhone real; el teclado del teléfono y las listas del sistema siguen saliendo en vertical.
- Prueba: tests/giro.mjs.

## BETA 15.15 (3.5.0-beta.15.15, canal experimental, 01-01-2027): EL RESTO DE LA CIUDAD, PARTE 2
- **Torres** (js/torres.js 1.0): balcones corridos con baranda de vidrio, franjas ciegas de color, aletas verticales, piso retirado, sala de máquinas y pérgola o antena. Cuatro composiciones y varios colores sobre las plantas y alturas que ya existían.
- **Patios** (js/patios.js 1.0): panderetas, mediaguas, tendederos, estanques, árboles y materiales en el interior de las manzanas, con choque. Se arman al acercarse, de a poco, y se sueltan al alejarse.
- **Micros y buses interurbanos**: carrocería curva de una pieza, parabrisas panorámico, puertas, letrero, espejos, doble eje en el interurbano, y asientos, pasajeros y conductor detrás del vidrio. La micro mide 9 m, igual que su choque (antes se dibujaba de 13 m).
- **Motos**: estanque, asiento, chasis, motor con aletas, escape, horquilla, discos y tapabarros curvos.
- **Corregido**: neumáticos y plásticos negros de todos los vehículos brillaban como si tuvieran barniz; el interior de las ventanas en sombra se veía naranja.
- **Qué falta**: los detalles de torres y patios son inventados, no copian edificios ni direcciones reales; gente subiendo y bajando de las micros; cuadros por segundo en un iPhone real.

## BETA 15.14 (3.5.0-beta.15.14, canal experimental, 01-01-2027): EL RESTO DE LA CIUDAD, PARTE 1
- **Árboles** (js/foliage.js 4.0): hojas finas en ramitas, dos tipos de árbol (copa redonda y copa colgante tipo pimiento), sombra dentro de la copa y sol que atraviesa la hoja. Antes se veían como manchones de camuflaje porque la mitad de las hojas recibía la luz al revés.
- **Palmeras**: hojas con folíolos separados y más hojas por copa.
- **Casas y edificios** (js/arch.js 1.5, sombreador de fachadas): puertas de color con tableros y tirador, protecciones en las ventanas del primer piso, zócalo pintado, medidor de luz, bajadas de agua, condensadores de aire, antenas, toldos a rayas con costados y vidrios que reflejan la calle. Muros con menos manchas.
- **Locales**: vitrinas de distinto tipo (estantes, percheros, mesón con cuadros).
- **Calles y costanera**: pintura de cruces gastada, ciclovía desteñida y césped con manchones en vez de un verde parejo (js/roads2.js 1.2).
- **Corregido**: en edificios con locales, los marcos de las ventanas quedaban corridos 1,2 m más arriba que el vidrio; detrás de las puertas asomaba un pedazo de ventana; la cara de abajo de cornisas y balcones se veía naranja.
- **Qué falta**: torres de Cavancha (siguen siendo una grilla pareja), sitios vacíos dentro de las manzanas, micros y motos, y medir cuadros por segundo en un iPhone real.
- Los detalles de las casas son genéricos: no copian la fachada real de cada dirección.

## BETA 15.13 (3.5.0-beta.15.13, canal experimental, 01-01-2027): GESTOS, PELEA Y MANEJO
- **Golpes con movimiento de personas reales** (js/pelea.js 1.0, models/rb/pelea.json, tools/pelea_bvh.py): jab, cruzado, gancho, uppercut, patadas frontal, circular, lateral, baja, de hacha, con giro y rodillazo, más guardia y esquiva. Vienen de capturas de movimiento reales, recortadas y ajustadas a los personajes del juego.
- **Pies que pisan**: en guardia los pies dan pasos y quedan plantados; antes resbalaban.
- **Caídas y levantadas**: el derribado cae, queda en el suelo y se para con movimiento capturado. Reacciones según dónde llega el golpe.
- **Alcance a la medida** (js/combat.js 3.7): el golpe cuenta cuando la mano o el pie llega de verdad al rival.
- **Salto** (js/gente.js 1.2): impulso, vuelo y aterrizaje que absorbe la caída.
- **Interior del auto nuevo** (js/cabina.js 1.0): tablero curvo, relojes de vueltas y velocidad que marcan, pantalla con hora, sector y rumbo, espejos, palanca, techo y postes, y los brazos del protagonista tomando el manubrio. Reemplaza las cajas simples.
- **Caja de cinco marchas**: el auto pasa los cambios, pierde fuerza un instante al hacerlo y el motor suena según las mismas vueltas que marca el reloj.
- **Qué falta**: los espejos reflejan el cielo y no el tráfico; micros y motos con interior o piloto más trabajado; daños que deformen la carrocería; gestos entre jugadores (saludar, bailar); medir cuadros por segundo en un iPhone real.
- **Crédito**: los datos de movimiento provienen de mocap.cs.cmu.edu (Carnegie Mellon University), base creada con financiamiento NSF EIA-0196217.

## BETA 15.12 (3.5.0-beta.15.12, canal experimental, 31-12-2026): AUTOS NUEVOS
- **Carrocerías rehechas desde cero** (tools/autos3.py, models/autos.json, js/autos.js 2.0): sedán, hatchback, SUV, camioneta y un furgón nuevo. Capó, puertas, portalón, faros con lupa, parrilla, focos traseros, molduras, patente y llantas con rayos calados y disco de freno. Son diseños propios: no copian marca ni modelo real.
- **Vidrios con interior**: asientos, tablero y volante se ven tras el vidrio, y en los autos que circulan va alguien manejando.
- **Taxi y colectivo como en Chile**: taxi básico negro con techo amarillo y colectivo urbano negro (Decreto 212, artículo 76), con letrero de techo.
- **Pintura**: colores más comunes de la calle y polvo en la parte baja.
- **De lejos** cada auto usa una malla propia de unos 2.400 triángulos (js/lod.js 1.1), en vez de una simplificación automática que lo dejaba deforme.
- **Corregido**: al subir a un auto que venía de estar lejos, la cámara interior podía quedar sin capó, porque la limpieza de memoria soltaba datos que todavía se usaban.
- **Memoria** (852x393 a 3x, simulada): máximo 428 MB de video; la 15.11 tenía 451.
- **Qué falta**: tablero de la cámara interior (sigue simple), micros y motos, daños que deformen la carrocería, y medir cuadros por segundo en un iPhone real.

## BETA 15.11 (3.5.0-beta.15.11, canal experimental, 31-12-2026): PLAZA PRAT COMO EN LAS FOTOS
- **Teatro Municipal rehecho** mirando fotos reales: frontón a todo el ancho con lira, columnas estriadas, balcones con cortinas, tres arcos con puertas de madera abiertas, nichos con estatuas y gradas de piedra. Antes era una interpretación que no calzaba.
- **Sociedad Protectora de Empleados**: ocre, dos pisos y techo rojo con ventanas redondas, en vez de una casa de madera verde (js/plaza.js 2.0).
- **Suelo**: piedra laja oscura y gastada en la plaza y el Paseo Baquedano, con brillo del cielo a ras; la vereda de tablones se veía como asfalto agrietado por un error y ahora es madera (js/pbr.js 2.1). El césped tiene manchones y grano.
- **Contorno de la plaza** (js/contorno.js 1.0, nuevo): 45 frentes con ventanas, puertas, vitrinas, toldos y cornisas sobre los volúmenes que ya existían. Diseños y locales inventados: no copian un edificio real.
- **Interiores**: salón alto con lámpara y cortinaje tras los arcos del Teatro y del Casino Español.
- **Memoria** (852x393 a 3x, simulada): máximo 451 MB de video; la 15.10 tenía 464.
- **Qué falta**: medidas exactas del Teatro y de la Sociedad Protectora (son estimadas a ojo), kioscos y maceteros reales de la plaza, recalcular la luz indirecta con los volúmenes nuevos, y medir cuadros por segundo en un iPhone real.
- **Referencias visuales** (no incluidas en el juego): fotos de Wikimedia Commons «Teatro Municipal de Iquique. I region de Tarapacá.», «Teatro Municipal y edificio Protectora - Iquique», «Plaza Arturo Prat y Paseo Baquedano al atardecer.» y «Avenida o Paseo Baquedano, Iquique, Chile».

## BETA 15.10 (3.5.0-beta.15.10, canal experimental, 31-12-2026): FACHADAS DE BAQUEDANO Y PLAZA PRAT

- **Madera** (`js/baquedano.js` 2.0): tablas traslapadas con relieve, veta y pintura gastada; puertas con paneles, persianas de tablillas, piso entablado en las galerías, faroles de muro y maceteros. Blancos menos quemados.
- **Interiores a la vista**: cada ventana muestra una pieza con cortinas, muebles y luz de noche. Se calcula en el sombreador, sin mallas ni imágenes nuevas.
- **Locales**: parte de las casas sin nombre lleva vitrina de cafetería, librería o artesanía. Son genéricos y ficticios, no comercios reales.
- **Memoria**: 24 bytes por vértice en vez de 40 en estas casas; el máximo de video en celular queda igual que en la 15.9.1 (464 MB, en navegador de pruebas).
- La luz indirecta de la 15.9 no se recalculó: los volúmenes de las casas son los mismos.
- Pendiente: puertas y arcos del Teatro Municipal, y los edificios comunes que rodean la plaza.

## BETA 15.9.1 (3.5.0-beta.15.9.1, canal experimental, 31-12-2026): QUE CARGUE EN IPHONE

- **Memoria** (`js/memoria.js` 1.0): en celular se suelta la copia de mallas e imágenes que ya están en la tarjeta gráfica; las personas usan imágenes a la mitad de tamaño (`models/rb/s/`) y se cargan de a una; el suavizado 4x solo se guarda en el búfer donde se dibuja la escena; sombra lejana de 1024. Memoria de video máxima medida (852×393 ×3): 609 MB en la 15.9, 464 MB ahora, 483 MB en la 15.7. Medido en un navegador de pruebas, no en un iPhone real.
- **Modo liviano**: si la página se cerró sola al cargar dos veces o al entrar una vez, la siguiente parte con menos resolución, sombras y gente, y lo avisa. Se vuelve a lo normal eligiendo una calidad. Si se pierde la imagen de video, aparece un aviso con un botón en vez de quedar en negro.
- **Portada** en teléfono acostado: marca a la izquierda y botones a la derecha; antes el logo y el título quedaban fuera de la pantalla.
- **Corregido**: `gfx.js` subía dos veces cada imagen; al salir alguien de la sala se borraban imágenes compartidas con otras personas.
- Menos variedad de personas a la vez en celular: 8 modelos en vez de 10.

## BETA 15.9 (3.5.0-beta.15.9, canal experimental, 31-12-2026): LUZ DE PLAZA PRAT Y BAQUEDANO
Etapa 2 de 6 del salto gráfico.
- **Luz indirecta calculada** (`js/luz.js` 2.0, `models/luz_centro.webp`): una malla de puntos cada 1,75 m entre Plaza Prat y el final del Paseo Baquedano guarda cuánto cielo se ve, cuánto sol rebota de muros y suelo (mañana, día y tarde) y cuánto llega de cada farol, con sus sombras. Ilumina casas, suelo, gente y autos.
- **Noche**: cada farol alumbra su pedazo de calle; se quitó parte del brillo parejo que tenían las casas.
- **Control**: en Calidad gráfica, "Luz de Plaza Prat y Baquedano" (Apagada, Suave, Normal, Fuerte). En calidad baja, o si el equipo va muy exigido, se usa la luz anterior.
- **Límites**: fuera de esa zona sigue la luz anterior. Si cambian las casas o los faroles hay que recalcular (`scripts/luz/`: exporta.js, calcula.py, empaca.py).

## BETA 15.8 (3.5.0-beta.15.8, canal experimental, 30-12-2026): PROTAGONISTA Y GENTE CON MODELOS NUEVOS
Etapa 1 de 6 del salto gráfico.
- **Personas** (`js/gente.js` 1.0, `models/rb/`): 22 personas de Microsoft Rocketbox (MIT) con rostro, manos y ropa modelados, en tres niveles de detalle. Protagonista hombre y mujer con la polera STYLE.BOLT, rostros a elección, tono de piel y colores.
- **Movimientos capturados**: espera, caminar, trotar, correr, conversar, saludar y usar el celular, traducidos a los controles del juego; la pelea, el manejo y los gestos anteriores siguen funcionando encima. Parpadeo y boca al hablar.
- **Dónde**: peatones, rivales, El Kine, alumnos y profesor del dojo, gente de los gimnasios, bañistas y vendedor de la playa. La gente de bloques del gimnasio de Playa Brava ya no existe.
- **Respaldo**: si los modelos no cargan quedan los cuerpos anteriores (`?gente=0` los fuerza). En el creador, "Clásico editable" conserva los peinados y prendas de antes.

## BETA 15.7 (3.5.0-beta.15.7, canal experimental, 26-12-2026): LAS PLAYAS COMO EN LAS FOTOS
- **Arena** (`js/pbr.js` 2.0): gris clara con franjas removidas, huellas y rodadas paralelas a la orilla.
- **Orilla espejo** (`EspejoPass` en `js/post.js` 1.5): la arena mojada y el agua baja reflejan de verdad torres y personas, siguiendo el rayo sobre la imagen anterior. Se apaga lejos de la playa y cuando el equipo va exigido.
- **Oleaje** (index.html): olas con volumen en Cavancha y Playa Brava, dos a tres líneas de espuma y agua azul petróleo. La malla del mar es más fina cerca de la cámara: antes el agua podía correrse metros de la orilla.
- **Cielo**: bancos de nubes altas con claros.
- **Península de Cavancha** (`js/sector_cav.js` 1.1): 14 edificios de OpenStreetMap con la altura estimada desde una foto (incluye las dos torres cilíndricas de la punta).
- **Gente** (`js/playa.js` 1.0): bañistas, gente sentada, tendida y caminando con los mismos cuerpos de los peatones; quitasoles agrupados, sillas y un vendedor ficticio de baldes. En Playa Brava nadie se baña porque no es apta. De noche se guarda todo.

## BETA 15.6.1 (3.5.0-beta.15.6.1, canal experimental, 24-12-2026): CARAS Y ROPA DE CERCA
- **Polera** (`js/human.js` 1.9): cuello redondo con cinta de tela, sin borde dentado; costuras solo en los bordes de verdad (antes también en las uniones de la textura); la trama ya no hace rejilla a distancia.
- **Cara**: cejas y barba con pelos finos, nacimiento del pelo que se funde con la piel y pelo sin visera.
- **Imagen** (`js/post.js` 1.4): un punto suelto no puede brillar mucho más que sus vecinos.

## BETA 15.6 (3.5.0-beta.15.6, canal experimental, 24-12-2026): IMAGEN ENTERA EN IPHONE Y PASO REAL
- **Rectángulo negro en iPhone**: un píxel sin valor en un brillo se repartía con el resplandor. Ahora se limpia en cada material y en cada paso de imagen (`js/post.js` 1.3); si aun así aparece un bloque negro, el juego lo detecta y apaga solo ese efecto.
- **Caminar y correr** (`animGoku` en index.html): cada pie se planta y queda quieto mientras el cuerpo avanza; al correr los pasos se alargan en vez de multiplicarse. Mismo paso para peatones, rivales y otros jugadores.
- **Pantalla baja (iPhone acostado)**: HORA y MAPA ya no tapan AGACHAR; el cartel de historia vuelve a su sitio al girar el teléfono; los avisos no se pisan.
- **Hora fija**: el reloj muestra la hora del cielo elegido (antes quedaba la anterior) y el aviso dice "Toca HORA" en celular.

## BETA 15.5 (3.5.0-beta.15.5, canal experimental, 24-12-2026): MANEJO, CÁMARA Y ORILLA
- **Pedales en celular**: ACELERAR, FRENO (al detenerse espera un instante antes de retroceder) y DERRAPE; la palanca solo dobla, con curva suave al centro. Antes todo iba en la palanca y el freno no respondía mientras se doblaba.
- **Pantalla al manejar**: velocímetro a la vista (lo tapaba BAJAR) y botones reordenados, en horizontal y vertical.
- **Cámara al dedo**: suavizado corto e inercia al soltar; se acerca a los muros sin saltos; mira hacia dentro de la curva al manejar.
- **Palanca**: sigue al dedo si se pasa del borde y se corre antes al empujarla a fondo.
- **Orilla**: el mar se vuelve transparente al llegar a la arena, sin esquinas rectas.

## BETA 15.4 (3.5.0-beta.15.4, canal experimental, 24-12-2026): COLOR, AUTOS, MAR Y VEGETACIÓN
- **Color**: los blancos a pleno sol salen blancos (hombro suave después de AgX en `js/post.js` 1.2); de noche actúa al 30 %.
- **Autos** (`models/autos.json`, regenerado con `tools/autos_blender.py`): proporciones nuevas, camioneta doble cabina, SUV con pilar trasero y alerón; pintura con laca también en celular.
- **Orilla** (`js/pbr.js` 1.7): la ola sube y baja por la arena, deja lámina de agua, borde de espuma y arena mojada; espuma en encaje en el mar.
- **Vegetación** (`js/foliage.js` 3.0): árboles con ramas y copa por masas, palmeras más tupidas; matas de la plaza con hojas y pasto sin briznas negras.
- **Plaza Prat** con pastelones; se quitó una franja suelta que cruzaba Baquedano (punta sin ancho en los datos de manzanas).
- **Protagonista**: degradado que se funde con la piel. **Letreros**: 48 nombres inventados en vez de 16.

## BETA 15.3 (3.5.0-beta.15.3, canal experimental, 24-12-2026): SALTO DE CALIDAD VISUAL
- **Sol en toda la ciudad** (`js/luz.js`): segundo mapa de sombras de 520 m de lado en celular y 840 m en computador, solo con lo que no se mueve; se redibuja al avanzar o al cambiar el sol.
- **Aire**: bruma por distancia con el color del sol; atardecer dorado en vez de morado; más contraste entre sol y sombra.
- **Fachadas**: ventanas hundidas 16 cm con marco y sombra propia, vidrios que reflejan cielo y perfil de ciudad, muros de tabla, zinc acanalado, bloque o estuco según el edificio.
- **Personas** (`js/human.js`): sin costura en la espalda ni piel atravesando la ropa, pliegues en la tela, pelo largo con forma de cabeza.
- **Suelo y noche**: pasto con briznas y manchones secos; fachadas iluminadas por los faroles; las marcas de misión ya no cruzan el cielo.
- **Nitidez** (`js/post.js` 1.1): el lienzo sale siempre a la resolución de la pantalla (hasta ×3); si el 3D se calcula con menos píxeles, un paso final reconstruye los bordes (adaptación de FSR 1 EASU de AMD, licencia MIT). El ajuste automático ya no baja de ×1,7 en celular (antes ×1,4) y actúa bajo 29 cuadros por segundo (antes 40). Texturas de color completas en celular con calidad media.
- En calidad baja no hay sombra lejana ni muros con textura.

## BETA 15.2 (3.5.0-beta.15.2, canal experimental, 24-12-2026): ZONA PILOTO
- **Paseo Baquedano** (`js/baquedano.js`, `scripts/baquedano.py` → `js/baq_data.js`): 84 casas armadas una por una sobre su planta (63 desde datos abiertos y 21 de relleno, marcadas `e:1`), con corredores, balcones, balaustres, miradores y frontones; numeración real en 30; nombres de museos e instituciones.
- **Plaza Arturo Prat** (`js/plaza.js`): trazado real de jardines, piletas, árboles, escaños y rieles; Torre del Reloj de 25 m con la hora del juego, Teatro Municipal, Casino Español y Sociedad Protectora de Empleados.
- **Baquedano a Cavancha** (`js/sector_union.js`): 42 calles reales y 75 manzanas entre el final del paseo y Cavancha.
- **Mapa**: 6 fichas nuevas y las plantas reales del paseo.
- **Corregido**: peatones dentro de las piletas y jardines; rejas y cierres delante de las casas históricas; palomas con las alas en punta.
- **Real y estimado**: ubicación, planta, calles, nombres y numeración vienen de datos abiertos. Pisos (salvo 3), colores, tipo de fachada y medidas finas son interpretación hasta tener fotos.
- Datos © OpenStreetMap contributors (ODbL); Overture Maps Foundation; Google Open Buildings (CC BY 4.0 / ODbL); Microsoft Building Footprints (ODbL).

## BETA 15.1 (3.5.0-beta.15.1, canal experimental, 24-12-2026)
- **Palacio Astoreca** (`js/hitos.js`): dos pisos, tres cuerpos simétricos, porches con balaustres, balcones corridos y cuerpo central con frontón y arco. Planta de OpenStreetMap y forma según descripciones publicadas; alturas y colores son interpretación.

## GTA IQUIQUE ONLINE — EVOLUCIÓN 2026 · BETA 15 (3.5.0-beta.15, canal experimental, 23-12-2026): IQUIQUE RECONOCIBLE
- **Calles reales**: interior de Playa Brava y centro norte con 183 tramos de calle, 232 manzanas y las huellas de edificios que existen en OpenStreetMap (`scripts/sector_osm.py` → `js/sector_brava.js`, `js/sector_norte.js`). Las casas de relleno son genéricas y sin torres inventadas; el resto de la ciudad no cambió.
- **Barrios** (`js/barrio.js`): rejas, panderetas, portones y antejardines en unas 1.970 casas, armados solo cerca de la cámara.
- **Hitos** (`js/hitos.js`): Catedral, Estación del Ferrocarril con andén y jardín, Cementerio N.º 1 y Estadio Tierra de Campeones, que se pueden recorrer. Lugar y planta reales; volumen según fichas oficiales; colores y detalle fino son interpretación.
- **Mapa** (`js/lugares.js`): arrastre y acercamiento, calles con nombre, 30 lugares con ficha y 3 secretos. Cada dato dice si es historia documentada, leyenda o ficción del juego.
- **Historias** (`js/historias.js`): El misterio del antiguo Iquique, Historias del Cementerio, El enigma del puerto, Los secretos de la época del salitre y El tesoro perdido.
- **Corregido**: la ex Aduana se inauguró en 1876 (antes decía 1871); los cierres de sitios ya no tapan plazas.
- Fuentes: Consejo de Monumentos Nacionales, Memoria Chilena, Fundación Futuro; leyendas desde Radio Lynch y relatos populares. Datos de mapa © OpenStreetMap contributors (ODbL).

## GTA IQUIQUE STYLE — BETA 14 (3.4.0-beta.14, canal experimental, 23-12-2026): DETALLES
- **Fluidez**: autos, terreno y peatones lejanos con menos triángulos (`js/lod.js`), entre 19 % y 44 % menos por cuadro que la Beta 13 en tres vistas de prueba; ajuste automático en seis escalones según los cuadros por segundo reales, que detecta el ahorro de batería y recuerda el nivel; contador opcional en CALIDAD GRÁFICA.
- **Movimiento**: el cuerpo se inclina al acelerar, frenar y doblar; la cadera carga la pierna de apoyo; los pies se adaptan a la solera.
- **Pelea**: quien golpea da el paso que falta y el puño o el pie toca al rival; puños cerrados, patadas a su altura, giratoria corregida, sonido de golpe propio y reacción del protagonista.
- **Peatones**: cinco cuerpos base, contextura, estatura, rostro y ropa distintos por persona, paso continuo y sombra al pie en todas las calidades.
- **Lugares** (`js/rincones.js`): Ex Aduana recreada con arcos, cornisas y torre mirador; Playa Brava con quitasoles, torres de salvavidas, canchas, pasarelas, letreros y huiros; tierra con piedras en la franja norte; torres de segunda línea más bajas.
- **Corregido**: la Av. Arturo Prat ya no sube recta por el cerro en el extremo norte; las nubes bajas ya no terminan en un corte recto; cambiar de calidad en el celular ya no apaga la sombra de contacto.

## GTA IQUIQUE STYLE — BETA 13 (3.4.0-beta.13, canal experimental, 23-12-2026): SALTO GRÁFICO
- **Luz y color**: oclusión de contacto que también corre en celular (`js/post.js`), revelado de color con más contraste, sol cálido, noche menos azul, sombras pegadas a los pies y sombras de autos en calidad media.
- **Autos nuevos**: sedán, hatchback, SUV y camioneta modelados (`tools/autos_blender.py` → `models/autos.json`): carrocería curva, arcos de rueda, ópticas, parrilla, patente, líneas de puerta y llantas de aleación.
- **Calles**: postes y cables, cierres de sitios eriazos (`js/calle.js`), veredas de baldosa de hormigón, tierra en vez de pavimento en los sitios, desgaste y chorreo en fachadas, cortinas metálicas, torres con tres composiciones.
- **Corregido**: calles hundidas hasta un metro bajo la vereda (el terreno urbano era demasiado inclinado).
- **Personaje**: polera y short con caída de tela; piel menos anaranjada.
- **Rendimiento**: la ciudad se dibuja por cuadrantes (`js/cuadras.js`): menos triángulos por cuadro que la Beta 12.

## GTA IQUIQUE STYLE — BETA 12 (3.4.0-beta.12, canal experimental, 23-12-2026)
- **Modos nuevos** (tecla O o botón MISIONES): 4 carreras con rivales, medallas y fantasma de tu mejor tiempo; clase abierta de kickboxing; sucesos de la calle (ladrón, perro perdido, duelo deportivo, sprint); garaje (comprar, pintar, mejorar y pedir tu vehículo); historia de 11 capítulos.
- **Ideas originales**: FOCO (cámara lenta que se gana peleando y manejando bien), bodyboard en Cavancha y Playa Brava, Postales de Iquique (modo foto con 12 lugares) y Memorias del Salitre (8 apariciones con datos históricos).
- **Vehículos**: motos, derrape con freno de mano, choques entre autos, cámaras de capó, manubrio e interior.
- **Ciudad**: peatones que trotan, saludan, usan el celular y esquivan autos; tráfico que cede el paso; noche iluminada por los faroles; Cavancha con banderas rojas, toldos y murales.
- **Corregido**: peatones sin cabeza ni manos (desde beta 6), pies hundidos en la calle, agarre lateral de los autos, joystick del parapente, Terminal Agropecuario encima de la avenida, letras que dependían de internet.
- Pruebas: `node tests/regresion.mjs solo` y `node tests/regresion.mjs sala`.

## Créditos
Tipografías: Anton y Barlow Condensed, licencia SIL Open Font License 1.1.
Personas y movimientos capturados: Microsoft Rocketbox Avatar Library, © Microsoft Corporation, licencia MIT (https://github.com/microsoft/Microsoft-Rocketbox); ropa y combinaciones modificadas para este juego.

Texturas: Poly Haven (polyhaven.com), licencia CC0. Autos: diseño propio y genérico, sin marcas reales.

## Datos de mapa
El centro histórico de Iquique (calles, manzanas y huellas de edificios) usa datos de OpenStreetMap: © OpenStreetMap contributors, licencia ODbL (https://www.openstreetmap.org/copyright). Generados con scripts/centro_osm.py.
