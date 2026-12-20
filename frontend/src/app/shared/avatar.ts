import { Component, computed, input } from '@angular/core';

const COLOR_COUNT = 6;

@Component({
  selector: 'app-avatar',
  template: `<span [class]="cssClass()" aria-hidden="true">{{ initials() }}</span>`,
})
export class Avatar {
  readonly name = input.required<string>();
  readonly size = input<'sm' | 'md' | 'lg'>('md');

  protected readonly initials = computed(() =>
    this.name()
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => word.charAt(0).toUpperCase())
      .join(''),
  );

  protected readonly cssClass = computed(() => {
    const code = [...this.name()].reduce((sum, char) => sum + char.charCodeAt(0), 0);
    return `avatar avatar-${this.size()} avatar-color-${code % COLOR_COUNT}`;
  });
}
