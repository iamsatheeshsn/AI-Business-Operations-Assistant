import type { Invoice } from '../../types/business'
import { money } from '../../services/business'

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function formatDate(value?: string | null) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

export function openInvoicePrintWindow(invoice: Invoice, issuerName: string) {
  const currency = invoice.currency || 'AED'
  const customer = invoice.customer
  const items = invoice.items ?? []
  const payments = invoice.payments ?? []

  const itemRows =
    items.length > 0
      ? items
          .map(
            (item) => `
          <tr>
            <td>${escapeHtml(String(item.description ?? ''))}</td>
            <td class="num">${escapeHtml(String(item.quantity ?? ''))}</td>
            <td class="num">${escapeHtml(money(item.unit_price ?? 0, currency))}</td>
            <td class="num">${escapeHtml(String(item.tax_rate ?? 0))}%</td>
            <td class="num">${escapeHtml(money(item.line_total ?? 0, currency))}</td>
          </tr>`,
          )
          .join('')
      : `<tr><td colspan="5" class="muted">No line items</td></tr>`

  const paymentRows =
    payments.length > 0
      ? payments
          .map(
            (payment) => `
          <tr>
            <td>${escapeHtml(formatDate(payment.paid_at))}</td>
            <td>${escapeHtml((payment.method || '—').replace(/_/g, ' '))}</td>
            <td>${escapeHtml(payment.reference || '—')}</td>
            <td class="num">${escapeHtml(money(payment.amount, payment.currency || currency))}</td>
          </tr>`,
          )
          .join('')
      : `<tr><td colspan="4" class="muted">No payments recorded</td></tr>`

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Invoice ${escapeHtml(invoice.number)}</title>
  <style>
    :root {
      --ink: #0f172a;
      --muted: #64748b;
      --line: #e2e8f0;
      --accent: #065f46;
      --soft: #ecfdf5;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      color: var(--ink);
      font: 13px/1.5 "Segoe UI", system-ui, -apple-system, sans-serif;
      background: #fff;
    }
    .sheet {
      max-width: 820px;
      margin: 0 auto;
      padding: 36px 40px 48px;
    }
    .top {
      display: flex;
      justify-content: space-between;
      gap: 24px;
      align-items: flex-start;
      border-bottom: 2px solid var(--accent);
      padding-bottom: 20px;
    }
    .brand {
      font-size: 22px;
      font-weight: 750;
      letter-spacing: -0.02em;
      color: var(--accent);
    }
    .meta { text-align: right; }
    .meta .label {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.12em;
      color: var(--muted);
      font-weight: 700;
    }
    .meta .number {
      font-size: 24px;
      font-weight: 750;
      letter-spacing: -0.02em;
      margin-top: 2px;
    }
    .badge {
      display: inline-block;
      margin-top: 8px;
      padding: 3px 10px;
      border-radius: 999px;
      background: var(--soft);
      color: var(--accent);
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }
    .grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 28px;
      margin-top: 24px;
    }
    .block h3 {
      margin: 0 0 8px;
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.12em;
      color: var(--muted);
    }
    .block p { margin: 0 0 4px; }
    .name { font-weight: 700; font-size: 15px; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-top: 28px;
    }
    th, td {
      padding: 10px 8px;
      border-bottom: 1px solid var(--line);
      text-align: left;
      vertical-align: top;
    }
    th {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--muted);
      background: #f8fafc;
    }
    td.num, th.num { text-align: right; white-space: nowrap; }
    .muted { color: var(--muted); }
    .totals {
      margin-top: 18px;
      margin-left: auto;
      width: 280px;
    }
    .totals .row {
      display: flex;
      justify-content: space-between;
      gap: 16px;
      padding: 6px 0;
      border-bottom: 1px solid var(--line);
    }
    .totals .row.grand {
      border-bottom: none;
      margin-top: 6px;
      padding-top: 10px;
      border-top: 2px solid var(--ink);
      font-weight: 750;
      font-size: 15px;
    }
    .totals .row.balance {
      color: var(--accent);
      font-weight: 700;
    }
    .section-title {
      margin: 32px 0 0;
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.12em;
      color: var(--muted);
    }
    .notes {
      margin-top: 24px;
      padding: 14px 16px;
      background: #f8fafc;
      border: 1px solid var(--line);
      border-radius: 10px;
    }
    .footer {
      margin-top: 36px;
      padding-top: 14px;
      border-top: 1px solid var(--line);
      color: var(--muted);
      font-size: 11px;
      display: flex;
      justify-content: space-between;
      gap: 16px;
    }
    @media print {
      body { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
      .sheet { padding: 0; max-width: none; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="top">
      <div>
        <div class="brand">${escapeHtml(issuerName || 'Aureon')}</div>
        <p class="muted" style="margin:6px 0 0">Tax invoice · UAE VAT</p>
      </div>
      <div class="meta">
        <div class="label">Invoice</div>
        <div class="number">${escapeHtml(invoice.number)}</div>
        <div class="badge">${escapeHtml(invoice.status)}</div>
      </div>
    </div>

    <div class="grid">
      <div class="block">
        <h3>Bill to</h3>
        <p class="name">${escapeHtml(customer?.name || `Customer #${invoice.customer_id}`)}</p>
        <p>${escapeHtml(customer?.company_name || '')}</p>
        <p class="muted">${escapeHtml(customer?.email || '')}</p>
        <p class="muted">${escapeHtml(customer?.phone || customer?.whatsapp || '')}</p>
      </div>
      <div class="block">
        <h3>Details</h3>
        <p><strong>Issue date:</strong> ${escapeHtml(formatDate(invoice.issue_date))}</p>
        <p><strong>Due date:</strong> ${escapeHtml(formatDate(invoice.due_date))}</p>
        <p><strong>Currency:</strong> ${escapeHtml(currency)}</p>
        ${
          invoice.aging_bucket
            ? `<p><strong>Aging:</strong> ${escapeHtml(invoice.aging_bucket)}</p>`
            : ''
        }
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th>Description</th>
          <th class="num">Qty</th>
          <th class="num">Unit price</th>
          <th class="num">VAT</th>
          <th class="num">Line total</th>
        </tr>
      </thead>
      <tbody>${itemRows}</tbody>
    </table>

    <div class="totals">
      <div class="row"><span>Subtotal</span><span>${escapeHtml(money(invoice.subtotal, currency))}</span></div>
      <div class="row"><span>VAT</span><span>${escapeHtml(money(invoice.tax_total, currency))}</span></div>
      <div class="row grand"><span>Total</span><span>${escapeHtml(money(invoice.total, currency))}</span></div>
      <div class="row"><span>Amount paid</span><span>${escapeHtml(money(invoice.amount_paid, currency))}</span></div>
      <div class="row balance"><span>Balance due</span><span>${escapeHtml(money(invoice.balance_due, currency))}</span></div>
    </div>

    <h3 class="section-title">Payments</h3>
    <table>
      <thead>
        <tr>
          <th>Date</th>
          <th>Method</th>
          <th>Reference</th>
          <th class="num">Amount</th>
        </tr>
      </thead>
      <tbody>${paymentRows}</tbody>
    </table>

    ${
      invoice.notes
        ? `<div class="notes"><strong>Notes</strong><p style="margin:6px 0 0">${escapeHtml(invoice.notes)}</p></div>`
        : ''
    }

    <div class="footer">
      <span>Generated by Aureon · ${escapeHtml(new Date().toLocaleString())}</span>
      <span>Thank you for your business</span>
    </div>
  </div>
  <script>
    window.onload = function () {
      window.focus();
      window.print();
    };
  </script>
</body>
</html>`

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)

  // Same-tab iframe avoids pop-up blockers; the print document auto-calls print().
  const frame = document.createElement('iframe')
  frame.setAttribute('title', `Print ${invoice.number}`)
  frame.style.cssText =
    'position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;pointer-events:none'
  document.body.appendChild(frame)

  const cleanup = () => {
    URL.revokeObjectURL(url)
    frame.remove()
  }

  frame.onload = () => {
    window.setTimeout(cleanup, 2_000)
  }
  frame.src = url
}
