import { randomBytes } from "node:crypto";
import { addDays } from "date-fns";
import bcrypt from "bcrypt";
import {
  ApiError,
  type AuthUser,
  type LoginRequest,
} from "@anasnejmi/press-stock-contracts";
import { env } from "../config/env.js";
import { prisma } from "../database/prisma.js";
import { hashPassword, verifyPassword } from "../utils/password.js";
import { createSessionToken, hashSessionToken, isValidSessionToken } from "../utils/session-token.js";

export interface SessionMetadata {
  ipAddress?: string;
  userAgent?: string;
}

export interface CreatedSession {
  token: string;
  expiresAt: Date;
  user: AuthUser;
}

export interface AuthenticatedSession {
  sessionId: string;
  user: AuthUser;
  transport: "cookie" | "bearer";
}

function toAuthUser(user: {
  id: string;
  username: string;
  firstName: string;
  lastName: string | null;
  createdAt: Date;
}): AuthUser {
  return {
    id: user.id,
    username: user.username,
    firstName: user.firstName,
    lastName: user.lastName,
    createdAt: user.createdAt.toISOString(),
  };
}

// Perform a bcrypt comparison even when the username does not exist.
// This reduces the obvious timing difference between unknown and known usernames.
const dummyHashPromise = bcrypt.hash(
  randomBytes(32).toString("hex"),
  env.BCRYPT_ROUNDS,
);

export async function authenticateAndCreateSession(
  credentials: LoginRequest,
  metadata: SessionMetadata,
): Promise<CreatedSession> {
  const username = credentials.username.trim().toLowerCase();
  const user = await prisma.user.findUnique({ where: { username } });
  const hashToCompare = user?.passwordHash ?? (await dummyHashPromise);
  const passwordMatches = await verifyPassword(credentials.password, hashToCompare);

  if (!user || !user.isActive || !passwordMatches) {
    throw ApiError.invalidCredentials();
  }

  const token = createSessionToken();
  const tokenHash = hashSessionToken(token);
  const expiresAt = addDays(new Date(), env.SESSION_TTL_DAYS);

  await prisma.session.create({
    data: {
      tokenHash,
      userId: user.id,
      expiresAt,
      ipAddress: metadata.ipAddress?.slice(0, 45) ?? null,
      userAgent: metadata.userAgent?.slice(0, 500) ?? null,
    },
  });

  return {
    token,
    expiresAt,
    user: toAuthUser(user),
  };
}

export async function findSessionByToken(
  token: string,
  transport: "cookie" | "bearer",
): Promise<AuthenticatedSession | null> {
  if (!isValidSessionToken(token)) return null;

  const tokenHash = hashSessionToken(token);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!session) return null;

  if (session.expiresAt <= new Date() || !session.user.isActive) {
    await prisma.session.deleteMany({ where: { id: session.id } });
    return null;
  }

  return {
    sessionId: session.id,
    user: toAuthUser(session.user),
    transport,
  };
}

export async function revokeSession(sessionId: string): Promise<void> {
  await prisma.session.deleteMany({ where: { id: sessionId } });
}

export async function createUser(input: {
  username: string;
  firstName: string;
  lastName?: string | null;
  password: string;
}) {
  const username = input.username.trim().toLowerCase();
  const passwordHash = await hashPassword(input.password);

  return prisma.user.create({
    data: {
      username,
      firstName: input.firstName.trim(),
      lastName: input.lastName?.trim() || null,
      passwordHash,
    },
    select: {
      id: true,
      username: true,
      firstName: true,
      lastName: true,
      isActive: true,
      createdAt: true,
    },
  });
}
