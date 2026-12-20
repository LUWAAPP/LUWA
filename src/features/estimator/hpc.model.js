// ==========================================================================
// LUWA · Modelo del estimador de cómputo (HPC)
// Cálculo puro (sin DOM ni mapa), idéntico al de leaflet_hpc_estimate.html
// anterior. Separado para poder probarlo y moverlo al backend tal cual.
// ==========================================================================

/** CPU-horas para simular 1 día con N celdas (aproximación por tramos). */
export function hpcForOneDay(N) {
  // N ≤ 1e6:       24 CPU-h por cada millón de celdas
  // N ≥ 2.72e6:    4 CPU-h por cada 2.72 millones
  // entre ambos:   interpolación lineal de 24 (en 1e6) a 4 (en 2.72e6)
  if (N <= 1.0e6) return 24.0 * (N / 1.0e6);
  if (N >= 2.72e6) return 4.0 * (N / 2.72e6);
  const x1 = 1.0e6, y1 = 24.0, x2 = 2.72e6, y2 = 4.0;
  return y1 + (y2 - y1) * ((N - x1) / (x2 - x1));
}

/**
 * @param {{north:number, south:number, west:number, east:number, res:number, days:number, cores:number}} p
 */
export function estimate({ north, south, west, east, res, days, cores }) {
  const dLat = Math.abs(north - south);
  const dLon = Math.abs(east - west);
  const nLat = Math.floor(dLat / res);
  const nLon = Math.floor(dLon / res);
  const cells = nLat * nLon;
  const cpuDay = hpcForOneDay(cells);
  const cpuTotal = cpuDay * days;
  const wallHours = cpuTotal / cores;
  const totalMin = Math.floor(wallHours * 60);

  // Datos de referencia adicionales (no cambian el cálculo): tamaño y área
  const midLat = ((north + south) / 2) * Math.PI / 180;
  const kmLat = 111.32;
  const kmLon = 111.32 * Math.cos(midLat);
  return {
    nLat, nLon, cells, cpuDay, cpuTotal,
    wall: { hours: Math.floor(totalMin / 60), minutes: totalMin % 60 },
    cellKm: { lat: res * kmLat, lon: res * kmLon },
    areaKm2: dLat * kmLat * dLon * kmLon,
  };
}

/** Valida los datos. Devuelve la clave del error o null. */
export function validate(p, { needSim = true } = {}) {
  const coords = [p.north, p.south, p.west, p.east];
  if (coords.some((v) => Number.isNaN(v))) return 'errCoords';
  if (p.south > p.north) return 'errSouth';
  if (p.west > p.east) return 'errWest';
  if (needSim && ([p.res, p.days, p.cores].some((v) => Number.isNaN(v) || v <= 0))) return 'errValues';
  return null;
}