# Guía de Publicación 100% Gratis y Conexión a Base de Datos

Tu página web es **100% estática** (HTML + CSS + JavaScript puro), lo que significa que **no necesitas pagar servidor ni base de datos mensual**.

---

## 1. Publicar la página web GRATIS ($0/mes)

### Opción A: Cloudflare Pages (La más rápida, sin código)
1. Crea una cuenta gratuita en [dash.cloudflare.com](https://dash.cloudflare.com).
2. Ve a **Workers & Pages → Create → Pages → Direct Upload**.
3. Arrastra la carpeta `motivaccion-financiera-web` completa y haz clic en **Deploy site**.
4. Listo: tendrás un enlace `https://tu-sitio.pages.dev` con certificado SSL gratis y ancho de banda ilimitado.

### Opción B: GitHub Pages
1. Crea un repositorio público gratis en GitHub (ej. `motivaccion-financiera-web`).
2. Sube todos los archivos de esta carpeta (`index.html`, `styles.css`, `app.js`, `calculators.js`, `predeclaracion.js` y `assets/`).
3. En **Settings → Pages**, selecciona la rama `main` y carpeta `/ (root)`.

---

## 2. Conectar la Base de Datos de Leads a Google Sheets GRATIS

Actualmente, cada registro se guarda en el navegador (`localStorage`) y puedes descargarlo en Excel/CSV desde el botón **📊 Base de Leads** en la barra superior.

Para que los leads de tus visitantes lleguen automáticamente a una hoja de cálculo compartida con **Sertracon SAS**:

1. Crea una hoja nueva en **Google Sheets** con estas columnas en la fila 1:
   `Fecha | Nombre | WhatsApp | Email | Ciudad | Origen | SuperaTopes | Ingresos | Patrimonio`
2. En el menú superior ve a **Extensiones → Apps Script** y pega este código:

```javascript
function doPost(e) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getActiveSheet();
  var data = JSON.parse(e.postData.contents);
  sheet.appendRow([
    data.fecha || new Date(),
    data.nombre || '',
    data.whatsapp || '',
    data.email || '',
    data.ciudad || '',
    data.origen || '',
    data.superaTopes || '',
    data.ingresos || 0,
    data.patrimonio || 0
  ]);
  return ContentService.createTextOutput(JSON.stringify({ ok: true }))
    .setMimeType(ContentService.MimeType.JSON);
}
```

3. Haz clic en **Implementar → Nueva implementación → Aplicación web**:
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier persona**
4. Copia la URL que te da Google y pégala en el archivo `predeclaracion.js` en la línea:
   ```javascript
   const GOOGLE_SHEETS_WEBHOOK_URL = 'PEGA_AQUI_TU_URL';
   ```

---

## 3. Teléfonos de Sertracon SAS ya configurados
En `predeclaracion.js` ya quedaron configuradas las dos líneas de **Sertracon SAS**:
- Principal: **315 050 4284** (`573150504284`)
- Alternativa: **304 566 4570** (`573045664570`)
