// Formateador de moneda colombiana (COP)
function formatCOP(value) {
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0
  }).format(Math.round(value || 0));
}

function numVal(id) {
  const el = document.getElementById(id);
  return el ? Math.max(0, parseFloat(el.value) || 0) : 0;
}

// Gráfico de barras SVG simple y sin dependencias externas
function renderBarChartSVG(items, height = 190) {
  const maxVal = Math.max(...items.map(i => i.value), 1);
  const width = 520;
  const barWidth = Math.floor((width - 40) / items.length) - 14;
  let bars = '';
  items.forEach((item, idx) => {
    const x = 24 + idx * (barWidth + 14);
    const barH = Math.max(6, Math.round((item.value / maxVal) * (height - 56)));
    const y = height - 32 - barH;
    bars += `
      <rect x="${x}" y="${y}" width="${barWidth}" height="${barH}" rx="6" fill="${item.color || '#1b3b5c'}" />
      <text x="${x + barWidth / 2}" y="${y - 6}" text-anchor="middle" font-size="11" font-weight="700" fill="#1e293b">${item.short || formatCOP(item.value)}</text>
      <text x="${x + barWidth / 2}" y="${height - 10}" text-anchor="middle" font-size="11" font-weight="600" fill="#64748b">${item.label}</text>
    `;
  });
  return `<svg viewBox="0 0 ${width} ${height}" width="100%" height="auto" role="img" aria-label="Gráfico comparativo">${bars}</svg>`;
}

function shortCOP(v) {
  if (v >= 1e9) return `$${(v / 1e9).toFixed(1)}B`;
  if (v >= 1e6) return `$${(v / 1e6).toFixed(1)}M`;
  if (v >= 1e3) return `$${Math.round(v / 1e3)}k`;
  return `$${Math.round(v)}`;
}

// Estado inicial para Bola de Nieve vs Avalancha
const debtItems = [
  { name: 'Tarjeta Crédito', balance: 4500000, rateEA: 29, minPay: 220000 },
  { name: 'Crédito Consumo', balance: 12000000, rateEA: 21, minPay: 480000 },
  { name: 'Préstamo Celular', balance: 1800000, rateEA: 25, minPay: 140000 }
];

