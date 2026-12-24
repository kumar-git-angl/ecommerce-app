import express from "express";
import cors from "cors";
import { ApolloServer } from "@apollo/server";
import { expressMiddleware } from "@apollo/server/express4";
import { getRepository } from "../db/index.js";
import {
  extractTokenUserId,
  GraphQLContext,
  resolvers,
} from "../graphql/resolvers.js";
import { typeDefs } from "../graphql/typeDefs.js";

const app = express();
let readyPromise: Promise<void> | null = null;
const clientOrigin = process.env.CLIENT_URL?.replace(/\/$/, "");
const allowedOrigins = [
  clientOrigin,
  "https://ecommerce-app-gamma-murex.vercel.app",
  "http://localhost:4200",
].filter(Boolean) as string[];

const corsOptions: cors.CorsOptions = {
  origin: allowedOrigins,
  credentials: true,
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"],
};

app.use(cors(corsOptions));
app.options("*", cors(corsOptions));

async function ensureReady() {
  if (!readyPromise) {
    readyPromise = (async () => {
      const repo = await getRepository();
      const server = new ApolloServer<GraphQLContext>({
        typeDefs,
        resolvers,
        introspection: true,
      });
      await server.start();

      const allowedOrigins = [
        process.env.CLIENT_URL,
        "http://localhost:4200",
      ].filter(Boolean) as string[];

      app.use(cors({ origin: allowedOrigins, credentials: true }));
      app.get("/", (_req, res) => {
        res.json({
          status: "ok",
          message: "GraphQL API is running",
          endpoints: {
            health: "/health",
            graphql: "/graphql",
          },
        });
      });
      app.get("/health", (_req, res) => {
        res.json({ status: "ok", databaseMode: repo.mode });
      });
      app.use(
        "/graphql",
        express.json({ limit: "1mb" }),
        expressMiddleware(server, {
          context: async ({ req }) => {
            const userId = extractTokenUserId(req.headers.authorization);
            const user = userId ? await repo.findUserById(userId) : null;
            return { repo, user };
          },
        }),
      );
    })();
  }
  return readyPromise;
}

export default async function handler(
  req: express.Request,
  res: express.Response,
) {
  try {
    await ensureReady();
    return app(req, res);
  } catch (error) {
    console.error("Server startup error:", error);
    return res.status(500).json({
      error: "Server failed to initialize",
      details: error instanceof Error ? error.message : String(error),
    });
  }
}
