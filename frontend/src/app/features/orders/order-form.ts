import { Component, OnInit, computed, inject, input, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin, map } from 'rxjs';
import { Client } from '../../core/models/client.model';
import { EDIT_BLOCKED_MESSAGE, OrderDetails, OrderSave, calculateOrderTotals } from '../../core/models/order.model';
import { Product } from '../../core/models/product.model';
import { AmountType, computeAmount, labelWithRate } from '../../core/models/amount.model';
import { Tax } from '../../core/models/tax.model';
import { ClientService } from '../../core/services/client.service';
import { NotificationService } from '../../core/services/notification.service';
import { OrderService } from '../../core/services/order.service';
import { ProductService } from '../../core/services/product.service';
import { TaxService } from '../../core/services/tax.service';
import { ignoreHandledError } from '../../core/interceptors/error.interceptor';

type LineForm = FormGroup<{
  productId: FormControl<number>;
  quantity: FormControl<number>;
}>;

type DiscountForm = FormGroup<{
  label: FormControl<string>;
  type: FormControl<AmountType>;
  value: FormControl<number>;
}>;

@Component({
  selector: 'app-order-form',
  imports: [ReactiveFormsModule, RouterLink, DecimalPipe],
  templateUrl: './order-form.html',
})
export class OrderForm implements OnInit {
  readonly id = input<string>();

