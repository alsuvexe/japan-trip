import { useEffect, useState } from 'react';
import {
  ShieldCheck, Plane, Building2, FileText, FolderOpen,
  PlusCircle, Pencil, Trash2, X, Save, Search,
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Modal from '../Modal';
import { useReadOnly } from '../../lib/ReadOnlyContext';
import { type FileAttachment, parseAttachments, deleteAttachmentFile } from '../../lib/attachments';
import { AttachmentsEditor, AttachmentViewer, useActivityAttachments } from '../Attachments';
import MarkdownRenderer from '../MarkdownRenderer';

interface TravelDocument {
  id: string;
  category: string;
  title: string;
  reference: string | null;
  notes: string | null;
  attachments: FileAttachment[] | null;
  sort_order: number;
  created_at: string;
}

const CATEGORIES = [
  { id: 'seguro', label: 'Seguro de viaje', icon: ShieldCheck, color: '#0e7490', bg: '#e0f2fe', border: '#bae6fd' },
  { id: 'visado', label: 'Visados / Entrada', icon: FileText, color: '#be185d', bg: '#fce7f3', border: '#fbcfe8' },
  { id: 'vuelos', label: 'Vuelos y transporte', icon: Plane, color: '#ea580c', bg: '#ffedd5', border: '#fed7aa' },
  { id: 'alojamiento', label: 'Alojamiento', icon: Building2, color: '#15803d', bg: '#dcfce7', border: '#bbf7d0' },
  { id: 'otros', label: 'Otros', icon: FolderOpen, color: '#64748b', bg: '#f1f5f9', border: '#e2e8f0' },
];

const EMPTY_DOC = { category: 'seguro', title: '', reference: '', notes: '' };

function CategoryBadge({ category }: { category: string }) {
  const cat = CATEGORIES.find((c) => c.id === category) || CATEGORIES[4];
  const Icon = cat.icon;
  return (
    <span
      className="inline-flex items-center gap-1.5 text-[10px] font-bold px-2 py-0.5 rounded-md border shrink-0"
      style={{ color: cat.color, background: cat.bg, borderColor: cat.border }}
    >
      <Icon size={10} /> {cat.label}
    </span>
  );
}

function DocumentForm({ initial, initialAttachments, onSave, onCancel, saving }: {
  initial: typeof EMPTY_DOC;
  initialAttachments: FileAttachment[];
  onSave: (data: typeof EMPTY_DOC, attachments: FileAttachment[]) => Promise<void>;
  onCancel: () => void;
  saving: boolean;
}) {
  const [form, setForm] = useState(initial);
  const attach = useActivityAttachments(initialAttachments);

  return (
    <div className="space-y-4">
      <div>
        <label className="text-xs font-semibold mb-2 block" style={{ color: '#475569' }}>Categoria</label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {CATEGORIES.map((cat) => {
            const Icon = cat.icon;
            const active = form.category === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setForm({ ...form, category: cat.id })}
                className={`flex items-center gap-2 p-2.5 rounded-xl border transition-all text-xs font-medium ${active ? 'border-transparent' : 'border-slate-300 hover:border-slate-400'}`}
                style={active
                  ? { background: cat.bg, color: cat.color, borderColor: cat.border }
                  : { color: '#475569' }}
              >
                <Icon size={13} /> {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="text-xs font-semibold mb-1 block" style={{ color: '#475569' }}>Titulo *</label>
          <input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Ej: Seguro AXA, Visa Japon..."
            className="japan-input"
            autoFocus
            onKeyDown={(e) => { if (e.key === 'Enter' && form.title.trim()) attach.uploadAll().then((a) => onSave(form, a)); }}
          />
        </div>
        <div>
          <label className="text-xs font-semibold mb-1 block" style={{ color: '#475569' }}>Referencia / Localizador</label>
          <input
            value={form.reference}
            onChange={(e) => setForm({ ...form, reference: e.target.value })}
            placeholder="Nº de poliza, localizador, ID..."
            className="japan-input"
          />
        </div>
      </div>

      <div>
        <label className="text-xs font-semibold mb-1 block" style={{ color: '#475569' }}>Notas rapidas</label>
        <textarea
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          rows={3}
          placeholder="Telefono de asistencia 24h, fechas de validez, recordatorios..."
          className="japan-input resize-y"
        />
      </div>

      <div>
        <label className="text-xs font-semibold mb-2 block" style={{ color: '#475569' }}>Archivos adjuntos</label>
        <AttachmentsEditor state={attach} />
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <button onClick={onCancel} className="japan-btn border border-slate-300 hover:bg-slate-100 gap-2" style={{ color: '#475569' }}>
          <X size={15} /> Cancelar
        </button>
        <button
          onClick={() => attach.uploadAll().then((a) => onSave(form, a))}
          disabled={!form.title.trim() || saving || attach.uploading}
          className="japan-btn-primary gap-2 disabled:opacity-40"
        >
          <Save size={15} /> {attach.uploading ? 'Subiendo...' : saving ? 'Guardando...' : 'Guardar'}
        </button>
      </div>
    </div>
  );
}

export default function Documentacion() {
  const isReadOnly = useReadOnly();
  const [docs, setDocs] = useState<TravelDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<TravelDocument | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    supabase.from('travel_documents').select('*')
      .order('sort_order').order('created_at')
      .then(({ data }) => {
        if (data) setDocs(data);
        setLoading(false);
      });
  }, []);

  const handleSave = async (data: typeof EMPTY_DOC, attachments: FileAttachment[]) => {
    setSaving(true);
    if (editingDoc) {
      const { data: updated } = await supabase
        .from('travel_documents')
        .update({ ...data, reference: data.reference || null, notes: data.notes || null, attachments })
        .eq('id', editingDoc.id)
        .select()
        .maybeSingle();
      if (updated) setDocs((prev) => prev.map((d) => d.id === updated.id ? updated : d));
      setEditingDoc(null);
    } else {
      const { data: inserted } = await supabase
        .from('travel_documents')
        .insert({ ...data, reference: data.reference || null, notes: data.notes || null, attachments, sort_order: docs.length })
        .select()
        .maybeSingle();
      if (inserted) setDocs((prev) => [...prev, inserted]);
    }
    setSaving(false);
    setFormOpen(false);
  };

  const removeAttachment = async (doc: TravelDocument, index: number) => {
    const att = parseAttachments(doc)[index];
    if (!att) return;
    const next = parseAttachments(doc).filter((_, i) => i !== index);
    setDocs((prev) => prev.map((d) => d.id === doc.id ? { ...d, attachments: next } : d));
    await supabase.from('travel_documents').update({ attachments: next }).eq('id', doc.id);
    await deleteAttachmentFile(att.url);
  };

  const deleteDoc = async (id: string) => {
    const doc = docs.find((d) => d.id === id);
    setDocs((prev) => prev.filter((d) => d.id !== id));
    setDeleteId(null);
    await supabase.from('travel_documents').delete().eq('id', id);
    if (doc) {
      for (const att of parseAttachments(doc)) await deleteAttachmentFile(att.url);
    }
  };

  const filtered = docs
    .filter((d) => !filter || d.category === filter)
    .filter((d) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      const atts = parseAttachments(d).map((a) => a.name).join(' ');
      return `${d.title} ${d.reference || ''} ${d.notes || ''} ${atts}`.toLowerCase().includes(q);
    });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2
            className="text-3xl font-extrabold mb-2"
            style={{
              background: 'linear-gradient(90deg, #0e7490 0%, #be185d 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            Documentacion
          </h2>
          <p className="text-sm font-medium" style={{ color: '#334155' }}>
            Seguros, visados, billetes y reservas — siempre a mano
          </p>
        </div>
        {!isReadOnly && (
          <button
            onClick={() => { setEditingDoc(null); setFormOpen(true); }}
            className="flex items-center gap-2 text-sm font-semibold px-4 py-2.5 rounded-xl text-white shrink-0 transition-all hover:opacity-90"
            style={{ background: '#0f172a' }}
          >
            <PlusCircle size={15} /><span className="hidden sm:inline">Nuevo documento</span>
          </button>
        )}
      </div>

      {/* Search + category filters */}
      <div className="space-y-3">
        <div className="relative">
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: '#94a3b8' }} />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por titulo, referencia, notas..."
            className="japan-input pl-10 w-full"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setFilter(null)}
            className={`text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all ${!filter ? 'text-white border-transparent' : ''}`}
            style={!filter ? { background: '#0f172a' } : { color: '#475569', borderColor: '#cbd5e1', background: 'rgba(255,255,255,0.7)' }}
          >
            Todos ({docs.length})
          </button>
          {CATEGORIES.map((cat) => {
            const count = docs.filter((d) => d.category === cat.id).length;
            const active = filter === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setFilter(active ? null : cat.id)}
                className="text-xs font-semibold px-3 py-1.5 rounded-lg border transition-all"
                style={active
                  ? { background: cat.color, color: '#ffffff', borderColor: cat.color }
                  : { color: cat.color, background: cat.bg, borderColor: cat.border }}
              >
                {cat.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Document list */}
      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin" style={{ borderColor: 'rgba(14,116,144,0.2)', borderTopColor: '#0e7490' }} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 rounded-2xl" style={{ background: 'rgba(255,255,255,0.6)', border: '1px solid rgba(255,255,255,0.5)' }}>
          <FolderOpen size={36} style={{ color: '#94a3b8' }} className="mx-auto mb-3" />
          <p className="font-semibold mb-1" style={{ color: '#475569' }}>
            {docs.length === 0 ? 'Sin documentos guardados' : 'Sin resultados'}
          </p>
          <p className="text-sm" style={{ color: '#94a3b8' }}>
            {docs.length === 0
              ? 'Añade tus seguros, billetes y reservas para tenerlos siempre a mano.'
              : 'Prueba con otro filtro o busqueda.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((doc) => {
            const attachments = parseAttachments(doc);
            const isExpanded = expandedId === doc.id;
            return (
              <div
                key={doc.id}
                className="rounded-2xl border overflow-hidden transition-all"
                style={{ background: 'rgba(255,255,255,0.82)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)', borderColor: 'rgba(255,255,255,0.6)', boxShadow: '0 2px 12px rgba(0,0,0,0.06)' }}
              >
                <div
                  className="p-4 cursor-pointer"
                  onClick={() => setExpandedId(isExpanded ? null : doc.id)}
                >
                  <div className="flex items-start justify-between gap-2 mb-1.5">
                    <CategoryBadge category={doc.category} />
                    <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      {!isReadOnly && (
                        <>
                          <button
                            onClick={() => { setEditingDoc(doc); setFormOpen(true); }}
                            className="w-8 h-8 flex items-center justify-center hover:text-cyan-700 hover:bg-cyan-50 rounded-lg transition-all"
                            style={{ color: '#64748b' }}
                          >
                            <Pencil size={12} />
                          </button>
                          <button
                            onClick={() => setDeleteId(doc.id)}
                            className="w-8 h-8 flex items-center justify-center hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                            style={{ color: '#64748b' }}
                          >
                            <Trash2 size={12} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <p className="text-[15px] font-semibold leading-snug" style={{ color: '#0f172a' }}>{doc.title}</p>
                  {doc.reference && (
                    <p className="text-xs font-mono mt-1" style={{ color: '#64748b' }}>#{doc.reference}</p>
                  )}
                  {doc.notes && !isExpanded && (
                    <p className="text-xs mt-1.5 line-clamp-2 leading-relaxed" style={{ color: '#475569' }}>
                      {doc.notes.replace(/[#*`[\]]/g, '').replace(/\n/g, ' ')}
                    </p>
                  )}
                  {attachments.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 mt-2">
                      {attachments.map((att, i) => (
                        <a
                          key={`${att.url}-${i}`}
                          href={att.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-[11px] font-semibold bg-cyan-50 border border-cyan-200 rounded-md px-2 py-0.5 hover:bg-cyan-100 transition-colors"
                          style={{ color: '#0e7490' }}
                        >
                          <FileText size={10} className="shrink-0" />
                          <span className="max-w-[140px] truncate">{att.name}</span>
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                {isExpanded && (
                  <div className="px-4 pb-4 pt-3 border-t border-slate-100 space-y-3">
                    {doc.notes && (
                      <div className="prose-sm max-w-none">
                        <MarkdownRenderer content={doc.notes} />
                      </div>
                    )}
                    <AttachmentViewer
                      attachments={attachments}
                      onRemove={isReadOnly ? undefined : (i) => removeAttachment(doc, i)}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Create / edit modal */}
      <Modal
        isOpen={formOpen}
        onClose={() => { setFormOpen(false); setEditingDoc(null); }}
        title={editingDoc ? 'Editar documento' : 'Nuevo documento'}
        size="md"
      >
        <DocumentForm
          key={editingDoc?.id || 'new'}
          initial={editingDoc
            ? { category: editingDoc.category, title: editingDoc.title, reference: editingDoc.reference || '', notes: editingDoc.notes || '' }
            : EMPTY_DOC}
          initialAttachments={editingDoc ? parseAttachments(editingDoc) : []}
          onSave={handleSave}
          onCancel={() => { setFormOpen(false); setEditingDoc(null); }}
          saving={saving}
        />
      </Modal>

      {/* Delete confirmation */}
      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title="Eliminar documento" size="sm"
        footer={
          <div className="flex justify-end gap-2">
            <button onClick={() => setDeleteId(null)} className="japan-btn border border-slate-300 hover:bg-slate-100" style={{ color: '#475569' }}>Cancelar</button>
            <button onClick={() => deleteId && deleteDoc(deleteId)} className="japan-btn-danger gap-2"><Trash2 size={15} /><span>Eliminar</span></button>
          </div>
        }
      >
        <p className="text-sm font-medium" style={{ color: '#1e3a5f' }}>
          ¿Eliminar este documento y todos sus archivos adjuntos?
        </p>
      </Modal>
    </div>
  );
}
