import { useState, useMemo } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import type { Testeingabe } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { TesteingabeDialog } from '@/components/dialogs/TesteingabeDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { StatCard } from '@/components/StatCard';
import { formatDate } from '@/lib/formatters';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  IconAlertCircle,
  IconPlus,
  IconPencil,
  IconTrash,
  IconSearch,
  IconUser,
  IconUsers,
  IconMail,
  IconPhone,
  IconCalendar,
  IconNote,
  IconUserCheck,
} from '@tabler/icons-react';

export default function DashboardOverview() {
  const { testeingabe, loading, error, fetchAll } = useDashboardData();

  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<Testeingabe | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Testeingabe | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (!search.trim()) return testeingabe;
    const q = search.toLowerCase();
    return testeingabe.filter((r) => {
      const { vorname, nachname, email, telefon, bemerkungen } = r.fields;
      return [vorname, nachname, email, telefon, bemerkungen]
        .some((v) => v && v.toLowerCase().includes(q));
    });
  }, [testeingabe, search]);

  const selected = useMemo(
    () => testeingabe.find((r) => r.record_id === selectedId) ?? null,
    [testeingabe, selectedId]
  );

  const withEmail = useMemo(() => testeingabe.filter((r) => r.fields.email).length, [testeingabe]);
  const withPhone = useMemo(() => testeingabe.filter((r) => r.fields.telefon).length, [testeingabe]);

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  async function handleDelete() {
    if (!deleteTarget) return;
    await LivingAppsService.deleteTesteingabeEntry(deleteTarget.record_id);
    if (selectedId === deleteTarget.record_id) setSelectedId(null);
    setDeleteTarget(null);
    fetchAll();
  }

  function openCreate() {
    setEditRecord(null);
    setDialogOpen(true);
  }

  function openEdit(r: Testeingabe) {
    setEditRecord(r);
    setDialogOpen(true);
  }

  const initials = (r: Testeingabe) => {
    const f = r.fields.vorname?.[0] ?? '';
    const l = r.fields.nachname?.[0] ?? '';
    return (f + l).toUpperCase() || '?';
  };

  const fullName = (r: Testeingabe) => {
    const parts = [r.fields.vorname, r.fields.nachname].filter(Boolean);
    return parts.length ? parts.join(' ') : 'Unbekannt';
  };

  const avatarColors = [
    'bg-indigo-100 text-indigo-700',
    'bg-violet-100 text-violet-700',
    'bg-sky-100 text-sky-700',
    'bg-emerald-100 text-emerald-700',
    'bg-amber-100 text-amber-700',
    'bg-rose-100 text-rose-700',
  ];

  const avatarColor = (id: string) =>
    avatarColors[id.charCodeAt(id.length - 1) % avatarColors.length];

  return (
    <div className="space-y-6">
      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Kontakte gesamt"
          value={String(testeingabe.length)}
          description="Alle Einträge"
          icon={<IconUsers size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Mit E-Mail"
          value={String(withEmail)}
          description="E-Mail hinterlegt"
          icon={<IconMail size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Mit Telefon"
          value={String(withPhone)}
          description="Telefon hinterlegt"
          icon={<IconPhone size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Vollständig"
          value={String(testeingabe.filter((r) => r.fields.vorname && r.fields.nachname && r.fields.email).length)}
          description="Name + E-Mail"
          icon={<IconUserCheck size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Header + search + add */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-0 max-w-sm">
          <IconSearch size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground shrink-0" />
          <Input
            placeholder="Kontakt suchen..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-9"
          />
        </div>
        <Button onClick={openCreate} size="sm" className="shrink-0">
          <IconPlus size={16} className="mr-1.5 shrink-0" />
          Neuer Kontakt
        </Button>
      </div>

      {/* Main workspace: list + detail */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Contact list */}
        <div className="lg:col-span-1 rounded-[24px] bg-card shadow-md overflow-hidden">
          <div className="px-5 py-3 border-b border-border flex items-center justify-between">
            <span className="text-sm font-semibold text-foreground">
              Kontakte
              {search && (
                <Badge variant="secondary" className="ml-2 text-xs">
                  {filtered.length} / {testeingabe.length}
                </Badge>
              )}
            </span>
          </div>
          <div className="divide-y divide-border overflow-y-auto max-h-[600px]">
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3 text-center px-6">
                <IconUser size={40} className="text-muted-foreground" stroke={1.5} />
                <p className="text-sm text-muted-foreground">
                  {search ? 'Keine Treffer für Ihre Suche.' : 'Noch keine Kontakte. Erstellen Sie den ersten!'}
                </p>
                {!search && (
                  <Button size="sm" variant="outline" onClick={openCreate}>
                    <IconPlus size={14} className="mr-1" />
                    Kontakt anlegen
                  </Button>
                )}
              </div>
            ) : (
              filtered.map((r) => (
                <button
                  key={r.record_id}
                  onClick={() => setSelectedId(r.record_id === selectedId ? null : r.record_id)}
                  className={`w-full flex items-center gap-3 px-5 py-3.5 text-left transition-colors hover:bg-accent/50 ${
                    selectedId === r.record_id ? 'bg-primary/5 border-l-2 border-primary' : ''
                  }`}
                >
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-semibold shrink-0 ${avatarColor(r.record_id)}`}
                  >
                    {initials(r)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-sm text-foreground truncate">{fullName(r)}</div>
                    <div className="text-xs text-muted-foreground truncate">
                      {r.fields.email ?? r.fields.telefon ?? '—'}
                    </div>
                  </div>
                  {r.fields.bemerkungen && (
                    <IconNote size={14} className="text-muted-foreground shrink-0" />
                  )}
                </button>
              ))
            )}
          </div>
        </div>

        {/* Detail panel */}
        <div className="lg:col-span-2 rounded-[24px] bg-card shadow-md overflow-hidden">
          {!selected ? (
            <div className="flex flex-col items-center justify-center h-full min-h-[300px] py-16 gap-3 text-center px-8">
              <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
                <IconUser size={28} className="text-primary" stroke={1.5} />
              </div>
              <div>
                <h3 className="font-semibold text-foreground mb-1">Kontakt auswählen</h3>
                <p className="text-sm text-muted-foreground max-w-xs">
                  Wählen Sie einen Kontakt aus der Liste, um die Details anzuzeigen und zu bearbeiten.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col h-full">
              {/* Detail header */}
              <div className="px-6 py-5 border-b border-border flex items-center gap-4">
                <div
                  className={`w-14 h-14 rounded-full flex items-center justify-center text-xl font-bold shrink-0 ${avatarColor(selected.record_id)}`}
                >
                  {initials(selected)}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-xl font-semibold text-foreground truncate">{fullName(selected)}</h2>
                  <p className="text-sm text-muted-foreground truncate">
                    {selected.fields.email ?? selected.fields.telefon ?? 'Keine Kontaktdaten'}
                  </p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => openEdit(selected)}
                    className="gap-1.5"
                  >
                    <IconPencil size={14} className="shrink-0" />
                    <span className="hidden sm:inline">Bearbeiten</span>
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setDeleteTarget(selected)}
                    className="gap-1.5 text-destructive hover:text-destructive border-destructive/30 hover:bg-destructive/5"
                  >
                    <IconTrash size={14} className="shrink-0" />
                    <span className="hidden sm:inline">Löschen</span>
                  </Button>
                </div>
              </div>

              {/* Detail body */}
              <div className="px-6 py-5 grid grid-cols-1 sm:grid-cols-2 gap-5 overflow-y-auto">
                <DetailField
                  icon={<IconUser size={15} className="text-primary shrink-0" />}
                  label="Vorname"
                  value={selected.fields.vorname}
                />
                <DetailField
                  icon={<IconUser size={15} className="text-primary shrink-0" />}
                  label="Nachname"
                  value={selected.fields.nachname}
                />
                <DetailField
                  icon={<IconMail size={15} className="text-primary shrink-0" />}
                  label="E-Mail-Adresse"
                  value={
                    selected.fields.email ? (
                      <a
                        href={`mailto:${selected.fields.email}`}
                        className="text-primary hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {selected.fields.email}
                      </a>
                    ) : undefined
                  }
                />
                <DetailField
                  icon={<IconPhone size={15} className="text-primary shrink-0" />}
                  label="Telefonnummer"
                  value={
                    selected.fields.telefon ? (
                      <a
                        href={`tel:${selected.fields.telefon}`}
                        className="text-primary hover:underline"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {selected.fields.telefon}
                      </a>
                    ) : undefined
                  }
                />
                <DetailField
                  icon={<IconCalendar size={15} className="text-primary shrink-0" />}
                  label="Geburtsdatum"
                  value={selected.fields.geburtsdatum ? formatDate(selected.fields.geburtsdatum) : undefined}
                />
                {selected.fields.bemerkungen && (
                  <div className="sm:col-span-2">
                    <DetailField
                      icon={<IconNote size={15} className="text-primary shrink-0" />}
                      label="Bemerkungen"
                      value={
                        <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">
                          {selected.fields.bemerkungen}
                        </p>
                      }
                    />
                  </div>
                )}
              </div>

              {/* Timestamps */}
              <div className="mt-auto px-6 py-4 border-t border-border flex flex-wrap gap-4">
                <span className="text-xs text-muted-foreground">
                  Erstellt: {formatDate(selected.createdat)}
                </span>
                {selected.updatedat && (
                  <span className="text-xs text-muted-foreground">
                    Aktualisiert: {formatDate(selected.updatedat)}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Dialogs */}
      <TesteingabeDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSubmit={async (fields) => {
          if (editRecord) {
            await LivingAppsService.updateTesteingabeEntry(editRecord.record_id, fields);
          } else {
            await LivingAppsService.createTesteingabeEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editRecord?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['Testeingabe']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Testeingabe']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Kontakt löschen"
        description={`Möchten Sie "${fullName(deleteTarget!)}" wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function DetailField({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value?: React.ReactNode | string;
}) {
  return (
    <div className="flex gap-3">
      <div className="mt-0.5">{icon}</div>
      <div className="min-w-0 flex-1">
        <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-0.5">{label}</div>
        {value != null ? (
          typeof value === 'string' ? (
            <div className="text-sm font-medium text-foreground">{value}</div>
          ) : (
            value
          )
        ) : (
          <div className="text-sm text-muted-foreground">—</div>
        )}
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-2xl" />
        ))}
      </div>
      <div className="flex gap-3">
        <Skeleton className="h-9 flex-1 max-w-sm rounded-lg" />
        <Skeleton className="h-9 w-36 rounded-lg" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Skeleton className="h-[500px] rounded-[24px]" />
        <Skeleton className="lg:col-span-2 h-[500px] rounded-[24px]" />
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>
        Erneut versuchen
      </Button>
    </div>
  );
}
