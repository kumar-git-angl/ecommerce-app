import { Component, OnInit, inject, signal } from "@angular/core";
import { CurrencyPipe, DatePipe } from "@angular/common";
import { Router, RouterLink } from "@angular/router";
import { Apollo } from "apollo-angular";
import { firstValueFrom } from "rxjs";
import { GET_MY_ORDERS } from "../../core/graphql/operations";
import type { Order } from "../../core/models/store.models";
import { AuthService } from "../../core/services/auth.service";

@Component({
  selector: "app-account",
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink],
  templateUrl: "./account.component.html",
})
export class AccountComponent implements OnInit {
  private readonly apollo = inject(Apollo);
  private readonly router = inject(Router);
  readonly authService = inject(AuthService);

  readonly orders = signal<Order[]>([]);
  readonly loading = signal(false);

  async ngOnInit(): Promise<void> {
    if (!this.authService.isAuthenticated()) {
      await this.authService.restoreSession();
    }
    if (this.authService.isAuthenticated()) {
      await this.loadOrders();
    }
  }

  async loadOrders(): Promise<void> {
    this.loading.set(true);
    try {
      const res = await firstValueFrom(
        this.apollo.query<{ myOrders: Order[] }>({
          query: GET_MY_ORDERS,
          fetchPolicy: "network-only",
        }),
      );
      this.orders.set(res.data.myOrders);
    } catch (err) {
      console.error(err);
    } finally {
      this.loading.set(false);
    }
  }

  logout(): void {
    this.authService.logout();
    void this.router.navigate(["/"]);
  }
}
