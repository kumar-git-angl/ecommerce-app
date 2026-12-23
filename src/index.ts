import http from "node:http";
import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import { ApolloServer } from "@apollo/server";
import { expressMiddleware } from "@apollo/server/express4";
import { ApolloServerPluginDrainHttpServer } from "@apollo/server/plugin/drainHttpServer";
import { getRepository } from "./db/index.js";
import { typeDefs } from "./graphql/typeDefs.js";
import {
  extractTokenUserId,
  resolvers,
  type GraphQLContext,
} from "./graphql/resolvers.js";

dotenv.config();

const PORT = Number(process.env.PORT || 4000);
const CLIENT_ORIGIN = process.env.CLIENT_URL || "http://localhost:4200";

async function bootstrap() {
  const repo = await getRepository();

  const app = express();
  const httpServer = http.createServer(app);

  const server = new ApolloServer<GraphQLContext>({
    typeDefs,
    resolvers,
    plugins: [ApolloServerPluginDrainHttpServer({ httpServer })],
    introspection: true,
  });

  await server.start();

  const allowedOrigins = [
    CLIENT_ORIGIN,
    "http://localhost:4200",
    "http://127.0.0.1:4200",
    "http://localhost:4000",
  ];

  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(null, true);
        }
      },
      credentials: true,
    }),
  );

  app.get("/health", (_req, res) => {
    res.json({
      status: "ok",
      databaseMode: repo.mode,
      timestamp: new Date().toISOString(),
    });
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

  await new Promise<void>((resolve) =>
    httpServer.listen({ port: PORT, host: "0.0.0.0" }, resolve),
  );
  console.log(`🚀 Solis GraphQL API ready at http://localhost:${PORT}/graphql`);
  console.log(`   Health check: http://localhost:${PORT}/health`);
}

bootstrap().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
