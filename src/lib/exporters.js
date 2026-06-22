export function money(v) {
  return new Intl.NumberFormat('pt-PT', { style: 'currency', currency: 'EUR' }).format(Number(v || 0));
}

function safe(value = '') {
  return String(value ?? '').replaceAll('"', '""');
}

export function downloadCSV(items = []) {
  const headers = [
    'Fornecedor',
    'NIF',
    'Numero da fatura',
    'Data',
    'Categoria',
    'Metodo de pagamento',
    'Valor',
    'IVA total',
    'IVA 6%',
    'IVA 13%',
    'IVA 23%',
    'Notas',
  ];

  const rows = items.map((r) => [
    r.supplier,
    r.nif,
    r.invoiceNumber,
    r.date,
    r.category,
    r.paymentMethod,
    r.amount,
    r.vat,
    r.vat6,
    r.vat13,
    r.vat23,
    r.notes,
  ]);

  const csv = [headers, ...rows]
    .map((row) => row.map((cell) => `"${safe(cell)}"`).join(';'))
    .join('\n');

  downloadBlob(csv, 'reciboai-recibos.csv', 'text/csv;charset=utf-8');
}

export function downloadExcelCompatible(items = []) {
  const headers = [
    'Fornecedor',
    'NIF',
    'Numero da fatura',
    'Data',
    'Categoria',
    'Metodo de pagamento',
    'Valor',
    'IVA total',
    'IVA 6%',
    'IVA 13%',
    'IVA 23%',
    'Notas',
  ];

  const rows = items.map((r) => [
    r.supplier,
    r.nif,
    r.invoiceNumber,
    r.date,
    r.category,
    r.paymentMethod,
    r.amount,
    r.vat,
    r.vat6,
    r.vat13,
    r.vat23,
    r.notes,
  ]);

  const html = `
    <html>
      <head><meta charset="UTF-8" /></head>
      <body>
        <table>
          <thead><tr>${headers.map((h) => `<th>${safe(h)}</th>`).join('')}</tr></thead>
          <tbody>
            ${rows.map((row) => `<tr>${row.map((cell) => `<td>${safe(cell)}</td>`).join('')}</tr>`).join('')}
          </tbody>
        </table>
      </body>
    </html>
  `;

  downloadBlob(html, 'reciboai-recibos.xls', 'application/vnd.ms-excel;charset=utf-8');
}

export function printPDFReport(items = [], analytics = {}) {
  const rows = items.map((r) => `
    <tr>
      <td>${safe(r.supplier)}</td>
      <td>${safe(r.invoiceNumber || '-')}</td>
      <td>${safe(r.date)}</td>
      <td>${safe(r.category)}</td>
      <td>${safe(r.paymentMethod || '-')}</td>
      <td>${money(r.amount)}</td>
      <td>${money(r.vat)}</td>
    </tr>
  `).join('');

  const html = `
    <!doctype html>
    <html>
      <head>
        <meta charset="UTF-8" />
        <title>Relatório ReciboAI</title>
        <style>
          body { font-family: Arial, sans-serif; color: #0f172a; padding: 32px; }
          h1 { margin: 0 0 8px; }
          .muted { color: #64748b; margin-bottom: 24px; }
          .cards { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 24px 0; }
          .card { border: 1px solid #e2e8f0; border-radius: 14px; padding: 14px; }
          .card small { color: #64748b; }
          .card b { display:block; font-size: 20px; margin-top: 6px; }
          table { width: 100%; border-collapse: collapse; margin-top: 24px; font-size: 12px; }
          th, td { border-bottom: 1px solid #e2e8f0; padding: 9px; text-align: left; }
          th { background: #f8fafc; }
          @media print { body { padding: 0; } }
        </style>
      </head>
      <body>
        <h1>Relatório ReciboAI</h1>
        <div class="muted">Exportação gerada em ${new Date().toLocaleString('pt-PT')}</div>

        <div class="cards">
          <div class="card"><small>Total</small><b>${money(analytics.total)}</b></div>
          <div class="card"><small>IVA total</small><b>${money(analytics.totalVat)}</b></div>
          <div class="card"><small>Recibos</small><b>${items.length}</b></div>
          <div class="card"><small>Fornecedores</small><b>${analytics.suppliers?.length || 0}</b></div>
        </div>

        <h2>Recibos</h2>
        <table>
          <thead>
            <tr>
              <th>Fornecedor</th>
              <th>N.º Fatura</th>
              <th>Data</th>
              <th>Categoria</th>
              <th>Pagamento</th>
              <th>Valor</th>
              <th>IVA</th>
            </tr>
          </thead>
          <tbody>${rows || '<tr><td colspan="7">Sem recibos</td></tr>'}</tbody>
        </table>

        <script>
          window.onload = () => {
            window.print();
          };
        </script>
      </body>
    </html>
  `;

  const win = window.open('', '_blank', 'width=1000,height=800');
  win.document.open();
  win.document.write(html);
  win.document.close();
}

function downloadBlob(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
