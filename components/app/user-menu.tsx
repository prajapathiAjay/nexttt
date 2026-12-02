import { getCurrentUser } from "@/lib/dal/auth";
import { logout } from "@/lib/actions/auth";
import { Avatar, RoleBadge } from "@/components/ui/badges";
import { NavLink } from "./nav-link";

/** Reads the session, so it's rendered inside <Suspense> by the app layout. */
export async function UserMenu() {
  const user = await getCurrentUser();
  if (!user) return null;

  return (
    <div className="flex items-center gap-3">
      <div className="hidden text-right sm:block">
        <p className="text-sm font-medium text-zinc-900">{user.name}</p>
        <p className="text-xs text-zinc-500">{user.email}</p>
      </div>
      <Avatar user={user} />
      {user.role === "admin" && <RoleBadge role="admin" />}
      {/* A plain form posting to a Server Action: works even without client JavaScript. */}
      <form action={logout}>
        <button
          type="submit"
          className="rounded-md px-2 py-1 text-sm text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
        >
          Log out
        </button>
      </form>
    </div>
  );
}

/** The admin link only exists for admins. Hiding it is UX; requireAdmin() on the page is the real check. */
export async function AdminNavLink() {
  const user = await getCurrentUser();
  if (user?.role !== "admin") return null;
  return <NavLink href="/admin/users">Users</NavLink>;
}
