import type { Metadata } from "next";
import { Suspense } from "react";
import { requireUser } from "@/lib/dal/auth";
import { PasswordForm, ProfileForm } from "@/components/app/account-forms";
import { Card, PageHeader, SkeletonList } from "@/components/ui/misc";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Settings" description="Your profile and password." />
      <div className="space-y-6">
        <Card className="p-6">
          <h2 className="mb-4 font-semibold">Profile</h2>
          <Suspense fallback={<SkeletonList rows={2} label="Loading profile" />}>
            <Profile />
          </Suspense>
        </Card>
        <Card className="p-6">
          <h2 className="mb-4 font-semibold">Password</h2>
          {/* Doesn't need any user data, so it's part of the static shell. */}
          <PasswordForm />
        </Card>
      </div>
    </div>
  );
}

async function Profile() {
  const user = await requireUser();
  return <ProfileForm name={user.name} email={user.email} />;
}
