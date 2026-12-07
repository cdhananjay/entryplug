import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { db } from "./db/client";
import { account, session, user, verification } from "./db/schema";
import { fromNodeHeaders } from "better-auth/node";
import { StatusCodes } from "http-status-codes";
import type { NextFunction, Request, Response } from "express";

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

export const isAuthenticated = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session) {
      return res.status(StatusCodes.UNAUTHORIZED).json({
        success: false,
        message: "Please login first",
      });
    }

    req.user = session.user;
    req.session = session.session;

    next();
  } catch (error) {
    return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
      success: false,
      message: "Authentication failed",
    });
  }
};