import { Component, OnInit, inject, input, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Client } from '../../core/models/client.model';
import { EDIT_BLOCKED_MESSAGE, OrderDetails, OrderSave, VAT_RATE } from '../../core/models/order.model';
import { Product } from '../../core/models/product.model';
import { ClientService } from '../../core/services/client.service';
import { NotificationService } from '../../core/services/notification.service';
import { OrderService } from '../../core/services/order.service';
import { ProductService } from '../../core/services/product.service';
import { ignoreHandledError } from '../../core/interceptors/error.interceptor';

type LineForm = FormGroup<{
  productId: FormControl<number>;
  quantity: FormControl<number>;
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
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly vatRate = VAT_RATE;
  protected readonly clients = signal<Client[]>([]);
  protected readonly products = signal<Product[]>([]);
  protected readonly loading = signal(true);
  protected readonly saving = signal(false);
  protected readonly isEdit = signal(false);

  protected readonly form = this.fb.group({
    clientId: [0, [Validators.required, Validators.min(1)]],
    orderDate: [today(), Validators.required],
    lines: this.fb.array<LineForm>([]),
  });

  get lines(): FormArray<LineForm> {
    return this.form.controls.lines;
  }

  ngOnInit(): void {
    const orderId = Number(this.id());
    this.isEdit.set(!!orderId);

    forkJoin({ clients: this.clientService.getAll(), products: this.productService.getAll() }).pipe(ignoreHandledError()).subscribe(
      ({ clients, products }) => {
        this.clients.set(clients);
        this.products.set(products);

        if (orderId) {
          this.orderService.getById(orderId).pipe(ignoreHandledError()).subscribe((order) => this.fillForm(order));
        } else {
          const clientId = Number(this.route.snapshot.queryParamMap.get('clientId'));
          if (clientId) {
            this.form.controls.clientId.setValue(clientId);
          }
          this.addLine();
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

  productOf(line: LineForm): Product | undefined {
    return this.products().find((p) => p.id === Number(line.controls.productId.value));
  }

  unitPrice(line: LineForm): number {
    return this.productOf(line)?.unitPriceHT ?? 0;
  }

  lineTotal(line: LineForm): number {
    return this.unitPrice(line) * (Number(line.controls.quantity.value) || 0);
  }

  totalHT(): number {
    return this.lines.controls.reduce((sum, line) => sum + this.lineTotal(line), 0);
  }

  totalTTC(): number {
    return this.totalHT() * (1 + VAT_RATE);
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
      this.notifications.error('Choisissez un client et au moins un produit avec une quantité supérieure à zéro.');
      return;
    }
    if (this.lines.controls.some((line) => this.exceedsStock(line))) {
      this.notifications.error('Une quantité dépasse le stock disponible.');
      return;
    }

    const value = this.form.getRawValue();
    const order: OrderSave = {
      clientId: Number(value.clientId),
      orderDate: value.orderDate || null,
      lines: value.lines.map((l) => ({ productId: Number(l.productId), quantity: Number(l.quantity) })),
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
    this.loading.set(false);
  }
}

function today(): string {
  return new Date().toISOString().substring(0, 10);
}
