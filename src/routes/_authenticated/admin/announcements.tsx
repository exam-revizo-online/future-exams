import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, Plus, Save, Trash2, Star } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { listAnnouncementsAdmin, upsertAnnouncement, deleteAnnouncement } from "@/lib/admin/admin.functions";

export const Route = createFileRoute("/_authenticated/admin/announcements")({ component: AnnouncementsPage });

type Announcement = { id: string; title: string; body: string; published: boolean; featured: boolean; published_at: string | null; created_at: string };

function AnnouncementsPage() {
  const fetchAll = useServerFn(listAnnouncementsAdmin);
  const upsert = useServerFn(upsertAnnouncement);
  const del = useServerFn(deleteAnnouncement);
  const [rows, setRows] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState({ title: "", body: "", published: false, featured: false });

  const load = useCallback(async () => {
    setLoading(true);
    try { const r = await fetchAll(); setRows(r.announcements as Announcement[]); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
    finally { setLoading(false); }
  }, [fetchAll]);
  useEffect(() => { load(); }, [load]);

  const create = async () => {
    if (!draft.title.trim() || !draft.body.trim()) return toast.error("Title and body required");
    try {
      await upsert({ data: draft });
      toast.success("Announcement saved");
      setDraft({ title: "", body: "", published: false, featured: false });
      load();
    } catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
  };

  const togglePublish = async (a: Announcement) => {
    try { await upsert({ data: { id: a.id, title: a.title, body: a.body, published: !a.published, featured: a.featured } }); load(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
  };
  const toggleFeatured = async (a: Announcement) => {
    try { await upsert({ data: { id: a.id, title: a.title, body: a.body, published: a.published, featured: !a.featured } }); load(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
  };
  const remove = async (id: string) => {
    if (!confirm("Delete this announcement?")) return;
    try { await del({ data: { id } }); toast.success("Deleted"); load(); }
    catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); }
  };

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Announcements & featured content</h1>

      <section className="rounded-2xl border border-white/10 bg-card/40 p-4 space-y-3">
        <h2 className="text-sm font-medium">New announcement</h2>
        <Input placeholder="Title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
        <Textarea placeholder="Body (plain text or markdown)" rows={4} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} />
        <div className="flex items-center gap-3 text-sm">
          <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={draft.published} onChange={(e) => setDraft({ ...draft, published: e.target.checked })} /> Publish now</label>
          <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={draft.featured} onChange={(e) => setDraft({ ...draft, featured: e.target.checked })} /> Featured</label>
          <Button size="sm" onClick={create}><Plus className="h-3.5 w-3.5 mr-1" /> Create</Button>
        </div>
      </section>

      {loading ? <div className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Loading…</div> : (
        <div className="space-y-2">
          {rows.map((a) => (
            <div key={a.id} className="rounded-xl border border-white/10 bg-card/30 p-4">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-medium">{a.title}</h3>
                    {a.featured && <Badge variant="secondary">Featured</Badge>}
                    <Badge variant={a.published ? "default" : "outline"}>{a.published ? "Published" : "Draft"}</Badge>
                  </div>
                  <p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">{a.body}</p>
                  <p className="text-xs text-muted-foreground mt-2">{new Date(a.created_at).toLocaleString()}</p>
                </div>
                <div className="flex gap-1 shrink-0">
                  <Button size="sm" variant="ghost" onClick={() => toggleFeatured(a)} title="Toggle featured"><Star className={`h-3.5 w-3.5 ${a.featured ? "fill-current text-yellow-400" : ""}`} /></Button>
                  <Button size="sm" variant="ghost" onClick={() => togglePublish(a)}><Save className="h-3.5 w-3.5 mr-1" />{a.published ? "Unpublish" : "Publish"}</Button>
                  <Button size="sm" variant="ghost" className="text-destructive" onClick={() => remove(a.id)}><Trash2 className="h-3.5 w-3.5" /></Button>
                </div>
              </div>
            </div>
          ))}
          {rows.length === 0 && <div className="rounded-xl border border-white/10 bg-card/20 p-6 text-center text-sm text-muted-foreground">No announcements yet.</div>}
        </div>
      )}
    </div>
  );
}
