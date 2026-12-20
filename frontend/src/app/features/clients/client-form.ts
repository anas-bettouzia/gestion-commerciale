import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Address } from '../../core/models/client.model';
import { ClientService } from '../../core/services/client.service';
import { NotificationService } from '../../core/services/notification.service';
import { ignoreHandledError } from '../../core/interceptors/error.interceptor';

type AddressForm = FormGroup<{
  label: FormControl<string>;
  street: FormControl<string>;
  postalCode: FormControl<string>;
  city: FormControl<string>;
  country: FormControl<string>;
}>;

@Component({
  selector: 'app-client-form',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <a class="page-back" routerLink="/clients"><i class="bi bi-arrow-left"></i> Clients</a>
    <header class="page-header">
      <div>
        <h1 class="page-title">{{ isEdit() ? 'Modifier le client' : 'Nouveau client' }}</h1>
        <p class="page-subtitle">Les champs marqués d'un <span class="required">*</span> sont obligatoires.</p>
      </div>
    </header>

    <form class="form-page" [formGroup]="form" (ngSubmit)="save()" novalidate>
      <section class="card mb-4">
        <div class="card-header">
          <div>
            <h2 class="card-title"><i class="bi bi-person-vcard"></i> Identité</h2>
            <p class="card-description">Nom du contact, et son prénom ou la raison sociale de l'entreprise.</p>
          </div>
        </div>
        <div class="card-body">
          <div class="row g-3">
            <div class="col-md-6">
              <label class="form-label" for="lastName">Nom <span class="required">*</span></label>
              <input id="lastName" class="form-control" formControlName="lastName" [class.is-invalid]="invalid('lastName')" />
              <div class="invalid-feedback">Le nom est obligatoire.</div>
            </div>
            <div class="col-md-6">
              <label class="form-label" for="firstNameOrCompany">Prénom ou raison sociale <span class="required">*</span></label>
              <input id="firstNameOrCompany" class="form-control" formControlName="firstNameOrCompany"
                     [class.is-invalid]="invalid('firstNameOrCompany')" />
              <div class="invalid-feedback">Ce champ est obligatoire.</div>
            </div>
          </div>
        </div>
      </section>

      <section class="card mb-4">
        <div class="card-header">
          <div>
            <h2 class="card-title"><i class="bi bi-telephone"></i> Coordonnées</h2>
            <p class="card-description">Utilisées pour contacter le client au sujet de ses commandes.</p>
          </div>
        </div>
        <div class="card-body">
          <div class="row g-3">
            <div class="col-md-6">
              <label class="form-label" for="email">Email <span class="required">*</span></label>
              <div class="input-group has-validation">
                <span class="input-group-text"><i class="bi bi-envelope"></i></span>
                <input id="email" type="email" class="form-control" formControlName="email" placeholder="contact@entreprise.tn"
                       [class.is-invalid]="invalid('email')" />
                <div class="invalid-feedback">Saisissez un email valide.</div>
              </div>
            </div>
            <div class="col-md-6">
              <label class="form-label" for="phone">Téléphone <span class="required">*</span></label>
              <div class="input-group has-validation">
                <span class="input-group-text"><i class="bi bi-telephone"></i></span>
                <input id="phone" class="form-control" formControlName="phone" placeholder="+216 71 000 000"
                       [class.is-invalid]="invalid('phone')" />
                <div class="invalid-feedback">Saisissez un numéro valide (8 à 20 chiffres).</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="card mb-4">
        <div class="card-header">
          <div>
            <h2 class="card-title"><i class="bi bi-geo-alt"></i> Adresses</h2>
            <p class="card-description">Au moins une adresse. Ajoutez-en d'autres pour la livraison ou la facturation.</p>
          </div>
          <span class="text-muted small">{{ addresses.length }} adresse{{ addresses.length > 1 ? 's' : '' }}</span>
        </div>
        <div class="card-body" formArrayName="addresses">
          @for (address of addresses.controls; track address; let i = $index) {
            <div class="address-block" [formGroupName]="i">
              <div class="address-block-header">
                <span class="address-block-title">Adresse {{ i + 1 }}</span>
                <button type="button" class="btn btn-icon btn-icon-danger" (click)="removeAddress(i)"
                        [disabled]="addresses.length === 1"
                        [title]="addresses.length === 1 ? 'Un client doit avoir au moins une adresse' : 'Supprimer cette adresse'"
                        aria-label="Supprimer cette adresse">
                  <i class="bi bi-trash3"></i>
                </button>
              </div>
              <div class="row g-3">
                <div class="col-md-4">
                  <label class="form-label" [for]="'label-' + i">Libellé <span class="required">*</span></label>
                  <input [id]="'label-' + i" class="form-control" formControlName="label" list="address-labels"
                         placeholder="Ex. Siège, Livraison" [class.is-invalid]="addressInvalid(address, 'label')" />
                  <div class="invalid-feedback">Le libellé est obligatoire.</div>
                </div>
                <div class="col-md-8">
                  <label class="form-label" [for]="'street-' + i">Rue <span class="required">*</span></label>
                  <input [id]="'street-' + i" class="form-control" formControlName="street"
                         placeholder="Ex. 12, avenue Habib Bourguiba" [class.is-invalid]="addressInvalid(address, 'street')" />
                  <div class="invalid-feedback">La rue est obligatoire.</div>
                </div>
                <div class="col-md-4">
                  <label class="form-label" [for]="'postalCode-' + i">Code postal</label>
                  <input [id]="'postalCode-' + i" class="form-control" formControlName="postalCode" placeholder="Ex. 1000" />
                </div>
                <div class="col-md-4">
                  <label class="form-label" [for]="'city-' + i">Ville <span class="required">*</span></label>
                  <input [id]="'city-' + i" class="form-control" formControlName="city"
                         placeholder="Ex. Tunis" [class.is-invalid]="addressInvalid(address, 'city')" />
                  <div class="invalid-feedback">La ville est obligatoire.</div>
                </div>
                <div class="col-md-4">
                  <label class="form-label" [for]="'country-' + i">Pays <span class="required">*</span></label>
                  <input [id]="'country-' + i" class="form-control" formControlName="country"
                         placeholder="Ex. Tunisie" [class.is-invalid]="addressInvalid(address, 'country')" />
                  <div class="invalid-feedback">Le pays est obligatoire.</div>
                </div>
              </div>
            </div>
          }
          <datalist id="address-labels">
            <option value="Siège"></option>
            <option value="Livraison"></option>
            <option value="Facturation"></option>
          </datalist>
        </div>
        <div class="card-footer">
          <button type="button" class="btn btn-white btn-sm" (click)="addAddress()">
            <i class="bi bi-plus-lg"></i> Ajouter une adresse
          </button>
        </div>
      </section>

      <div class="form-actions">
        <a class="btn btn-white" routerLink="/clients">Annuler</a>
        <button class="btn btn-primary" type="submit" [disabled]="saving()">
          @if (saving()) {
            <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
          } @else {
            <i class="bi bi-check2"></i>
          }
          Enregistrer
        </button>
      </div>
    </form>
  `,
})
export class ClientForm implements OnInit {
  readonly id = input<string>();

  private readonly clientService = inject(ClientService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  protected readonly saving = signal(false);
  protected readonly isEdit = signal(false);

  private readonly fb = inject(FormBuilder).nonNullable;

  protected readonly form = this.fb.group({
    lastName: ['', [Validators.required, Validators.maxLength(100)]],
    firstNameOrCompany: ['', [Validators.required, Validators.maxLength(150)]],
    email: ['', [Validators.required, Validators.email]],
    phone: ['', [Validators.required, Validators.pattern(/^\+?[0-9 ]{8,20}$/)]],
    addresses: this.fb.array<AddressForm>([]),
  });

  get addresses(): FormArray<AddressForm> {
    return this.form.controls.addresses;
  }

  ngOnInit(): void {
    const id = Number(this.id());
    if (!id) {
      this.addAddress();
      return;
    }
    this.isEdit.set(true);
    this.clientService.getById(id).pipe(ignoreHandledError()).subscribe((client) => {
      client.addresses.forEach(() => this.addAddress());
      if (client.addresses.length === 0) {
        this.addAddress();
      }
      this.form.patchValue(client);
    });
  }

  addAddress(): void {
    this.addresses.push(
      this.fb.group({
        label: ['', [Validators.required, Validators.maxLength(50)]],
        street: ['', [Validators.required, Validators.maxLength(200)]],
        postalCode: ['', Validators.maxLength(20)],
        city: ['', [Validators.required, Validators.maxLength(100)]],
        country: ['', [Validators.required, Validators.maxLength(100)]],
      }),
    );
  }

  removeAddress(index: number): void {
    if (this.addresses.length > 1) {
      this.addresses.removeAt(index);
    }
  }

  invalid(field: string): boolean {
    const control = this.form.get(field);
    return !!control && control.invalid && control.touched;
  }

  addressInvalid(address: AddressForm, field: keyof Address): boolean {
    const control = address.controls[field];
    return control.invalid && control.touched;
  }

  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.saving.set(true);
    const client = this.form.getRawValue();
    const request = this.isEdit()
      ? this.clientService.update(Number(this.id()), client)
      : this.clientService.create(client);

    request.subscribe({
      next: (saved) => {
        this.notifications.success(this.isEdit() ? 'Client modifié.' : 'Client créé.');
        this.router.navigate(['/clients', saved.id]);
      },
      error: () => this.saving.set(false),
    });
  }
}
