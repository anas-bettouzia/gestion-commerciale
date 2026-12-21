import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';

const title = (page: string) => `${page} · Gestion commerciale`;

export const routes: Routes = [
  { path: 'login', title: title('Connexion'), loadComponent: () => import('./features/auth/login').then((m) => m.Login) },
  {
    path: '',
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'orders' },

      { path: 'clients', title: title('Clients'), loadComponent: () => import('./features/clients/client-list').then((m) => m.ClientList) },
      { path: 'clients/new', title: title('Nouveau client'), loadComponent: () => import('./features/clients/client-form').then((m) => m.ClientForm) },
      { path: 'clients/:id', title: title('Fiche client'), loadComponent: () => import('./features/clients/client-detail').then((m) => m.ClientDetail) },
      { path: 'clients/:id/edit', title: title('Modifier le client'), loadComponent: () => import('./features/clients/client-form').then((m) => m.ClientForm) },

      { path: 'products', title: title('Produits'), loadComponent: () => import('./features/products/product-list').then((m) => m.ProductList) },
      { path: 'products/new', title: title('Nouveau produit'), loadComponent: () => import('./features/products/product-form').then((m) => m.ProductForm) },
      { path: 'products/:id', title: title('Fiche produit'), loadComponent: () => import('./features/products/product-detail').then((m) => m.ProductDetail) },
      { path: 'products/:id/edit', title: title('Modifier le produit'), loadComponent: () => import('./features/products/product-form').then((m) => m.ProductForm) },

      { path: 'orders', title: title('Commandes'), loadComponent: () => import('./features/orders/order-list').then((m) => m.OrderList) },
      { path: 'orders/new', title: title('Nouvelle commande'), loadComponent: () => import('./features/orders/order-form').then((m) => m.OrderForm) },
      { path: 'orders/:id', title: title('Commande'), loadComponent: () => import('./features/orders/order-detail').then((m) => m.OrderDetail) },
      { path: 'orders/:id/edit', title: title('Modifier la commande'), loadComponent: () => import('./features/orders/order-form').then((m) => m.OrderForm) },

      { path: 'taxes', title: title('Taxes'), loadComponent: () => import('./features/taxes/tax-list').then((m) => m.TaxList) },
      { path: 'taxes/new', title: title('Nouvelle taxe'), loadComponent: () => import('./features/taxes/tax-form').then((m) => m.TaxForm) },
      { path: 'taxes/:id/edit', title: title('Modifier la taxe'), loadComponent: () => import('./features/taxes/tax-form').then((m) => m.TaxForm) },
    ],
  },
  { path: '**', redirectTo: '' },
];
