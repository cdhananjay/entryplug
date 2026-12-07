import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { db } from "./db/client";
import { account, session, user, verification } from "./db/schema";

export const auth = betterAuth({
  emailAndPassword: { 
    enabled: true, 
  }, 
  advanced: {
    database: {
      joins: true,
    },
  },
  database: drizzleAdapter(db, { 
    provider: "pg",
    schema: { user, session, account, verification }
  }), 
});