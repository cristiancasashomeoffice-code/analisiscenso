/* ==========================================================================
   Censo 2022 · El país en números
   Visualizaciones, contadores y tablas
   ========================================================================== */

(() => {
  "use strict";

  /* ----------------------------- Utilidades ----------------------------- */

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  const nf = new Intl.NumberFormat("es-AR");
  const nf1 = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 });
  const nf2 = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 });
  const millones = (v) => `${nf1.format(v / 1e6)} M`;
  const pct = (v) => `${nf1.format(v)} %`;

  const COLOR = {
    lima: "#d3f45f",
    turquesa: "#5fe3c8",
    naranja: "#ffa95c",
    coral: "#ff7d8a",
    violeta: "#b9a4ff",
    azul: "#7fb6ff",
    gris: "#6f7a91",
    texto: "#f1ede2",
    suave: "#a7b0c6",
    tenue: "#8d97ad",
  };

  const SERIF = "Fraunces, Georgia, serif";
  const SANS = "Manrope, Segoe UI, sans-serif";
  const MONO = "JetBrains Mono, Consolas, monospace";

  const EJE = {
    axisLine: { lineStyle: { color: "rgba(241,237,226,.14)" } },
    axisTick: { show: false },
    axisLabel: { color: COLOR.tenue, fontSize: 10, fontFamily: MONO },
    splitLine: { lineStyle: { color: "rgba(241,237,226,.06)", type: "dashed" } },
  };

  const TOOLTIP = {
    backgroundColor: "rgba(13,20,36,.97)",
    borderColor: "rgba(241,237,226,.16)",
    borderWidth: 1,
    padding: [10, 13],
    textStyle: { color: COLOR.texto, fontSize: 12, fontFamily: SANS },
    extraCssText: "border-radius:10px;box-shadow:0 24px 48px -24px rgba(0,0,0,.9);",
  };

  const ANIM = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ? false
    : { duration: 900, easing: "cubicOut" };

  const corto = (nombre) =>
    ({
      "Ciudad Autónoma de Buenos Aires": "CABA",
      "Santiago del Estero": "Sgo. del Estero",
      "Tierra del Fuego": "T. del Fuego",
      "Entre Ríos": "Entre Ríos",
    }[nombre] || nombre);

  const esMovil = () => window.innerWidth < 760;

  let DATOS = null;
  const instancias = new Map();
  const estado = { censos: "linea", excluirCaba: false };

  const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* --------------------------- Datos auxiliares -------------------------- */

  const buscarTotal = (indicador) =>
    DATOS.totales.find((f) => f.indicador === indicador);

  const valor = (fila, clave) => (fila && typeof fila[clave] === "number" ? fila[clave] : 0);

  /* ------------------------------ Contadores ----------------------------- */

  function animarContador(el) {
    const destino = Number(el.dataset.contador);
    if (!Number.isFinite(destino)) return;
    const decimales = Number(el.dataset.decimales || 0);
    const formato = new Intl.NumberFormat("es-AR", {
      minimumFractionDigits: decimales,
      maximumFractionDigits: decimales,
    });
    if (reducido) {
      el.textContent = formato.format(destino);
      return;
    }
    const inicio = performance.now();
    const duracion = 1500;
    const paso = (ahora) => {
      const t = Math.min((ahora - inicio) / duracion, 1);
      const suave = 1 - Math.pow(1 - t, 3);
      el.textContent = formato.format(destino * suave);
      if (t < 1) requestAnimationFrame(paso);
      else el.textContent = formato.format(destino);
    };
    requestAnimationFrame(paso);
  }

  function activarContadores(raiz = document) {
    $$("[data-contador]", raiz).forEach((el, i) => {
      setTimeout(() => animarContador(el), reducido ? 0 : 80 * i);
    });
  }

  /* ------------------------------ Progresos ------------------------------ */

  function pintarProgresos() {
    const cont = $("#progresos-catamarca");
    if (!cont) return;
    const cat = (clave) => {
      const fila = DATOS.catamarcaVsPais.find((f) => f.indicador.startsWith(clave));
      return fila ? fila.catamarca : 0;
    };
    const items = [
      { nombre: "Agua de red", v: cat("Agua de red"), color: COLOR.azul, nota: "Sobre el promedio nacional (85 %)" },
      { nombre: "Internet en la vivienda", v: cat("Internet"), color: COLOR.turquesa, nota: "12,8 puntos por debajo del país" },
      { nombre: "Cloaca", v: cat("Cloaca"), color: COLOR.violeta, nota: "9,7 puntos por debajo del país" },
      { nombre: "Gas de red para cocinar", v: cat("Gas de red"), color: COLOR.naranja, nota: "37,4 puntos por debajo del país" },
    ];

    cont.innerHTML = items
      .map(
        (it) => `
        <div class="progreso" data-valor="${it.v}">
          <div class="progreso__cabecera">
            <span class="progreso__nombre">${it.nombre}</span>
            <span class="progreso__valor">${pct(it.v)}</span>
          </div>
          <div class="progreso__pista">
            <div class="progreso__relleno" style="--color:${it.color}"></div>
          </div>
          <p class="progreso__nota">${it.nota}</p>
        </div>`
      )
      .join("");

    const rellenar = () =>
      $$(".progreso", cont).forEach((fila, i) => {
        setTimeout(() => {
          $(".progreso__relleno", fila).style.width = `${fila.dataset.valor}%`;
        }, reducido ? 0 : 120 * i);
      });

    if (reducido) rellenar();
    else {
      const obs = new IntersectionObserver(
        (entradas, o) => {
          if (entradas.some((e) => e.isIntersecting)) {
            rellenar();
            o.disconnect();
          }
        },
        { threshold: 0.35 }
      );
      obs.observe(cont);
    }
  }

  /* -------------------------------- Tablas ------------------------------- */

  function crearTablaProvincias() {
    const tabla = $("#tabla-provincias");
    if (!tabla) return;
    const tbody = $("tbody", tabla);
    let orden = { clave: "poblacion2022", dir: -1 };

    const columnas = {
      provincia: (f) => f.provincia,
      poblacion2010: (f) => f.poblacion2010,
      poblacion2022: (f) => f.poblacion2022,
      crecimiento: (f) => f.crecimiento,
      superficie: (f) => f.superficie,
      densidad: (f) => f.densidad,
    };

    const pintar = () => {
      const filas = [...DATOS.provincias].sort((a, b) => {
        const x = columnas[orden.clave](a);
        const y = columnas[orden.clave](b);
        if (typeof x === "string") return orden.dir * x.localeCompare(y, "es");
        return orden.dir * (x - y);
      });
      tbody.innerHTML = filas
        .map(
          (f) => `
          <tr class="${f.provincia === "Catamarca" ? "destacada" : ""}">
            <td>${f.provincia}</td>
            <td>${nf.format(f.poblacion2010)}</td>
            <td class="num-fuerte">${nf.format(f.poblacion2022)}</td>
            <td>${nf1.format(f.crecimiento)} %</td>
            <td>${nf.format(f.superficie)}</td>
            <td>${nf1.format(f.densidad)}</td>
          </tr>`
        )
        .join("");
      $$("thead th", tabla).forEach((th, i) => {
        th.classList.remove("orden-asc", "orden-desc");
        th.setAttribute("aria-sort", "none");
        if (i === Object.keys(columnas).indexOf(orden.clave)) {
          th.classList.add(orden.dir === 1 ? "orden-asc" : "orden-desc");
          th.setAttribute("aria-sort", orden.dir === 1 ? "ascending" : "descending");
        }
      });
    };

    $$("thead th", tabla).forEach((th, i) => {
      th.tabIndex = 0;
      th.setAttribute("role", "columnheader");
      const activar = () => {
        const clave = Object.keys(columnas)[i];
        orden = { clave, dir: orden.clave === clave ? -orden.dir : clave === "provincia" ? 1 : -1 };
        pintar();
      };
      th.addEventListener("click", activar);
      th.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          activar();
        }
      });
    });

    pintar();

    $("#csv-provincias")?.addEventListener("click", () => {
      const filas = [
        ["Provincia", "Población 2010", "Población 2022", "Crecimiento (%)", "Superficie (km2)", "Densidad (hab/km2)"],
        ...DATOS.provincias.map((f) => [
          f.provincia,
          f.poblacion2010,
          f.poblacion2022,
          String(f.crecimiento).replace(".", ","),
          String(f.superficie).replace(".", ","),
          String(f.densidad).replace(".", ","),
        ]),
      ];
      descargarCSV("censo-2022-provincias.csv", filas);
    });
  }

  function crearTablaNivel() {
    const tabla = $("#tabla-nivel");
    if (!tabla) return;
    const tbody = $("tbody", tabla);
    const total = DATOS.nivelEducativo.reduce((s, f) => s + valor(f, "total"), 0);
    tbody.innerHTML = [...DATOS.nivelEducativo]
      .sort((a, b) => b.total - a.total)
      .map((f) => {
        const incompleto = valor(f, "incompleto");
        const completo = valor(f, "completo");
        return `
          <tr>
            <td>${f.nivel}</td>
            <td class="num-fuerte">${nf.format(f.total)}</td>
            <td>${incompleto ? nf.format(incompleto) : "—"}</td>
            <td>${completo ? nf.format(completo) : "—"}</td>
            <td>${nf1.format((f.total / total) * 100)} %</td>
          </tr>`;
      })
      .join("");
  }

  function crearTablaDeptos() {
    const tabla = $("#tabla-deptos");
    if (!tabla) return;
    $("tbody", tabla).innerHTML = [...DATOS.deptos]
      .sort((a, b) => b.poblacion2022 - a.poblacion2022)
      .map(
        (f) => `
        <tr class="${f.departamento === "Capital" ? "destacada" : ""}">
          <td>${f.departamento}</td>
          <td>${nf.format(f.poblacion2010)}</td>
          <td class="num-fuerte">${nf.format(f.poblacion2022)}</td>
          <td>${nf.format(f.variacionAbs)}</td>
          <td>${nf1.format(f.variacionPct)} %</td>
        </tr>`
      )
      .join("");
  }

  function descargarCSV(nombre, filas) {
    const contenido = filas.map((f) => f.join(";")).join("\r\n");
    const blob = new Blob(["\uFEFF" + contenido], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = nombre;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  /* ------------------------------ Cronología ----------------------------- */

  function pintarHitos() {
    const cont = $("#hitos-censos");
    if (!cont) return;
    const notas = {
      1869: "Primer censo nacional",
      1895: "Segundo censo, tras la crisis de 1890",
      1914: "Censo del Centenario",
      1947: "Primer censo posterior a la guerra",
      1960: "Censo de la modernización",
      1970: "Inicio de la serie contemporánea",
      1980: "Censo previo a la dictadura final",
      1991: "Censo de los noventa",
      2001: "Censo del siglo XXI",
      2010: "Censo del Bicentenario",
      2022: "Censo de la pandemia, con autogestión digital",
    };
    cont.innerHTML = [...DATOS.censos]
      .sort((a, b) => a.anio - b.anio)
      .map(
        (f) => `
        <li class="${f.anio === 2022 ? "destacado" : ""}">
          <span class="hito__anio">${f.anio}</span>
          <span class="hito__texto">${notas[f.anio] || "Censo nacional"}</span>
          <span class="hito__pob">${millones(f.poblacion)}</span>
        </li>`
      )
      .join("");
  }

  /* ------------------------------ Gráficos ------------------------------- */

  function ejeCategoria(extra = {}) {
    return { type: "category", ...EJE, ...extra };
  }

  function ejeValor(extra = {}) {
    return { type: "value", ...EJE, ...extra };
  }

  function gradiente(desde, hasta, horizontal = false) {
    return new echarts.graphic.LinearGradient(
      horizontal ? 0 : 0,
      horizontal ? 0 : 0,
      horizontal ? 1 : 0,
      horizontal ? 0 : 1,
      [
        { offset: 0, color: desde },
        { offset: 1, color: hasta },
      ]
    );
  }

  const constructores = {
    /* 01 · Velocímetro ---------------------------------------------------- */
    velocimetro() {
      const internetArg = buscarTotal("Hogares con internet en la vivienda (%)")?.argentina ?? 76.5;
      const internetCat = buscarTotal("Hogares con internet en la vivienda (%)")?.catamarca ?? 63.7;

      $("#leyenda-velocimetro").innerHTML = `
        <span><i class="sw" style="background:${COLOR.lima}"></i>Catamarca <b>${pct(internetCat)}</b></span>
        <span><i class="sw" style="background:${COLOR.azul}"></i>Argentina <b>${pct(internetArg)}</b></span>`;

      return {
        animation: ANIM,
        series: [
          {
            type: "gauge",
            radius: "98%",
            center: ["50%", "56%"],
            startAngle: 205,
            endAngle: -25,
            min: 0,
            max: 100,
            silent: true,
            axisLine: { lineStyle: { width: 3, color: [[1, "rgba(127,182,255,.22)"]] } },
            progress: {
              show: true,
              width: 3,
              roundCap: true,
              itemStyle: { color: "rgba(127,182,255,.75)" },
            },
            pointer: { show: false },
            axisTick: { show: false },
            splitLine: { show: false },
            axisLabel: { show: false },
            detail: { show: false },
            data: [{ value: internetArg }],
          },
          {
            type: "gauge",
            radius: "84%",
            center: ["50%", "56%"],
            startAngle: 205,
            endAngle: -25,
            min: 0,
            max: 100,
            axisLine: { lineStyle: { width: 13, color: [[1, "rgba(255,255,255,.07)"]] } },
            progress: {
              show: true,
              width: 13,
              roundCap: true,
              itemStyle: { color: COLOR.lima, shadowBlur: 18, shadowColor: "rgba(211,244,95,.35)" },
            },
            pointer: { show: false },
            axisTick: { show: false },
            splitLine: { show: false },
            axisLabel: { show: false },
            anchor: { show: false },
            title: {
              show: true,
              offsetCenter: ["0", "22%"],
              color: COLOR.tenue,
              fontSize: 10,
              fontFamily: MONO,
            },
            detail: {
              valueAnimation: true,
              offsetCenter: ["0", "-16%"],
              formatter: (v) => `${nf1.format(v)} %`,
              color: COLOR.texto,
              fontSize: 42,
              fontWeight: 600,
              fontFamily: SERIF,
            },
            data: [{ value: internetCat, name: "CATAMARCA" }],
          },
        ],
        graphic: [
          {
            type: "text",
            left: "center",
            bottom: 4,
            style: {
              text: `Promedio nacional  ${pct(internetArg)}`,
              fill: COLOR.tenue,
              font: `10px ${MONO}`,
            },
          },
        ],
      };
    },

    /* 02 · Provincias ------------------------------------------------------ */
    provincias() {
      const filas = [...DATOS.provincias].sort((a, b) => a.poblacion2022 - b.poblacion2022);
      const nombres = filas.map((f) => corto(f.provincia));
      const esCat = filas.map((f) => f.provincia === "Catamarca");

      return {
        animation: ANIM,
        grid: {
          left: esMovil() ? 86 : 118,
          right: esMovil() ? 52 : 84,
          top: 10,
          bottom: 34,
          containLabel: false,
        },
        tooltip: {
          ...TOOLTIP,
          trigger: "axis",
          axisPointer: { type: "shadow", shadowStyle: { color: "rgba(255,255,255,.04)" } },
          formatter: (ps) => {
            const fila = filas[ps[0].dataIndex];
            return `<b>${fila.provincia}</b><br>
              2010: ${nf.format(fila.poblacion2010)}<br>
              2022: ${nf.format(fila.poblacion2022)}<br>
              Crecimiento: <b>${nf1.format(fila.crecimiento)} %</b>`;
          },
        },
        xAxis: ejeValor({
          splitLine: { lineStyle: { color: "rgba(241,237,226,.05)" } },
          axisLabel: { color: COLOR.tenue, fontSize: 9, fontFamily: MONO, formatter: (v) => `${nf1.format(v / 1e6)} M` },
        }),
        yAxis: ejeCategoria({
          data: nombres,
          axisLabel: { color: COLOR.suave, fontSize: esMovil() ? 9 : 10, fontFamily: SANS, margin: 10 },
          axisLine: { show: false },
        }),
        series: [
          {
            name: "2010",
            type: "bar",
            data: filas.map((f) => f.poblacion2010),
            barWidth: 8,
            itemStyle: { color: "rgba(127,182,255,.32)", borderRadius: [0, 4, 4, 0] },
            emphasis: { itemStyle: { color: "rgba(127,182,255,.55)" } },
          },
          {
            name: "2022",
            type: "bar",
            data: filas.map((f, i) => ({
              value: f.poblacion2022,
              itemStyle: {
                color: esCat[i] ? COLOR.lima : "rgba(95,227,200,.72)",
                borderRadius: [0, 4, 4, 0],
              },
            })),
            barWidth: 8,
            barGap: "30%",
            label: {
              show: !esMovil(),
              position: "right",
              distance: 7,
              color: COLOR.tenue,
              fontSize: 9,
              fontFamily: MONO,
              formatter: (p) => `${nf1.format(p.value / 1e6)} M`,
            },
            emphasis: { itemStyle: { color: COLOR.lima } },
          },
        ],
      };
    },

    /* 03 · Burbujas -------------------------------------------------------- */
    burbujas() {
      const puntos = DATOS.provincias.map((f) => {
        const cat = f.provincia === "Catamarca";
        return {
          name: f.provincia,
          value: [f.superficie, f.densidad, f.poblacion2022],
          itemStyle: {
            color: cat ? COLOR.lima : "rgba(95,227,200,.55)",
            borderColor: cat ? "#ffffff" : "rgba(95,227,200,.9)",
            borderWidth: cat ? 2 : 1,
          },
        };
      });

      return {
        animation: ANIM,
        grid: { left: 52, right: 24, top: 24, bottom: 52 },
        tooltip: {
          ...TOOLTIP,
          formatter: (p) =>
            `<b>${p.name}</b><br>Superficie: ${nf.format(p.value[0])} km²<br>
             Densidad: ${nf1.format(p.value[1])} hab/km²<br>
             Población: ${nf.format(p.value[2])}`,
        },
        xAxis: {
          type: "log",
          name: "Superficie (km²)",
          nameLocation: "middle",
          nameGap: 30,
          nameTextStyle: { color: COLOR.tenue, fontSize: 10, fontFamily: MONO },
          ...EJE,
          axisLabel: {
            color: COLOR.tenue,
            fontSize: 9,
            fontFamily: MONO,
            formatter: (v) => (v >= 1000 ? `${v / 1000} mil` : v),
          },
        },
        yAxis: {
          type: "log",
          name: "Densidad (hab/km²)",
          nameTextStyle: { color: COLOR.tenue, fontSize: 10, fontFamily: MONO },
          ...EJE,
          axisLabel: { color: COLOR.tenue, fontSize: 9, fontFamily: MONO },
        },
        series: [
          {
            type: "scatter",
            data: puntos,
            symbolSize: (v) => 7 + Math.sqrt(v[2] / 1e6) * 5.6,
            label: {
              show: true,
              formatter: (p) =>
                p.name === "Catamarca" || p.name === "Ciudad Autónoma de Buenos Aires"
                  ? corto(p.name)
                  : "",
              color: COLOR.texto,
              fontSize: 10,
              fontFamily: SANS,
              position: "top",
              distance: 8,
            },
            labelLayout: { hideOverlap: true },
            emphasis: { scale: 1.25, itemStyle: { shadowBlur: 20, shadowColor: "rgba(211,244,95,.4)" } },
          },
        ],
      };
    },

    /* 04 · Crecimiento ----------------------------------------------------- */
    crecimiento() {
      const filas = [...DATOS.provincias].sort((a, b) => b.crecimiento - a.crecimiento);
      return {
        animation: ANIM,
        grid: { left: 40, right: 16, top: 30, bottom: 86 },
        tooltip: {
          ...TOOLTIP,
          trigger: "axis",
          axisPointer: { type: "shadow", shadowStyle: { color: "rgba(255,255,255,.04)" } },
          formatter: (ps) => {
            const f = filas[ps[0].dataIndex];
            return `<b>${f.provincia}</b><br>Crecimiento 2010–2022: <b>${nf1.format(f.crecimiento)} %</b><br>
              2010: ${nf.format(f.poblacion2010)} · 2022: ${nf.format(f.poblacion2022)}`;
          },
        },
        xAxis: ejeCategoria({
          data: filas.map((f) => corto(f.provincia)),
          axisLabel: {
            color: COLOR.tenue,
            fontSize: esMovil() ? 8 : 9,
            fontFamily: MONO,
            rotate: esMovil() ? 62 : 52,
            interval: esMovil() ? 1 : 0,
            margin: 12,
          },
          axisLine: { lineStyle: { color: "rgba(241,237,226,.12)" } },
        }),
        yAxis: ejeValor({
          axisLabel: { color: COLOR.tenue, fontSize: 9, fontFamily: MONO, formatter: "{value} %" },
        }),
        series: [
          {
            type: "bar",
            data: filas.map((f) => ({
              value: f.crecimiento,
              itemStyle: {
                color:
                  f.provincia === "Catamarca"
                    ? COLOR.lima
                    : gradiente("rgba(95,227,200,.85)", "rgba(95,227,200,.25)"),
                borderRadius: [4, 4, 0, 0],
              },
            })),
            barWidth: "58%",
            label: {
              show: true,
              position: "top",
              color: COLOR.tenue,
              fontSize: 8.5,
              fontFamily: MONO,
              formatter: (p) => nf1.format(p.value),
            },
          },
        ],
      };
    },

    /* 05 · Cocina ---------------------------------------------------------- */
    cocina() {
      const filas = [...DATOS.cocina]
        .map((f) => ({
          ...f,
          pct: {
            electricidad: (f.electricidad / f.totalHogares) * 100,
            gasRed: (f.gasRed / f.totalHogares) * 100,
            gasTubo: (f.gasTubo / f.totalHogares) * 100,
            gasGarrafa: (f.gasGarrafa / f.totalHogares) * 100,
            lenaCarbon: (f.lenaCarbon / f.totalHogares) * 100,
            otro: (f.otro / f.totalHogares) * 100,
          },
        }))
        .sort((a, b) => a.pct.gasRed - b.pct.gasRed);

      const series = [
        ["Electricidad", "electricidad", COLOR.azul],
        ["Gas de red", "gasRed", COLOR.turquesa],
        ["Gas en tubo o a granel", "gasTubo", COLOR.violeta],
        ["Gas en garrafa", "gasGarrafa", COLOR.naranja],
        ["Leña o carbón", "lenaCarbon", COLOR.coral],
        ["Otro", "otro", COLOR.gris],
      ];

      return {
        animation: ANIM,
        grid: { left: esMovil() ? 84 : 118, right: 18, top: 56, bottom: 30 },
        legend: {
          type: "plain",
          top: 0,
          left: 0,
          right: 0,
          itemWidth: 9,
          itemHeight: 9,
          itemGap: esMovil() ? 8 : 12,
          icon: "roundRect",
          textStyle: { color: COLOR.suave, fontSize: esMovil() ? 8.5 : 10, fontFamily: SANS },
        },
        tooltip: {
          ...TOOLTIP,
          trigger: "axis",
          axisPointer: { type: "shadow", shadowStyle: { color: "rgba(255,255,255,.04)" } },
          formatter: (ps) => {
            const fila = filas[ps[0].dataIndex];
            const lineas = ps
              .filter((p) => p.value > 0.5)
              .map((p) => `${p.marker} ${p.seriesName}: <b>${nf1.format(p.value)} %</b>`)
              .join("<br>");
            return `<b>${fila.provincia}</b><br>${lineas}`;
          },
        },
        xAxis: ejeValor({
          max: 100,
          axisLabel: { color: COLOR.tenue, fontSize: 9, fontFamily: MONO, formatter: "{value} %" },
          splitLine: { lineStyle: { color: "rgba(241,237,226,.05)" } },
        }),
        yAxis: ejeCategoria({
          data: filas.map((f) => corto(f.provincia)),
          axisLabel: { color: COLOR.suave, fontSize: esMovil() ? 9 : 10, fontFamily: SANS },
          axisLine: { show: false },
        }),
        series: series.map(([nombre, clave, color], i) => ({
          name: nombre,
          type: "bar",
          stack: "cocina",
          barWidth: "60%",
          itemStyle: { color, borderColor: "#0b101d", borderWidth: 0.5 },
          data: filas.map((f) => f.pct[clave]),
          label: {
            show: true,
            color: "#0a0f1b",
            fontSize: 8.5,
            fontFamily: MONO,
            fontWeight: 600,
            formatter: (p) => (p.value >= 8 ? `${Math.round(p.value)}` : ""),
          },
          emphasis: { focus: "series" },
        })),
      };
    },

    /* 06 · Servicios (mapa de calor) --------------------------------------- */
    servicios() {
      const servicios = [
        ["Agua", "agua"],
        ["Cloaca", "cloaca"],
        ["Gas", "gasRedPct"],
        ["Internet", "internet"],
        ["Compu.", "computadora"],
      ];
      const filas = [...DATOS.servicios].sort((a, b) => a.provincia.localeCompare(b.provincia, "es"));
      const datos = [];
      filas.forEach((f, y) => {
        servicios.forEach(([, clave], x) => {
          datos.push([x, y, f[clave]]);
        });
      });

      return {
        animation: ANIM,
        grid: { left: esMovil() ? 92 : 118, right: 10, top: 26, bottom: 64 },
        tooltip: {
          ...TOOLTIP,
          formatter: (p) => {
            const largos = { Agua: "Agua de red", Cloaca: "Cloaca", Gas: "Gas de red", Internet: "Internet", "Compu.": "Computadora o tablet" };
            return `<b>${filas[p.value[1]].provincia}</b><br>${largos[servicios[p.value[0]][0]]}: <b>${nf1.format(p.value[2])} %</b>`;
          },
        },
        xAxis: {
          type: "category",
          data: servicios.map((s) => s[0]),
          position: "top",
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { color: COLOR.suave, fontSize: esMovil() ? 8 : 10, fontFamily: SANS, margin: 8 },
          splitArea: { show: false },
        },
        yAxis: {
          type: "category",
          data: filas.map((f) => corto(f.provincia)),
          inverse: true,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: { color: COLOR.suave, fontSize: esMovil() ? 9 : 10, fontFamily: SANS, margin: 8 },
        },
        visualMap: {
          min: 0,
          max: 100,
          calculable: false,
          orient: "horizontal",
          left: "center",
          bottom: 4,
          itemWidth: 12,
          itemHeight: 150,
          text: ["100 %", "0 %"],
          textStyle: { color: COLOR.tenue, fontSize: 9, fontFamily: MONO },
          inRange: {
            color: ["#0d1728", "#143247", "#1a5a63", "#2b9a85", "#77d9b7", "#d3f45f"],
          },
        },
        series: [
          {
            type: "heatmap",
            data: datos,
            label: {
              show: true,
              color: "#ffffff",
              fontSize: 9,
              fontFamily: MONO,
              textBorderColor: "rgba(0,0,0,.45)",
              textBorderWidth: 2,
              formatter: (p) => nf1.format(p.value[2]),
            },
            itemStyle: { borderColor: "#0b101d", borderWidth: 2, borderRadius: 3 },
            emphasis: { itemStyle: { borderColor: COLOR.lima, borderWidth: 2 } },
          },
        ],
      };
    },

    /* 07 · Radar ----------------------------------------------------------- */
    radar() {
      return {
        animation: ANIM,
        tooltip: TOOLTIP,
        legend: {
          bottom: 0,
          icon: "roundRect",
          itemWidth: 12,
          itemHeight: 4,
          textStyle: { color: COLOR.suave, fontSize: 11, fontFamily: SANS },
        },
        radar: {
          center: ["50%", "46%"],
          radius: esMovil() ? "56%" : "64%",
          indicator: DATOS.catamarcaVsPais.map((f) => ({
            name:
              {
                Agua: "Agua",
                Cloaca: "Cloaca",
                Gas: "Gas de red",
                Internet: "Internet",
                Computadora: "Computadora",
                Obra: "Obra social",
              }[
                ["Agua", "Cloaca", "Gas", "Internet", "Computadora", "Obra"].find((k) =>
                  f.indicador.startsWith(k)
                )
              ] || f.indicador,
            max: 100,
          })),
          axisName: { color: COLOR.suave, fontSize: esMovil() ? 9 : 10, fontFamily: SANS },
          splitLine: { lineStyle: { color: "rgba(241,237,226,.1)" } },
          splitArea: {
            areaStyle: { color: ["rgba(255,255,255,.015)", "rgba(255,255,255,.035)"] },
          },
          axisLine: { lineStyle: { color: "rgba(241,237,226,.12)" } },
        },
        series: [
          {
            type: "radar",
            symbolSize: 4,
            data: [
              {
                name: "Argentina",
                value: DATOS.catamarcaVsPais.map((f) => f.argentina),
                lineStyle: { color: COLOR.azul, width: 2 },
                itemStyle: { color: COLOR.azul },
                areaStyle: { color: "rgba(127,182,255,.16)" },
              },
              {
                name: "Catamarca",
                value: DATOS.catamarcaVsPais.map((f) => f.catamarca),
                lineStyle: { color: COLOR.lima, width: 2.4 },
                itemStyle: { color: COLOR.lima },
                areaStyle: { color: "rgba(211,244,95,.2)" },
              },
            ],
          },
        ],
      };
    },

    /* 08 · Dispersión ------------------------------------------------------ */
    dispersion() {
      const filas = DATOS.densidadInternet.filter(
        (f) => !estado.excluirCaba || f.provincia !== "Ciudad Autónoma de Buenos Aires"
      );
      return {
        animation: ANIM,
        grid: { left: 50, right: 26, top: 24, bottom: 54 },
        tooltip: {
          ...TOOLTIP,
          formatter: (p) =>
            `<b>${p.name}</b><br>Densidad: ${nf1.format(p.value[0])} hab/km²<br>Internet: <b>${nf1.format(p.value[1])} %</b>`,
        },
        xAxis: {
          type: "log",
          name: "Densidad (hab/km²)",
          nameLocation: "middle",
          nameGap: 30,
          nameTextStyle: { color: COLOR.tenue, fontSize: 10, fontFamily: MONO },
          ...EJE,
          axisLabel: { color: COLOR.tenue, fontSize: 9, fontFamily: MONO },
        },
        yAxis: ejeValor({
          min: 40,
          max: 95,
          axisLabel: { color: COLOR.tenue, fontSize: 9, fontFamily: MONO, formatter: "{value} %" },
        }),
        series: [
          {
            type: "scatter",
            symbolSize: 11,
            data: filas.map((f) => ({
              name: f.provincia,
              value: [f.densidad, f.internet],
              itemStyle: {
                color: f.provincia === "Catamarca" ? COLOR.lima : "rgba(127,182,255,.62)",
                borderColor: f.provincia === "Catamarca" ? "#fff" : "transparent",
                borderWidth: f.provincia === "Catamarca" ? 2 : 0,
              },
            })),
            label: {
              show: true,
              formatter: (p) =>
                p.name === "Catamarca" || (p.name === "Ciudad Autónoma de Buenos Aires" && !estado.excluirCaba)
                  ? corto(p.name)
                  : "",
              color: COLOR.texto,
              fontSize: 10,
              fontFamily: SANS,
              position: "right",
              distance: 6,
            },
            markLine: {
              silent: true,
              symbol: "none",
              lineStyle: { color: "rgba(211,244,95,.4)", type: "dashed" },
              label: {
                formatter: "País 76,5 %",
                color: COLOR.lima,
                fontSize: 9,
                fontFamily: MONO,
                position: "insideEndTop",
              },
              data: [{ yAxis: 76.5 }],
            },
            labelLayout: { hideOverlap: true },
            emphasis: { scale: 1.4 },
          },
        ],
      };
    },

    /* 09 · Departamentos --------------------------------------------------- */
    deptos() {
      const filas = [...DATOS.deptos].sort((a, b) => b.poblacion2022 - a.poblacion2022);
      return {
        animation: ANIM,
        grid: { left: 44, right: esMovil() ? 34 : 92, top: 40, bottom: esMovil() ? 104 : 122 },
        legend: {
          top: 0,
          left: 0,
          icon: "roundRect",
          itemWidth: 10,
          itemHeight: 10,
          textStyle: { color: COLOR.suave, fontSize: 10, fontFamily: SANS },
        },
        tooltip: {
          ...TOOLTIP,
          trigger: "axis",
          formatter: (ps) => {
            const f = filas[ps[0].dataIndex];
            return `<b>${f.departamento}</b><br>2010: ${nf.format(f.poblacion2010)}<br>
              2022: ${nf.format(f.poblacion2022)}<br>
              Variación: <b>${nf1.format(f.variacionPct)} %</b>`;
          },
        },
        xAxis: ejeCategoria({
          data: filas.map((f) => f.departamento),
          axisLabel: {
            color: COLOR.tenue,
            fontSize: esMovil() ? 8 : 9.5,
            fontFamily: MONO,
            rotate: 46,
            interval: esMovil() ? 1 : 0,
            margin: 12,
          },
        }),
        yAxis: ejeValor({
          axisLabel: { color: COLOR.tenue, fontSize: 9, fontFamily: MONO, formatter: (v) => `${v / 1000} mil` },
        }),
        series: [
          {
            name: "2010",
            type: "bar",
            data: filas.map((f) => f.poblacion2010),
            barWidth: "34%",
            itemStyle: { color: "rgba(127,182,255,.25)", borderRadius: [3, 3, 0, 0] },
          },
          {
            name: "2022",
            type: "bar",
            data: filas.map((f) => ({
              value: f.poblacion2022,
              itemStyle: {
                color: f.departamento === "Capital" ? COLOR.lima : "rgba(95,227,200,.8)",
                borderRadius: [3, 3, 0, 0],
              },
            })),
            barWidth: "34%",
            barGap: "10%",
          },
        ],
      };
    },

    /* 10 · Censos ---------------------------------------------------------- */
    censos() {
      const filas = [...DATOS.censos].sort((a, b) => a.anio - b.anio);
      const esArea = estado.censos === "area";
      return {
        animation: ANIM,
        grid: { left: 54, right: 30, top: 42, bottom: 46 },
        tooltip: {
          ...TOOLTIP,
          trigger: "axis",
          formatter: (ps) => {
            const f = filas[ps[0].dataIndex];
            return `<b>Censo ${f.anio}</b><br>${nf.format(f.poblacion)} habitantes`;
          },
        },
        xAxis: ejeCategoria({
          data: filas.map((f) => f.anio),
          boundaryGap: false,
          axisLabel: { color: COLOR.tenue, fontSize: esMovil() ? 9 : 10, fontFamily: MONO, interval: "auto" },
          splitLine: { show: false },
        }),
        yAxis: ejeValor({
          max: 50e6,
          axisLabel: { color: COLOR.tenue, fontSize: 9, fontFamily: MONO, formatter: (v) => `${nf1.format(v / 1e6)} M` },
        }),
        series: [
          {
            type: "line",
            data: filas.map((f) => f.poblacion),
            smooth: 0.35,
            symbol: "circle",
            symbolSize: 7,
            lineStyle: { color: COLOR.turquesa, width: 2.5, shadowBlur: 16, shadowColor: "rgba(95,227,200,.35)" },
            itemStyle: { color: COLOR.turquesa, borderColor: "#0b101d", borderWidth: 2 },
            areaStyle: esArea
              ? {
                  color: gradiente("rgba(95,227,200,.42)", "rgba(95,227,200,.01)"),
                }
              : undefined,
            label: {
              show: !esMovil(),
              position: "top",
              distance: 10,
              color: COLOR.tenue,
              fontSize: 9,
              fontFamily: MONO,
              formatter: (p) => `${nf1.format(p.value / 1e6)} M`,
            },
          },
        ],
      };
    },

    /* 11 · Mayores de 65 --------------------------------------------------- */
    mayores() {
      return {
        animation: ANIM,
        grid: { left: 44, right: 58, top: 44, bottom: 38 },
        legend: {
          top: 0,
          left: 0,
          icon: "roundRect",
          itemWidth: 12,
          itemHeight: 4,
          textStyle: { color: COLOR.suave, fontSize: 10.5, fontFamily: SANS },
        },
        tooltip: {
          ...TOOLTIP,
          trigger: "axis",
          valueFormatter: (v) => `${nf1.format(v)} %`,
        },
        xAxis: ejeCategoria({
          data: DATOS.mayores65.map((f) => f.anio),
          boundaryGap: false,
          axisLabel: { color: COLOR.tenue, fontSize: 10, fontFamily: MONO },
          splitLine: { show: false },
        }),
        yAxis: ejeValor({
          min: 0,
          max: 14,
          axisLabel: { color: COLOR.tenue, fontSize: 9, fontFamily: MONO, formatter: "{value} %" },
        }),
        series: [
          {
            name: "Argentina",
            type: "line",
            data: DATOS.mayores65.map((f) => f.argentina),
            smooth: true,
            symbolSize: 6,
            lineStyle: { color: COLOR.violeta, width: 2.4 },
            itemStyle: { color: COLOR.violeta },
            endLabel: {
              show: !esMovil(),
              color: COLOR.violeta,
              fontSize: 10,
              fontFamily: MONO,
              formatter: (p) => `${nf1.format(p.value)} %`,
              distance: 8,
            },
          },
          {
            name: "Catamarca",
            type: "line",
            data: DATOS.mayores65.map((f) => f.catamarca),
            smooth: true,
            symbolSize: 6,
            lineStyle: { color: COLOR.lima, width: 2.4, type: "dashed" },
            itemStyle: { color: COLOR.lima },
            endLabel: {
              show: !esMovil(),
              color: COLOR.lima,
              fontSize: 10,
              fontFamily: MONO,
              formatter: (p) => `${nf1.format(p.value)} %`,
              distance: 8,
            },
          },
        ],
      };
    },

    /* 12 · Pirámide -------------------------------------------------------- */
    piramide() {
      const filas = [...DATOS.edades].reverse();
      return {
        animation: ANIM,
        grid: {
          left: 64,
          right: esMovil() ? 48 : 64,
          top: 20,
          bottom: 44,
        },
        tooltip: {
          ...TOOLTIP,
          trigger: "axis",
          axisPointer: { type: "shadow", shadowStyle: { color: "rgba(255,255,255,.04)" } },
          formatter: (ps) => {
            const fila = ps[0];
            const indice = fila.dataIndex;
            return `<b>${filas[indice].grupo} años</b><br>
              Mujeres: <b>${nf.format(filas[indice].mujeres)}</b><br>
              Varones: <b>${nf.format(filas[indice].varones)}</b>`;
          },
        },
        xAxis: ejeValor({
          axisLabel: {
            color: COLOR.tenue,
            fontSize: 9,
            fontFamily: MONO,
            formatter: (v) => `${Math.abs(v) / 1e6} M`,
          },
          splitLine: { lineStyle: { color: "rgba(241,237,226,.05)" } },
        }),
        yAxis: ejeCategoria({
          data: filas.map((f) => f.grupo),
          axisLabel: { color: COLOR.suave, fontSize: 10, fontFamily: MONO },
          axisLine: { show: false },
          splitLine: { show: false },
        }),
        series: [
          {
            name: "Varones",
            type: "bar",
            stack: "poblacion",
            barWidth: "66%",
            data: filas.map((f) => -f.varones),
            itemStyle: { color: "rgba(127,182,255,.85)", borderRadius: [4, 0, 0, 4] },
            emphasis: { itemStyle: { color: COLOR.azul } },
          },
          {
            name: "Mujeres",
            type: "bar",
            stack: "poblacion",
            barWidth: "66%",
            data: filas.map((f) => f.mujeres),
            itemStyle: { color: "rgba(255,125,138,.85)", borderRadius: [0, 4, 4, 0] },
            emphasis: { itemStyle: { color: COLOR.coral } },
          },
        ],
      };
    },

    /* 13 · Salud y sexo ---------------------------------------------------- */
    "salud-arg"() {
      const filas = DATOS.saludSexo.filter((f) => f.categoria.startsWith("Cobertura"));
      const nombres = {
        "Cobertura de salud: obra social o prepaga (incluye PAMI)": "Obra social o prepaga",
        "Cobertura de salud: programas o planes estatales": "Planes estatales",
        "Cobertura de salud: no tiene": "Sin cobertura",
      };
      return {
        animation: ANIM,
        tooltip: {
          ...TOOLTIP,
          formatter: (p) => `${p.name}<br><b>${nf.format(p.value)}</b> personas (${nf1.format(p.percent)} %)`,
        },
        color: [COLOR.azul, COLOR.turquesa, COLOR.naranja],
        series: [
          {
            type: "pie",
            radius: ["28%", "64%"],
            center: ["50%", "44%"],
            avoidLabelOverlap: true,
            itemStyle: { borderColor: "#0b101d", borderWidth: 2 },
            label: {
              show: !esMovil(),
              color: COLOR.suave,
              fontSize: 10,
              fontFamily: SANS,
              formatter: "{d}%",
            },
            labelLine: { lineStyle: { color: "rgba(241,237,226,.2)" }, length: 8, length2: 8 },
            data: filas.map((f) => ({ name: nombres[f.categoria], value: f.argentina })),
          },
        ],
        legend: {
          bottom: 0,
          icon: "circle",
          itemWidth: 8,
          itemHeight: 8,
          textStyle: { color: COLOR.suave, fontSize: 9.5, fontFamily: SANS },
        },
      };
    },

    "salud-cat"() {
      const filas = DATOS.saludSexo.filter((f) => f.categoria.startsWith("Cobertura"));
      const nombres = {
        "Cobertura de salud: obra social o prepaga (incluye PAMI)": "Obra social",
        "Cobertura de salud: programas o planes estatales": "Planes estatales",
        "Cobertura de salud: no tiene": "Sin cobertura",
      };
      return {
        animation: ANIM,
        tooltip: {
          ...TOOLTIP,
          formatter: (p) => `${p.name}<br><b>${nf.format(p.value)}</b> personas (${nf1.format(p.percent)} %)`,
        },
        color: [COLOR.violeta, COLOR.turquesa, COLOR.naranja],
        series: [
          {
            type: "pie",
            radius: ["40%", "64%"],
            center: ["50%", "44%"],
            padAngle: 2,
            itemStyle: { borderRadius: 4, borderColor: "#0b101d", borderWidth: 2 },
            label: {
              show: !esMovil(),
              color: COLOR.suave,
              fontSize: 10,
              fontFamily: SANS,
              formatter: "{d}%",
            },
            labelLine: { lineStyle: { color: "rgba(241,237,226,.2)" }, length: 8, length2: 8 },
            data: filas.map((f) => ({ name: nombres[f.categoria], value: f.catamarca })),
          },
        ],
        legend: {
          bottom: 0,
          icon: "circle",
          itemWidth: 8,
          itemHeight: 8,
          textStyle: { color: COLOR.suave, fontSize: 9.5, fontFamily: SANS },
        },
      };
    },

    sexo() {
      const filas = DATOS.saludSexo.filter((f) => f.categoria.startsWith("Sexo"));
      return {
        animation: ANIM,
        tooltip: {
          ...TOOLTIP,
          formatter: (p) => `${p.name}<br><b>${nf.format(p.value)}</b> personas`,
        },
        angleAxis: {
          type: "value",
          max: 25e6,
          axisLabel: { show: false },
          axisLine: { show: false },
          axisTick: { show: false },
          splitLine: { lineStyle: { color: "rgba(241,237,226,.07)" } },
        },
        radiusAxis: {
          type: "category",
          data: ["Población"],
          axisLabel: { show: false },
          axisLine: { show: false },
          axisTick: { show: false },
          splitLine: { show: false },
        },
        polar: { center: ["50%", "46%"], radius: ["22%", "70%"] },
        series: [
          {
            type: "bar",
            coordinateSystem: "polar",
            data: [
              { name: "Mujeres", value: filas[0].argentina, itemStyle: { color: COLOR.coral } },
              { name: "Varones", value: filas[1].argentina, itemStyle: { color: COLOR.azul } },
            ],
            barWidth: "62%",
            roundCap: true,
            label: {
              show: true,
              position: "middle",
              color: COLOR.texto,
              fontSize: 11,
              fontFamily: MONO,
              formatter: (p) => `${nf1.format(p.value / 1e6)} M`,
            },
          },
        ],
        legend: {
          bottom: 0,
          icon: "circle",
          itemWidth: 8,
          itemHeight: 8,
          textStyle: { color: COLOR.suave, fontSize: 10, fontFamily: SANS },
        },
      };
    },

    /* 14 · Embudo ---------------------------------------------------------- */
    embudo() {
      const nombres = {
        "Asistió a la escuela (y ya no asiste)": "Asistió a la escuela",
        "Terminó el primario o más": "Primario o más",
        "Terminó el secundario o más": "Secundario o más",
        "Terminó terciario o universitario, o más": "Terciario o universitario",
        "Terminó un posgrado": "Posgrado",
      };
      const filas = [...DATOS.educacion].sort((a, b) => b.personas - a.personas);
      const base = filas[0].personas;
      const colores = ["#5fe3c8", "#7fd9d0", "#9ecfb8", "#c3d48f", COLOR.lima];
      return {
        animation: ANIM,
        tooltip: {
          ...TOOLTIP,
          formatter: (p) =>
            `${filas[p.dataIndex].etapa}<br><b>${nf.format(p.value)}</b> personas<br>${nf1.format((p.value / base) * 100)} % del total`,
        },
        series: [
          {
            type: "funnel",
            top: 16,
            bottom: 12,
            left: "4%",
            right: "4%",
            minSize: "22%",
            maxSize: "100%",
            sort: "descending",
            gap: 3,
            label: {
              show: true,
              position: "inside",
              color: "#0a0f1b",
              fontSize: 11,
              fontWeight: 700,
              fontFamily: SANS,
              formatter: (p) => `${nombres[filas[p.dataIndex].etapa]}\n${nf1.format(p.value / 1e6)} M`,
              lineHeight: 16,
            },
            labelLine: { show: false },
            itemStyle: { borderWidth: 0 },
            data: filas.map((f, i) => ({
              name: nombres[f.etapa],
              value: f.personas,
              itemStyle: { color: colores[i] },
            })),
          },
        ],
      };
    },

    /* 15 · Nivel educativo ------------------------------------------------- */
    nivel() {
      const filas = [...DATOS.nivelEducativo].sort((a, b) => a.total - b.total);
      const sinDato = filas.map((f) => {
        const inc = valor(f, "incompleto");
        const comp = valor(f, "completo");
        return Math.max(f.total - inc - comp, 0);
      });
      const nombres = {
        "Sin instrucción": "Sin instrucción",
        "Terciario no universitario": "Terciario no univ.",
        "Universitario de grado": "Universitario",
      };
      return {
        animation: ANIM,
        grid: { left: esMovil() ? 116 : 152, right: 22, top: 46, bottom: 30 },
        legend: {
          top: 0,
          left: 0,
          icon: "roundRect",
          itemWidth: 10,
          itemHeight: 10,
          textStyle: { color: COLOR.suave, fontSize: 10, fontFamily: SANS },
        },
        tooltip: {
          ...TOOLTIP,
          trigger: "axis",
          axisPointer: { type: "shadow", shadowStyle: { color: "rgba(255,255,255,.04)" } },
          formatter: (ps) => {
            const i = ps[0].dataIndex;
            const f = filas[i];
            return `<b>${f.nivel}</b><br>Total: ${nf.format(f.total)}<br>
              ${ps.map((p) => `${p.marker} ${p.seriesName}: ${nf.format(Math.abs(p.value))}`).join("<br>")}`;
          },
        },
        xAxis: ejeValor({
          axisLabel: { color: COLOR.tenue, fontSize: 9, fontFamily: MONO, formatter: (v) => `${nf1.format(v / 1e6)} M` },
        }),
        yAxis: ejeCategoria({
          data: filas.map((f) => nombres[f.nivel] || f.nivel),
          axisLabel: { color: COLOR.suave, fontSize: esMovil() ? 9 : 10, fontFamily: SANS },
          axisLine: { show: false },
        }),
        series: [
          {
            name: "Incompleto",
            type: "bar",
            stack: "nivel",
            barWidth: "58%",
            data: filas.map((f) => valor(f, "incompleto")),
            itemStyle: { color: "rgba(255,169,92,.9)" },
          },
          {
            name: "Completo",
            type: "bar",
            stack: "nivel",
            data: filas.map((f) => valor(f, "completo")),
            itemStyle: { color: "rgba(95,227,200,.85)" },
          },
          {
            name: "Sin dato",
            type: "bar",
            stack: "nivel",
            data: sinDato,
            itemStyle: { color: "rgba(111,122,145,.5)", borderRadius: [0, 4, 4, 0] },
          },
        ],
      };
    },
  };

  /* --------------------------- Motor de gráficos ------------------------- */

  function pintar(clave) {
    const el = document.getElementById(`grafico-${clave}`);
    const constructor = constructores[clave];
    if (!el || !constructor || !DATOS) return;
    let chart = instancias.get(clave);
    if (!chart) {
      chart = echarts.init(el, null, { renderer: "canvas" });
      instancias.set(clave, chart);
    }
    chart.setOption(constructor(), true);
  }

  function iniciarGraficos() {
    const contenedores = $$("[id^='grafico-']");
    const observador = new IntersectionObserver(
      (entradas, obs) => {
        entradas.forEach((entrada) => {
          if (!entrada.isIntersecting) return;
          pintar(entrada.target.id.replace("grafico-", ""));
          obs.unobserve(entrada.target);
        });
      },
      { rootMargin: "300px 0px" }
    );
    contenedores.forEach((el) => observador.observe(el));
  }

  /* ----------------------------- Interacciones --------------------------- */

  function iniciarInteracciones() {
    const botones = $$("[data-modo]");
    botones.forEach((btn) => {
      btn.addEventListener("click", () => {
        estado.censos = btn.dataset.modo;
        botones.forEach((b) => b.classList.toggle("activo", b === btn));
        pintar("censos");
      });
    });

    $("#excluir-caba")?.addEventListener("change", (e) => {
      estado.excluirCaba = e.target.checked;
      pintar("dispersion");
    });

    const barra = $("#barra");
    const secciones = $$("main section[id]");
    const enlaces = $$(".nav__link");

    const marcarActivo = (id) => {
      enlaces.forEach((a) => a.classList.toggle("activo", a.getAttribute("href") === `#${id}`));
    };

    const espia = new IntersectionObserver(
      (entradas) => {
        entradas.forEach((e) => {
          if (e.isIntersecting) marcarActivo(e.target.id);
        });
      },
      { rootMargin: "-42% 0px -52% 0px", threshold: 0 }
    );
    secciones.forEach((s) => espia.observe(s));

    const alScroll = () => {
      barra?.classList.toggle("compacta", window.scrollY > 24);
    };
    alScroll();
    window.addEventListener("scroll", alScroll, { passive: true });

    const revelar = new IntersectionObserver(
      (entradas, obs) => {
        entradas.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("visible");
            obs.unobserve(e.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    $$(".revelar").forEach((el) => revelar.observe(el));
  }

  /* -------------------------------- Arranque ----------------------------- */

  function ajustarAlturas() {
    instancias.forEach((chart) => chart.resize());
  }

  let espera;
  let anchoPrevio = window.innerWidth;
  window.addEventListener("resize", () => {
    clearTimeout(espera);
    espera = setTimeout(() => {
      ajustarAlturas();
      const nuevo = window.innerWidth;
      if (nuevo < 760 !== anchoPrevio < 760) {
        anchoPrevio = nuevo;
        instancias.forEach((chart, clave) => chart.setOption(constructores[clave](), true));
      }
    }, 180);
  });

  async function iniciar() {
    try {
      const respuesta = await fetch("data/censo2022.json");
      if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
      DATOS = await respuesta.json();
    } catch (error) {
      console.error("No se pudieron cargar los datos:", error);
      const aviso = document.createElement("p");
      aviso.className = "sin-js";
      aviso.textContent = "No se pudieron cargar los datos del censo. Probá abrir la página desde un servidor local o Vercel.";
      document.body.appendChild(aviso);
      return;
    }

    pintarProgresos();
    activarContadores();
    crearTablaProvincias();
    crearTablaNivel();
    crearTablaDeptos();
    pintarHitos();
    iniciarGraficos();
    iniciarInteracciones();

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => setTimeout(ajustarAlturas, 200));
    }
    window.addEventListener("load", () => setTimeout(ajustarAlturas, 100));
  }

  iniciar();
})();
