import {
  ApplicationConfig,
  inject,
  provideZoneChangeDetection,
} from "@angular/core";
import { provideRouter, withInMemoryScrolling } from "@angular/router";
import { provideHttpClient } from "@angular/common/http";
import { provideApollo } from "apollo-angular";
import { HttpLink } from "apollo-angular/http";
import { InMemoryCache, ApolloLink } from "@apollo/client/core";
import { setContext } from "@apollo/client/link/context";
import { routes } from "./app.routes";
import { environment } from "../environments/environment";

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(
      routes,
      withInMemoryScrolling({
        scrollPositionRestoration: "top",
        anchorScrolling: "enabled",
      }),
    ),
    provideHttpClient(),
    provideApollo(() => {
      const httpLink = inject(HttpLink);
      const authLink = setContext(() => {
        const token =
          typeof localStorage !== "undefined"
            ? localStorage.getItem("Ecommerce Ang_auth_token")
            : null;
        return {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        };
      });
      return {
        link: ApolloLink.from([
          authLink,
          httpLink.create({ uri: environment.graphqlUri }),
        ]),
        cache: new InMemoryCache({
          typePolicies: {
            Query: {
              fields: {
                cart: {
                  merge(_existing, incoming) {
                    return incoming;
                  },
                },
              },
            },
          },
        }),
      };
    }),
  ],
};
