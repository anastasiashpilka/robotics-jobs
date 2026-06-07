"use server";

import { signIn } from "@/auth";
import { AuthError } from "next-auth";

const ADMIN_EMAIL = process.env.NEXT_PUBLIC_ADMIN_EMAIL ?? "";

function roleRedirect(email: string): string {
  return ADMIN_EMAIL && email === ADMIN_EMAIL ? "/admin" : "/jobs";
}

export async function loginWithCredentials(
  email: string,
  password: string,
): Promise<{ error: string } | undefined> {
  try {
    await signIn("credentials", { email, password, redirectTo: roleRedirect(email) });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Invalid email or password." };
    }
    throw error; // re-throw NEXT_REDIRECT so Next.js handles navigation
  }
}

export async function autoLoginAfterRegister(
  email: string,
  password: string
): Promise<{ error: string } | undefined> {
  try {
    await signIn("credentials", { email, password, redirectTo: roleRedirect(email) });
  } catch (error) {
    if (error instanceof AuthError) {
      return { error: "Account created — please sign in." };
    }
    throw error;
  }
}
