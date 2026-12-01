import React, { useState } from 'react';
import { Eye, Plus, Rocket, Save, Trash2, X } from 'lucide-react';
import { SiteContentDocument, StaffAccount } from '../../types/admin';
import { publishSiteContent, saveSiteContentDraft } from '../../services/firestoreSync';

interface AdminContentViewProps {
  staff: StaffAccount;
  publishedContent: SiteContentDocument;
  draftContent: SiteContentDocument;
  onToast: (text: string, tone?: 'info' | 'success' | 'error') => void;
}

export function AdminContentView({
  staff,
  publishedContent,
  draftContent,
  onToast,
}: AdminContentViewProps) {
  const [draft, setDraft] = useState<SiteContentDocument>(() =>
    JSON.parse(JSON.stringify(draftContent || publishedContent))
  );
  const [activeBlock, setActiveBlock] = useState<
    'hero' | 'events_social' | 'moments' | 'howto_faq'
  >('hero');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const handleSaveDraft = async () => {
    setSaving(true);
    try {
      await saveSiteContentDraft(staff, draft);
      onToast('Đã lưu bản nháp nội dung Website (chưa xuất bản).', 'success');
    } catch {
      onToast('Không thể lưu bản nháp.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    setSaving(true);
    try {
      await publishSiteContent(staff, draft);
      onToast('Đã xuất bản nội dung mới lên Website khách hàng!', 'success');
    } catch {
      onToast('Không thể xuất bản nội dung.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-[#000F7F] tracking-tight">
            Quản lý nội dung Website (CMS)
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Hỗ trợ Lưu nháp · Xem trước · Xuất bản. Tách biệt hoàn toàn khỏi Pricing Engine để không ảnh hưởng tính giá.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-[#000F7F] hover:border-[#000F7F]"
          >
            <Eye className="w-4 h-4" />
            <span>Xem trước</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveDraft}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#000F7F]/25 bg-white text-xs font-bold text-[#000F7F] hover:bg-[#FAF8F5]"
          >
            <Save className="w-4 h-4" />
            <span>Lưu nháp</span>
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={handlePublish}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#000F7F] text-white text-xs font-bold hover:bg-[#F0547A] transition-colors"
          >
            <Rocket className="w-4 h-4" />
            <span>{saving ? 'Đang xuất bản...' : 'Xuất bản'}</span>
          </button>
        </div>
      </div>

      {/* Block Switcher */}
      <div className="flex flex-wrap gap-2 text-xs font-bold">
        {(
          [
            ['hero', 'Homepage Hero & Mẫu yêu thích'],
            ['events_social', 'Cake Events & Join Crush Club (Facebook)'],
            ['moments', 'Moments Gallery'],
            ['howto_faq', 'Cách đặt bánh & FAQ'],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveBlock(key)}
            className={`px-4 py-2 rounded-xl border transition-colors ${
              activeBlock === key
                ? 'bg-[#000F7F] text-white border-[#000F7F]'
                : 'bg-white text-slate-600 border-slate-200 hover:border-[#F0547A]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* BLOCK 1: HERO & FEATURED CAKES */}
      {activeBlock === 'hero' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#000F7F]">Homepage Hero</h2>
              <label className="flex items-center gap-1.5 font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={draft.hero.enabled}
                  onChange={(e) =>
                    setDraft({ ...draft, hero: { ...draft.hero, enabled: e.target.checked } })
                  }
                />
                <span>Hiển thị</span>
              </label>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Eyebrow</label>
              <input
                type="text"
                value={draft.hero.eyebrow}
                onChange={(e) =>
                  setDraft({ ...draft, hero: { ...draft.hero, eyebrow: e.target.value } })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Headline chính</label>
              <input
                type="text"
                value={draft.hero.headline}
                onChange={(e) =>
                  setDraft({ ...draft, hero: { ...draft.hero, headline: e.target.value } })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Mô tả ngắn</label>
              <textarea
                rows={3}
                value={draft.hero.subheadline}
                onChange={(e) =>
                  setDraft({ ...draft, hero: { ...draft.hero, subheadline: e.target.value } })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-600 mb-1">CTA chính</label>
                <input
                  type="text"
                  value={draft.hero.primaryCtaLabel}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      hero: { ...draft.hero, primaryCtaLabel: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">CTA phụ</label>
                <input
                  type="text"
                  value={draft.hero.secondaryCtaLabel}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      hero: { ...draft.hero, secondaryCtaLabel: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#000F7F]">
                Section Những mẫu bánh được yêu thích
              </h2>
              <label className="flex items-center gap-1.5 font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={draft.featuredSection.enabled}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      featuredSection: {
                        ...draft.featuredSection,
                        enabled: e.target.checked,
                      },
                    })
                  }
                />
                <span>{draft.featuredSection.enabled ? 'Đang bật' : 'Đang ẩn'}</span>
              </label>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Tiêu đề mục</label>
              <input
                type="text"
                value={draft.featuredSection.headline}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    featuredSection: { ...draft.featuredSection, headline: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Mô tả</label>
              <textarea
                rows={3}
                value={draft.featuredSection.description}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    featuredSection: { ...draft.featuredSection, description: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
          </div>
        </div>
      )}

      {/* BLOCK 2: CAKE EVENTS & JOIN CRUSH CLUB */}
      {activeBlock === 'events_social' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#000F7F]">Section Cake Events</h2>
              <label className="flex items-center gap-1.5 font-bold text-slate-700">
                <input
                  type="checkbox"
                  checked={draft.eventsSection.enabled}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      eventsSection: { ...draft.eventsSection, enabled: e.target.checked },
                    })
                  }
                />
                <span>Hiển thị</span>
              </label>
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Eyebrow</label>
              <input
                type="text"
                value={draft.eventsSection.eyebrow}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    eventsSection: { ...draft.eventsSection, eyebrow: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Headline</label>
              <input
                type="text"
                value={draft.eventsSection.headline}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    eventsSection: { ...draft.eventsSection, headline: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Mô tả</label>
              <textarea
                rows={3}
                value={draft.eventsSection.description}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    eventsSection: { ...draft.eventsSection, description: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-bold text-slate-600 mb-1">Câu dẫn CTA</label>
                <input
                  type="text"
                  value={draft.eventsSection.ctaLead}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      eventsSection: { ...draft.eventsSection, ctaLead: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-600 mb-1">Nút CTA</label>
                <input
                  type="text"
                  value={draft.eventsSection.ctaLabel}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      eventsSection: { ...draft.eventsSection, ctaLabel: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2"
                />
              </div>
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3.5">
            <div>
              <h2 className="text-sm font-extrabold text-[#000F7F]">Kênh chat nhận đơn</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Nút "Mở chat với Cake Crush" sau khi khách gửi đơn sẽ mở link theo kênh khách chọn. Để trống kênh nào thì khách chỉ sao chép tin nhắn.
              </p>
            </div>
            {(
              [
                ['zaloUrl', 'Link Zalo', 'https://zalo.me/09xxxxxxxx'],
                ['messengerUrl', 'Link Facebook / Messenger', 'https://www.facebook.com/... hoặc https://m.me/...'],
                ['instagramUrl', 'Link Instagram', 'https://www.instagram.com/tentaikhoan'],
              ] as const
            ).map(([key, label, placeholder]) => (
              <div key={key}>
                <label className="block font-bold text-slate-600 mb-1">{label}</label>
                <input
                  type="url"
                  value={draft.socialSettings[key] || ''}
                  placeholder={placeholder}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      socialSettings: { ...draft.socialSettings, [key]: e.target.value },
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs"
                />
              </div>
            ))}
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3.5">
            <h2 className="text-sm font-extrabold text-[#000F7F]">
              Join the Crush Club & Link Facebook
            </h2>
            <div>
              <label className="block font-bold text-slate-600 mb-1">
                Link Facebook chính thức *
              </label>
              <input
                type="url"
                value={draft.socialSettings.facebookUrl}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    socialSettings: { ...draft.socialSettings, facebookUrl: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Tên hiển thị Fanpage</label>
              <input
                type="text"
                value={draft.socialSettings.facebookHandle}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    socialSettings: { ...draft.socialSettings, facebookHandle: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Headline</label>
              <input
                type="text"
                value={draft.socialSettings.clubHeadline}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    socialSettings: { ...draft.socialSettings, clubHeadline: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Mô tả</label>
              <textarea
                rows={3}
                value={draft.socialSettings.clubDescription}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    socialSettings: { ...draft.socialSettings, clubDescription: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-600 mb-1">Nhãn nút CTA</label>
              <input
                type="text"
                value={draft.socialSettings.clubCtaLabel}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    socialSettings: { ...draft.socialSettings, clubCtaLabel: e.target.value },
                  })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2"
              />
            </div>
          </div>
        </div>
      )}

      {/* BLOCK 3: MOMENTS GALLERY */}
      {activeBlock === 'moments' && (
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#000F7F]">
              Moments Gallery ({draft.moments.length} ảnh)
            </h2>
            <button
              type="button"
              onClick={() =>
                setDraft({
                  ...draft,
                  moments: [
                    ...draft.moments,
                    {
                      id: `moment-${Date.now().toString().slice(-5)}`,
                      caption: 'Khoảnh khắc ngọt ngào mới tại Cake Crush',
                      occasionTag: 'Moments',
                      ctaLabel: 'Xem bộ sưu tập',
                      isRealPhoto: true,
                      rotateClass: '-rotate-1',
                      frameStyle: 'polaroid-tape',
                      path: '/bo-suu-tap',
                      image: '/assets/aistudio/image_b64d555b.png',
                      enabled: true,
                      sortOrder: draft.moments.length + 1,
                    },
                  ],
                })
              }
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#FFE6EC] text-[#000F7F] font-bold"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm ảnh Moment</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {draft.moments.map((m, idx) => (
              <div key={m.id} className="rounded-xl border border-slate-200 p-3 flex gap-3">
                <img
                  src={m.image}
                  alt={m.caption}
                  className="w-16 h-16 rounded-lg object-cover shrink-0 bg-[#FAF8F5]"
                />
                <div className="flex-1 space-y-1.5">
                  <input
                    type="text"
                    value={m.caption}
                    onChange={(e) => {
                      const next = [...draft.moments];
                      next[idx] = { ...m, caption: e.target.value };
                      setDraft({ ...draft, moments: next });
                    }}
                    placeholder="Chú thích ảnh"
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1 font-bold"
                  />
                  <input
                    type="text"
                    value={m.image}
                    onChange={(e) => {
                      const next = [...draft.moments];
                      next[idx] = { ...m, image: e.target.value };
                      setDraft({ ...draft, moments: next });
                    }}
                    placeholder="URL ảnh"
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1 font-mono text-[11px]"
                  />
                  <div className="flex items-center justify-between pt-0.5">
                    <label className="flex items-center gap-1.5 font-semibold">
                      <input
                        type="checkbox"
                        checked={m.enabled}
                        onChange={(e) => {
                          const next = [...draft.moments];
                          next[idx] = { ...m, enabled: e.target.checked };
                          setDraft({ ...draft, moments: next });
                        }}
                      />
                      <span>Hiển thị</span>
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setDraft({
                          ...draft,
                          moments: draft.moments.filter((x) => x.id !== m.id),
                        })
                      }
                      className="text-red-500 hover:underline inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      Xóa
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* BLOCK 4: HOW TO ORDER & FAQ */}
      {activeBlock === 'howto_faq' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 text-xs">
          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-extrabold text-[#000F7F]">Các bước đặt bánh</h2>
            {draft.howToOrderSteps.map((step, idx) => (
              <div key={step.id} className="rounded-xl border border-slate-200 p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-[#F0547A]">{step.stepNumber}</span>
                  <input
                    type="text"
                    value={step.title}
                    onChange={(e) => {
                      const next = [...draft.howToOrderSteps];
                      next[idx] = { ...step, title: e.target.value };
                      setDraft({ ...draft, howToOrderSteps: next });
                    }}
                    className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-bold"
                  />
                </div>
                <textarea
                  rows={2}
                  value={step.description}
                  onChange={(e) => {
                    const next = [...draft.howToOrderSteps];
                    next[idx] = { ...step, description: e.target.value };
                    setDraft({ ...draft, howToOrderSteps: next });
                  }}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
              </div>
            ))}
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-[#000F7F]">Câu hỏi thường gặp (FAQ)</h2>
              <button
                type="button"
                onClick={() =>
                  setDraft({
                    ...draft,
                    faqs: [
                      ...draft.faqs,
                      {
                        id: `faq-${Date.now().toString().slice(-4)}`,
                        question: 'Câu hỏi mới?',
                        answer: '',
                        enabled: true,
                        sortOrder: draft.faqs.length + 1,
                      },
                    ],
                  })
                }
                className="text-xs font-bold text-[#F0547A] hover:underline"
              >
                + Thêm FAQ
              </button>
            </div>
            {draft.faqs.map((faq, idx) => (
              <div key={faq.id} className="rounded-xl border border-slate-200 p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={faq.question}
                    onChange={(e) => {
                      const next = [...draft.faqs];
                      next[idx] = { ...faq, question: e.target.value };
                      setDraft({ ...draft, faqs: next });
                    }}
                    className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 font-bold"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({ ...draft, faqs: draft.faqs.filter((f) => f.id !== faq.id) })
                    }
                    className="text-red-500 p-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={faq.answer}
                  onChange={(e) => {
                    const next = [...draft.faqs];
                    next[idx] = { ...faq, answer: e.target.value };
                    setDraft({ ...draft, faqs: next });
                  }}
                  className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Preview Modal */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          onClick={() => setPreviewOpen(false)}
        >
          <div
            className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 bg-[#FAF8F5] border-b border-slate-200 flex items-center justify-between">
              <span className="text-xs font-extrabold text-[#000F7F]">
                Xem trước bản nháp nội dung Website
              </span>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                className="p-1 text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              <div className="rounded-2xl bg-[#FFE6EC]/60 p-5 space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#F0547A]">
                  {draft.hero.eyebrow}
                </p>
                <h3 className="text-2xl font-extrabold text-[#000F7F]">{draft.hero.headline}</h3>
                <p className="text-xs text-slate-600">{draft.hero.subheadline}</p>
              </div>

              <div className="rounded-2xl bg-[#000F7F] text-white p-5 space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#FFE6EC]">
                  {draft.eventsSection.eyebrow}
                </p>
                <h3 className="text-xl font-extrabold">{draft.eventsSection.headline}</h3>
                <p className="text-xs text-white/80">{draft.eventsSection.description}</p>
              </div>

              <div className="rounded-2xl border border-[#000F7F]/20 bg-[#FAF8F5] p-5 text-center space-y-2">
                <p className="text-lg font-extrabold text-[#000F7F]">
                  {draft.socialSettings.clubHeadline}
                </p>
                <p className="text-xs text-slate-600">{draft.socialSettings.clubDescription}</p>
                <p className="text-xs font-mono text-[#F0547A]">
                  {draft.socialSettings.facebookUrl}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
