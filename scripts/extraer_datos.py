"""
Extrae las hojas de datos_censo_2022.xlsx y genera data/censo2022.json.

Uso:
    python scripts/extraer_datos.py

El Excel de origen se busca en la carpeta padre del proyecto
(../datos_censo_2022.xlsx). Cada hoja tiene filas de titulo, fuente y nota
antes de la tabla; la fila de encabezados se detecta por el nombre de la
primera columna.
"""

from __future__ import annotations

import json
import math
from datetime import date
from pathlib import Path

import pandas as pd

RAIZ = Path(__file__).resolve().parent.parent
ORIGEN = RAIZ.parent / "datos_censo_2022.xlsx"
DESTINO = RAIZ / "data" / "censo2022.json"

# Encabezados posibles de la primera columna de cada tabla.
PRIMERAS_COLUMNAS = {
    "Indicador",
    "Provincia",
    "Categoría",
    "Etapa",
    "Nivel",
    "Edad",
    "Departamento",
    "Año del censo",
}

# Columnas tal como vienen en el Excel -> claves del JSON.
RENOMBRES = {
    "Provincia": "provincia",
    "Departamento": "departamento",
    "Indicador": "indicador",
    "Indicador (% de hogares, salvo salud)": "indicador",
    "Categoría": "categoria",
    "Etapa": "etapa",
    "Nivel": "nivel",
    "Edad": "grupo",
    "Año del censo": "anio",
    "Población 2010": "poblacion2010",
    "Población 2022": "poblacion2022",
    "Crecimiento 2010-2022 (%)": "crecimiento",
    "Mujeres 2022": "mujeres",
    "Varones 2022": "varones",
    "Superficie (km²)": "superficie",
    "Densidad 2022 (hab/km²)": "densidad",
    "Electricidad": "electricidad",
    "Gas de red": "gasRed",
    "Gas en tubo o a granel": "gasTubo",
    "Gas en garrafa": "gasGarrafa",
    "Leña o carbón": "lenaCarbon",
    "Otro": "otro",
    "Total de hogares": "totalHogares",
    "Agua de red (%)": "agua",
    "Cloaca (%)": "cloaca",
    "Gas de red para cocinar (%)": "gasRedPct",
    "Internet en la vivienda (%)": "internet",
    "Computadora o tablet (%)": "computadora",
    "Densidad (hab/km²)": "densidad",
    "Hogares con internet (%)": "internet",
    "Población total": "poblacion",
    "Población total ": "poblacion",
    "Argentina": "argentina",
    "Catamarca": "catamarca",
    "Argentina (%)": "argentina",
    "Catamarca (%)": "catamarca",
    "Incompleto": "incompleto",
    "Completo": "completo",
    "Total": "total",
    "Personas": "personas",
    "Mujeres": "mujeres",
    "Varones": "varones",
    "Variación absoluta": "variacionAbs",
    "Variación (%)": "variacionPct",
}


def limpiar_numero(valor):
    """Convierte valores de Excel a int/float limpios o None."""
    if valor is None:
        return None
    if isinstance(valor, str):
        valor = valor.strip().replace(".", "").replace(",", ".")
        if valor == "":
            return None
        try:
            valor = float(valor)
        except ValueError:
            return valor
    if isinstance(valor, float):
        if math.isnan(valor):
            return None
        return int(valor) if valor.is_integer() else round(valor, 4)
    return valor


def leer_tabla(nombre_hoja: str) -> list[dict]:
    df = pd.read_excel(ORIGEN, sheet_name=nombre_hoja, header=None)
    fila_encabezado = None
    for i, fila in df.iterrows():
        primera = fila.iloc[0]
        if isinstance(primera, str) and primera.strip().startswith(tuple(PRIMERAS_COLUMNAS)):
            if fila.notna().sum() >= 2:
                fila_encabezado = i
                break
    if fila_encabezado is None:
        raise ValueError(f"No se encontró encabezado en la hoja {nombre_hoja!r}")

    encabezados = [
        str(c).strip() for c in df.iloc[fila_encabezado]
    ]
    filas = []
    for i in range(fila_encabezado + 1, len(df)):
        valores = [limpiar_numero(v) for v in df.iloc[i]]
        if valores[0] in (None, ""):
            continue
        registro = {}
        for encabezado, valor in zip(encabezados, valores):
            if encabezado in ("nan", "Unnamed: 0", ""):
                continue
            clave = RENOMBRES.get(encabezado, encabezado)
            registro[clave] = valor
        filas.append(registro)
    return filas


def main() -> None:
    datos = {
        "generado": date.today().isoformat(),
        "fuente": (
            "INDEC, Censo Nacional de Población, Hogares y Viviendas 2022. "
            "Resultados definitivos. https://censo.gob.ar/index.php/datos_definitivos/"
        ),
        "totales": leer_tabla("1 Totales"),
        "provincias": leer_tabla("2 Provincias"),
        "cocina": leer_tabla("3 Cocina"),
        "servicios": leer_tabla("4 Servicios"),
        "catamarcaVsPais": leer_tabla("5 Catamarca vs pais"),
        "densidadInternet": leer_tabla("6 Densidad e internet"),
        "censos": leer_tabla("7 Censos 1869-2022"),
        "mayores65": leer_tabla("8 Mayores de 65"),
        "saludSexo": leer_tabla("9 Salud y sexo"),
        "educacion": leer_tabla("10 Educacion"),
        "nivelEducativo": leer_tabla("11 Nivel educativo"),
        "edades": leer_tabla("12 Edades"),
        "deptos": leer_tabla("13 Deptos Catamarca"),
    }

    DESTINO.parent.mkdir(parents=True, exist_ok=True)
    DESTINO.write_text(
        json.dumps(datos, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    for clave, filas in datos.items():
        if isinstance(filas, list):
            print(f"{clave:18} {len(filas):>3} filas")
    print(f"OK -> {DESTINO}")


if __name__ == "__main__":
    main()
