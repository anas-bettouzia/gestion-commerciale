import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { COMPANY } from '../../core/company';
import { AuthService } from '../../core/services/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  template: `
    <div class="login-page">
      <section class="login-aside">
        <div class="brand">
          <img class="brand-img brand-img-lg" [src]="company.logoOnDark" [alt]="company.name" />
          <span class="brand-app">Gestion commerciale</span>
        </div>

        <div class="login-pitch">
          <h2 class="login-headline">Pilotez votre activité commerciale au même endroit.</h2>
          <p class="login-lead">Clients, catalogue produits et commandes : tout est relié, les totaux et le stock sont calculés pour vous.</p>
          <ul class="login-features">
            <li>
              <span class="login-feature-icon"><i class="bi bi-people"></i></span>
              <div><strong>Clients</strong><span>Fiches complètes et historique des commandes.</span></div>
            </li>
            <li>
              <span class="login-feature-icon"><i class="bi bi-box-seam"></i></span>
              <div><strong>Produits et stock</strong><span>Catalogue, prix HT et niveau de stock toujours à jour.</span></div>
            </li>
            <li>
              <span class="login-feature-icon"><i class="bi bi-receipt"></i></span>
              <div><strong>Commandes</strong><span>Totaux HT, taxes et TTC automatiques, validation en un clic.</span></div>
            </li>
          </ul>
        </div>

        <p class="login-footnote">© {{ year }} {{ company.name }} · {{ company.website }}</p>
      </section>

      <section class="login-main">
        <div class="login-card">
          <div class="brand mb-4 d-lg-none">
            <img class="brand-img brand-img-lg" [src]="company.logo" [alt]="company.name" />
            <span class="brand-app">Gestion commerciale</span>
          </div>

          <h1 class="login-title">Connexion</h1>
          <p class="login-subtitle">Saisissez vos identifiants pour accéder à votre espace.</p>

          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <div class="mb-3">
              <label class="form-label" for="username">Nom d'utilisateur</label>
              <div class="input-icon">
                <i class="bi bi-person"></i>
                <input id="username" class="form-control" formControlName="username" autocomplete="username" />
              </div>
            </div>
            <div class="mb-4">
              <label class="form-label" for="password">Mot de passe</label>
              <div class="input-icon has-action">
                <i class="bi bi-lock"></i>
                <input id="password" class="form-control" formControlName="password" autocomplete="current-password"
                       [type]="showPassword() ? 'text' : 'password'" />
                <button type="button" class="input-icon-action" (click)="showPassword.set(!showPassword())"
                        [attr.aria-label]="showPassword() ? 'Masquer le mot de passe' : 'Afficher le mot de passe'">
                  <i class="bi" [class.bi-eye]="!showPassword()" [class.bi-eye-slash]="showPassword()"></i>
                </button>
              </div>
            </div>
            <button class="btn btn-primary btn-lg w-100" type="submit" [disabled]="form.invalid || loading()">
              @if (loading()) {
                <span class="spinner-border spinner-border-sm" aria-hidden="true"></span> Connexion…
              } @else {
                Se connecter <i class="bi bi-arrow-right"></i>
              }
            </button>
          </form>
        </div>
      </section>
    </div>
  `,
})
export class Login {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly company = COMPANY;
  protected readonly year = new Date().getFullYear();
  protected readonly loading = signal(false);
  protected readonly showPassword = signal(false);
  protected readonly form = inject(FormBuilder).nonNullable.group({
    username: ['', Validators.required],
    password: ['', Validators.required],
  });

  submit(): void {
    if (this.form.invalid) {
      return;
    }
    this.loading.set(true);
    const { username, password } = this.form.getRawValue();
    this.auth.login(username, password).subscribe({
      next: () => this.router.navigate(['/orders']),
      error: () => this.loading.set(false),
    });
  }
}
