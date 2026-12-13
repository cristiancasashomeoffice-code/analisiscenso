# HISTORIAL — analisiscenso (TP 02)

## Especificaciones

- **Trabajo**: TP Nro. 2 «Tableros con los datos del Censo 2022».
- **Consigna**: armar una página web con gráficos y tableros a partir de `datos_censo_2022.xlsx`, publicarla en un repositorio público de GitHub llamado `analisiscenso` y desplegarla en Vercel.
- **Requisitos de presentación**: modificar colores a gusto, cuidar el contraste de fondos con los datos y buscar una presentación original.
- **Datos**: 13 hojas del Censo Nacional 2022 (INDEC): totales, provincias, cocina, servicios, Catamarca vs. país, densidad e internet, censos históricos, mayores de 65, salud y sexo, educación, nivel educativo, edades y departamentos de Catamarca.
- **Gráficos sugeridos por hoja**: KPI con contador, velocímetro, barra de progreso, barras, barras horizontales, burbujas, tabla, barras apiladas, mapa de calor, radar, dispersión, líneas, área, torta, dona, área polar, embudo y pirámide.
- **Entrega**: links del repositorio y del sitio en Vercel por correo a `ingdmaldonado@gmail.com`, asunto «TP 02 - IA GENERATIVA», con apellido, nombre y DNI.

## Tareas

- [x] Extraer y normalizar las 13 hojas del Excel a JSON.
- [x] Diseñar la identidad visual (tema oscuro editorial, tipografías Fraunces/Manrope/JetBrains Mono).
- [x] Implementar portada, navegación y 17 visualizaciones.
- [x] Agregar tablas ordenables, descarga CSV, toggles y tooltips.
- [x] Verificar datos y textos contra el Excel.
- [x] Optimizar para móvil y accesibilidad (contraste, foco, `prefers-reduced-motion`).
- [ ] Publicar en Vercel.
- [ ] Enviar el correo de entrega con los dos links.

## Trabajos realizados

- **Datos**: `scripts/extraer_datos.py` detecta la fila de encabezados de cada hoja, normaliza números y genera `data/censo2022.json` (13 tablas). Se validaron totales, porcentajes y los textos interpretativos (por ejemplo, crecimiento 2010-2022, brecha digital, superficie relativa).
- **Sitio**: página estática en `index.html` con CSS propio y ECharts 5.5.1 incluido localmente en `assets/vendor/echarts.min.js` (sin dependencia de CDN).
- **Visualizaciones**: contadores animados, velocímetro doble (Catamarca/Argentina), barras de progreso, barras agrupadas y apiladas, burbujas con escalas logarítmicas, mapa de calor, radar, dispersión con filtro de CABA, líneas/área con selector, pirámide de población, torta, dona, área polar, embudo y nivel educativo apilado.
- **Interacción**: navegación con scroll-spy, aparición progresiva, gráficos con carga diferida por intersección, tablas ordenables, descarga CSV, tooltips y adaptación responsive (incluye re-render de opciones al cruzar el breakpoint de 760 px).
- **Accesibilidad**: textos alternativos por gráfico, tablas con `caption` y `scope`, foco visible, enlace para saltar al contenido y animaciones desactivables.
- **Verificación automatizada**: 17 gráficos renderizados sin errores de consola, sin desborde horizontal en 1440 px y 390 px, contraste mínimo 5,3:1 en textos secundarios y pruebas de los controles (toggle de área, filtro de CABA, orden de tablas, descarga CSV).

## Temas pendientes

- Desplegar en Vercel y completar la URL en `README.md`.
- Enviar el correo de entrega con repositorio y sitio.
- Opcional: agregar capturas del tablero al README.
