import { Component, OnInit, inject, signal } from "@angular/core";
import { CurrencyPipe, DatePipe } from "@angular/common";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { Apollo } from "apollo-angular";
import { firstValueFrom } from "rxjs";
import { GET_ORDER } from "../../core/graphql/operations";
import type { Order } from "../../core/models/store.models";

@Component({
  selector: "app-order-confirmation",
  standalone: true,
  imports: [CurrencyPipe, DatePipe, RouterLink],
  templateUrl: "./order-confirmation.component.html",
})
export class OrderConfirmationComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly apollo = inject(Apollo);

  readonly order = signal<Order | null>(null);
  readonly loading = signal(true);

  async ngOnInit(): Promise<void> {
    const orderNumber = this.route.snapshot.paramMap.get("orderNumber");
    if (!orderNumber) {
      this.loading.set(false);
      return;
    }
    try {
      const res = await firstValueFrom(
        this.apollo.query<{ order: Order | null }>({
          query: GET_ORDER,
          variables: { orderNumber },
          fetchPolicy: "network-only",
        }),
      );
      this.order.set(res.data.order);
    } catch (err) {
      console.error(err);
    } finally {
      this.loading.set(false);
    }
  }
}
