import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { connectDB } from "@/lib/db";
import { checkPersistentRateLimit } from "@/lib/rate-limit";
import { User } from "@/models/User";
import { LoginSchema } from "@/lib/validators";

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 days
  },
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = LoginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        // Fail-closed rate limit on login attempts per email (10 attempts / 15 min)
        const limit = await checkPersistentRateLimit(
          `login:${parsed.data.email}`,
          10,
          15 * 60 * 1000,
          { failClosed: true }
        );
        if (!limit.allowed) return null;

        await connectDB();
        const user = await User.findOne({ email: parsed.data.email }).select("+passwordHash");
        if (!user) return null;

        // Block suspended users cleanly at sign-in
        if (user.status === "suspended") return null;

        const isValid = await bcrypt.compare(parsed.data.password, user.passwordHash);
        if (!isValid) return null;

        return {
          id: user._id.toString(),
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status ?? "active",
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: string }).role ?? "user";
        token.status = (user as { status?: string }).status ?? "active";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = String(token.id ?? "");
        (session.user as { role?: string }).role = String(token.role ?? "user");
        (session.user as { status?: string }).status = String(token.status ?? "active");
      }
      return session;
    },
  },
});

export async function getCurrentUser() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const status = (session.user as { status?: string }).status ?? "active";
  if (status === "suspended") return null;

  return {
    id: session.user.id,
    name: session.user.name ?? "",
    email: session.user.email ?? "",
    role: ((session.user as { role?: string }).role ?? "user") as "user" | "admin",
    status: status as "active" | "suspended",
  };
}
