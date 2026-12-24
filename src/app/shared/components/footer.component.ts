import { Component, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { Apollo } from "apollo-angular";
import { firstValueFrom } from "rxjs";
import { SUBSCRIBE_NEWSLETTER } from "../../core/graphql/operations";

@Component({
  selector: "app-footer",
  standalone: true,
  imports: [RouterLink, FormsModule],
  template: `
    <footer class="bg-ink text-canvas mt-20">
      <div
        class="max-w-7xl mx-auto px-5 sm:px-8 py-16 grid grid-cols-1 md:grid-cols-12 gap-12"
      >
        <!-- Brand Column -->
        <div class="md:col-span-4 space-y-4">
          <div class="font-serif text-3xl tracking-[0.14em]">ECOMMERCE ANG</div>
          <p class="text-sm text-canvas/65 leading-relaxed max-w-xs">
            Architectural lighting, tactile audio, and enduring objects designed
            for calmer everyday rituals.
          </p>
        </div>

        <!-- Shop Links -->
        <div class="md:col-span-2 space-y-3">
          <h4 class="text-[11px] uppercase tracking-editorial text-canvas/50">
            Collection
          </h4>
          <ul class="space-y-2.5 text-sm text-canvas/80">
            <li>
              <a routerLink="/shop" class="hover:text-canvas transition-colors"
                >Shop All</a
              >
            </li>
            <li>
              <a
                routerLink="/category/lighting"
                class="hover:text-canvas transition-colors"
                >Lighting</a
              >
            </li>
            <li>
              <a
                routerLink="/category/audio"
                class="hover:text-canvas transition-colors"
                >Audio</a
              >
            </li>
            <li>
              <a
                routerLink="/category/workspace"
                class="hover:text-canvas transition-colors"
                >Workspace</a
              >
            </li>
            <li>
              <a
                routerLink="/category/living"
                class="hover:text-canvas transition-colors"
                >Living</a
              >
            </li>
          </ul>
        </div>

        <!-- Support Links -->
        <div class="md:col-span-2 space-y-3">
          <h4 class="text-[11px] uppercase tracking-editorial text-canvas/50">
            Studio
          </h4>
          <ul class="space-y-2.5 text-sm text-canvas/80">
            <li>
              <a
                routerLink="/account"
                class="hover:text-canvas transition-colors"
                >My Account</a
              >
            </li>
            <li>
              <a routerLink="/login" class="hover:text-canvas transition-colors"
                >Sign In</a
              >
            </li>
            <li>
              <a routerLink="/admin" class="hover:text-canvas transition-colors"
                >Admin Console</a
              >
            </li>
            <li><span class="text-canvas/55">3-Year Warranty</span></li>
          </ul>
        </div>

        <!-- Newsletter -->
        <div class="md:col-span-4 space-y-4">
          <h4 class="text-[11px] uppercase tracking-editorial text-canvas/50">
            Dispatch
          </h4>
          <p class="text-sm text-canvas/70 leading-relaxed">
            Receive quiet notes on new editions, studio releases, and receive
            10% off your first order.
          </p>
          <form
            (ngSubmit)="subscribe()"
            class="flex border-b border-canvas/30 pb-2 gap-3"
          >
            <input
              type="email"
              name="newsletterEmail"
              [(ngModel)]="email"
              required
              placeholder="Your email address"
              class="flex-1 bg-transparent text-sm text-canvas placeholder:text-canvas/45 focus:outline-none"
            />
            <button
              type="submit"
              [disabled]="submitting()"
              class="text-[11px] uppercase tracking-editorial text-canvas hover:text-[#E6C5AE] transition-colors shrink-0"
            >
              {{ submitting() ? "Joining..." : "Join" }}
            </button>
          </form>
          @if (message()) {
            <p class="text-xs text-[#E6C5AE]">{{ message() }}</p>
          }
        </div>
      </div>

      <div class="border-t border-canvas/10">
        <div
          class="max-w-7xl mx-auto px-5 sm:px-8 py-6 flex flex-col sm:flex-row justify-between items-center gap-3 text-xs text-canvas/45"
        >
          <span>© 2026 Ecommerce Ang. Demo storefront.</span>
          <span>Free shipping over $150 · Demo promo: WELCOME10</span>
        </div>
      </div>
    </footer>
  `,
})
export class FooterComponent {
  private readonly apollo = inject(Apollo);
  email = "";
  readonly submitting = signal(false);
  readonly message = signal<string | null>(null);

  async subscribe(): Promise<void> {
    if (!this.email.trim()) return;
    this.submitting.set(true);
    this.message.set(null);
    try {
      const res = await firstValueFrom(
        this.apollo.mutate<{
          subscribeNewsletter: { success: boolean; message: string };
        }>({
          mutation: SUBSCRIBE_NEWSLETTER,
          variables: { email: this.email.trim() },
        }),
      );
      this.message.set(res.data?.subscribeNewsletter.message ?? "Subscribed.");
      if (res.data?.subscribeNewsletter.success) this.email = "";
    } catch {
      this.message.set("Could not subscribe right now.");
    } finally {
      this.submitting.set(false);
    }
  }
}
