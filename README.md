# STYLE.BOLT: Iquique (versión web)

Juego de mundo abierto en Iquique, hecho con Three.js. Multijugador gratis sin cuentas (broker MQTT público, hasta 20 por sala).
Abre `index.html` desde GitHub Pages; comparte el link de tu sala por WhatsApp.

## GTA IQUIQUE STYLE — BETA 12 (3.4.0-beta.12, canal experimental, 23-12-2026)
- **Modos nuevos** (tecla O o botón MISIONES): 4 carreras con rivales, medallas y fantasma de tu mejor tiempo; clase abierta de kickboxing; sucesos de la calle (ladrón, perro perdido, duelo deportivo, sprint); garaje (comprar, pintar, mejorar y pedir tu vehículo); historia de 11 capítulos.
- **Ideas originales**: FOCO (cámara lenta que se gana peleando y manejando bien), bodyboard en Cavancha y Playa Brava, Postales de Iquique (modo foto con 12 lugares) y Memorias del Salitre (8 apariciones con datos históricos).
- **Vehículos**: motos, derrape con freno de mano, choques entre autos, cámaras de capó, manubrio e interior.
- **Ciudad**: peatones que trotan, saludan, usan el celular y esquivan autos; tráfico que cede el paso; noche iluminada por los faroles; Cavancha con banderas rojas, toldos y murales.
- **Corregido**: peatones sin cabeza ni manos (desde beta 6), pies hundidos en la calle, agarre lateral de los autos, joystick del parapente, Terminal Agropecuario encima de la avenida, letras que dependían de internet.
- Pruebas: `node tests/regresion.mjs solo` y `node tests/regresion.mjs sala`.

## Créditos
Tipografías: Anton y Barlow Condensed, licencia SIL Open Font License 1.1.
Texturas: Poly Haven (polyhaven.com), licencia CC0.

## Datos de mapa
El centro histórico de Iquique (calles, manzanas y huellas de edificios) usa datos de OpenStreetMap: © OpenStreetMap contributors, licencia ODbL (https://www.openstreetmap.org/copyright). Generados con scripts/centro_osm.py.