  private readonly orderService = inject(OrderService);
  private readonly clientService = inject(ClientService);
  private readonly productService = inject(ProductService);
  private readonly taxService = inject(TaxService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly labelWithRate = labelWithRate;
  protected readonly clients = signal<Client[]>([]);
  protected readonly products = signal<Product[]>([]);
  protected readonly taxes = signal<Tax[]>([]);
  protected readonly selectedTaxIds = signal<number[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly isEdit = signal(false);

  protected readonly form = this.fb.group({
    clientId: [0, [Validators.required, Validators.min(1)]],
    orderDate: [today(), Validators.required],
    lines: this.fb.array<LineForm>([]),
    discounts: this.fb.array<DiscountForm>([]),
  });

  private readonly formValue = toSignal(this.form.valueChanges.pipe(map(() => this.form.getRawValue())), {
    initialValue: this.form.getRawValue(),
  });

  /** Recalculés automatiquement à chaque modification : lignes, quantités, remises ou taxes cochées. */
  protected readonly totals = computed(() => {
    const { lines, discounts } = this.formValue();
    return calculateOrderTotals(
      lines.map((l) => this.priceOf(l.productId) * (Number(l.quantity) || 0)),
      discounts.map((d) => ({ type: d.type, value: Number(d.value) || 0 })),
      this.selectedTaxes(),
    );
  });

  get lines(): FormArray<LineForm> {
    return this.form.controls.lines;
  }

  get discounts(): FormArray<DiscountForm> {
    return this.form.controls.discounts;
  }

  ngOnInit(): void {
    const orderId = Number(this.id());
    this.isEdit.set(!!orderId);

    forkJoin({
      clients: this.clientService.getAll(),
      products: this.productService.getAll(),
      taxes: this.taxService.getAll(),
    }).pipe(ignoreHandledError()).subscribe(
      ({ clients, products, taxes }) => {
        this.clients.set(clients);
        this.products.set(products);
        this.taxes.set(taxes.filter((t) => t.isActive));

        if (orderId) {
          this.orderService.getById(orderId).pipe(ignoreHandledError()).subscribe((order) => this.fillForm(order));
        } else {
          const clientId = Number(this.route.snapshot.queryParamMap.get('clientId'));
          if (clientId) {
            this.form.controls.clientId.setValue(clientId);
          }
          this.addLine();
          this.selectedTaxIds.set(this.taxes().map((t) => t.id));
          this.loading.set(false);
        }
      },
    );
  }

  addLine(productId = 0, quantity = 1): void {
    this.lines.push(
      this.fb.group({
        productId: [productId, [Validators.required, Validators.min(1)]],
        quantity: [quantity, [Validators.required, Validators.min(1)]],
      }),
    );
  }

  removeLine(index: number): void {
    this.lines.removeAt(index);
  }

  addDiscount(label = '', type: AmountType = 'Percentage', value = 0): void {
    this.discounts.push(
      this.fb.group({
        label: [label, Validators.required],
        type: [type],
        value: [value, [Validators.required, Validators.min(0.001)]],
      }),
    );
  }

  removeDiscount(index: number): void {
    this.discounts.removeAt(index);
  }

  productOf(line: LineForm): Product | undefined {
    return this.products().find((p) => p.id === Number(line.controls.productId.value));
  }

  private priceOf(productId: number): number {
    return this.products().find((p) => p.id === Number(productId))?.unitPriceHT ?? 0;
  }

  unitPrice(line: LineForm): number {
    return this.priceOf(line.controls.productId.value);
  }

  lineTotal(line: LineForm): number {
    return this.unitPrice(line) * (Number(line.controls.quantity.value) || 0);
  }

  discountAmountOf(discount: DiscountForm): number {
    const { type, value } = discount.getRawValue();
    return computeAmount({ type, value: Number(value) || 0 }, this.totals().linesTotal);
  }

  discountAbove100(discount: DiscountForm): boolean {
    const { type, value } = discount.getRawValue();
    return type === 'Percentage' && Number(value) > 100;
  }

  isTaxSelected(taxId: number): boolean {
    return this.selectedTaxIds().includes(taxId);
  }

  toggleTax(taxId: number, selected: boolean): void {
    this.selectedTaxIds.update((ids) => (selected ? [...ids, taxId] : ids.filter((id) => id !== taxId)));
  }

  selectedTaxes(): Tax[] {
    return this.taxes().filter((t) => this.isTaxSelected(t.id));
  }

  taxAmountOf(tax: Tax): number {
    return computeAmount(tax, this.totals().totalHT);
  }

  itemCount(): number {
    return this.lines.controls.reduce((sum, line) => sum + (Number(line.controls.quantity.value) || 0), 0);
  }

  exceedsStock(line: LineForm): boolean {
    const product = this.productOf(line);
    return !!product && Number(line.controls.quantity.value) > product.stockQuantity;
  }

  save(): void {
    if (this.form.invalid || this.lines.length === 0) {
      this.form.markAllAsTouched();
      this.notifications.error('Vérifiez les champs en rouge : client, produits, quantités et remises.');
      return;
    }
    if (this.lines.controls.some((line) => this.exceedsStock(line))) {
      this.notifications.error('Une quantité dépasse le stock disponible.');
      return;
    }
    if (this.discounts.controls.some((discount) => this.discountAbove100(discount))) {
      this.notifications.error('Une remise en pourcentage ne peut pas dépasser 100 %.');
      return;
    }
    if (this.totals().totalHT < 0) {
      this.notifications.error('Le total des remises ne peut pas dépasser le total des lignes.');
      return;
    }

    const value = this.form.getRawValue();
    const order: OrderSave = {
      clientId: Number(value.clientId),
      orderDate: value.orderDate || null,
      lines: value.lines.map((l) => ({ productId: Number(l.productId), quantity: Number(l.quantity) })),
      discounts: value.discounts.map((d) => ({ label: d.label, type: d.type, value: Number(d.value) })),
      taxIds: this.selectedTaxIds(),
    };

    this.saving.set(true);
    const request = this.isEdit()
      ? this.orderService.update(Number(this.id()), order)
      : this.orderService.create(order);

    request.subscribe({
      next: (saved) => {
        this.notifications.success(this.isEdit() ? 'Commande modifiée.' : `Commande ${saved.number} créée.`);
        this.router.navigate(['/orders', saved.id]);
      },
      error: () => this.saving.set(false),
    });
  }

  private fillForm(order: OrderDetails): void {
    if (order.status !== 'Draft') {
      this.notifications.error(EDIT_BLOCKED_MESSAGE);
      this.router.navigate(['/orders', order.id]);
      return;
    }
    this.form.patchValue({ clientId: order.clientId, orderDate: order.orderDate.substring(0, 10) });
    order.lines.forEach((line) => this.addLine(line.productId, line.quantity));
    order.discounts.forEach((d) => this.addDiscount(d.label, d.type, d.value));
    this.selectedTaxIds.set(order.taxes.map((t) => t.taxId).filter((id) => this.taxes().some((t) => t.id === id)));
    this.loading.set(false);
  }
}

function today(): string {
  return new Date().toISOString().substring(0, 10);
}
