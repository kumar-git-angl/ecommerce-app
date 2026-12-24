import { Component, inject, signal } from "@angular/core";
import { Router, RouterLink, RouterLinkActive } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { AuthService } from "../../core/services/auth.service";
import { CartService } from "../../core/services/cart.service";

@Component({
  selector: "app-header",
  standalone: true,
  imports: [RouterLink, RouterLinkActive, FormsModule],
  template: `
    <!-- Announcement Bar -->
    <div
      class="bg-ink text-canvas text-[11px] tracking-editorial uppercase text-center py-2.5 px-4"
    >
      Complimentary shipping on orders over $150 &nbsp;·&nbsp; Use code
      <span class="text-[#E6C5AE] font-medium">WELCOME10</span> for 10% off
    </div>

    <!-- Sticky Main Header -->
    <header
      class="sticky top-0 z-40 bg-canvas/90 backdrop-blur-md border-b border-border/80"
    >
      <div
        class="max-w-7xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4"
      >
        <!-- Left Navigation -->
        <nav
          class="hidden md:flex items-center gap-7 text-[11px] uppercase tracking-editorial text-muted"
        >
          <a
            routerLink="/shop"
            routerLinkActive="text-ink"
            class="hover:text-ink transition-colors"
            >Shop All</a
          >
          <a
            routerLink="/category/lighting"
            routerLinkActive="text-ink"
            class="hover:text-ink transition-colors"
            >Lighting</a
          >
          <a
            routerLink="/category/audio"
            routerLinkActive="text-ink"
            class="hover:text-ink transition-colors"
            >Audio</a
          >
          <a
            routerLink="/category/workspace"
            routerLinkActive="text-ink"
            class="hover:text-ink transition-colors"
            >Workspace</a
          >
          <a
            routerLink="/category/living"
            routerLinkActive="text-ink"
            class="hover:text-ink transition-colors"
            >Living</a
          >
        </nav>

        <!-- Mobile Menu Toggle -->
        <button
          type="button"
          class="md:hidden p-1.5 text-ink"
          (click)="mobileOpen.set(!mobileOpen())"
          aria-label="Toggle menu"
        >
          <svg
            class="w-5 h-5"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            viewBox="0 0 24 24"
          >
            @if (mobileOpen()) {
              <path stroke-linecap="round" d="M6 6l12 12M18 6L6 18" />
            } @else {
              <path stroke-linecap="round" d="M4 7h16M4 12h16M4 17h16" />
            }
          </svg>
        </button>

        <!-- Centered Brand Wordmark -->
        <a
          routerLink="/"
          class="font-serif text-3xl tracking-[0.14em] text-ink leading-none md:absolute md:left-1/2 md:-translate-x-1/2"
        >
          ECOMMERCE ANG
        </a>

        <!-- Right Actions -->
        <div class="flex items-center gap-4 sm:gap-5">
          <button
            type="button"
            (click)="searchOpen.set(!searchOpen())"
            class="text-ink/80 hover:text-ink transition-colors p-1"
            aria-label="Search catalog"
          >
            <svg
              class="w-[18px] h-[18px]"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              viewBox="0 0 24 24"
            >
              <circle cx="11" cy="11" r="7" />
              <path stroke-linecap="round" d="m20 20-3.5-3.5" />
            </svg>
          </button>

          @if (authService.isAdmin()) {
            <a
              routerLink="/admin"
              class="hidden sm:inline text-[11px] uppercase tracking-editorial text-accent hover:text-ink transition-colors"
            >
              Admin
            </a>
          }

          <a
            [routerLink]="authService.isAuthenticated() ? '/account' : '/login'"
            class="text-ink/80 hover:text-ink transition-colors p-1 flex items-center gap-1.5"
            aria-label="Account"
          >
            <svg
              class="w-[18px] h-[18px]"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              viewBox="0 0 24 24"
            >
              <circle cx="12" cy="8" r="4" />
              <path stroke-linecap="round" d="M4 20c1.5-4 5-6 8-6s6.5 2 8 6" />
            </svg>
            @if (authService.user(); as user) {
              <span
                class="hidden lg:inline text-[11px] uppercase tracking-editorial"
              >
                {{ user.fullName.split(" ")[0] }}
              </span>
            }
          </a>

          <button
            type="button"
            (click)="cartService.openDrawer()"
            class="relative text-ink hover:text-accent transition-colors p-1 flex items-center gap-1.5"
            aria-label="Open bag"
          >
            <svg
              class="w-[18px] h-[18px]"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M6 8h12l1 12H5L6 8Z"
              />
              <path stroke-linecap="round" d="M9 8a3 3 0 1 1 6 0" />
            </svg>
            @if (cartService.itemCount() > 0) {
              <span
                class="min-w-[18px] h-[18px] px-1 rounded-full bg-ink text-canvas text-[10px] font-medium flex items-center justify-center"
              >
                {{ cartService.itemCount() }}
              </span>
            }
          </button>
        </div>
      </div>

      <!-- Inline Search Overlay -->
      @if (searchOpen()) {
        <div class="border-t border-border bg-canvas animate-fade-in">
          <form
            (ngSubmit)="submitSearch()"
            class="max-w-3xl mx-auto px-5 py-4 flex items-center gap-3"
          >
            <svg
              class="w-4 h-4 text-muted shrink-0"
              fill="none"
              stroke="currentColor"
              stroke-width="1.5"
              viewBox="0 0 24 24"
            >
              <circle cx="11" cy="11" r="7" />
              <path stroke-linecap="round" d="m20 20-3.5-3.5" />
            </svg>
            <input
              type="text"
              name="search"
              [(ngModel)]="searchTerm"
              placeholder="Search lamps, speakers, ceramic carafe, oak tray..."
              class="w-full bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none py-1"
              autofocus
            />
            <button type="submit" class="btn-primary py-2 px-5 shrink-0">
              Search
            </button>
            <button
              type="button"
              (click)="searchOpen.set(false)"
              class="text-xs text-muted hover:text-ink px-2"
            >
              Close
            </button>
          </form>
        </div>
      }

      <!-- Mobile Navigation -->
      @if (mobileOpen()) {
        <div
          class="md:hidden border-t border-border bg-canvas px-6 py-5 flex flex-col gap-4 text-xs uppercase tracking-editorial"
        >
          <a
            routerLink="/shop"
            (click)="mobileOpen.set(false)"
            class="text-ink py-1"
            >Shop All</a
          >
          <a
            routerLink="/category/lighting"
            (click)="mobileOpen.set(false)"
            class="text-muted py-1"
            >Lighting</a
          >
          <a
            routerLink="/category/audio"
            (click)="mobileOpen.set(false)"
            class="text-muted py-1"
            >Audio</a
          >
          <a
            routerLink="/category/workspace"
            (click)="mobileOpen.set(false)"
            class="text-muted py-1"
            >Workspace</a
          >
          <a
            routerLink="/category/living"
            (click)="mobileOpen.set(false)"
            class="text-muted py-1"
            >Living</a
          >
          @if (authService.isAdmin()) {
            <a
              routerLink="/admin"
              (click)="mobileOpen.set(false)"
              class="text-accent py-1"
              >Admin Console</a
            >
          }
        </div>
      }
    </header>
  `,
})
export class HeaderComponent {
  readonly authService = inject(AuthService);
  readonly cartService = inject(CartService);
  private readonly router = inject(Router);

  readonly searchOpen = signal(false);
  readonly mobileOpen = signal(false);
  searchTerm = "";

  submitSearch(): void {
    const q = this.searchTerm.trim();
    this.searchOpen.set(false);
    void this.router.navigate(["/shop"], { queryParams: q ? { q } : {} });
  }
}
