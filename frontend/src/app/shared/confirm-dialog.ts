import { Component, ElementRef, effect, inject, viewChild } from '@angular/core';
import { ConfirmService } from '../core/services/confirm.service';

@Component({
  selector: 'app-confirm-dialog',
  template: `
    <dialog #dialog class="confirm-dialog" aria-labelledby="confirm-title"
            (cancel)="confirm.answer(false)" (click)="closeOnBackdrop($event)">
      <div class="confirm-dialog-body">
        <span class="confirm-dialog-icon" [class.is-danger]="request()?.danger">
          <i class="bi" [class.bi-exclamation-triangle]="request()?.danger"
             [class.bi-question-circle]="!request()?.danger"></i>
        </span>
        <div>
          <h2 id="confirm-title" class="confirm-dialog-title">{{ request()?.title }}</h2>
          <p class="confirm-dialog-message">{{ request()?.message }}</p>
        </div>
      </div>
      <div class="confirm-dialog-actions">
        <button type="button" class="btn btn-white" autofocus (click)="confirm.answer(false)">
          {{ request()?.cancelLabel ?? 'Annuler' }}
        </button>
        <button type="button" class="btn" [class.btn-danger]="request()?.danger"
                [class.btn-primary]="!request()?.danger" (click)="confirm.answer(true)">
          {{ request()?.confirmLabel ?? 'Confirmer' }}
        </button>
      </div>
    </dialog>
  `,
})
export class ConfirmDialog {
  protected readonly confirm = inject(ConfirmService);
  protected readonly request = this.confirm.request;
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    effect(() => {
      const dialog = this.dialog()?.nativeElement;
      if (!dialog) {
        return;
      }
      if (this.request() && !dialog.open) {
        dialog.showModal();
      } else if (!this.request() && dialog.open) {
        dialog.close();
      }
    });
  }

  protected closeOnBackdrop(event: MouseEvent): void {
    if (event.target === this.dialog()?.nativeElement) {
      this.confirm.answer(false);
    }
  }
}
