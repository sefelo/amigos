export function formatUSD(amount: number): string {
  return `$${amount.toFixed(2)}`;
}

export function formatLBP(amount: number, exchangeRate: number): string {
  return `${Math.round(amount * exchangeRate).toLocaleString()} L.L`;
}

export function formatDualPrice(usd: number, exchangeRate: number): { usd: string; lbp: string } {
  return {
    usd: formatUSD(usd),
    lbp: formatLBP(usd, exchangeRate),
  };
}

export function calcCartItemTotal(item: {
  unit_price: number;
  quantity: number;
  extras: { price: number }[];
}): number {
  const extrasTotal = item.extras.reduce((sum, e) => sum + e.price, 0);
  return (item.unit_price + extrasTotal) * item.quantity;
}

export function generateReceiptHTML(order: Record<string, unknown>, settings: Record<string, unknown>): string {
  const items = (order.items as Record<string, unknown>[]) || [];
  const itemsHtml = items.map((item) => {
    const removed = JSON.parse((item.removed_ingredients as string) || '[]') as string[];
    const extras = JSON.parse((item.extras as string) || '[]') as { name: string; price: number }[];
    let customizations = '';
    if (removed.length) customizations += removed.map((r) => `<div style="font-size:11px;margin-left:8px;">No ${r}</div>`).join('');
    if (extras.length) customizations += extras.map((e) => `<div style="font-size:11px;margin-left:8px;">+ ${e.name}</div>`).join('');
    return `
      <div style="margin-bottom:8px;">
        <div><strong>${item.quantity}x ${item.product_name}</strong> $${(item.total as number).toFixed(2)}</div>
        ${customizations}
      </div>`;
  }).join('');

  return `<!DOCTYPE html>
<html><head><meta charset="utf-8"><style>
  body { font-family: 'Courier New', monospace; width: 280px; margin: 0 auto; padding: 10px; font-size: 12px; }
  .center { text-align: center; }
  .divider { border-top: 1px dashed #000; margin: 8px 0; }
  .row { display: flex; justify-content: space-between; }
</style></head><body>
  <div class="center"><strong style="font-size:16px;">${settings.store_name}</strong></div>
  <div class="center">${settings.store_address}</div>
  <div class="center">${settings.store_phone}</div>
  <div class="divider"></div>
  <div class="row"><span>Date:</span><span>${new Date(order.created_at as string).toLocaleString()}</span></div>
  <div class="row"><span>Order:</span><span>${order.order_number}</span></div>
  <div class="divider"></div>
  ${itemsHtml}
  <div class="divider"></div>
  <div class="row"><span>Subtotal:</span><span>$${(order.subtotal as number).toFixed(2)}</span></div>
  ${(order.discount as number) > 0 ? `<div class="row"><span>Discount:</span><span>-$${(order.discount as number).toFixed(2)}</span></div>` : ''}
  <div class="row"><span>Tax:</span><span>$${(order.tax as number).toFixed(2)}</span></div>
  <div class="divider"></div>
  <div class="row"><strong>Total USD:</strong><strong>$${(order.total_usd as number).toFixed(2)}</strong></div>
  <div class="row"><strong>Total L.L:</strong><strong>${Math.round(order.total_lbp as number).toLocaleString()} L.L</strong></div>
  <div class="row"><span>Rate:</span><span>1 USD = ${Number(order.exchange_rate).toLocaleString()} L.L</span></div>
  <div class="divider"></div>
  <div class="center">${settings.receipt_footer}</div>
</body></html>`;
}

export function exportToPDF(title: string, content: string): void {
  import('jspdf').then(({ default: jsPDF }) => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text(title, 14, 20);
    doc.setFontSize(10);
    const lines = doc.splitTextToSize(content, 180);
    doc.text(lines, 14, 30);
    doc.save(`${title.replace(/\s+/g, '-').toLowerCase()}-${new Date().toISOString().slice(0, 10)}.pdf`);
  });
}

export function hasPermission(role: string, permission: string): boolean {
  const permissions: Record<string, string[]> = {
    admin: ['sales', 'products', 'inventory', 'reports', 'expenses', 'customers', 'tables', 'settings', 'users', 'backup', 'analytics'],
    manager: ['sales', 'reports', 'expenses', 'customers', 'tables', 'analytics'],
    cashier: ['sales'],
  };
  return permissions[role]?.includes(permission) ?? false;
}

export const EXPENSE_CATEGORIES = ['Rent', 'Electricity', 'Internet', 'Salaries', 'Suppliers', 'Maintenance', 'Other'];
