# Censo 2022 · El país en números

Tablero web interactivo con los resultados definitivos del **Censo Nacional de Población, Hogares y Viviendas 2022** (INDEC). Reúne 13 miradas sobre la Argentina y Catamarca: población, provincias, hogares, servicios, Educación, salud y series históricas.

> Trabajo Práctico Nro. 2 · Curso *Inteligencia Artificial Generativa para Todos* · Nodo Tecnológico de Catamarca.

## Contenido

- **Portada** con cifras clave y contadores animados.
- **Panorama**: KPI, velocímetro de hogares con internet y barras de progreso de servicios en Catamarca.
- **Provincias**: barras comparadas 2010/2022, burbujas de superficie-densidad-población, ranking de crecimiento y tabla ordenable con descarga CSV.
- **Hogares**: composición del combustible para cocinar (barras apiladas al 100 %) y mapa de calor de servicios.
- **Catamarca**: radar frente al país, dispersión densidad/internet (con opción de excluir CABA) y población por departamento con tabla.
- **Historia**: evolución de la población en los censos (vista línea/área) y envejecimiento comparado.
- **Sociedad**: pirámide de población, cobertura de salud (torta y dona) y área polar por sexo.
- **Educación**: embudo educativo, nivel alcanzado y tabla de detalle.

## Estructura

```
.
├── index.html                 # Página única del tablero
├── assets/
│   ├── css/estilo.css         # Diseño, grilla y responsive
│   ├── js/app.js              # Datos, gráficos ECharts, tablas e interacciones
│   ├── img/favicon.svg
│   └── vendor/echarts.min.js  # ECharts 5.5.1 (local, sin CDN)
├── data/censo2022.json        # Datos extraídos del Excel
├── scripts/extraer_datos.py   # Excel -> JSON reproducible
├── vercel.json
└── README.md
```

## Correr en local

El sitio es estático, pero los datos se cargan con `fetch`, así que necesita un servidor:

```bash
python -m http.server 8123
# abrir http://127.0.0.1:8123
```

Para regenerar el JSON a partir de `../datos_censo_2022.xlsx`:

```bash
python scripts/extraer_datos.py
```

Requiere `pandas` y `openpyxl`.

## Publicación

- Repositorio: <https://github.com/cristiancasashomeoffice-code/analisiscenso>
- Sitio: _(agregar aquí la URL de Vercel una vez publicado)_

En Vercel alcanza con importar el repositorio: es un sitio estático sin build, con `index.html` en la raíz.

## Fuente de datos

INDEC, Censo Nacional de Población, Hogares y Viviendas 2022. Resultados definitivos.
<https://censo.gob.ar/index.php/datos_definitivos/>

Los datos pertenecen al INDEC. Este tablero solo los reorganiza y visualiza con fines educativos.

## Autor

Cristian Casas · Diciembre 2026
