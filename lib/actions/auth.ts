"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { revalidateTag, updateTag } from "next/cache";
import { after } from "next/server";
import { connectDB } from "../db";
import { User } from "../models";
import { createSession, deleteSession } from "../session";
import { tags } from "../cache-tags";
import { loginSchema, parseFormData, registerSchema, safeRedirectPath } from "../validation";
import type { FormState } from "../types";

// Compared against when the email doesn't exist, so a wrong email takes as long as a
// wrong password. Otherwise response time would reveal which emails have accounts.
let dummyHash: string | undefined;
const getDummyHash = () => (dummyHash ??= bcrypt.hashSync("not-a-real-password", 10));

function markActive(userId: string) {
  // after(): runs once the response has been sent, so the user doesn't wait for this write.
  after(async () => {
    await User.updateOne({ _id: userId }, { lastActiveAt: new Date() });
  });
}

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseFormData(loginSchema, formData);
  if (!parsed.success) return parsed.state;
  const { email, password } = parsed.data;

  await connectDB();
  const user = await User.findOne({ email }).select("+passwordHash");
  const passwordOk = await bcrypt.compare(password, user?.passwordHash ?? getDummyHash());

  if (!user || !passwordOk) {
    // One message for both cases: don't reveal whether the email is registered.
    return { status: "error", message: "Incorrect email or password.", values: { email } };
  }

  await createSession(String(user._id));
  markActive(String(user._id));
  // redirect() throws, so it must stay outside any try/catch.
  redirect(safeRedirectPath(formData.get("from")));
}

export async function register(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = parseFormData(registerSchema, formData);
  if (!parsed.success) return parsed.state;
  const { name, email, password } = parsed.data;

  await connectDB();
  const emailTaken: FormState = {
    status: "error",
    fieldErrors: { email: ["An account with this email already exists."] },
    values: { name, email },
  };
  if (await User.exists({ email })) return emailTaken;

  // The first account becomes the admin, so a fresh install can be managed.
  const isFirstUser = (await User.estimatedDocumentCount()) === 0;

  let userId: string;
  try {
    const user = await User.create({
      name,
      email,
      passwordHash: await bcrypt.hash(password, 10),
      role: isFirstUser ? "admin" : "member",
    });
    userId = String(user._id);
  } catch (error) {
    // Two sign-ups with the same email at the same moment: the unique index catches it.
    if ((error as { code?: number }).code === 11000) return emailTaken;
    throw error;
  }

  // updateTag: the admin user list must show the new user right away.
  updateTag(tags.users);
  // revalidateTag with "max": the landing-page numbers can be a little stale; refresh in the background.
  revalidateTag(tags.publicStats, "max");

  await createSession(userId);
  markActive(userId);
  redirect("/dashboard");
}

export async function logout() {
  await deleteSession();
  redirect("/login");
}
