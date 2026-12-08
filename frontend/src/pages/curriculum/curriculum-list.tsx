import React, { useEffect, useState } from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Banner } from '@/components/shared/banner';
import { BookOpen, Plus } from 'lucide-react';
import { apiDownload, apiGet, apiSend, DEFAULT_COLLEGE_ID, getErrorMessage, rowsOf, SpringPage } from '@/lib/api';
import { apiClient } from '@/lib/axios';
import { useAuth } from '@/hooks/use-auth';

interface Programme { id: string; name: string; collegeId: string; }
interface Topic { id: string; topicName: string; description?: string; }
interface Material { id: string; title: string; fileName?: string; fileType?: string; externalUrl?: string; }
interface ModuleRow {
  id: string;
  curriculumVersionId: string;
  dayNumber: number;
  title: string;
  durationHours?: number;
  objectives?: string;
  teachingNotes?: string;
  topics?: Topic[];
  materials?: Material[];
}

export const CurriculumListPage: React.FC = () => {
  const { user, hasRole } = useAuth();
  const canManage = hasRole(['VENDOR_ADMIN', 'COLLEGE_ADMIN']);
  const canEdit = hasRole(['VENDOR_ADMIN', 'COLLEGE_ADMIN', 'TEACHER']);
  const canUpload = canEdit;
  const [programmes, setProgrammes] = useState<Programme[]>([]);
  const [programmeId, setProgrammeId] = useState('');
  const [modules, setModules] = useState<ModuleRow[]>([]);
  const [versionId, setVersionId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<ModuleRow | null>(null);
  const [programmeOpen, setProgrammeOpen] = useState(false);
  const [programmeName, setProgrammeName] = useState('Communication Skills Development Programme');
  const [editingId, setEditingId] = useState('');
  const [form, setForm] = useState({ dayNumber: '1', title: '', objectives: '', teachingNotes: '' });

  const loadModules = async (id: string) => {
    const rows = await apiGet<ModuleRow[]>(`/curriculum/programmes/${id}/modules`);
    setModules(rows ?? []);
    setVersionId(rows?.[0]?.curriculumVersionId ?? '');
  };

  const load = async () => {
    try {
      const page = await apiGet<SpringPage<Programme>>('/programmes', { page: 0, size: 20 });
      const next = rowsOf(page);
      setProgrammes(next);
      const id = programmeId || next[0]?.id || '';
      if (id) {
        setProgrammeId(id);
        await loadModules(id);
      }
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  useEffect(() => { load(); }, []);

  const ensureVersion = async () => {
    const version = await apiSend<{ id: string }>('post', `/curriculum/programmes/${programmeId}/versions`);
    setVersionId(version.id);
    return version.id;
  };

  const saveModule = async () => {
    const body = {
      dayNumber: Number(form.dayNumber),
      title: form.title,
      durationHours: 3,
      objectives: form.objectives,
      teachingNotes: form.teachingNotes,
    };
    try {
      if (editingId) {
        await apiSend('put', `/curriculum/modules/${editingId}`, body);
        setNotice('Day updated.');
      } else {
        const id = versionId || await ensureVersion();
        await apiSend('post', `/curriculum/versions/${id}/modules`, body);
        setNotice('Day added to the curriculum.');
      }
      setOpen(false);
      setEditingId('');
      await loadModules(programmeId);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const removeModule = async (moduleRow: ModuleRow) => {
    if (!window.confirm(`Delete day ${moduleRow.dayNumber}: ${moduleRow.title}?`)) return;
    try {
      await apiSend('delete', `/curriculum/modules/${moduleRow.id}`);
      setNotice('Day removed.');
      await loadModules(programmeId);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const startEdit = (moduleRow: ModuleRow) => {
    setEditingId(moduleRow.id);
    setForm({
      dayNumber: String(moduleRow.dayNumber),
      title: moduleRow.title,
      objectives: moduleRow.objectives || '',
      teachingNotes: moduleRow.teachingNotes || '',
    });
    setOpen(true);
  };

  const publish = async () => {
    try {
      const id = versionId || await ensureVersion();
      await apiSend('post', `/curriculum/versions/${id}/publish`);
      setNotice('Curriculum version published.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const createProgramme = async () => {
    try {
      await apiSend('post', '/programmes', {
        collegeId: user?.collegeId || DEFAULT_COLLEGE_ID,
        name: programmeName,
        level: 'Beginner',
        totalHours: 30,
        defaultBatchSize: 40,
      });
      setProgrammeOpen(false);
      setNotice('Programme created with a draft curriculum.');
      setProgrammeId('');
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  const viewModule = async (moduleRow: ModuleRow) => {
    try {
      const detail = await apiGet<ModuleRow>(`/curriculum/modules/${moduleRow.id}`);
      setSelected(detail);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Curriculum" description={canEdit ? 'Trainers and admins can add, edit, and delete days. Students can read the plan.' : 'The 30-hour beginner communication skills plan. You can read it. Changes are made by your trainer or an admin.'}>
        {canManage && <Button variant="outline" size="sm" onClick={() => setProgrammeOpen(true)}>New programme</Button>}
        {canManage && <Button variant="outline" size="sm" onClick={publish} disabled={!programmeId}>Publish</Button>}
        {canEdit && <Button size="sm" onClick={() => { setEditingId(''); setForm({ dayNumber: String(modules.length + 1), title: '', objectives: '', teachingNotes: '' }); setOpen(true); }} disabled={!programmeId}><Plus className="mr-2 h-4 w-4" /> Add day</Button>}
      </PageHeader>
      <Banner error={error} notice={notice} />
      <div className="flex flex-wrap items-center gap-3">
        <Label htmlFor="programme-filter">Programme</Label>
        <Select value={programmeId} onValueChange={async (id) => { setProgrammeId(id); await loadModules(id); }}>
          <SelectTrigger id="programme-filter" className="w-full sm:w-80"><SelectValue placeholder="Choose programme" /></SelectTrigger>
          <SelectContent>{programmes.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent>
        </Select>
        <Badge variant="outline">{modules.length} days</Badge>
      </div>
      {modules.length === 0 && <p className="text-sm text-muted-foreground">This programme has no days yet. Add the first day.</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {modules.map((moduleRow) => (
          <Card key={moduleRow.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-primary">Day {moduleRow.dayNumber}</span>
                <span className="text-xs text-muted-foreground">{moduleRow.durationHours || 3} hours</span>
              </div>
              <CardTitle className="text-base">{moduleRow.title}</CardTitle>
              <CardDescription>{moduleRow.objectives}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => viewModule(moduleRow)}><BookOpen className="mr-2 h-4 w-4" /> Open day</Button>
              {canEdit && <Button size="sm" variant="outline" onClick={() => startEdit(moduleRow)}>Edit</Button>}
              {canEdit && <Button size="sm" variant="destructive" onClick={() => removeModule(moduleRow)}>Delete</Button>}
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editingId ? 'Edit this day' : 'Add a curriculum day'}</DialogTitle></DialogHeader>
          <div className="grid gap-2">
            <Label>Day number</Label><Input value={form.dayNumber} onChange={(e) => setForm({ ...form, dayNumber: e.target.value })} />
            <Label>Title</Label><Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            <Label>Objectives</Label><Textarea value={form.objectives} onChange={(e) => setForm({ ...form, objectives: e.target.value })} />
            <Label>Teaching notes</Label><Textarea value={form.teachingNotes} onChange={(e) => setForm({ ...form, teachingNotes: e.target.value })} />
          </div>
          <DialogFooter><Button onClick={saveModule} disabled={!form.title}>Save day</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={programmeOpen} onOpenChange={setProgrammeOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>New programme</DialogTitle></DialogHeader>
          <Label>Name</Label>
          <Input value={programmeName} onChange={(e) => setProgrammeName(e.target.value)} />
          <DialogFooter><Button onClick={createProgramme}>Create</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(selected)} onOpenChange={(value) => !value && setSelected(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Day {selected?.dayNumber}: {selected?.title}</DialogTitle></DialogHeader>
          <p className="text-sm">{selected?.objectives}</p>
          <p className="text-sm text-muted-foreground">{selected?.teachingNotes}</p>
          <div className="text-sm">
            {(selected?.topics ?? []).map((topic) => <p key={topic.id}>• {topic.topicName}</p>)}
          </div>
          <div className="space-y-2 text-sm">
            <p className="font-medium">Materials</p>
            {(selected?.materials ?? []).length === 0 && <p className="text-muted-foreground">No notes or links for this day yet.</p>}
            {(selected?.materials ?? []).map((material) => (
              <div key={material.id} className="flex items-center justify-between gap-2">
                <span>{material.title}</span>
                {material.externalUrl ? (
                  <a className="text-primary underline" href={material.externalUrl} target="_blank" rel="noreferrer">Open link</a>
                ) : (
                  <Button size="sm" variant="outline" onClick={() => apiDownload(`/curriculum/materials/${material.id}/file`, material.fileName || 'material')}>Download</Button>
                )}
              </div>
            ))}
            {canUpload && selected && (
              <div className="grid gap-2 border-t pt-3">
                <Label>Upload a file</Label>
                <Input type="file" accept=".pdf,.docx,.png,.jpg,.jpeg,.txt" onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (!file || !selected) return;
                  const body = new FormData();
                  body.append('title', file.name);
                  body.append('file', file);
                  try {
                    await apiClient.post(`/curriculum/modules/${selected.id}/materials`, body);
                    setNotice('Material uploaded.');
                    await viewModule(selected);
                  } catch (err) {
                    setError(getErrorMessage(err));
                  }
                }} />
                <Label>Or add a link</Label>
                <Button variant="outline" onClick={async () => {
                  const url = window.prompt('Reference link');
                  if (!url || !selected) return;
                  try {
                    await apiSend('post', `/curriculum/modules/${selected.id}/links?title=${encodeURIComponent('Reference')}&url=${encodeURIComponent(url)}`);
                    setNotice('Link added.');
                    await viewModule(selected);
                  } catch (err) {
                    setError(getErrorMessage(err));
                  }
                }}>Add link</Button>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
