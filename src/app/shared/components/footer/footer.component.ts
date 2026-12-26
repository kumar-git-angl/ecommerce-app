import { Component, inject, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { Apollo } from "apollo-angular";
import { firstValueFrom } from "rxjs";
import { SUBSCRIBE_NEWSLETTER } from "../../../core/graphql/operations";

@Component({
  selector: "app-footer",
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: "./footer.component.html",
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
