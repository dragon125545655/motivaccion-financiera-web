// Configuración gratuita de base de datos:
// 1. Pega aquí la URL de tu Google Apps Script (Web App) para guardar cada lead directo en Google Sheets.
// 2. Mientras tanto (o si está vacío), todo se guarda en localStorage y puedes descargarlo en CSV/Excel.
const GOOGLE_SHEETS_WEBHOOK_URL = 'https://script.google.com/macros/s/https://script.google.com/macros/s/AKfycbxnEncGcD27now5zwFd4krGvPNxb-75kLEG7dvxUc0wPDG6JZisJOonTlBuED7VCjyBWQ/exec';
const SERTRACON_WHATSAPP = '573150504284'; // WhatsApp principal Sertracon SAS (315 050 4284)
const SERTRACON_WHATSAPP_ALT = '573045664570'; // Línea alternativa Sertracon SAS (304 566 4570)

// Referencia UVT Colombia (ajustable cada año)
const UVT_COP = 52374;
const TOPE_INGRESOS_UVT = 1400;
const TOPE_PATRIMONIO_UVT = 4500;
const TOPE_CONSIGNACIONES_UVT = 1400;
const TOPE_COMPRAS_UVT = 1400;

function nextPredeclStep(stepNum) {
  document.querySelectorAll('.wizard-step').forEach(el => el.classList.remove('active'));
  const target = document.querySelector(`.wizard-step[data-step="${stepNum}"]`);
  if (target) target.classList.add('active');

  document.querySelectorAll('.step-indicator').forEach(el => {
    const s = parseInt(el.dataset.step, 10);
    el.classList.remove('active', 'done');
    if (s === stepNum) el.classList.add('active');
    else if (s < stepNum) el.classList.add('done');
  });
}

function getLeads() {
  try {
    return JSON.parse(localStorage.getItem('mf_leads_db') || '[]');
  } catch {
    return [];
  }
}

async function saveLead(lead) {
  const leads = getLeads();
  leads.unshift(lead);
  localStorage.setItem('mf_leads_db', JSON.stringify(leads));
  updateLeadsBadge();

  if (GOOGLE_SHEETS_WEBHOOK_URL) {
    try {
      await fetch(GOOGLE_SHEETS_WEBHOOK_URL, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(lead)
      });
    } catch (err) {
      console.warn('No se pudo enviar al webhook de Google Sheets:', err);
    }
  }
}

function updateLeadsBadge() {
  const badge = document.getElementById('leadsCountBadge');
  if (badge) badge.textContent = getLeads().length;
}

