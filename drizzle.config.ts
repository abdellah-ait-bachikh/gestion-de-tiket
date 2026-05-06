import { defineConfig } from "drizzle-kit";

export default defineConfig({
  schema: "./drizzle/db/schema.ts",
  out: "./drizzle/migrations",
  dialect: "mysql",
 verbose: true,  // Affiche les logs détaillés
  strict: true,   // Mode strict
  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },
});
