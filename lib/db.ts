import mongoose from "mongoose";

declare global {
  // eslint-disable-next-line no-var
  var _mongooseCache:
    | {
        conn: typeof mongoose | null;
        promise: Promise<typeof mongoose> | null;
      }
    | undefined;
}

const cached = global._mongooseCache ?? (global._mongooseCache = { conn: null, promise: null });

export const INTENDED_DB_NAME = "stylesense";

export interface MongoUriDiagnostics {
  present: boolean;
  isSrv: boolean;
  hasSingleAtSeparator: boolean;
  hasValidAtlasHost: boolean;
  databaseName: string | null;
  hasQueryParams: boolean;
  hasWhitespaceOrQuotes: boolean;
  hasAngleBracketPlaceholder: boolean;
  hasUnencodedPasswordChars: boolean;
  warnings: string[];
}

/**
 * Inspects MONGODB_URI structure WITHOUT ever logging or returning usernames,
 * passwords, or the raw connection string.
 */
export function inspectMongoUri(rawUri: string | undefined | null): MongoUriDiagnostics {
  if (!rawUri) {
    return {
      present: false,
      isSrv: false,
      hasSingleAtSeparator: false,
      hasValidAtlasHost: false,
      databaseName: null,
      hasQueryParams: false,
      hasWhitespaceOrQuotes: false,
      hasAngleBracketPlaceholder: false,
      hasUnencodedPasswordChars: false,
      warnings: ["MONGODB_URI is not configured."],
    };
  }

  const trimmed = rawUri.trim();
  const hasWhitespaceOrQuotes =
    rawUri !== trimmed || /^["']|["']$/.test(trimmed) || /\s/.test(trimmed);
  const isSrv = trimmed.startsWith("mongodb+srv://");
  const withoutScheme = trimmed.replace(/^mongodb(\+srv)?:\/\//, "");
  const atParts = withoutScheme.split("@");
  const hasSingleAtSeparator = atParts.length === 2;

  let hasValidAtlasHost = false;
  let databaseName: string | null = null;
  let hasQueryParams = false;
  let hasAngleBracketPlaceholder = false;
  let hasUnencodedPasswordChars = false;

  if (hasSingleAtSeparator) {
    const [userinfo, hostAndPath] = atParts;
    const slashIdx = hostAndPath.indexOf("/");
    const hostPort = slashIdx === -1 ? hostAndPath.split("?")[0] : hostAndPath.slice(0, slashIdx);
    const afterHost =
      slashIdx === -1
        ? hostAndPath.includes("?")
          ? "?" + hostAndPath.split("?").slice(1).join("?")
          : ""
        : hostAndPath.slice(slashIdx + 1);
    const [rawDb, rawQuery] = afterHost.split("?");

    hasValidAtlasHost = /^[a-z0-9.-]+\.mongodb\.net$/i.test(hostPort);
    databaseName = rawDb && rawDb.trim().length > 0 ? rawDb.trim() : null;
    hasQueryParams = Boolean(rawQuery && rawQuery.trim().length > 0);

    const colonIdx = userinfo.indexOf(":");
    const password = colonIdx === -1 ? "" : userinfo.slice(colonIdx + 1);
    hasAngleBracketPlaceholder = /[<>]/.test(userinfo);
    hasUnencodedPasswordChars = /[:/?#[\]@ ]/.test(password);
  } else {
    hasAngleBracketPlaceholder = /[<>]/.test(withoutScheme);
  }

  const warnings: string[] = [];
  if (!isSrv) warnings.push("URI does not begin with mongodb+srv://.");
  if (hasWhitespaceOrQuotes) warnings.push("URI contains quotes or whitespace.");
  if (!hasSingleAtSeparator) {
    warnings.push(
      "URI userinfo/host separator is malformed (if your password contains '@', URL-encode it as %40)."
    );
  }
  if (hasAngleBracketPlaceholder) {
    warnings.push(
      "URI credentials contain literal '<' or '>' angle-bracket characters (placeholder brackets must be removed)."
    );
  }
  if (hasUnencodedPasswordChars) {
    warnings.push(
      "Password appears to contain unencoded RFC-3986 special characters (encode with encodeURIComponent)."
    );
  }
  if (!databaseName) {
    warnings.push(
      `URI omits a database path (expected /${INTENDED_DB_NAME}); Mongoose will default explicitly to '${INTENDED_DB_NAME}'.`
    );
  } else if (databaseName !== INTENDED_DB_NAME) {
    warnings.push(
      `URI database path is '/${databaseName}', whereas StyleSense AI expects '/${INTENDED_DB_NAME}'.`
    );
  }
  if (!hasQueryParams) {
    warnings.push(
      "URI has no query parameters (recommended: ?retryWrites=true&w=majority&appName=Cluster0)."
    );
  }

  return {
    present: true,
    isSrv,
    hasSingleAtSeparator,
    hasValidAtlasHost,
    databaseName,
    hasQueryParams,
    hasWhitespaceOrQuotes,
    hasAngleBracketPlaceholder,
    hasUnencodedPasswordChars,
    warnings,
  };
}

/**
 * Produces a safe, actionable error summary without exposing credentials or URIs.
 */
export function sanitizeMongoError(err: unknown, uriDiag?: MongoUriDiagnostics): string {
  const msg = err instanceof Error ? err.message : String(err ?? "Unknown database error");
  const code = (err as { code?: number })?.code;

  if (code === 8000 || /bad auth|authentication failed/i.test(msg)) {
    const hints: string[] = [
      "MongoDB Atlas rejected the SCRAM authentication handshake (Error 8000 / bad auth).",
    ];
    if (uriDiag?.hasAngleBracketPlaceholder) {
      hints.push(
        "Detected '<' or '>' brackets in your URI credentials—remove placeholder brackets around the password."
      );
    }
    if (uriDiag?.hasUnencodedPasswordChars) {
      hints.push("URL-encode any special characters in the password (e.g. '@', ':', '/', '?').");
    }
    hints.push(
      "Verify the Database Access username & password in MongoDB Atlas (Security -> Database Access) match .env.local."
    );
    return hints.join(" ");
  }

  if (/ENOTFOUND|querySrv/i.test(msg)) {
    return "Unable to resolve MongoDB Atlas SRV hostname. Verify cluster hostname and DNS connectivity.";
  }

  if (/Server selection timed out|ReplicaSetNoPrimary|ETIMEDOUT/i.test(msg)) {
    return "Timed out reaching MongoDB Atlas Cluster0. Verify Atlas Network Access allows your current IP address.";
  }

  // Strip any accidental credential fragment from arbitrary driver messages
  return msg.replace(/mongodb(\+srv)?:\/\/[^\s@]+@/gi, "mongodb+srv://***:***@");
}

export async function connectDB(): Promise<typeof mongoose> {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is not configured.");
  }

  // Reuse cached connection only if actively connected (readyState === 1)
  if (cached.conn && cached.conn.connection.readyState === 1) {
    return cached.conn;
  }

  const diag = inspectMongoUri(uri);

  if (!cached.promise) {
    cached.promise = mongoose.connect(uri, {
      dbName: diag.databaseName || INTENDED_DB_NAME,
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
    });
  }

  try {
    cached.conn = await cached.promise;
    return cached.conn;
  } catch (err) {
    cached.promise = null;
    cached.conn = null;
    throw new Error(sanitizeMongoError(err, diag));
  }
}

export async function disconnectDB(): Promise<void> {
  cached.promise = null;
  if (cached.conn) {
    await mongoose.disconnect();
    cached.conn = null;
  }
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI && process.env.MONGODB_URI.trim().length > 0);
}
