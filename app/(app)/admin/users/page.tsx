import type { Metadata } from "next";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/dal/auth";
import { getUsersForAdmin } from "@/lib/dal/users";
import { RoleSelect } from "@/components/app/role-select";
import { Avatar } from "@/components/ui/badges";
import { Card, PageHeader, SkeletonList } from "@/components/ui/misc";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Users" };

export default function AdminUsersPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Users" description="Everyone with an account. Admins can see and manage every project." />
      <Suspense fallback={<SkeletonList rows={5} label="Loading users" />}>
        <UserTable />
      </Suspense>
    </div>
  );
}

async function UserTable() {
  // requireAdmin() inside getUsersForAdmin calls forbidden() for non-admins,
  // which renders app/forbidden.tsx with a 403.
  const users = await getUsersForAdmin();
  const me = await getCurrentUser();

  return (
    <Card className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-zinc-200 bg-zinc-50 text-xs text-zinc-500 uppercase">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">
              Name
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Joined
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Last active
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Role
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-zinc-100">
          {users.map((u) => (
            <tr key={u.id}>
              <td className="px-4 py-3">
                <div className="flex items-center gap-3">
                  <Avatar user={u} size="sm" />
                  <div>
                    <p className="font-medium text-zinc-900">
                      {u.name} {u.id === me?.id && <span className="text-xs font-normal text-zinc-400">(you)</span>}
                    </p>
                    <p className="text-xs text-zinc-500">{u.email}</p>
                  </div>
                </div>
              </td>
              <td className="px-4 py-3 text-zinc-500">{formatDate(u.createdAt)}</td>
              <td className="px-4 py-3 text-zinc-500">{u.lastActiveAt ? formatDate(u.lastActiveAt) : "Never"}</td>
              <td className="px-4 py-3">
                <RoleSelect userId={u.id} role={u.role} name={u.name} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
