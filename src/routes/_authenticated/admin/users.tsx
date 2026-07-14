import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, Search, ShieldPlus, ShieldMinus } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { listUsers, grantUserRole, revokeUserRole } from "@/lib/admin/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/users")({
  component: UsersPage,
});

type User = { id: string; username: string | null; display_name: string | null; qualification: string | null; exam_board: string | null; account_status: string; created_at: string; roles: string[]; };

const ROLES = ["admin", "moderator", "teacher", "content_editor"] as const;

function UsersPage() {
  const fetchUsers = useServerFn(listUsers);
  const grant = useServerFn(grantUserRole);
  const revoke = useServerFn(revokeUserRole);
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetchUsers({ data: { search: search || undefined, limit: 100 } });
      setUsers(r.users as User[]);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed to load"); }
    finally { setLoading(false); }
  }, [fetchUsers, search]);

  useEffect(() => { load(); }, [load]);

  const handleGrant = async (userId: string, role: typeof ROLES[number]) => {
    try { await grant({ data: { userId, role } }); toast.success(`Granted ${role}`); load(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
  };
  const handleRevoke = async (userId: string, role: string) => {
    try { await revoke({ data: { userId, role: role as typeof ROLES[number] } }); toast.success(`Revoked ${role}`); load(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">Users & roles</h1>
        <form onSubmit={(e) => { e.preventDefault(); load(); }} className="flex items-center gap-2">
          <div className="relative"><Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search users…" className="pl-8 w-64" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Button type="submit" variant="outline" size="sm">Search</Button>
        </form>
      </div>
      {loading ? <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div> : (
        <div className="rounded-xl border border-white/10 bg-card/30 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-white/5 text-xs uppercase tracking-wide text-muted-foreground">
              <tr><th className="text-left p-3">User</th><th className="text-left p-3">Status</th><th className="text-left p-3">Roles</th><th className="text-right p-3">Actions</th></tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-t border-white/5 align-top">
                  <td className="p-3">
                    <div className="font-medium">{u.username || u.display_name || "—"}</div>
                    <div className="text-xs text-muted-foreground font-mono">{u.id}</div>
                    <div className="text-xs text-muted-foreground">{u.qualification || "—"} · {u.exam_board || "—"}</div>
                  </td>
                  <td className="p-3"><Badge variant={u.account_status === "active" ? "secondary" : "outline"}>{u.account_status}</Badge></td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-1">
                      {u.roles.length === 0 && <span className="text-xs text-muted-foreground">student</span>}
                      {u.roles.map((r) => (
                        <button key={r} onClick={() => handleRevoke(u.id, r)} className="group inline-flex items-center gap-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 px-2 py-0.5 text-xs hover:bg-red-500/15 hover:border-red-500/30 hover:text-red-300" title="Revoke">
                          <ShieldMinus className="h-3 w-3" />{r}
                        </button>
                      ))}
                    </div>
                  </td>
                  <td className="p-3 text-right">
                    <div className="inline-flex flex-wrap gap-1 justify-end">
                      {ROLES.filter((r) => !u.roles.includes(r)).map((r) => (
                        <Button key={r} size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => handleGrant(u.id, r)}>
                          <ShieldPlus className="h-3 w-3 mr-1" />{r}
                        </Button>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && <tr><td colSpan={4} className="p-6 text-center text-sm text-muted-foreground">No users found.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
