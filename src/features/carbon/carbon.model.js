// ==========================================================================
// LUWA · Modelo de la calculadora de carbono
// Cálculo puro (sin DOM): el mismo de la calculadora anterior.
// emisión (kg CO₂e) = cantidad × factor, sumada por alcance.
// ==========================================================================

/**
 * @param {Array<{id:string, scope:string, factor:number}>} factors
 * @param {Record<string, number>} values  cantidades por id de factor
 * @returns {{ scopes: Record<string, number>, totalKg: number, totalTon: number }}
 */
export function computeInventory(factors, values) {
  const scopes = { s1: 0, s2: 0, s3: 0 };
  for (const f of factors) {
    const v = Number(values[f.id]) || 0;
    scopes[f.scope] = (scopes[f.scope] || 0) + v * f.factor;
  }
  const totalKg = Object.values(scopes).reduce((a, b) => a + b, 0);
  return { scopes, totalKg, totalTon: totalKg / 1000 };
}