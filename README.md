# STYLE.BOLT: Iquique (versión web)

Juego de mundo abierto en Iquique, hecho con Three.js. Multijugador gratis sin cuentas (broker MQTT público, hasta 20 por sala).
Abre `index.html` desde GitHub Pages; comparte el link de tu sala por WhatsApp.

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
Texturas: Poly Haven (polyhaven.com), licencia CC0. Autos: diseño propio y genérico, sin marcas reales.

## Datos de mapa
El centro histórico de Iquique (calles, manzanas y huellas de edificios) usa datos de OpenStreetMap: © OpenStreetMap contributors, licencia ODbL (https://www.openstreetmap.org/copyright). Generados con scripts/centro_osm.py.
