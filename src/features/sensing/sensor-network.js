// ==========================================================================
// LUWA · Red de sensores en tiempo real
// Mapa Leaflet + telemetría en vivo por MQTT + historial desde InfluxDB.
// Código movido sin cambios de lógica desde el <script> de sensing.html.
// Se carga como script clásico (no módulo) porque el HTML llama a
// abrirGrafico(), cerrarGrafico(), cambiarVariable() y seleccionarRango().
//
// ⚠ SEGURIDAD: el token de InfluxDB y la clave MQTT quedan visibles en el
// navegador. Cuando exista el backend, estas consultas deben pasar por él.
// ==========================================================================
  // ==========================================
  // CONFIGURACIÓN INFLUXDB (NUBE DE UNLOQUER)
  // ==========================================
  const INFLUX_URL = "https://influx.iot.unloquer.org";
  const INFLUX_ORG = "ad5f9f0649c20615"; 
  const INFLUX_TOKEN = "1RSe2eQ_RhrZk8XQ8v2zv6anC4ExIAykeSVjBbLtYXmB9qzFDrmtxF23PfL7bRIDz0GWioUttzwQGshnOgwHJg==";

  const historialSensores = {}; 
  let chartInstance = null;
  let histogramInstance = null;
  let sensorViendo = null;
  let rangoActual = 'live'; // 'live', 1, 7, o 30
  let controladorPeticion = null; // Evita cruces de peticiones lentas

  const unidadesDeteccion = {
      'temp': '°C', 'hum': '%', 'co2': 'ppm', 'pm25': 'µg/m³', 'pm10': 'µg/m³', 'pm1': 'µg/m³', 'snd': 'dB', 'lux': 'lx', 'tvoc': 'ppb'
  };

  function obtenerEtiqueta(variable) {
      const key = variable.toLowerCase();
      const unidad = unidadesDeteccion[key] ? ` (${unidadesDeteccion[key]})` : '';
      return variable.toUpperCase() + unidad;
  }

  // ==========================================
  // VISTA MUNDIAL Y MARCADORES DE SENSORES
  // ==========================================
  const sateliteFondo = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', { 
      maxZoom: 19,
      bounds: [[-85.05112878, -180], [85.05112878, 180]],
      noWrap: true,
      attribution: '&copy; Esri' 
  });
  
  const sateliteEtiquetas = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}', { 
      maxZoom: 19,
      bounds: [[-85.05112878, -180], [85.05112878, 180]],
      noWrap: true
  });
  
  const mapaSatelite = L.layerGroup([sateliteFondo, sateliteEtiquetas]);

  const map = L.map('mapa-sensores', {
      zoomSnap: 0.25,
      preferCanvas: true,
      layers: [mapaSatelite]
  });
  // Acercar lo necesario para que el mundo cubra el recuadro inicial.
  const tamanoMapa = map.getSize();
  const pasoZoom = L.Browser.any3d ? map.options.zoomSnap : 1;
  const zoomMinimoDeEncuadre = Math.log2((Math.max(tamanoMapa.x, tamanoMapa.y) + 2) / 256);
  const zoomInicial = Math.max(0, Math.ceil(zoomMinimoDeEncuadre / pasoZoom) * pasoZoom);
  map.setView([0, 0], zoomInicial);

  const iconoSensorLUWA = L.icon({
      iconUrl: 'assets/imagenes/imagenes_generales/LOGO.png',
      iconSize: [22, 22],
      iconAnchor: [11, 11],
      popupAnchor: [0, -11],
      className: 'luwa-sensor-marker'
  });

  // Sitios previstos: no forman parte del historial ni de los marcadores MQTT.
  // Al instalar el sensor, retirar esta entrada y dejar que lo publique MQTT.
  const sitioPrevistoCdmx = L.marker([19.3597823, -99.0734021], {
      icon: iconoSensorLUWA
  }).addTo(map);

  const textosSitioPrevisto = {
      en: ['Mexico City', 'Planned installation', 'No measurements yet.'],
      es: ['Ciudad de México', 'Próxima instalación', 'Todavía no hay mediciones.'],
      nl: ['Mexico-Stad', 'Geplande installatie', 'Nog geen metingen.']
  };

  function actualizarSitioPrevisto(idioma) {
      const [ciudad, estado, detalle] = textosSitioPrevisto[idioma] || textosSitioPrevisto.en;
      const nombre = ciudad + ' · ' + estado;
      const popup = '<strong>' + ciudad + '</strong><br>' + estado + '<br>' + detalle;
      if (sitioPrevistoCdmx.getPopup()) {
          sitioPrevistoCdmx.setPopupContent(popup);
          sitioPrevistoCdmx.setTooltipContent(nombre);
      } else {
          sitioPrevistoCdmx.bindPopup(popup).bindTooltip(nombre, { direction: 'top', offset: [0, -10] });
      }
      const elemento = sitioPrevistoCdmx.getElement();
      if (elemento) {
          elemento.setAttribute('aria-label', nombre);
          elemento.setAttribute('alt', nombre);
      }
  }

  actualizarSitioPrevisto(document.documentElement.lang);
  window.addEventListener('luwa:languagechange', (evento) => {
      actualizarSitioPrevisto(evento.detail.language);
  });

  // ==========================================
  // MQTT Y DECODIFICADOR GEOHASH (LIVE)
  // ==========================================
  function decodificarGeohash(geohash) {
      const B32 = '0123456789bcdefghjkmnpqrstuvwxyz';
      let isEven = true;
      let lat = [-90, 90], lon = [-180, 180];
      let latErr = 90, lonErr = 180;
      for (let i = 0; i < geohash.length; i++) {
          let c = geohash[i];
          let cd = B32.indexOf(c);
          for (let j = 0; j < 5; j++) {
              let mask = 1 << (4 - j); 
              if (isEven) {
                  lonErr /= 2;
                  if ((cd & mask) !== 0) lon[0] = (lon[0] + lon[1]) / 2;
                  else lon[1] = (lon[0] + lon[1]) / 2;
              } else {
                  latErr /= 2;
                  if ((cd & mask) !== 0) lat[0] = (lat[0] + lat[1]) / 2;
                  else lat[1] = (lat[0] + lat[1]) / 2;
              }
              isEven = !isEven;
          }
      }
      return { lat: (lat[0] + lat[1]) / 2, lng: (lon[0] + lon[1]) / 2 };
  }

  const marcadoresActivos = {};
  const brokerUrl = 'wss://ws.iot.unloquer.org/mqtt';
  const topicSensores = 'tele/#'; 
  const opcionesMQTT = { username: 'visor_web_luwa', password: 'luwa2026' };
  const client = mqtt.connect(brokerUrl, opcionesMQTT);

  client.on('connect', () => { client.subscribe(topicSensores); });

  client.on('message', (topic, message) => {
      try {
          const partesTopic = topic.split('/');
          if (partesTopic.length < 3) return;

          const geohash = partesTopic[1];
          const idSensor = partesTopic[2];
          const payload = JSON.parse(message.toString());
          const variables = payload.fields || payload;

          if (!historialSensores[idSensor]) {
              historialSensores[idSensor] = { timestamps: [], data: {}, geohash: null };
          }

          const sensorMem = historialSensores[idSensor];
          const timeNow = new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
          
          sensorMem.timestamps.push(timeNow);
          if (sensorMem.timestamps.length > 50) sensorMem.timestamps.shift();

          let contenidoVariables = `<div style="font-family: 'Plus Jakarta Sans', system-ui, sans-serif;">`;
          contenidoVariables += `<h4 style="margin: 0 0 8px 0; color: #1559a0;">${idSensor}</h4>`;
          contenidoVariables += `<ul style="list-style-type: none; padding: 0; margin: 0; font-size: 13px;">`;

          function extraerDatos(dato) {
              if (typeof dato === 'object' && dato !== null) {
                  for (const [llave, valor] of Object.entries(dato)) {
                      if (typeof valor === 'object' && valor !== null) {
                          extraerDatos(valor);
                      } else if (isNaN(llave)) {
                          contenidoVariables += `<li style="margin-bottom: 4px; border-bottom:1px solid #eee; padding-bottom:2px;"><b>${llave.toUpperCase()}:</b> ${valor}</li>`;
                          if (typeof valor === 'number') {
                              if (!sensorMem.data[llave]) sensorMem.data[llave] = [];
                              sensorMem.data[llave].push(valor);
                              if (sensorMem.data[llave].length > 50) sensorMem.data[llave].shift();
                          }
                      }
                  }
              }
          }

          extraerDatos(variables);
          contenidoVariables += `</ul><button class="btn-analytics" onclick="abrirGrafico('${idSensor}')">VIEW ANALYTICS ➔</button></div>`;

          if (marcadoresActivos[idSensor]) {
              if (sensorMem.geohash !== geohash) {
                  const coordenadas = decodificarGeohash(geohash);
                  marcadoresActivos[idSensor].setLatLng([coordenadas.lat, coordenadas.lng]);
                  sensorMem.geohash = geohash;
              }
              marcadoresActivos[idSensor].setPopupContent(contenidoVariables);
          } else {
              const coordenadas = decodificarGeohash(geohash);
              sensorMem.geohash = geohash;
              const nuevoMarcador = L.marker([coordenadas.lat, coordenadas.lng], {
                  icon: iconoSensorLUWA,
                  alt: 'LUWA sensor: ' + idSensor,
                  title: idSensor
              }).addTo(map);
              nuevoMarcador.bindPopup(contenidoVariables);
              marcadoresActivos[idSensor] = nuevoMarcador;
          }

          if (sensorViendo === idSensor) {
              actualizarIndicadorEnVivo();
              if (rangoActual === 'live') {
                  renderizarDatosEnGrafica(
                      sensorMem.timestamps,
                      sensorMem.data[document.getElementById('varSelector').value] || []
                  );
              }
          }
      } catch (error) {}
  });

  // ==========================================
  // LÓGICA DE CHART.JS E INFLUXDB (HISTÓRICO)
  // ==========================================
  function abrirGrafico(idSensor) {
      if (controladorPeticion) controladorPeticion.abort();
      if (chartInstance) {
          chartInstance.destroy();
          chartInstance = null;
      }
      renderizarHistograma([], '', 'No values to show.');
      sensorViendo = idSensor;
      document.getElementById('modalSensorId').innerText = idSensor.toUpperCase();
      document.getElementById('luwaPanel').classList.add('active');

      const selector = document.getElementById('varSelector');
      selector.innerHTML = ''; 

      const variablesDisponibles = Object.keys(historialSensores[idSensor].data);
      if (variablesDisponibles.length === 0) {
          selector.innerHTML = '<option>No data to chart</option>';
          return;
      }

      variablesDisponibles.forEach(v => {
          let option = document.createElement('option');
          option.value = v;
          option.text = obtenerEtiqueta(v);
          selector.appendChild(option);
      });

      const ctx = document.getElementById('sensorChart').getContext('2d');

      Chart.defaults.color = '#64748b';
      Chart.defaults.font.family = "'Plus Jakarta Sans', system-ui, sans-serif";

      const etiquetaInicial = obtenerEtiqueta(variablesDisponibles[0]);

      chartInstance = new Chart(ctx, {
          type: 'line',
          data: {
              labels: [],
              datasets: [{
                  label: etiquetaInicial,
                  data: [],
                  borderColor: '#2471c0',
                  backgroundColor: 'rgba(63, 212, 255, 0.16)',
                  borderWidth: 2,
                  pointRadius: 0, 
                  pointHoverRadius: 5,
                  fill: true,
                  tension: 0.35
              }]
          },
          options: {
              responsive: true,
              maintainAspectRatio: false,
              animation: { duration: 0 },
              interaction: {
                  mode: 'index',
                  intersect: false
              },
              plugins: {
                  legend: { display: false }
              },
              scales: {
                  x: { 
                      grid: { color: '#f1f5f9' },
                      ticks: { 
                          maxTicksLimit: 5,
                          maxRotation: 0,
                          minRotation: 0,
                          font: { size: 11 },
                          callback: function(value) {
                              const label = this.getLabelForValue(value);
                              return label && label.includes(',') ? label.split(', ') : label;
                          }
                      } 
                  },
                  y: { 
                      beginAtZero: false,
                      grid: { color: '#f1f5f9' },
                      ticks: { 
                          maxTicksLimit: 6,
                          font: { size: 11 }
                      },
                      title: { display: true, text: etiquetaInicial, color: '#334155', font: { weight: 'bold', size: 12 } }
                  }
              }
          }
      });

      seleccionarRango(rangoActual);
  }

  function actualizarIndicadorEnVivo() {
      if (!sensorViendo) return;
      const variableSeleccionada = document.getElementById('varSelector').value;
      if (!variableSeleccionada) return;

      const nuevaEtiqueta = obtenerEtiqueta(variableSeleccionada);
      const historialData = historialSensores[sensorViendo].data[variableSeleccionada] || [];
      const ultimoValor = historialData.length > 0 ? historialData[historialData.length - 1] : '--';

      document.getElementById('liveLabel').innerText = nuevaEtiqueta;
      document.getElementById('liveValue').innerText = ultimoValor;
  }

  function cambiarVariable() {
      if (!chartInstance || !sensorViendo) return;
      const variableSeleccionada = document.getElementById('varSelector').value;
      const nuevaEtiqueta = obtenerEtiqueta(variableSeleccionada);

      chartInstance.data.datasets[0].label = nuevaEtiqueta;
      chartInstance.options.scales.y.title.text = nuevaEtiqueta;

      actualizarIndicadorEnVivo();
      seleccionarRango(rangoActual);
  }

  // ==========================================
  // CONEXIÓN DIRECTA A INFLUXDB DE UNLOQUER
  // ==========================================
  async function seleccionarRango(rango) {
      rangoActual = rango;

      document.querySelectorAll('.lp-range-btn').forEach(btn => {
          btn.classList.toggle('active', btn.dataset.range === String(rango));
      });

      if (!sensorViendo || !chartInstance) return;
      const variable = document.getElementById('varSelector').value;
      if (!variable) return;

      if (controladorPeticion) {
          controladorPeticion.abort();
      }

      actualizarIndicadorEnVivo();

      const statusEl = document.getElementById('chartStatus');

      // 1. Modo en vivo (MQTT directo)
      if (rango === 'live') {
          statusEl.innerText = 'Streaming live MQTT telemetry';
          renderizarDatosEnGrafica(
              historialSensores[sensorViendo].timestamps,
              historialSensores[sensorViendo].data[variable] || []
          );
          return;
      }

      // 2. Modo histórico (InfluxDB)
      statusEl.innerText = `Loading ${rango}-day history from cloud...`;
      renderizarDatosEnGrafica([], [], 'Loading historical values…');

      let rangoTiempo = `-${rango}d`;
      let ventanaAgregacion = "1h";
      if (rango === 1) {
          rangoTiempo = "-24h";
          ventanaAgregacion = "30m";
      } else if (rango === 7) {
          ventanaAgregacion = "3h";
      } else if (rango === 30) {
          ventanaAgregacion = "12h";
      }

      const fluxQuery = `
          from(bucket: "senpork")
            |> range(start: ${rangoTiempo})
            |> filter(fn: (r) => r["_measurement"] == "tele")
            |> filter(fn: (r) => r["_field"] == "${variable.toLowerCase()}")
            |> filter(fn: (r) => r["sensor_id"] == "${sensorViendo}")
            |> aggregateWindow(every: ${ventanaAgregacion}, fn: mean, createEmpty: false)
            |> yield(name: "mean")
      `;

      const peticion = new AbortController();
      controladorPeticion = peticion;

      try {
          const respuesta = await fetch(`${INFLUX_URL}/api/v2/query?org=${INFLUX_ORG}`, {
              method: 'POST',
              headers: {
                  'Authorization': `Token ${INFLUX_TOKEN}`,
                  'Content-Type': 'application/vnd.flux',
                  'Accept': 'application/csv'
              },
              body: fluxQuery,
              signal: peticion.signal
          });

          if (!respuesta.ok) throw new Error(`Error de servidor: ${respuesta.status}`);

          const datosCSV = await respuesta.text();
          if (peticion.signal.aborted || controladorPeticion !== peticion) return;
          const lineas = datosCSV.split(/\r?\n/);
          const etiquetas = [];
          const valores = [];

          let idxTime = 5;
          let idxValue = 6;
          
          for (let i = 0; i < lineas.length; i++) {
              const linea = lineas[i].trim();
              if (!linea || linea.startsWith('#')) continue;
              
              const columnas = lineas[i].split(',').map(c => c.trim());
              
              if (columnas.includes('_time') && columnas.includes('_value')) {
                  idxTime = columnas.indexOf('_time');
                  idxValue = columnas.indexOf('_value');
                  continue;
              }
              
              if (columnas.length > Math.max(idxTime, idxValue)) {
                  const fechaCompleta = columnas[idxTime];
                  const valor = parseFloat(columnas[idxValue]);
                  
                  if (fechaCompleta && !isNaN(valor)) {
                      const fechaObj = new Date(fechaCompleta);
                      if (!isNaN(fechaObj.getTime())) {
                          const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
                          const dia = String(fechaObj.getDate()).padStart(2, '0');
                          const mes = meses[fechaObj.getMonth()];
                          const hora = fechaObj.toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', hour12: false });

                          const fechaFormateada = (rango === 1)
                              ? hora
                              : `${dia} ${mes}, ${hora}`;

                          etiquetas.push(fechaFormateada);
                          valores.push(Number(valor.toFixed(2)));
                      }
                  }
              }
          }

          const fuenteHistograma = {
              1: '24H · 30-minute averages',
              7: '7D · 3-hour averages',
              30: '30D · 12-hour averages'
          }[rango];
          if (etiquetas.length > 0) {
              statusEl.innerText = `Showing last ${rango} day(s) from cloud (${etiquetas.length} records)`;
              renderizarDatosEnGrafica(etiquetas, valores, fuenteHistograma);
          } else {
              statusEl.innerText = `No historical records found in cloud for the last ${rango} day(s)`;
              renderizarDatosEnGrafica([], [], fuenteHistograma + ' · No records');
          }

      } catch (error) {
          if (error.name === 'AbortError' || peticion.signal.aborted || controladorPeticion !== peticion) return;
          console.error("Error al consultar InfluxDB:", error);
          statusEl.innerText = `Historical server offline — showing current session data`;
          renderizarDatosEnGrafica(
              historialSensores[sensorViendo].timestamps,
              historialSensores[sensorViendo].data[variable] || [],
              'Live readings · historical data unavailable'
          );
      }
  }

  function calcularHistograma(valores) {
      const datos = valores.filter(Number.isFinite);
      if (datos.length === 0) return { labels: [], counts: [], n: 0 };
      const minimo = Math.min(...datos);
      const maximo = Math.max(...datos);
      const fmt = new Intl.NumberFormat('en', { maximumSignificantDigits: 9 });
      if (minimo === maximo) {
          return { labels: [fmt.format(minimo)], counts: [datos.length], n: datos.length };
      }

      const cantidad = Math.min(12, Math.ceil(Math.log2(datos.length)) + 1);
      const ancho = (maximo - minimo) / cantidad;
      const counts = Array(cantidad).fill(0);
      for (const valor of datos) {
          const indice = Math.min(cantidad - 1, Math.max(0, Math.floor((valor - minimo) / ancho)));
          counts[indice]++;
      }
      const labels = counts.map((_, i) => {
          const inicio = fmt.format(minimo + i * ancho);
          const ultimo = i === cantidad - 1;
          const fin = fmt.format(ultimo ? maximo : minimo + (i + 1) * ancho);
          return `[${inicio}, ${fin}${ultimo ? ']' : ')'}`;
      });
      return { labels, counts, n: datos.length };
  }

  function renderizarHistograma(valores, etiqueta, fuente) {
      const histograma = calcularHistograma(valores);
      const contenedor = document.getElementById('sensorHistogramPlot');
      const descripcion = document.getElementById('sensorHistogramCaption');
      if (!histograma.n) {
          descripcion.textContent = fuente;
          contenedor.hidden = true;
          if (histogramInstance) {
              histogramInstance.destroy();
              histogramInstance = null;
          }
          return;
      }

      contenedor.hidden = false;
      descripcion.textContent = `${fuente} · n = ${histograma.n}`;
      if (!histogramInstance) {
          histogramInstance = new Chart(document.getElementById('sensorHistogram'), {
              type: 'bar',
              data: {
                  labels: histograma.labels,
                  datasets: [{
                      label: 'Count',
                      data: histograma.counts,
                      backgroundColor: '#1559a0',
                      categoryPercentage: 1,
                      barPercentage: 0.96
                  }]
              },
              options: {
                  responsive: true,
                  maintainAspectRatio: false,
                  animation: false,
                  plugins: { legend: { display: false } },
                  scales: {
                      x: { title: { display: true, text: etiqueta }, ticks: { maxTicksLimit: 5, maxRotation: 0 } },
                      y: { beginAtZero: true, title: { display: true, text: 'Count' }, ticks: { precision: 0 } }
                  }
              }
          });
          return;
      }

      histogramInstance.data.labels = histograma.labels;
      histogramInstance.data.datasets[0].data = histograma.counts;
      histogramInstance.options.scales.x.title.text = etiqueta;
      histogramInstance.update();
  }

  function renderizarDatosEnGrafica(etiquetas, valores, fuente = 'Live readings · this session') {
      if (!chartInstance) return;
      chartInstance.data.labels = etiquetas;
      chartInstance.data.datasets[0].data = valores;
      chartInstance.update();
      renderizarHistograma(valores, chartInstance.data.datasets[0].label, fuente);
  }

  function cerrarGrafico() {
      if (controladorPeticion) controladorPeticion.abort();
      document.getElementById('luwaPanel').classList.remove('active');
      sensorViendo = null; 
  }