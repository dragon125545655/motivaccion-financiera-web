function showToast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 3200);
}

// Navegación dinámica por vistas (sin feed largo saturado)
function switchView(viewName, calcKey) {
  if (viewName === 'admin-leads') {
    renderLeadsTable();
    document.getElementById('leadsModal')?.classList.add('open');
    return;
  }
  const valid = ['inicio', 'predeclaracion', 'calculadoras', 'curso', 'sertracon', 'videos'];
  const targetView = valid.includes(viewName) ? viewName : 'inicio';

  document.querySelectorAll('.app-view').forEach(v => {
    v.classList.toggle('active', v.id === `view-${targetView}`);
  });

  document.querySelectorAll('[data-view-link]').forEach(link => {
    link.classList.toggle('active', link.dataset.viewLink === targetView);
  });

  if (targetView === 'calculadoras' && calcKey) {
    filterCalculators('all');
    selectCalculator(calcKey);
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
  if (history.replaceState) {
    history.replaceState(null, '', `#${targetView}`);
  }
}

function filterCalculators(cat) {
  document.querySelectorAll('.cat-pill').forEach(p => {
    p.classList.toggle('active', p.dataset.cat === cat);
  });
  let firstVisible = null;
  document.querySelectorAll('.calc-tab').forEach(tab => {
    const show = cat === 'all' || tab.dataset.cat === cat;
    tab.classList.toggle('hidden-tab', !show);
    if (show && !firstVisible) firstVisible = tab.dataset.calc;
  });
  const activeTab = document.querySelector('.calc-tab.active');
  if (activeTab && activeTab.classList.contains('hidden-tab') && firstVisible) {
    selectCalculator(firstVisible);
  }
}

function selectCalculator(key) {
  document.querySelectorAll('.calc-tab').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.calc === key);
  });
  const ws = document.getElementById('calcWorkspace');
  const calc = CALCULATORS[key];
  if (ws && calc) {
    ws.innerHTML = calc.render();
    calc.update();
  }
}

function renderLeadsTable() {
  const tbody = document.querySelector('#leadsTable tbody');
  if (!tbody) return;
  const leads = getLeads();
  if (!leads.length) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#64748b;padding:20px;">Aún no hay leads registrados. Prueba llenar la Predeclaración Gratis o el formulario de Sertracon SAS.</td></tr>';
    return;
  }
  tbody.innerHTML = leads.map(l => `
    <tr>
      <td>${l.fecha}</td>
      <td><strong>${l.nombre}</strong></td>
      <td>${l.whatsapp}</td>
      <td>${l.email || '-'}</td>
      <td>${l.ciudad || '-'}</td>
      <td>${l.origen}</td>
      <td>${l.superaTopes || '-'}</td>
    </tr>
  `).join('');
}

function exportLeadsCSV() {
  const leads = getLeads();
  if (!leads.length) {
    showToast('No hay registros para exportar.');
    return;
  }
  const headers = ['Fecha', 'Nombre', 'WhatsApp', 'Correo', 'Ciudad', 'Origen', 'SuperaTopes', 'Ingresos', 'Patrimonio'];
  const rows = leads.map(l => [
    l.fecha, l.nombre, l.whatsapp, l.email || '', l.ciudad || '', l.origen, l.superaTopes || '', l.ingresos || 0, l.patrimonio || 0
  ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(','));
  const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `leads_motivaccion_sertracon_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

document.addEventListener('DOMContentLoaded', () => {
  // Inicializar calculadora por defecto y vista según hash
  selectCalculator('interes');
  updateLeadsBadge();
  const initialHash = window.location.hash.replace('#', '');
  if (initialHash) switchView(initialHash);

  // Links de vistas dinámicas
  document.querySelectorAll('[data-view-link]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      switchView(link.dataset.viewLink);
      document.getElementById('mainNav')?.classList.remove('open');
    });
  });

  // Filtros de categoría de calculadoras
  document.querySelectorAll('.cat-pill').forEach(pill => {
    pill.addEventListener('click', () => filterCalculators(pill.dataset.cat));
  });

  // Tabs de calculadoras
  document.querySelectorAll('.calc-tab').forEach(btn => {
    btn.addEventListener('click', () => selectCalculator(btn.dataset.calc));
  });

  // Menú móvil
  const menuBtn = document.getElementById('mobileMenuBtn');
  const nav = document.getElementById('mainNav');
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', () => nav.classList.toggle('open'));
  }

  // Formulario directo Sertracon SAS
  const csForm = document.getElementById('contactoSotraecorForm');
  if (csForm) {
    csForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nombre = document.getElementById('csNombre').value.trim();
      const whatsapp = document.getElementById('csWhatsapp').value.trim();
      const servicio = document.getElementById('csServicio').value;
      const acepta = document.getElementById('csAcepta').checked;
      if (!nombre || !whatsapp || !acepta) {
        showToast('Completa tu nombre, WhatsApp y acepta la política de datos.');
        return;
      }
      await saveLead({
        fecha: new Date().toLocaleString('es-CO'),
        nombre,
        whatsapp,
        email: '-',
        ciudad: 'Montería / Colombia',
        origen: `Contacto Sertracon SAS (${servicio})`,
        superaTopes: 'Solicitud directa',
        ingresos: 0,
        patrimonio: 0
      });
      csForm.reset();
      showToast('✅ ¡Solicitud registrada! Sertracon SAS podrá contactarte.');
    });
  }

  // Modal Base de Leads (solo administrador: abrir con #admin-leads o Ctrl+Shift+L)
  const modal = document.getElementById('leadsModal');
  window.addEventListener('hashchange', () => {
    if (window.location.hash === '#admin-leads') {
      renderLeadsTable();
      modal?.classList.add('open');
    }
  });
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'l') {
      e.preventDefault();
      renderLeadsTable();
      modal?.classList.add('open');
    }
  });
  document.getElementById('closeLeadsModalBtn')?.addEventListener('click', () => {
    modal?.classList.remove('open');
    if (window.location.hash === '#admin-leads' && history.replaceState) {
      history.replaceState(null, '', '#inicio');
    }
  });
  modal?.addEventListener('click', (e) => { if (e.target === modal) modal.classList.remove('open'); });
  document.getElementById('exportCsvBtn')?.addEventListener('click', exportLeadsCSV);
  document.getElementById('clearLeadsBtn')?.addEventListener('click', () => {
    localStorage.removeItem('mf_leads_db');
    updateLeadsBadge();
    renderLeadsTable();
    showToast('Registros locales eliminados.');
  });
});
