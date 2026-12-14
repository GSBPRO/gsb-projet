// MySQL renvoie les DECIMAL sous forme de chaînes. Seuls les centimes
// entiers participent aux calculs, y compris pour les taux à deux décimales.
function cents(amount) {
  return Math.round(Number(amount) * 100);
}

export function priceWithTax(priceHt, vatRate) {
  const net = cents(priceHt);
  const rate = Math.round(Number(vatRate) * 100);
  return (net + Math.round(net * rate / 10000)) / 100;
}

// La TVA se calcule sur le prix unitaire arrondi, puis se multiplie par
// la quantité. Une commande passée conserve ses propres prix TTC.
export function totalsFor(lines) {
  let net = 0;
  let gross = 0;
  const byRate = new Map();

  for (const { priceHt, vatRate, priceTtc, quantity } of lines) {
    const lineNet = cents(priceHt) * quantity;
    const lineGross = cents(priceTtc) * quantity;
    net += lineNet;
    gross += lineGross;
    byRate.set(vatRate, (byRate.get(vatRate) ?? 0) + lineGross - lineNet);
  }

  return {
    ht: net / 100,
    vat: (gross - net) / 100,
    ttc: gross / 100,
    vatByRate: [...byRate.entries()]
      .map(([rate, amount]) => ({ rate, amount: amount / 100 }))
      .sort((a, b) => a.rate - b.rate),
  };
}
