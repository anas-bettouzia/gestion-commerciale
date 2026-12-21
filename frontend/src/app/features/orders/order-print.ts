import { Component, computed, input } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { COMPANY } from '../../core/company';
import { Address, ClientDetails } from '../../core/models/client.model';
import { OrderDetails } from '../../core/models/order.model';
import { labelWithRate } from '../../core/models/amount.model';
import { ORDER_STATUS_LABELS } from '../../shared/order-status-badge';

@Component({
  selector: 'app-order-print',
  imports: [DatePipe, DecimalPipe],
  template: `
    @let o = order();
    <article class="print-doc">
      @if (o.status !== 'Validated') {
        <div class="print-watermark" [class.is-cancelled]="o.status === 'Cancelled'">{{ statusLabels[o.status] }}</div>
      }

      <header class="print-head">
        <div class="print-company">
          <img class="print-logo" [src]="company.logo" [alt]="company.name" />
          <p>{{ company.activity }}</p>
          @for (line of company.addressLines; track line) {
            <p>{{ line }}</p>
          }
          <p>Tél. {{ company.phone }} · {{ company.website }}</p>
        </div>
        <div class="print-title">
          <h1>Bon de commande</h1>
          <dl class="print-meta">
            <div><dt>N°</dt><dd>{{ o.number }}</dd></div>
            <div><dt>Date</dt><dd>{{ o.orderDate | date: 'dd/MM/yyyy' }}</dd></div>
            <div><dt>Statut</dt><dd>{{ statusLabels[o.status] }}</dd></div>
          </dl>
        </div>
      </header>

      <section class="print-parties">
        <div class="print-box">
          <h2>Client</h2>
          <p class="print-strong">{{ o.clientName }}</p>
          @if (billingAddress(); as a) {
            <p>{{ a.street }}</p>
            <p>{{ a.postalCode }} {{ a.city }}, {{ a.country }}</p>
          }
          @if (client(); as c) {
            <p>{{ c.email }} · {{ c.phone }}</p>
          }
        </div>
        <div class="print-box">
          <h2>Adresse de livraison</h2>
          @if (deliveryAddress(); as a) {
            <p class="print-strong">{{ a.label }}</p>
            <p>{{ a.street }}</p>
            <p>{{ a.postalCode }} {{ a.city }}, {{ a.country }}</p>
          }
        </div>
      </section>

      <table class="print-lines">
        <thead>
          <tr>
            <th class="col-num">N°</th>
            <th>Référence</th>
            <th>Désignation</th>
            <th class="text-end">Qté</th>
            <th class="text-end">P.U. HT (TND)</th>
            <th class="text-end">Montant HT (TND)</th>
          </tr>
        </thead>
        <tbody>
          @for (line of o.lines; track line.id; let i = $index) {
            <tr>
              <td class="col-num">{{ i + 1 }}</td>
              <td class="print-ref">{{ line.productReference }}</td>
              <td>{{ line.productName }}</td>
              <td class="text-end">{{ line.quantity }}</td>
              <td class="text-end">{{ line.unitPrice | number: '1.3-3' }}</td>
              <td class="text-end">{{ line.lineTotal | number: '1.3-3' }}</td>
            </tr>
          }
        </tbody>
      </table>

      <section class="print-summary">
        <p class="print-note">{{ o.lines.length }} ligne(s) · {{ itemCount() }} article(s)<br />Montants exprimés en dinars tunisiens (TND).</p>
        <table class="print-totals">
          @if (o.discounts.length > 0) {
            <tr><th>Total des lignes</th><td>{{ o.subtotalHT | number: '1.3-3' }}</td></tr>
            @for (discount of o.discounts; track $index) {
              <tr><th>{{ labelWithRate(discount) }}</th><td>− {{ discount.amount | number: '1.3-3' }}</td></tr>
            }
            <tr><th>Total remises</th><td>− {{ o.totalDiscounts | number: '1.3-3' }}</td></tr>
          }
          <tr><th>Total HT</th><td>{{ o.totalHT | number: '1.3-3' }}</td></tr>
          @for (tax of o.taxes; track tax.taxId) {
            <tr><th>{{ labelWithRate(tax) }}</th><td>{{ tax.amount | number: '1.3-3' }}</td></tr>
          }
          <tr><th>Total taxes</th><td>{{ o.totalTaxes | number: '1.3-3' }}</td></tr>
          <tr class="print-grand"><th>Total TTC</th><td>{{ o.totalTTC | number: '1.3-3' }} TND</td></tr>
        </table>
      </section>

      <section class="print-signatures">
        <div class="print-box">
          <h2>Bon pour accord, le client</h2>
          <p>Date, cachet et signature</p>
        </div>
        <div class="print-box">
          <h2>Pour {{ company.name }}</h2>
          <p>Cachet et signature</p>
        </div>
      </section>

      <footer class="print-footer">
        <span>{{ company.name }} · {{ company.addressLines.join(' · ') }} · Tél. {{ company.phone }}</span>
        <span>Édité le {{ printedAt | date: 'dd/MM/yyyy' }}</span>
      </footer>
    </article>
  `,
})
export class OrderPrint {
  readonly order = input.required<OrderDetails>();
  readonly client = input<ClientDetails | null>(null);

  protected readonly company = COMPANY;
  protected readonly labelWithRate = labelWithRate;
  protected readonly statusLabels = ORDER_STATUS_LABELS;
  protected readonly printedAt = new Date();

  protected readonly itemCount = computed(() => this.order().lines.reduce((sum, line) => sum + line.quantity, 0));

  protected readonly billingAddress = computed(() => this.findAddress('Facturation'));

  protected readonly deliveryAddress = computed(() => this.findAddress('Livraison'));

  private findAddress(label: string): Address | undefined {
    const addresses = this.client()?.addresses ?? [];
    return addresses.find((a) => a.label.toLowerCase() === label.toLowerCase()) ?? addresses[0];
  }
}