function evaluarPredeclaracion() {
  const perfil = document.getElementById('pdPerfil').value;
  const ingresos = parseFloat(document.getElementById('pdIngresos').value) || 0;
  const patrimonio = parseFloat(document.getElementById('pdPatrimonio').value) || 0;
  const consignaciones = parseFloat(document.getElementById('pdConsignaciones').value) || 0;
  const compras = parseFloat(document.getElementById('pdCompras').value) || 0;

  const dependientes = parseInt(document.getElementById('pdDependientes').value, 10) || 0;
  const prepagada = parseFloat(document.getElementById('pdPrepagada').value) || 0;
  const vivienda = parseFloat(document.getElementById('pdVivienda').value) || 0;
  const retenciones = parseFloat(document.getElementById('pdRetenciones').value) || 0;

  const topeIng = TOPE_INGRESOS_UVT * UVT_COP;
  const topePat = TOPE_PATRIMONIO_UVT * UVT_COP;
  const topeCons = TOPE_CONSIGNACIONES_UVT * UVT_COP;
  const topeComp = TOPE_COMPRAS_UVT * UVT_COP;

  const superaIng = ingresos >= topeIng;
  const superaPat = patrimonio >= topePat;
  const superaCons = consignaciones >= topeCons;
  const superaComp = compras >= topeComp;
  const debeDeclarar = superaIng || superaPat || superaCons || superaComp;

  // Estimado orientativo muy general de base gravable depurada (sin reemplazar cálculo oficial ET)
  const ingresosNetos = ingresos * 0.92; // descuento aprox aportes obligatorios
  const deducciones = Math.min(
    ingresosNetos * 0.4,
    (dependientes * 72 * UVT_COP) + Math.min(prepagada, 16 * 12 * UVT_COP) + Math.min(vivienda, 1200 * UVT_COP)
  );
  const rentaLiquida = Math.max(0, ingresosNetos - deducciones);
  const rentaUVT = rentaLiquida / UVT_COP;
  let impuestoEst = 0;
  if (rentaUVT > 1090 && rentaUVT <= 1700) impuestoEst = (rentaUVT - 1090) * 0.19 * UVT_COP;
  else if (rentaUVT > 1700 && rentaUVT <= 4100) impuestoEst = ((rentaUVT - 1700) * 0.28 + 116) * UVT_COP;
  else if (rentaUVT > 4100) impuestoEst = ((rentaUVT - 4100) * 0.33 + 788) * UVT_COP;

  const saldoEst = Math.max(0, impuestoEst - retenciones);

  return {
    perfil, ingresos, patrimonio, consignaciones, compras,
    topeIng, topePat, topeCons, topeComp,
    superaIng, superaPat, superaCons, superaComp,
    debeDeclarar, deducciones, impuestoEst, retenciones, saldoEst
  };
}

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('predeclaracionForm');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nombre = document.getElementById('pdNombre').value.trim();
    const whatsapp = document.getElementById('pdWhatsapp').value.trim();
    const email = document.getElementById('pdEmail').value.trim();
    const ciudad = document.getElementById('pdCiudad').value.trim();
    const interes = document.getElementById('pdInteres').value;
    const acepta = document.getElementById('pdAceptaDatos').checked;

    if (!nombre || !whatsapp || !email || !acepta) {
      showToast('Por favor completa tus datos de contacto y acepta la autorización.');
      return;
    }

    const res = evaluarPredeclaracion();
    const lead = {
      fecha: new Date().toLocaleString('es-CO'),
      nombre,
      whatsapp,
      email,
      ciudad,
      origen: `Predeclaración (${interes})`,
      superaTopes: res.debeDeclarar ? 'Sí (Supera topes)' : 'No supera topes',
      ingresos: res.ingresos,
      patrimonio: res.patrimonio
    };
    await saveLead(lead);

    const msgWA = encodeURIComponent(
      `Hola equipo de Sertracon SAS, hice mi Predeclaración Gratis en Motivación Financiera. Soy ${nombre} (${ciudad}). Mi resultado fue: ${res.debeDeclarar ? 'Supero topes para declarar' : 'No supero topes'}. Me interesa: ${interes}.`
    );

    const container = document.getElementById('pdResultadoContainer');
    container.innerHTML = `
      <div class="result-banner ${res.debeDeclarar ? 'declare' : 'nodeclare'}">
        <div>
          <h3>${res.debeDeclarar ? '⚠️ Probablemente SÍ debes declarar renta' : '✅ En principio NO superas los topes para declarar'}</h3>
          <p>${res.debeDeclarar
            ? 'Al menos uno de tus valores supera los topes de referencia UVT. Declarar no siempre significa pagar, ¡pero evitar sanciones es clave!'
            : 'Según los valores aproximados ingresados, estás por debajo de los topes generales. Igual recuerda revisar tus certificados bancarios.'}</p>
        </div>
      </div>

      <div class="result-metrics">
        <div class="metric-box"><small>Alivios aplicados (aprox.)</small><strong>${formatCOP(res.deducciones)}</strong></div>
        <div class="metric-box"><small>Impuesto estimado</small><strong>${formatCOP(res.impuestoEst)}</strong></div>
        <div class="metric-box"><small>Saldo neto estimado</small><strong>${formatCOP(res.saldoEst)}</strong></div>
      </div>

      <ul class="topes-list">
        <li><span>Ingresos brutos (Tope ~${formatCOP(res.topeIng)})</span> <span class="${res.superaIng ? 'tag-alert' : 'tag-ok'}">${res.superaIng ? 'Supera tope' : 'Debajo del tope'}</span></li>
        <li><span>Patrimonio bruto (Tope ~${formatCOP(res.topePat)})</span> <span class="${res.superaPat ? 'tag-alert' : 'tag-ok'}">${res.superaPat ? 'Supera tope' : 'Debajo del tope'}</span></li>
        <li><span>Consignaciones (Tope ~${formatCOP(res.topeCons)})</span> <span class="${res.superaCons ? 'tag-alert' : 'tag-ok'}">${res.superaCons ? 'Supera tope' : 'Debajo del tope'}</span></li>
        <li><span>Compras y tarjeta (Tope ~${formatCOP(res.topeComp)})</span> <span class="${res.superaComp ? 'tag-alert' : 'tag-ok'}">${res.superaComp ? 'Supera tope' : 'Debajo del tope'}</span></li>
      </ul>

      <div class="wizard-actions between" style="flex-wrap:wrap;">
        <button type="button" class="btn btn-outline" onclick="nextPredeclStep(1)">↺ Hacer otra simulación</button>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <a href="https://wa.me/${SERTRACON_WHATSAPP}?text=${msgWA}" target="_blank" rel="noopener" class="btn btn-gold btn-lg">
            💬 WhatsApp Sertracon SAS (315 050 4284)
          </a>
          <a href="https://wa.me/${SERTRACON_WHATSAPP_ALT}?text=${msgWA}" target="_blank" rel="noopener" class="btn btn-outline">
            📱 Línea 2 (304 566 4570)
          </a>
        </div>
      </div>
    `;

    nextPredeclStep(4);
    showToast('✅ ¡Predeclaración lista y guardada en la base de datos!');
  });
});
