import { Component, input } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../core/i18n/translate.pipe';
import { LanguageMenu } from '../../shared/language-menu';
import { ThemeMenu } from '../../shared/theme-menu';

// Frame for the public pages (login, register): logo, language switch, a brand panel on wide screens,
// the form and the footer. The terms page uses it without the panel ([aside]="false").
@Component({
  selector: 'app-auth-shell',
  imports: [RouterLink, MatButtonModule, MatIconModule, TranslatePipe, LanguageMenu, ThemeMenu],
  template: `
    <a class="skip-link" href="#main">{{ 'app.skip' | t }}</a>
    <header class="auth-top">
      <a routerLink="/" class="brand" aria-label="Walletix">
        <mat-icon aria-hidden="true">account_balance_wallet</mat-icon> Walletix
      </a>
      <div class="auth-actions">
        <app-theme-menu />
        <app-language-menu />
      </div>
    </header>
    <div class="auth-body" [class.with-aside]="aside()">
      @if (aside()) {
        <aside class="auth-aside" aria-hidden="true">
          <div class="aside-inner">
            <span class="aside-logo"><mat-icon>account_balance_wallet</mat-icon></span>
            <p class="aside-quote">{{ 'auth.slogan.1' | t }} <strong>{{ 'auth.slogan.2' | t }}</strong>{{ 'auth.slogan.3' | t }}</p>
            <p class="aside-text">{{ 'auth.pitch' | t }}</p>
            <ul class="aside-list">
              <li><mat-icon>check_circle</mat-icon>{{ 'auth.feature.1' | t }}</li>
              <li><mat-icon>check_circle</mat-icon>{{ 'auth.feature.2' | t }}</li>
              <li><mat-icon>check_circle</mat-icon>{{ 'auth.feature.3' | t }}</li>
            </ul>
          </div>
        </aside>
      }
      <main id="main" class="auth-main" tabindex="-1">
        <ng-content />
      </main>
    </div>
    <footer class="app-footer">
      <span>© {{ year }} {{ 'app.rights' | t }}</span>
      <a routerLink="/terms">{{ 'app.terms' | t }}</a>
    </footer>
  `,
  styleUrl: './auth.css',
})
export class AuthShell {
  readonly aside = input(true);
  readonly year = new Date().getFullYear();
}
