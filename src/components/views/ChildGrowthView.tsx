import React, { useMemo, useState } from 'react';
import { Baby, CheckCircle2, Circle, Pencil, Plus, Ruler, Trash2 } from 'lucide-react';
import { useNexus } from '../../context/NexusContext';
import type { ChildGrowthRecord, ChildMilestone, ChildProfile, MilestoneDomain } from '../../types/nexus';
import { calculateAge } from '../../utils/calculations';
import { createId, formatDateId, getTodayIsoDate } from '../../utils/formatters';
import { validateChildGrowthInput, validateIsoDate, validateRequiredText } from '../../utils/validators';
import { ChildGrowthLineChart } from '../ui/Charts';
import { ConfirmModal } from '../ui/ConfirmModal';
import { EmptyState } from '../ui/EmptyState';
import { Modal } from '../ui/Modal';

const DOMAINS: MilestoneDomain[] = ['Motorik', 'Bahasa', 'Sosial', 'Emosional', 'Kognitif'];

export const ChildGrowthView: React.FC = () => {
  const {
    children,
    growthRecords,
    milestones,
    saveChildProfile,
    deleteChildProfile,
    saveGrowthRecord,
    deleteGrowthRecord,
    saveMilestone,
    deleteMilestone,
    showToast,
  } = useNexus();

  const [selectedChildId, setSelectedChildId] = useState<string>('');
  const activeChild = children.find((c) => c.id === selectedChildId) || children[0] || null;
  const [chartMetric, setChartMetric] = useState<'weight' | 'height'>('weight');
  const [domainFilter, setDomainFilter] = useState<string>('Semua');

  // Child modal
  const [childModalOpen, setChildModalOpen] = useState(false);
  const [editingChild, setEditingChild] = useState<ChildProfile | null>(null);
  const [childName, setChildName] = useState('');
  const [childGender, setChildGender] = useState<'L' | 'P'>('L');
  const [childBirthDate, setChildBirthDate] = useState('');
  const [childBloodType, setChildBloodType] = useState('');
  const [childErr, setChildErr] = useState('');

  // Growth modal
  const [growthModalOpen, setGrowthModalOpen] = useState(false);
  const [gDate, setGDate] = useState(getTodayIsoDate());
  const [gWeight, setGWeight] = useState('');
  const [gHeight, setGHeight] = useState('');
  const [gHead, setGHead] = useState('');
  const [gErr, setGErr] = useState('');

  // Milestone modal
  const [mileModalOpen, setMileModalOpen] = useState(false);
  const [mDomain, setMDomain] = useState<MilestoneDomain>('Motorik');
  const [mTitle, setMTitle] = useState('');
  const [mNotes, setMNotes] = useState('');
  const [mErr, setMErr] = useState('');

  const [confirmDelete, setConfirmDelete] = useState<
    | { type: 'child'; item: ChildProfile }
    | { type: 'growth'; item: ChildGrowthRecord }
    | { type: 'milestone'; item: ChildMilestone }
    | null
  >(null);

  const openAddChild = () => {
    setEditingChild(null);
    setChildName('');
    setChildGender('L');
    setChildBirthDate('');
    setChildBloodType('');
    setChildErr('');
    setChildModalOpen(true);
  };

  const openEditChild = (c: ChildProfile) => {
    setEditingChild(c);
    setChildName(c.name);
    setChildGender(c.gender);
    setChildBirthDate(c.birthDate);
    setChildBloodType(c.bloodType || '');
    setChildErr('');
    setChildModalOpen(true);
  };

  const handleSaveChild = async (e: React.FormEvent) => {
    e.preventDefault();
    const nErr = validateRequiredText(childName, 'Nama anak');
    if (nErr) return setChildErr(nErr);
    const dErr = validateIsoDate(childBirthDate, 'Tanggal lahir');
    if (dErr) return setChildErr(dErr);

    const payload: ChildProfile = {
      id: editingChild?.id || createId('child'),
      name: childName.trim(),
      gender: childGender,
      birthDate: childBirthDate,
      bloodType: childBloodType.trim() || undefined,
      createdAt: editingChild?.createdAt || new Date().toISOString(),
    };
    await saveChildProfile(payload);
    setSelectedChildId(payload.id);
    setChildModalOpen(false);
    showToast(editingChild ? 'Profil anak diperbarui.' : 'Profil anak ditambahkan.');
  };

  const handleSaveGrowth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChild) return;
    const res = validateChildGrowthInput({
      childId: activeChild.id,
      date: gDate,
      weightKg: gWeight,
      heightCm: gHeight,
    });
    if (!res.valid) {
      setGErr(Object.values(res.errors)[0]);
      return;
    }
    await saveGrowthRecord({
      id: createId('grow'),
      childId: activeChild.id,
      date: gDate,
      weightKg: Number(gWeight),
      heightCm: Number(gHeight),
      headCircumferenceCm: gHead ? Number(gHead) : undefined,
    });
    setGrowthModalOpen(false);
    setGWeight('');
    setGHeight('');
    setGHead('');
    setGErr('');
    showToast('Pengukuran pertumbuhan disimpan.');
  };

  const handleSaveMilestone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChild) return;
    const tErr = validateRequiredText(mTitle, 'Pencapaian milestone');
    if (tErr) return setMErr(tErr);
    await saveMilestone({
      id: createId('mile'),
      childId: activeChild.id,
      domain: mDomain,
      title: mTitle.trim(),
      achieved: false,
      notes: mNotes.trim() || undefined,
    });
    setMileModalOpen(false);
    setMTitle('');
    setMNotes('');
    setMErr('');
    showToast('Milestone perkembangan ditambahkan.');
  };

  const childGrowth = useMemo(() => {
    if (!activeChild) return [];
    return growthRecords
      .filter((r) => r.childId === activeChild.id)
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [growthRecords, activeChild]);

  const childMilestones = useMemo(() => {
    if (!activeChild) return [];
    return milestones.filter(
      (m) => m.childId === activeChild.id && (domainFilter === 'Semua' || m.domain === domainFilter)
    );
  }, [milestones, activeChild, domainFilter]);

  const latest = childGrowth[0] || null;
  const age = activeChild ? calculateAge(activeChild.birthDate) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold text-[#0F2342] dark:text-[#F4F1EA]">
            Perkembangan & Tumbuh Kembang Anak
          </h2>
          <p className="text-sm text-[#5A677D] dark:text-slate-400">
            Pantau usia otomatis, kurva berat & tinggi badan, lingkar kepala, dan milestone anak.
          </p>
        </div>
        <button
          type="button"
          onClick={openAddChild}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          <span>Tambah Profil Anak</span>
        </button>
      </div>

      {children.length === 0 ? (
        <EmptyState
          icon={Baby}
          title="Belum ada profil anak"
          description="Tambahkan profil anak beserta tanggal lahir untuk menghitung usia otomatis, mencatat pertumbuhan fisik, dan milestone perkembangan."
          actionLabel="Tambah Profil Anak Pertama"
          onAction={openAddChild}
        />
      ) : (
        <>
          {/* Child Selector Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {children.map((c) => {
              const selected = activeChild?.id === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedChildId(c.id)}
                  className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold whitespace-nowrap transition-colors ${
                    selected
                      ? 'bg-[#0F2342] border-[#0F2342] text-white dark:bg-[#4B83C3] dark:border-[#4B83C3]'
                      : 'bg-white dark:bg-[#111B2E] border-[#E6E1D6] dark:border-[#243452] text-[#0F2342] dark:text-slate-200'
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>

          {activeChild && (
            <>
              {/* Profile Summary */}
              <div className="rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#EFECE4] dark:border-[#1E2D47]">
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#0F2342] dark:text-white">
                      {activeChild.name}
                    </h3>
                    <div className="text-xs text-[#5A677D] dark:text-slate-400 mt-0.5">
                      {activeChild.gender === 'L' ? 'Laki-laki' : 'Perempuan'} · Lahir {formatDateId(activeChild.birthDate)} · Usia {age?.formatted}
                      {activeChild.bloodType ? ` · Gol. Darah ${activeChild.bloodType}` : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setGDate(getTodayIsoDate());
                        setGErr('');
                        setGrowthModalOpen(true);
                      }}
                      className="min-h-[44px] px-4 py-2 rounded-xl bg-[#EEF4FB] dark:bg-[#1B3358] text-[#0F2342] dark:text-white text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap"
                    >
                      <Ruler className="w-4 h-4" />
                      <span>Catat Pengukuran</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditChild(activeChild)}
                      aria-label={`Edit profil ${activeChild.name}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E6E1D6] dark:border-[#243452] text-[#5A677D]"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete({ type: 'child', item: activeChild })}
                      aria-label={`Hapus profil ${activeChild.name}`}
                      className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-[#E6E1D6] dark:border-[#243452] text-red-600"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4 pt-4">
                  <div>
                    <div className="text-xs text-[#5A677D] dark:text-slate-400">Berat Terakhir</div>
                    <div className="font-mono tabular-nums text-xl font-bold text-[#0F2342] dark:text-white mt-0.5">
                      {latest ? `${latest.weightKg} kg` : '-'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#5A677D] dark:text-slate-400">Tinggi Terakhir</div>
                    <div className="font-mono tabular-nums text-xl font-bold text-[#0F2342] dark:text-white mt-0.5">
                      {latest ? `${latest.heightCm} cm` : '-'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-[#5A677D] dark:text-slate-400">Lingkar Kepala</div>
                    <div className="font-mono tabular-nums text-xl font-bold text-[#0F2342] dark:text-white mt-0.5">
                      {latest?.headCircumferenceCm ? `${latest.headCircumferenceCm} cm` : '-'}
                    </div>
                  </div>
                </div>
              </div>

              {/* Growth Chart & History */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-base font-bold text-[#0F2342] dark:text-white">
                      Grafik Pertumbuhan
                    </h4>
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFECE4] dark:bg-[#16233B]">
                      <button
                        type="button"
                        onClick={() => setChartMetric('weight')}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                          chartMetric === 'weight'
                            ? 'bg-white dark:bg-[#0F2342] text-[#0F2342] dark:text-white'
                            : 'text-[#5A677D] dark:text-slate-400'
                        }`}
                      >
                        Berat (kg)
                      </button>
                      <button
                        type="button"
                        onClick={() => setChartMetric('height')}
                        className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                          chartMetric === 'height'
                            ? 'bg-white dark:bg-[#0F2342] text-[#0F2342] dark:text-white'
                            : 'text-[#5A677D] dark:text-slate-400'
                        }`}
                      >
                        Tinggi (cm)
                      </button>
                    </div>
                  </div>
                  <ChildGrowthLineChart records={childGrowth} metric={chartMetric} />

                  {childGrowth.length > 0 && (
                    <div className="pt-3 border-t border-[#EFECE4] dark:border-[#1E2D47] divide-y divide-[#EFECE4] dark:divide-[#1E2D47]">
                      {childGrowth.map((rec) => (
                        <div key={rec.id} className="py-2.5 flex items-center justify-between text-xs">
                          <span className="text-[#5A677D] dark:text-slate-400">{formatDateId(rec.date)}</span>
                          <span className="font-mono tabular-nums font-medium text-[#0F2342] dark:text-white">
                            {rec.weightKg} kg · {rec.heightCm} cm
                            {rec.headCircumferenceCm ? ` · LK ${rec.headCircumferenceCm} cm` : ''}
                          </span>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete({ type: 'growth', item: rec })}
                            aria-label={`Hapus pengukuran ${rec.date}`}
                            className="p-1.5 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                {/* Milestones */}
                <section className="lg:col-span-5 rounded-2xl bg-white dark:bg-[#111B2E] border border-[#E6E1D6] dark:border-[#1E2D47] p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="font-display text-base font-bold text-[#0F2342] dark:text-white">
                      Milestone Perkembangan
                    </h4>
                    <button
                      type="button"
                      onClick={() => {
                        setMErr('');
                        setMileModalOpen(true);
                      }}
                      className="min-h-[38px] px-3 py-1.5 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-xs font-semibold inline-flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Tambah</span>
                    </button>
                  </div>

                  <select
                    value={domainFilter}
                    onChange={(e) => setDomainFilter(e.target.value)}
                    aria-label="Filter aspek milestone"
                    className="w-full min-h-[40px] rounded-xl border border-[#E6E1D6] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-xs text-[#0F2342] dark:text-white"
                  >
                    <option value="Semua">Semua Aspek (Motorik, Bahasa, Sosial, Emosional, Kognitif)</option>
                    {DOMAINS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>

                  {childMilestones.length === 0 ? (
                    <p className="text-sm text-[#5A677D] dark:text-slate-400 py-4 text-center">
                      Belum ada catatan milestone untuk aspek ini.
                    </p>
                  ) : (
                    <div className="divide-y divide-[#EFECE4] dark:divide-[#1E2D47]">
                      {childMilestones.map((m) => (
                        <div key={m.id} className="py-2.5 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              saveMilestone({
                                ...m,
                                achieved: !m.achieved,
                                achievedDate: !m.achieved ? getTodayIsoDate() : undefined,
                              })
                            }
                            className="flex items-start gap-2.5 text-left min-w-0 flex-1"
                          >
                            {m.achieved ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                            ) : (
                              <Circle className="w-4 h-4 text-[#9AA6B8] mt-0.5 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <div className="text-sm font-medium text-[#0F2342] dark:text-white">
                                {m.title}
                              </div>
                              <div className="text-xs text-[#5A677D] dark:text-slate-400">
                                {m.domain}
                                {m.achievedDate ? ` · Tercapai ${formatDateId(m.achievedDate)}` : ''}
                              </div>
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDelete({ type: 'milestone', item: m })}
                            aria-label={`Hapus milestone ${m.title}`}
                            className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 rounded-lg shrink-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              </div>
            </>
          )}
        </>
      )}

      {/* Modals */}
      <Modal open={childModalOpen} onClose={() => setChildModalOpen(false)} title={editingChild ? 'Edit Profil Anak' : 'Tambah Profil Anak'}>
        <form onSubmit={handleSaveChild} className="space-y-4">
          {childErr && (
            <div role="alert" className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
              {childErr}
            </div>
          )}
          <div>
            <label htmlFor="c-name" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Nama Lengkap Anak *
            </label>
            <input
              id="c-name"
              type="text"
              value={childName}
              onChange={(e) => setChildName(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="c-gender" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Jenis Kelamin
              </label>
              <select
                id="c-gender"
                value={childGender}
                onChange={(e) => setChildGender(e.target.value as 'L' | 'P')}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              >
                <option value="L">Laki-laki</option>
                <option value="P">Perempuan</option>
              </select>
            </div>
            <div>
              <label htmlFor="c-birth" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Tanggal Lahir *
              </label>
              <input
                id="c-birth"
                type="date"
                value={childBirthDate}
                onChange={(e) => setChildBirthDate(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
              />
            </div>
          </div>
          <div>
            <label htmlFor="c-blood" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Golongan Darah (Opsional)
            </label>
            <input
              id="c-blood"
              type="text"
              value={childBloodType}
              onChange={(e) => setChildBloodType(e.target.value)}
              placeholder="Contoh: O+"
              className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setChildModalOpen(false)} className="min-h-[44px] px-4 rounded-xl border border-[#D8D1C4] dark:border-[#243452] text-sm font-medium">
              Batal
            </button>
            <button type="submit" className="min-h-[44px] px-5 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold">
              Simpan Profil
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={growthModalOpen} onClose={() => setGrowthModalOpen(false)} title="Catat Pengukuran Pertumbuhan">
        <form onSubmit={handleSaveGrowth} className="space-y-4">
          {gErr && (
            <div role="alert" className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
              {gErr}
            </div>
          )}
          <div>
            <label htmlFor="g-date" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Tanggal Pengukuran *
            </label>
            <input
              id="g-date"
              type="date"
              value={gDate}
              onChange={(e) => setGDate(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label htmlFor="g-weight" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Berat (kg) *
              </label>
              <input
                id="g-weight"
                type="number"
                step="0.1"
                value={gWeight}
                onChange={(e) => setGWeight(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm font-mono text-[#0F2342] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="g-height" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Tinggi (cm) *
              </label>
              <input
                id="g-height"
                type="number"
                step="0.1"
                value={gHeight}
                onChange={(e) => setGHeight(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm font-mono text-[#0F2342] dark:text-white"
              />
            </div>
            <div>
              <label htmlFor="g-head" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
                Lingkar Kpl (cm)
              </label>
              <input
                id="g-head"
                type="number"
                step="0.1"
                value={gHead}
                onChange={(e) => setGHead(e.target.value)}
                className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm font-mono text-[#0F2342] dark:text-white"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setGrowthModalOpen(false)} className="min-h-[44px] px-4 rounded-xl border border-[#D8D1C4] dark:border-[#243452] text-sm font-medium">
              Batal
            </button>
            <button type="submit" className="min-h-[44px] px-5 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold">
              Simpan
            </button>
          </div>
        </form>
      </Modal>

      <Modal open={mileModalOpen} onClose={() => setMileModalOpen(false)} title="Tambah Milestone Perkembangan">
        <form onSubmit={handleSaveMilestone} className="space-y-4">
          {mErr && (
            <div role="alert" className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 px-3.5 py-2.5 text-xs text-red-700">
              {mErr}
            </div>
          )}
          <div>
            <label htmlFor="m-domain" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Aspek Perkembangan
            </label>
            <select
              id="m-domain"
              value={mDomain}
              onChange={(e) => setMDomain(e.target.value as MilestoneDomain)}
              className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3 text-sm text-[#0F2342] dark:text-white"
            >
              {DOMAINS.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="m-title" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Pencapaian *
            </label>
            <input
              id="m-title"
              type="text"
              value={mTitle}
              onChange={(e) => setMTitle(e.target.value)}
              placeholder="Contoh: Berjalan mandiri, Mengucapkan 2 kata"
              className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
            />
          </div>
          <div>
            <label htmlFor="m-notes" className="block text-xs font-semibold text-[#0F2342] dark:text-slate-200 mb-1">
              Catatan
            </label>
            <input
              id="m-notes"
              type="text"
              value={mNotes}
              onChange={(e) => setMNotes(e.target.value)}
              className="w-full min-h-[44px] rounded-xl border border-[#D8D1C4] dark:border-[#243452] bg-[#FAF8F4] dark:bg-[#0D1627] px-3.5 text-sm text-[#0F2342] dark:text-white"
            />
          </div>
          <div className="flex justify-end gap-2.5 pt-2">
            <button type="button" onClick={() => setMileModalOpen(false)} className="min-h-[44px] px-4 rounded-xl border border-[#D8D1C4] dark:border-[#243452] text-sm font-medium">
              Batal
            </button>
            <button type="submit" className="min-h-[44px] px-5 rounded-xl bg-[#0F2342] dark:bg-[#4B83C3] text-white text-sm font-semibold">
              Simpan
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={!!confirmDelete}
        message={
          confirmDelete?.type === 'child'
            ? `Hapus profil anak "${confirmDelete.item.name}" beserta seluruh catatan pertumbuhannya?`
            : 'Hapus catatan perkembangan ini?'
        }
        onCancel={() => setConfirmDelete(null)}
        onConfirm={async () => {
          if (!confirmDelete) return;
          if (confirmDelete.type === 'child') await deleteChildProfile(confirmDelete.item.id);
          if (confirmDelete.type === 'growth') await deleteGrowthRecord(confirmDelete.item.id);
          if (confirmDelete.type === 'milestone') await deleteMilestone(confirmDelete.item.id);
          showToast('Data perkembangan anak dihapus.');
          setConfirmDelete(null);
        }}
      />
    </div>
  );
};
