import { Component, signal } from "@angular/core";
import { ComponentFixture, TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { describe, it, expect, beforeEach, vi } from "vitest";
import { AppComponent } from "./app.component";
import { AuthService } from "./core/services/auth.service";
import { CartService } from "./core/services/cart.service";
import { HeaderComponent } from "./shared/components/header.component";
import { FooterComponent } from "./shared/components/footer.component";
import { CartDrawerComponent } from "./shared/components/card-drawer/cart-drawer.component";

@Component({ selector: "app-header", standalone: true, template: "" })
class HeaderStubComponent {}

@Component({ selector: "app-footer", standalone: true, template: "" })
class FooterStubComponent {}

@Component({ selector: "app-cart-drawer", standalone: true, template: "" })
class CartDrawerStubComponent {}

describe("AppComponent", () => {
  let component: AppComponent;
  let fixture: ComponentFixture<AppComponent>;
  let toastSignal: ReturnType<typeof signal<string | null>>;

  const mockAuthService = {
    restoreSession: vi.fn(),
  };

  let mockCartService: {
    loadCart: ReturnType<typeof vi.fn>;
    toast: ReturnType<ReturnType<typeof signal<string | null>>["asReadonly"]>;
  };

  beforeEach(async () => {
    vi.clearAllMocks();
    toastSignal = signal<string | null>(null);

    mockCartService = {
      loadCart: vi.fn(),
      toast: toastSignal.asReadonly(),
    };

    await TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: mockAuthService },
        { provide: CartService, useValue: mockCartService },
      ],
    })
      .overrideComponent(AppComponent, {
        remove: {
          imports: [HeaderComponent, FooterComponent, CartDrawerComponent],
        },
        add: {
          imports: [
            HeaderStubComponent,
            FooterStubComponent,
            CartDrawerStubComponent,
          ],
        },
      })
      .compileComponents();

    fixture = TestBed.createComponent(AppComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it("should create the app", () => {
    expect(component).toBeTruthy();
  });

  it("should restore session and load cart on init", () => {
    expect(mockAuthService.restoreSession).toHaveBeenCalledTimes(1);
    expect(mockCartService.loadCart).toHaveBeenCalledTimes(1);
  });

  it("should not render toast message when toast signal is null", () => {
    const toastEl = fixture.nativeElement.querySelector(".fixed.bottom-6");
    expect(toastEl).toBeNull();
  });

  it("should render toast message when toast signal has a value", () => {
    toastSignal.set("Item added to bag");
    fixture.detectChanges();

    const toastEl = fixture.nativeElement.querySelector(".fixed.bottom-6");
    expect(toastEl).toBeTruthy();
    expect(toastEl.textContent.trim()).toBe("Item added to bag");
  });
});