const CALCULATORS = {
  interes: {
    render() {
      return `
        <div class="calc-head-banner">
          <h3>📈 Calculadora de Interés Compuesto</h3>
          <p>Simula el crecimiento de tus ahorros o inversiones (CDT, cuentas remuneradas, ETFs) y descubre cómo llegar a tus primeros $20 millones.</p>
          <a href="https://www.youtube.com/watch?v=VQLGS1HUczQ" target="_blank" rel="noopener" class="calc-yt-link">▶ Ver explicación en YouTube (@motivaccionfinanciera)</a>
        </div>
        <div class="calc-layout">
          <div class="calc-inputs">
            <div class="form-group">
              <label for="icInicial">Capital inicial (COP)</label>
              <input type="number" id="icInicial" value="2000000" step="500000" oninput="CALCULATORS.interes.update()" />
            </div>
            <div class="form-group">
              <label for="icMensual">Aporte mensual (COP)</label>
              <input type="number" id="icMensual" value="400000" step="50000" oninput="CALCULATORS.interes.update()" />
            </div>
            <div class="form-group">
              <label for="icTasa">Rentabilidad anual esperada (% E.A.)</label>
              <input type="number" id="icTasa" value="11" step="0.5" min="0" max="100" oninput="CALCULATORS.interes.update()" />
            </div>
            <div class="form-group">
              <label for="icAnios">Plazo en años</label>
              <input type="number" id="icAnios" value="10" min="1" max="50" oninput="CALCULATORS.interes.update()" />
            </div>
          </div>
          <div class="calc-results" id="icResults"></div>
        </div>
      `;
    },
    update() {
      const inicial = numVal('icInicial');
      const mensual = numVal('icMensual');
      const tasaEA = numVal('icTasa') / 100;
      const anios = Math.max(1, Math.min(50, numVal('icAnios')));
      const tasaMes = Math.pow(1 + tasaEA, 1 / 12) - 1;
      const meses = anios * 12;

      let saldo = inicial;
      const checkpoints = [];
      for (let m = 1; m <= meses; m++) {
        saldo = saldo * (1 + tasaMes) + mensual;
        if (m % Math.max(1, Math.floor(meses / 5)) === 0 || m === meses) {
          checkpoints.push({ label: `Año ${Math.ceil(m / 12)}`, value: saldo, short: shortCOP(saldo), color: '#10b981' });
        }
      }
      const totalAportado = inicial + mensual * meses;
      const intereses = saldo - totalAportado;

      document.getElementById('icResults').innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-card highlight"><small>Capital final acumulado</small><strong>${formatCOP(saldo)}</strong></div>
          <div class="kpi-card"><small>Ganancia por intereses</small><strong>${formatCOP(intereses)}</strong></div>
          <div class="kpi-card"><small>Total dinero puesto por ti</small><strong>${formatCOP(totalAportado)}</strong></div>
          <div class="kpi-card"><small>Multiplicador</small><strong>${totalAportado > 0 ? (saldo / totalAportado).toFixed(2) : '0'}x</strong></div>
        </div>
        <div class="chart-box">${renderBarChartSVG(checkpoints)}</div>
      `;
    }
  },

  deudas: {
    render() {
      return `
        <div class="calc-head-banner">
          <h3>❄️ Bola de Nieve vs. 🏔️ Avalancha</h3>
          <p>Agrega tus deudas y un abono extra mensual para ver qué método te libera más rápido y te ahorra más intereses.</p>
          <a href="https://www.youtube.com/@motivaccionfinanciera" target="_blank" rel="noopener" class="calc-yt-link">▶ Ver explicación en YouTube (@motivaccionfinanciera)</a>
        </div>
        <div class="calc-layout">
          <div class="calc-inputs">
            <div id="debtList"></div>
            <button type="button" class="btn btn-outline" onclick="addDebtRow()">+ Agregar otra deuda</button>
            <div class="form-group">
              <label for="debtExtra">Abono extra mensual para acelerar (COP)</label>
              <input type="number" id="debtExtra" value="300000" step="50000" oninput="CALCULATORS.deudas.update()" />
            </div>
          </div>
          <div class="calc-results" id="debtResults"></div>
        </div>
      `;
    },
    update() {
      renderDebtRows();
      const extra = numVal('debtExtra');
      const simSnow = simulateDebts(debtItems, extra, 'snowball');
      const simAval = simulateDebts(debtItems, extra, 'avalanche');
      const ahorroAval = simSnow.totalInterest - simAval.totalInterest;

      document.getElementById('debtResults').innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-card"><small>❄️ Bola de Nieve (menor saldo)</small><strong>${simSnow.months} meses</strong></div>
          <div class="kpi-card highlight"><small>🏔️ Avalancha (mayor tasa)</small><strong>${simAval.months} meses</strong></div>
          <div class="kpi-card"><small>Intereses Bola de Nieve</small><strong>${formatCOP(simSnow.totalInterest)}</strong></div>
          <div class="kpi-card highlight"><small>Intereses Avalancha</small><strong>${formatCOP(simAval.totalInterest)}</strong></div>
        </div>
        <p style="font-size:0.9rem;color:#334155;margin-bottom:10px;">
          ${ahorroAval > 0
            ? `Con el método <strong>Avalancha</strong> ahorras <strong>${formatCOP(ahorroAval)}</strong> en intereses. Si necesitas motivación rápida viendo deudas desaparecer pronto, usa <strong>Bola de Nieve</strong>.`
            : 'Ambos métodos tienen un costo muy similar con tus deudas actuales.'}
        </p>
        <div class="chart-box">
          ${renderBarChartSVG([
            { label: 'Interés Nieve', value: simSnow.totalInterest, short: shortCOP(simSnow.totalInterest), color: '#1b3b5c' },
            { label: 'Interés Avalancha', value: simAval.totalInterest, short: shortCOP(simAval.totalInterest), color: '#10b981' }
          ])}
        </div>
      `;
    }
  },

  credito: {
    render() {
      return `
        <div class="calc-head-banner">
          <h3>🏦 Simulador de Crédito + Abonos Inteligentes</h3>
          <p>Descubre cuánto pagas realmente en intereses y cuántos meses te ahorras haciendo abonos extra a capital.</p>
          <a href="https://www.youtube.com/@motivaccionfinanciera" target="_blank" rel="noopener" class="calc-yt-link">▶ Ver explicación en YouTube (@motivaccionfinanciera)</a>
        </div>
        <div class="calc-layout">
          <div class="calc-inputs">
            <div class="form-group">
              <label for="crMonto">Monto del crédito (COP)</label>
              <input type="number" id="crMonto" value="30000000" step="1000000" oninput="CALCULATORS.credito.update()" />
            </div>
            <div class="form-group">
              <label for="crTasa">Tasa efectiva anual (% E.A.)</label>
              <input type="number" id="crTasa" value="19.5" step="0.5" oninput="CALCULATORS.credito.update()" />
            </div>
            <div class="form-group">
              <label for="crPlazo">Plazo en meses</label>
              <input type="number" id="crPlazo" value="48" min="1" max="360" oninput="CALCULATORS.credito.update()" />
            </div>
            <div class="form-group">
              <label for="crAbono">Abono extra mensual a capital (COP)</label>
              <input type="number" id="crAbono" value="250000" step="50000" oninput="CALCULATORS.credito.update()" />
            </div>
          </div>
          <div class="calc-results" id="crResults"></div>
        </div>
      `;
    },
    update() {
      const monto = numVal('crMonto');
      const tasaEA = numVal('crTasa') / 100;
      const plazo = Math.max(1, numVal('crPlazo'));
      const abono = numVal('crAbono');
      const i = Math.pow(1 + tasaEA, 1 / 12) - 1;
      const cuota = i > 0 ? (monto * i) / (1 - Math.pow(1 + i, -plazo)) : monto / plazo;
      const totalNormal = cuota * plazo;
      const intNormal = totalNormal - monto;

      // Simular con abono extra
      let saldo = monto, mesesReales = 0, intConAbono = 0;
      while (saldo > 1 && mesesReales < 600) {
        mesesReales++;
        const intMes = saldo * i;
        intConAbono += intMes;
        const pagoCapital = Math.min(saldo, (cuota - intMes) + abono);
        saldo -= pagoCapital;
      }

      document.getElementById('crResults').innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-card"><small>Cuota mensual base</small><strong>${formatCOP(cuota)}</strong></div>
          <div class="kpi-card highlight"><small>Ahorro en intereses</small><strong>${formatCOP(Math.max(0, intNormal - intConAbono))}</strong></div>
          <div class="kpi-card"><small>Plazo original</small><strong>${plazo} meses</strong></div>
          <div class="kpi-card highlight"><small>Nuevo plazo con abonos</small><strong>${mesesReales} meses</strong></div>
        </div>
        <div class="chart-box">
          ${renderBarChartSVG([
            { label: 'Interés sin abono', value: intNormal, short: shortCOP(intNormal), color: '#ef4444' },
            { label: 'Interés con abono', value: intConAbono, short: shortCOP(intConAbono), color: '#10b981' }
          ])}
        </div>
      `;
    }
  },

  auto: {
    render() {
      return `
        <div class="calc-head-banner">
          <h3>🚗 Auto Nuevo vs. Auto Usado (5 años en Colombia)</h3>
          <p>Compara el costo real a 5 años incluyendo depreciación, seguro todo riesgo, impuestos e intereses del crédito.</p>
          <a href="https://www.youtube.com/@motivaccionfinanciera" target="_blank" rel="noopener" class="calc-yt-link">▶ Ver explicación en YouTube (@motivaccionfinanciera)</a>
        </div>
        <div class="calc-layout">
          <div class="calc-inputs">
            <div class="form-group">
              <label for="auNuevo">Precio carro nuevo (COP)</label>
              <input type="number" id="auNuevo" value="85000000" step="1000000" oninput="CALCULATORS.auto.update()" />
            </div>
            <div class="form-group">
              <label for="auUsado">Precio carro usado de 3-4 años (COP)</label>
              <input type="number" id="auUsado" value="52000000" step="1000000" oninput="CALCULATORS.auto.update()" />
            </div>
            <div class="form-group">
              <label for="auTasa">Tasa crédito vehicular (% E.A.)</label>
              <input type="number" id="auTasa" value="18" step="0.5" oninput="CALCULATORS.auto.update()" />
            </div>
            <div class="form-group">
              <label for="auMant">Mantenimiento extra anual del usado (COP)</label>
              <input type="number" id="auMant" value="1800000" step="200000" oninput="CALCULATORS.auto.update()" />
            </div>
          </div>
          <div class="calc-results" id="auResults"></div>
        </div>
      `;
    },
    update() {
      const pNuevo = numVal('auNuevo');
      const pUsado = numVal('auUsado');
      const tasaEA = numVal('auTasa') / 100;
      const mantUsado5 = numVal('auMant') * 5;

      // Depreciación estimada 5 años: nuevo ~38%, usado ~22%
      const depNuevo = pNuevo * 0.38;
      const depUsado = pUsado * 0.22;
      // Intereses financiando el 70% a 60 meses
      const i = Math.pow(1 + tasaEA, 1 / 12) - 1;
      const finNuevo = pNuevo * 0.7;
      const cuotaN = i > 0 ? (finNuevo * i) / (1 - Math.pow(1 + i, -60)) : finNuevo / 60;
      const intNuevo = Math.max(0, cuotaN * 60 - finNuevo);

      // Seguro + impuesto diferencial ~3.2% anual sobre valor
      const gastosNuevo = pNuevo * 0.032 * 5;
      const gastosUsado = pUsado * 0.028 * 5;

      const costoNetoNuevo = depNuevo + intNuevo + gastosNuevo;
      const costoNetoUsado = depUsado + gastosUsado + mantUsado5;
      const ahorro = costoNetoNuevo - costoNetoUsado;

      document.getElementById('auResults').innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-card"><small>Costo real 5 años (Nuevo)</small><strong>${formatCOP(costoNetoNuevo)}</strong></div>
          <div class="kpi-card highlight"><small>Costo real 5 años (Usado)</small><strong>${formatCOP(costoNetoUsado)}</strong></div>
          <div class="kpi-card highlight"><small>Diferencia a favor del usado</small><strong>${formatCOP(ahorro)}</strong></div>
          <div class="kpi-card"><small>Depreciación carro nuevo</small><strong>${formatCOP(depNuevo)}</strong></div>
        </div>
        <div class="chart-box">
          ${renderBarChartSVG([
            { label: 'Costo Nuevo', value: costoNetoNuevo, short: shortCOP(costoNetoNuevo), color: '#ef4444' },
            { label: 'Costo Usado', value: costoNetoUsado, short: shortCOP(costoNetoUsado), color: '#10b981' }
          ])}
        </div>
      `;
    }
  },

  vivienda: {
    render() {
      return `
        <div class="calc-head-banner">
          <h3>🏠 ¿Comprar Vivienda o Arrendar?</h3>
          <p>Compara la cuota hipotecaria y gastos de propietario frente a vivir en arriendo invirtiendo la diferencia.</p>
          <a href="https://www.youtube.com/@motivaccionfinanciera" target="_blank" rel="noopener" class="calc-yt-link">▶ Ver explicación en YouTube (@motivaccionfinanciera)</a>
        </div>
        <div class="calc-layout">
          <div class="calc-inputs">
            <div class="form-group">
              <label for="vivPrecio">Valor de la vivienda (COP)</label>
              <input type="number" id="vivPrecio" value="280000000" step="5000000" oninput="CALCULATORS.vivienda.update()" />
            </div>
            <div class="form-group">
              <label for="vivInicial">Cuota inicial disponible (%)</label>
              <input type="number" id="vivInicial" value="30" min="10" max="80" oninput="CALCULATORS.vivienda.update()" />
            </div>
            <div class="form-group">
              <label for="vivTasa">Tasa hipotecaria (% E.A.)</label>
              <input type="number" id="vivTasa" value="12.5" step="0.5" oninput="CALCULATORS.vivienda.update()" />
            </div>
            <div class="form-group">
              <label for="vivArriendo">Arriendo mensual equivalente (COP)</label>
              <input type="number" id="vivArriendo" value="1600000" step="100000" oninput="CALCULATORS.vivienda.update()" />
            </div>
          </div>
          <div class="calc-results" id="vivResults"></div>
        </div>
      `;
    },
    update() {
      const precio = numVal('vivPrecio');
      const pctIni = numVal('vivInicial') / 100;
      const tasaEA = numVal('vivTasa') / 100;
      const arriendo = numVal('vivArriendo');

      const inicial = precio * pctIni;
      const credito = precio - inicial;
      const i = Math.pow(1 + tasaEA, 1 / 12) - 1;
      const meses = 180; // 15 años
      const cuotaHip = i > 0 ? (credito * i) / (1 - Math.pow(1 + i, -meses)) : credito / meses;
      const gastosPropMes = (precio * 0.012) / 12; // predial + mantenimiento aprox
      const flujoComprarMes = cuotaHip + gastosPropMes;

      // Si arrienda e invierte la cuota inicial + diferencia al 10% E.A. a 10 años
      const rInv = Math.pow(1.10, 1 / 12) - 1;
      let portafolio = inicial;
      const diff = Math.max(0, flujoComprarMes - arriendo);
      for (let m = 0; m < 120; m++) {
        portafolio = portafolio * (1 + rInv) + diff;
      }

      document.getElementById('vivResults').innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-card"><small>Cuota hipotecaria (15 años)</small><strong>${formatCOP(cuotaHip)}/mes</strong></div>
          <div class="kpi-card"><small>Costo mensual total propietario</small><strong>${formatCOP(flujoComprarMes)}/mes</strong></div>
          <div class="kpi-card"><small>Arriendo mensual</small><strong>${formatCOP(arriendo)}/mes</strong></div>
          <div class="kpi-card highlight"><small>Inversión si arriendas (10 años)</small><strong>${formatCOP(portafolio)}</strong></div>
        </div>
        <div class="chart-box">
          ${renderBarChartSVG([
            { label: 'Flujo Comprar', value: flujoComprarMes, short: shortCOP(flujoComprarMes), color: '#1b3b5c' },
            { label: 'Arriendo', value: arriendo, short: shortCOP(arriendo), color: '#10b981' }
          ])}
        </div>
      `;
    }
  },

  presupuesto: {
    render() {
      return `
        <div class="calc-head-banner">
          <h3>💰 Presupuesto 50 / 30 / 20 + Fondo de Emergencia</h3>
          <p>Distribuye tu ingreso mensual neto de forma equilibrada y calcula tu colchón financiero de tranquilidad.</p>
          <a href="https://www.youtube.com/watch?v=U0IpgzwWZ2E" target="_blank" rel="noopener" class="calc-yt-link">▶ Ver explicación en YouTube (@motivaccionfinanciera)</a>
        </div>
        <div class="calc-layout">
          <div class="calc-inputs">
            <div class="form-group">
              <label for="prIngreso">Ingreso mensual neto recibido (COP)</label>
              <input type="number" id="prIngreso" value="3500000" step="100000" oninput="CALCULATORS.presupuesto.update()" />
            </div>
            <div class="form-group">
              <label for="prMesesFondo">Meses de respaldo para tu Fondo de Emergencia</label>
              <select id="prMesesFondo" onchange="CALCULATORS.presupuesto.update()">
                <option value="3">3 meses (mínimo recomendado)</option>
                <option value="6" selected>6 meses (ideal)</option>
                <option value="12">12 meses (conservador)</option>
              </select>
            </div>
          </div>
          <div class="calc-results" id="prResults"></div>
        </div>
      `;
    },
    update() {
      const ing = numVal('prIngreso');
      const meses = numVal('prMesesFondo');
      const nec = ing * 0.5;
      const gus = ing * 0.3;
      const aho = ing * 0.2;
      const fondo = nec * meses;

      document.getElementById('prResults').innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-card"><small>50% Necesidades básicas</small><strong>${formatCOP(nec)}</strong></div>
          <div class="kpi-card"><small>30% Gustos y estilo de vida</small><strong>${formatCOP(gus)}</strong></div>
          <div class="kpi-card highlight"><small>20% Ahorro e Inversión</small><strong>${formatCOP(aho)}</strong></div>
          <div class="kpi-card highlight"><small>Meta Fondo Emergencia (${meses}m)</small><strong>${formatCOP(fondo)}</strong></div>
        </div>
        <div class="chart-box">
          ${renderBarChartSVG([
            { label: 'Necesidades 50%', value: nec, short: shortCOP(nec), color: '#1b3b5c' },
            { label: 'Gustos 30%', value: gus, short: shortCOP(gus), color: '#d49b38' },
            { label: 'Ahorro 20%', value: aho, short: shortCOP(aho), color: '#10b981' }
          ])}
        </div>
      `;
    }
  },

  equilibrio: {
    render() {
      return `
        <div class="calc-head-banner">
          <h3>⚖️ Punto de Equilibrio y Margen (Pymes)</h3>
          <p>Ideal para emprendedores: calcula cuántas unidades y cuánto dinero debes vender al mes para no perder plata.</p>
          <a href="https://www.youtube.com/@motivaccionfinanciera" target="_blank" rel="noopener" class="calc-yt-link">▶ Ver explicación en YouTube (@motivaccionfinanciera)</a>
        </div>
        <div class="calc-layout">
          <div class="calc-inputs">
            <div class="form-group">
              <label for="eqFijos">Costos fijos mensuales (arriendo, servicios, nómina)</label>
              <input type="number" id="eqFijos" value="4500000" step="250000" oninput="CALCULATORS.equilibrio.update()" />
            </div>
            <div class="form-group">
              <label for="eqPrecio">Precio de venta unitario (COP)</label>
              <input type="number" id="eqPrecio" value="85000" step="5000" oninput="CALCULATORS.equilibrio.update()" />
            </div>
            <div class="form-group">
              <label for="eqVar">Costo variable por unidad (COP)</label>
              <input type="number" id="eqVar" value="45000" step="5000" oninput="CALCULATORS.equilibrio.update()" />
            </div>
          </div>
          <div class="calc-results" id="eqResults"></div>
        </div>
      `;
    },
    update() {
      const fijos = numVal('eqFijos');
      const precio = numVal('eqPrecio');
      const variable = numVal('eqVar');
      const margenUnit = Math.max(0, precio - variable);
      const unidades = margenUnit > 0 ? Math.ceil(fijos / margenUnit) : 0;
      const ventasMin = unidades * precio;
      const margenPct = precio > 0 ? (margenUnit / precio) * 100 : 0;

      document.getElementById('eqResults').innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-card highlight"><small>Unidades mínimas al mes</small><strong>${unidades} uds</strong></div>
          <div class="kpi-card highlight"><small>Ventas mínimas al mes</small><strong>${formatCOP(ventasMin)}</strong></div>
          <div class="kpi-card"><small>Ganancia bruta por unidad</small><strong>${formatCOP(margenUnit)}</strong></div>
          <div class="kpi-card"><small>Margen de contribución</small><strong>${margenPct.toFixed(1)}%</strong></div>
        </div>
        <p style="font-size:0.88rem;color:#475569;">
          ¿Necesitas organizar los costos e impuestos de tu negocio? <a href="#sertracon" onclick="switchView('sertracon'); return false;" style="color:#0f2537;font-weight:700;">Cotiza contabilidad con Sertracon SAS →</a>
        </p>
      `;
    }
  },

  empleado: {
    render() {
      return `
        <div class="calc-head-banner">
          <h3>👷 Costo Real de un Empleado en Colombia</h3>
          <p>Calcula cuánto le cuesta realmente a tu empresa contratar a una persona con todas las prestaciones de ley.</p>
          <a href="https://www.youtube.com/@motivaccionfinanciera" target="_blank" rel="noopener" class="calc-yt-link">▶ Ver explicación en YouTube (@motivaccionfinanciera)</a>
        </div>
        <div class="calc-layout">
          <div class="calc-inputs">
            <div class="form-group">
              <label for="emSalario">Salario base mensual (COP)</label>
              <input type="number" id="emSalario" value="1750000" step="50000" oninput="CALCULATORS.empleado.update()" />
            </div>
            <div class="form-group">
              <label for="emAux">Auxilio de transporte mensual (COP)</label>
              <input type="number" id="emAux" value="200000" step="10000" oninput="CALCULATORS.empleado.update()" />
            </div>
            <div class="form-group">
              <label for="emArl">Nivel de riesgo ARL (%)</label>
              <select id="emArl" onchange="CALCULATORS.empleado.update()">
                <option value="0.00522">Riesgo I - Oficina/Comercio (0.522%)</option>
                <option value="0.01044">Riesgo II (1.044%)</option>
                <option value="0.02436">Riesgo III (2.436%)</option>
                <option value="0.04350">Riesgo IV (4.350%)</option>
                <option value="0.06960">Riesgo V (6.960%)</option>
              </select>
            </div>
          </div>
          <div class="calc-results" id="emResults"></div>
        </div>
      `;
    },
    update() {
      const sal = numVal('emSalario');
      const aux = numVal('emAux');
      const arlPct = parseFloat(document.getElementById('emArl')?.value || '0.00522');

      const basePrest = sal + aux;
      const prima = basePrest * 0.0833;
      const cesantias = basePrest * 0.0833;
      const intCes = cesantias * 0.12;
      const vacaciones = sal * 0.0417;
      const pensionEmp = sal * 0.12;
      const caja = sal * 0.04;
      const arl = sal * arlPct;
      // Nota: empresas exoneradas Art 114-1 ET no pagan Salud 8.5% ni SENA/ICBF para < 10 SMMLV
      const totalEmpresa = sal + aux + prima + cesantias + intCes + vacaciones + pensionEmp + caja + arl;
      const factor = sal > 0 ? totalEmpresa / sal : 0;

      document.getElementById('emResults').innerHTML = `
        <div class="kpi-grid">
          <div class="kpi-card highlight"><small>Costo total mensual empresa</small><strong>${formatCOP(totalEmpresa)}</strong></div>
          <div class="kpi-card"><small>Factor prestacional aprox.</small><strong>${factor.toFixed(2)}x salario</strong></div>
          <div class="kpi-card"><small>Prestaciones (Prima/Ces/Vac)</small><strong>${formatCOP(prima + cesantias + intCes + vacaciones)}</strong></div>
          <div class="kpi-card"><small>Seg. Social y Caja (Emp.)</small><strong>${formatCOP(pensionEmp + caja + arl)}</strong></div>
        </div>
        <div class="chart-box">
          ${renderBarChartSVG([
            { label: 'Salario + Aux', value: basePrest, short: shortCOP(basePrest), color: '#1b3b5c' },
            { label: 'Carga Adicional', value: totalEmpresa - basePrest, short: shortCOP(totalEmpresa - basePrest), color: '#d49b38' },
            { label: 'Costo Total', value: totalEmpresa, short: shortCOP(totalEmpresa), color: '#10b981' }
          ])}
        </div>
      `;
    }
  }
};

function renderDebtRows() {
  const container = document.getElementById('debtList');
  if (!container) return;
  container.innerHTML = debtItems.map((d, idx) => `
    <div class="debt-row">
      <input type="text" value="${d.name}" placeholder="Nombre" onchange="debtItems[${idx}].name=this.value; CALCULATORS.deudas.update()" />
      <input type="number" value="${d.balance}" placeholder="Saldo" onchange="debtItems[${idx}].balance=parseFloat(this.value)||0; CALCULATORS.deudas.update()" />
      <input type="number" value="${d.rateEA}" placeholder="% E.A." onchange="debtItems[${idx}].rateEA=parseFloat(this.value)||0; CALCULATORS.deudas.update()" />
      <input type="number" value="${d.minPay}" placeholder="Cuota mín." onchange="debtItems[${idx}].minPay=parseFloat(this.value)||0; CALCULATORS.deudas.update()" />
      <button type="button" class="btn-remove" onclick="debtItems.splice(${idx},1); CALCULATORS.deudas.update()" title="Eliminar">✕</button>
    </div>
  `).join('');
}

function addDebtRow() {
  debtItems.push({ name: `Deuda ${debtItems.length + 1}`, balance: 2000000, rateEA: 22, minPay: 120000 });
  CALCULATORS.deudas.update();
}

function simulateDebts(items, extra, mode) {
  let list = items.map(d => ({ ...d })).filter(d => d.balance > 0);
  let months = 0;
  let totalInterest = 0;
  while (list.some(d => d.balance > 1) && months < 360) {
    months++;
    // Ordenar cada mes según estrategia
    list.sort((a, b) => mode === 'snowball' ? a.balance - b.balance : b.rateEA - a.rateEA);
    let pool = extra;
    // Primero intereses y cuotas mínimas
    list.forEach(d => {
      if (d.balance <= 0) return;
      const rMes = Math.pow(1 + d.rateEA / 100, 1 / 12) - 1;
      const interest = d.balance * rMes;
      totalInterest += interest;
      d.balance += interest;
      const pay = Math.min(d.balance, Math.max(d.minPay, interest + 1000));
      d.balance -= pay;
      if (d.balance < 1) {
        pool += Math.max(0, d.minPay - pay);
        d.balance = 0;
      }
    });
    // Aplicar abono extra al objetivo prioritario
    for (const d of list) {
      if (d.balance > 0 && pool > 0) {
        const abono = Math.min(d.balance, pool);
        d.balance -= abono;
        pool -= abono;
      }
    }
  }
  return { months, totalInterest };
}
