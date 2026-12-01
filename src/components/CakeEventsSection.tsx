import React, { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
import {
  AlertTriangle,
  ArrowRight,
  Cake,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Coffee,
  Cookie,
  Copy,
  ImagePlus,
  Loader2,
  MessageCircle,
  Palette,
  Phone,
  RefreshCw,
  Send,
  Users,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ContactChannel, OrderRequest } from '../types/cake';
import {
  CONTACT_CHANNEL_LABELS,
  generateIdempotencyKey,
  generateRequestCode,
} from '../services/requestStore';
import { OrderSubmissionError } from '../services/firestoreSync';
import {
  CakeCrushSticker,
  EDITORIAL_EASE,
  EditorialReveal,
  ScallopLip,
  WashiTape,
} from './EditorialMotion';
import heroVnBakeryImg from '../assets/images/hero_vn_bakery_cake_1795590621718.jpg';
import momentVnStaffPackingImg from '../assets/images/moment_vn_staff_packing_1795590612490.jpg';
import { compressReferenceImage, REFERENCE_IMAGE_MAX_INPUT_BYTES } from '../services/referenceImage';

const STARRY_EVENTS_BG_STYLE: React.CSSProperties = {
  backgroundColor: '#000F7F',
  backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><path d="M16 8 L17.6 12.8 L22.6 12.8 L18.5 15.8 L20 20.6 L16 17.6 L12 20.6 L13.5 15.8 L9.4 12.8 L14.4 12.8 Z" fill="#D6F000" opacity="0.2"/><circle cx="48" cy="20" r="2" fill="#FFE6EC" opacity="0.28"/><path d="M44 44 L45.3 48 L49.4 48 L46 50.4 L47.3 54.4 L44 52 L40.7 54.4 L42 50.4 L38.6 48 L42.7 48 Z" fill="#F0547A" opacity="0.28"/></svg>'
  )}")`,
  backgroundSize: '64px 64px',
};

const COLLAGE_PHOTOS = [
  {
    id: 'evt-cake',
    src: heroVnBakeryImg,
    alt: 'Bánh kem tiệc kỷ niệm và sinh nhật Cake Crush',
    caption: 'Celebration Cakes',
    tapeColor: 'pink' as const,
  },
  {
    id: 'evt-mini',
    src: '/assets/aistudio/image_d2b4ca1b.png',
    alt: 'Bánh phần nhỏ trái cây tươi Cake Crush dễ thưởng thức',
    caption: 'Mini Desserts',
    tapeColor: 'lime' as const,
  },
  {
    id: 'evt-teabreak',
    src: '/assets/aistudio/image_3785aff8.png',
    alt: 'Set bánh hộp thiếc đa vị dành cho tea break và workshop',
    caption: 'Tea Break Sets',
    tapeColor: 'pink' as const,
  },
  {
    id: 'evt-prep',
    src: momentVnStaffPackingImg,
    alt: 'Đội ngũ Cake Crush chuẩn bị và đóng gói hộp bánh cho sự kiện',
    caption: 'Event Prep & Boxes',
    tapeColor: 'stripe' as const,
  },
];

const WHATS_INCLUDED_ITEMS = [
  {
    id: 'celebration-cakes',
    title: 'Celebration Cakes',
    desc: 'Bánh kem, bánh sinh nhật, bánh cưới và bánh cho những dịp đặc biệt.',
    icon: Cake,
    iconBg: 'bg-brand-pink-soft text-brand-pink',
  },
  {
    id: 'mini-desserts',
    title: 'Mini Desserts',
    desc: 'Những món bánh nhỏ, bánh phần, dễ thưởng thức và chia sẻ.',
    icon: Cookie,
    iconBg: 'bg-brand-lime/65 text-brand-blue',
  },
  {
    id: 'tea-break-sets',
    title: 'Tea Break Sets',
    desc: 'Set bánh cho workshop, hội họp, khai trương và sự kiện doanh nghiệp.',
    icon: Coffee,
    iconBg: 'bg-[#EDF1FF] text-brand-blue',
  },
  {
    id: 'custom-concept',
    title: 'Thiết kế theo concept',
    desc: 'Tùy chỉnh phong cách, màu sắc và cách trình bày bánh.',
    icon: Palette,
    iconBg: 'bg-brand-pink-soft text-brand-pink',
  },
  {
    id: 'flexible-quantity',
    title: 'Số lượng linh hoạt',
    desc: 'Tư vấn lựa chọn bánh theo quy mô và nhu cầu sự kiện.',
    icon: Users,
    iconBg: 'bg-brand-lime/65 text-brand-blue',
  },
  {
    id: 'consultation-prep',
    title: 'Tư vấn & chuẩn bị',
    desc: 'Trao đổi về mẫu bánh, số lượng, báo giá và phương án giao nhận.',
    icon: ClipboardCheck,
    iconBg: 'bg-[#EDF1FF] text-brand-blue',
  },
];

const EVENT_TYPE_OPTIONS = [
  'Sinh nhật',
  'Tiệc cưới',
  'Kỷ niệm',
  'Workshop',
  'Tea break',
  'Sự kiện doanh nghiệp',
  'Khác',
];

const GUEST_COUNT_PRESETS = [
  'Dưới 20 khách',
  '20 – 50 khách',
  '50 – 100 khách',
  'Trên 100 khách',
];

const CAKE_NEED_OPTIONS = [
  'Bánh kem',
  'Mini desserts',
  'Tea break sets',
  'Kết hợp nhiều loại',
];

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDateVi(iso: string): string {
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function CakeEventsSection() {
  const { submitOrderRequest, updateRequestHandoff, navigate, showToast, siteContent } = useApp();
  const eventsCopy = siteContent.eventsSection;
  const prefersReducedMotion = useReducedMotion();
  const posterRef = useRef<HTMLDivElement | null>(null);

  // Subtle GPU-composited scroll parallax for pinned side Polaroids
  const { scrollYProgress } = useScroll({
    target: posterRef,
    offset: ['start end', 'end start'],
  });
  const leftWingY = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [26, -26]
  );
  const rightWingY = useTransform(
    scrollYProgress,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [-22, 24]
  );

  // Event Consultation Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [eventType, setEventType] = useState<string>('Sinh nhật');
  const [eventDate, setEventDate] = useState<string>('');
  const [guestCount, setGuestCount] = useState<string>('20 – 50 khách');
  const [selectedNeeds, setSelectedNeeds] = useState<string[]>(['Bánh kem']);
  const [budgetNote, setBudgetNote] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [referenceImageName, setReferenceImageName] = useState<string>('');
  const [referencePreviewUrl, setReferencePreviewUrl] = useState<string | null>(null);
  const [contactName, setContactName] = useState<string>('');
  const [contactPhone, setContactPhone] = useState<string>('');
  const [contactChannel, setContactChannel] = useState<ContactChannel>('zalo');
  const pendingAttemptRef = useRef<{
    signature: string;
    idempotencyKey: string;
    requestCode: string;
  } | null>(null);
  const submittingRef = useRef(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submitting = submitStatus === 'submitting';

  // Post-submit Confirmation State
  const [submittedRecord, setSubmittedRecord] = useState<OrderRequest | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [chatHandoffDone, setChatHandoffDone] = useState(false);

  // Close modal on Escape
  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen]);

  const openConsultationModal = () => {
    setModalOpen(true);
  };

  const resetForNewRequest = () => {
    setSubmittedRecord(null);
    setChatHandoffDone(false);
    setCopiedCode(false);
    setSubmitStatus('idle');
    setSubmitError(null);
    pendingAttemptRef.current = null;
  };

  const handleToggleNeed = (need: string) => {
    setSelectedNeeds((prev) => {
      if (prev.includes(need)) {
        return prev.length > 1 ? prev.filter((item) => item !== need) : prev;
      }
      return [...prev, need];
    });
  };

  const handleReferencePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;
    if (file.size > REFERENCE_IMAGE_MAX_INPUT_BYTES) {
      showToast('Ảnh quá lớn, vui lòng chọn ảnh dưới 15MB.', 'error');
      return;
    }
    try {
      const url = await compressReferenceImage(file);
      setReferenceImageName(file.name);
      setReferencePreviewUrl(url);
    } catch {
      showToast('Không đọc được ảnh này. Vui lòng chọn ảnh JPG, PNG hoặc WebP.', 'error');
    }
  };

  const executeSubmitForm = async () => {
    if (submittingRef.current) return;
    if (!contactName.trim() || !contactPhone.trim() || !eventDate) {
      showToast('Vui lòng nhập ngày tổ chức, họ tên và số điện thoại liên hệ.', 'error');
      return;
    }

    const signature = JSON.stringify({
      eventType,
      eventDate,
      guestCount: guestCount.trim(),
      selectedNeeds,
      budgetNote: budgetNote.trim(),
      note: note.trim(),
      referenceImageName,
      contactName: contactName.trim(),
      contactPhone: contactPhone.trim(),
      contactChannel,
    });
    const attempt =
      pendingAttemptRef.current && pendingAttemptRef.current.signature === signature
        ? pendingAttemptRef.current
        : {
            signature,
            idempotencyKey: generateIdempotencyKey('cake-evt'),
            requestCode: generateRequestCode(),
          };
    pendingAttemptRef.current = attempt;

    const summaryLines = [
      `[Cake Events] Loại sự kiện: ${eventType}`,
      `Quy mô dự kiến: ${guestCount.trim() || 'Trao đổi thêm'}`,
      `Nhu cầu bánh: ${selectedNeeds.join(', ')}`,
      budgetNote.trim() ? `Ngân sách dự kiến: ${budgetNote.trim()}` : null,
      referenceImageName ? `Ảnh tham khảo đính kèm: ${referenceImageName}` : null,
      note.trim() ? `Ghi chú: ${note.trim()}` : null,
    ].filter(Boolean);

    submittingRef.current = true;
    setSubmitStatus('submitting');
    setSubmitError(null);

    try {
      const record = await submitOrderRequest({
        idempotencyKey: attempt.idempotencyKey,
        requestCode: attempt.requestCode,
        requestType: 'event_consultation',
        customer: {
          name: contactName.trim(),
          phone: contactPhone.trim(),
        },
        contactChannel,
        fulfillment: {
          type: 'delivery',
          address: 'Trao đổi chi tiết địa điểm sự kiện qua chat',
          requestedDate: eventDate,
          requestedTimeSlot: 'Trao đổi theo lịch sự kiện',
        },
        customerNote: summaryLines.join(' · '),
        eventDetails: {
          eventType,
          eventDate,
          guestCount: guestCount.trim() || 'Trao đổi thêm',
          cakeNeeds: selectedNeeds,
          budgetNote: budgetNote.trim() || undefined,
          referenceImageName: referenceImageName || undefined,
          referenceImageUrl:
            referencePreviewUrl && referencePreviewUrl.length < 350_000
              ? referencePreviewUrl
              : undefined,
        },
        items: [],
      });

      pendingAttemptRef.current = null;
      setSubmitStatus('success');
      setSubmittedRecord(record);
      setChatHandoffDone(false);
      showToast(`Đã tiếp nhận yêu cầu tư vấn mã ${record.requestCode}!`, 'success');
    } catch (err) {
      const message =
        err instanceof OrderSubmissionError
          ? err.userMessage
          : 'Chưa thể lưu yêu cầu tư vấn sự kiện vào hệ thống. Thông tin của bạn vẫn được giữ nguyên — vui lòng bấm Thử gửi lại.';
      setSubmitStatus('error');
      setSubmitError(message);
      showToast(message, 'error');
    } finally {
      submittingRef.current = false;
    }
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    void executeSubmitForm();
  };

  const handleCopyReferenceCode = async () => {
    if (!submittedRecord) return;
    try {
      await navigator.clipboard.writeText(submittedRecord.requestCode);
    } catch {
      // Ignore clipboard restriction in sandboxed iframe
    }
    setCopiedCode(true);
    showToast(`Đã sao chép mã ${submittedRecord.requestCode}.`, 'success');
    window.setTimeout(() => setCopiedCode(false), 2200);
  };

  const handleChatHandoff = async () => {
    if (!submittedRecord) return;
    const safeSummary = `Chào Cake Crush, mình vừa gửi yêu cầu tư vấn Cake Events mã ${submittedRecord.requestCode}.\n- Loại sự kiện: ${eventType}\n- Ngày dự kiến: ${formatDateVi(eventDate)}\n- Số khách: ${guestCount}\n- Nhu cầu bánh: ${selectedNeeds.join(', ')}\nNhờ Cake Crush kiểm tra hồ sơ ${submittedRecord.requestCode} và tư vấn giúp mình nhé!`;
    try {
      await navigator.clipboard.writeText(safeSummary);
    } catch {
      // Ignore clipboard restriction in sandboxed iframe
    }
    updateRequestHandoff(submittedRecord.requestCode, 'chat_handoff_sent');
    setChatHandoffDone(true);
    showToast(
      `Đã sao chép tóm tắt mã ${submittedRecord.requestCode} để bạn dán vào ${CONTACT_CHANNEL_LABELS[contactChannel]}.`,
      'success'
    );
  };

  return (
    <section id="cake-events" aria-labelledby="cake-events-heading" className="relative">
      {/* =====================================================================
          PART 1: EDITORIAL POSTER HERO — Centered Headline + Pinned Collage
         ===================================================================== */}
      <div
        ref={posterRef}
        style={STARRY_EVENTS_BG_STYLE}
        className="relative text-white pt-4 pb-14 sm:pb-18 lg:pb-24 overflow-hidden"
      >
        {/* Scalloped lip dripping seamlessly from Make It Yours' white surface into Navy */}
        <ScallopLip color="#FFFFFF" className="-mt-4 mb-10 lg:mb-14" />

        {/* Soft ambient blush & lime glow behind the center editorial poster */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[560px] h-[400px] rounded-full bg-brand-pink/18 blur-3xl"
        />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* -----------------------------------------------------------------
              DESKTOP PINNED LEFT COLLAGE WING (lg+)
             ----------------------------------------------------------------- */}
          <motion.div
            style={{ y: leftWingY }}
            className="hidden lg:block pointer-events-none absolute inset-y-0 left-2 xl:left-4 w-[240px] xl:w-[270px] z-10"
          >
            {/* Top-Left Polaroid: Celebration Cake + Official Joy Sticker */}
            <motion.div
              initial={{ opacity: 0, x: -24, rotate: -9 }}
              whileInView={{ opacity: 1, x: 0, rotate: -6 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.55, ease: EDITORIAL_EASE }}
              whileHover={{ rotate: -1, scale: 1.05, y: -4 }}
              className="pointer-events-auto absolute top-2 left-0 w-[205px] xl:w-[225px] bg-white p-2.5 pb-6 shadow-[0_22px_38px_rgba(0,0,0,0.34)] border border-white/60 cursor-pointer"
              onClick={openConsultationModal}
            >
              <WashiTape
                color={COLLAGE_PHOTOS[0].tapeColor}
                className="absolute -top-2.5 left-1/2 -translate-x-1/2 -rotate-3 z-20"
              />
              <div className="aspect-[4/3.8] overflow-hidden bg-brand-pink-soft">
                <img
                  src={COLLAGE_PHOTOS[0].src}
                  alt={COLLAGE_PHOTOS[0].alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                />
              </div>
              <p className="mt-2 text-[11px] font-extrabold text-brand-blue text-center tracking-tight">
                {COLLAGE_PHOTOS[0].caption}
              </p>

              <motion.div
                aria-hidden="true"
                whileHover={{ scale: 1.18, rotate: 10 }}
                transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                className="absolute -top-6 -left-6 w-20 -rotate-12 z-30"
              >
                <CakeCrushSticker variant="joy" className="w-full" />
              </motion.div>
            </motion.div>

            {/* Bottom-Left Polaroid: Mini Desserts Tin Cakes */}
            <motion.div
              initial={{ opacity: 0, x: -18, rotate: 8 }}
              whileInView={{ opacity: 1, x: 0, rotate: 5 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.55, delay: 0.1, ease: EDITORIAL_EASE }}
              whileHover={{ rotate: 1, scale: 1.05, y: -4 }}
              className="pointer-events-auto absolute bottom-2 left-6 xl:left-10 w-[188px] xl:w-[205px] bg-brand-cream p-2.5 pb-6 shadow-[0_22px_38px_rgba(0,0,0,0.34)] border border-white/60 cursor-pointer"
              onClick={openConsultationModal}
            >
              <WashiTape
                color={COLLAGE_PHOTOS[1].tapeColor}
                className="absolute -top-2.5 right-6 rotate-6 z-20"
              />
              <div className="aspect-[4/3.6] overflow-hidden bg-brand-pink-soft">
                <img
                  src={COLLAGE_PHOTOS[1].src}
                  alt={COLLAGE_PHOTOS[1].alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                />
              </div>
              <p className="mt-2 text-[11px] font-extrabold text-brand-blue text-center tracking-tight">
                {COLLAGE_PHOTOS[1].caption}
              </p>
            </motion.div>
          </motion.div>

          {/* -----------------------------------------------------------------
              DESKTOP PINNED RIGHT COLLAGE WING (lg+)
             ----------------------------------------------------------------- */}
          <motion.div
            style={{ y: rightWingY }}
            className="hidden lg:block pointer-events-none absolute inset-y-0 right-2 xl:right-4 w-[240px] xl:w-[270px] z-10"
          >
            {/* Top-Right Polaroid: Tea Break Sets + Cherry Slice Sticker */}
            <motion.div
              initial={{ opacity: 0, x: 24, rotate: 9 }}
              whileInView={{ opacity: 1, x: 0, rotate: 6 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.55, delay: 0.06, ease: EDITORIAL_EASE }}
              whileHover={{ rotate: 1, scale: 1.05, y: -4 }}
              className="pointer-events-auto absolute top-0 right-2 xl:right-4 w-[200px] xl:w-[220px] bg-white p-2.5 pb-6 shadow-[0_22px_38px_rgba(0,0,0,0.34)] border border-white/60 cursor-pointer"
              onClick={openConsultationModal}
            >
              <WashiTape
                color={COLLAGE_PHOTOS[2].tapeColor}
                className="absolute -top-2.5 left-1/2 -translate-x-1/2 rotate-3 z-20"
              />
              <div className="aspect-[4/3.8] overflow-hidden bg-brand-pink-soft">
                <img
                  src={COLLAGE_PHOTOS[2].src}
                  alt={COLLAGE_PHOTOS[2].alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                />
              </div>
              <p className="mt-2 text-[11px] font-extrabold text-brand-blue text-center tracking-tight">
                {COLLAGE_PHOTOS[2].caption}
              </p>

              <motion.div
                aria-hidden="true"
                whileHover={{ scale: 1.2, rotate: -14 }}
                transition={{ type: 'spring', stiffness: 400, damping: 14 }}
                className="absolute -top-6 -right-5 w-14 rotate-12 z-30"
              >
                <CakeCrushSticker variant="cherry-slice" className="w-full" />
              </motion.div>
            </motion.div>

            {/* Bottom-Right Polaroid: Event Prep & Boxes */}
            <motion.div
              initial={{ opacity: 0, x: 18, rotate: -8 }}
              whileInView={{ opacity: 1, x: 0, rotate: -5 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.55, delay: 0.14, ease: EDITORIAL_EASE }}
              whileHover={{ rotate: -1, scale: 1.05, y: -4 }}
              className="pointer-events-auto absolute bottom-0 right-0 xl:right-2 w-[205px] xl:w-[222px] bg-brand-cream p-2.5 pb-6 shadow-[0_22px_38px_rgba(0,0,0,0.34)] border border-white/60 cursor-pointer"
              onClick={openConsultationModal}
            >
              <WashiTape
                color={COLLAGE_PHOTOS[3].tapeColor}
                className="absolute -top-2.5 left-6 -rotate-6 z-20"
              />
              <div className="aspect-[4/3.6] overflow-hidden bg-brand-pink-soft">
                <img
                  src={COLLAGE_PHOTOS[3].src}
                  alt={COLLAGE_PHOTOS[3].alt}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover transition-transform duration-500 hover:scale-105"
                />
              </div>
              <p className="mt-2 text-[11px] font-extrabold text-brand-blue text-center tracking-tight">
                {COLLAGE_PHOTOS[3].caption}
              </p>
            </motion.div>
          </motion.div>

          {/* -----------------------------------------------------------------
              CENTER EDITORIAL POSTER CONTENT (Always crisp, zero overlap)
             ----------------------------------------------------------------- */}
          <div className="relative z-20 max-w-2xl mx-auto text-center py-4 lg:py-10 lg:px-10 space-y-6">
            <EditorialReveal>
              <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.22em] text-brand-lime">
                {eventsCopy.eyebrow || 'CELEBRATIONS · TEA BREAKS · EVENTS'}
              </p>
            </EditorialReveal>

            <EditorialReveal delay={0.05}>
              <h2
                id="cake-events-heading"
                className="text-[2.45rem] sm:text-5xl lg:text-[3.85rem] font-extrabold text-white tracking-[-0.03em] leading-[1.03] text-balance"
              >
                Cake for the party,{' '}
                <span className="relative inline-block text-brand-pink italic font-bold">
                  joy for the moment.
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 320 18"
                    fill="none"
                    className="absolute -bottom-2 left-0 w-full h-3.5 text-brand-lime pointer-events-none"
                    preserveAspectRatio="none"
                  >
                    <motion.path
                      d="M4 12 C 84 3, 224 3, 316 11"
                      stroke="currentColor"
                      strokeWidth="6"
                      strokeLinecap="round"
                      initial={{ pathLength: 0, opacity: 0 }}
                      whileInView={{ pathLength: 1, opacity: 1 }}
                      viewport={{ once: true, amount: 0.4 }}
                      transition={{ duration: 0.65, delay: 0.15, ease: EDITORIAL_EASE }}
                    />
                  </svg>
                </span>
              </h2>
            </EditorialReveal>

            <EditorialReveal delay={0.1}>
              <p className="text-sm sm:text-base lg:text-[17px] text-white/85 leading-relaxed max-w-xl mx-auto pt-1">
                {eventsCopy.description ||
                  'Từ chiếc bánh nổi bật giữa bàn tiệc đến những món bánh nhỏ cho tea break, Cake Crush cùng bạn chuẩn bị những lựa chọn ngọt ngào phù hợp với từng dịp gặp gỡ.'}
              </p>
            </EditorialReveal>

            {/* Playful Event Poster Graphic Strip + CTA ("Got a date? Let's cake!") */}
            <EditorialReveal delay={0.14}>
              <div className="pt-3 flex flex-col items-center gap-5">
                {/* Playful Event Cue Row: Mini Calendar Graphic + Lead-in Phrase + Phone/Chat Graphic */}
                <div className="flex items-center justify-center gap-3 sm:gap-5">
                  {/* Illustrated Mini Calendar Card */}
                  <motion.div
                    aria-hidden="true"
                    whileHover={{ rotate: 6, scale: 1.12, y: -3 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 14 }}
                    className="w-12 h-13 sm:w-14 sm:h-15 rounded-2xl bg-brand-cream text-brand-blue border-2 border-brand-pink shadow-md -rotate-6 overflow-hidden flex flex-col shrink-0 cursor-pointer"
                    onClick={openConsultationModal}
                  >
                    <span className="bg-brand-pink text-white text-[8px] sm:text-[9px] font-extrabold uppercase tracking-wider py-0.5 text-center">
                      DATE
                    </span>
                    <span className="flex-1 flex items-center justify-center">
                      <Calendar className="w-5 h-5 text-brand-blue" />
                    </span>
                  </motion.div>

                  <p className="font-display text-xl sm:text-2xl font-extrabold text-brand-lime tracking-tight">
                    Got a date?{' '}
                    <span className="text-white italic font-bold">Let&apos;s cake!</span>
                  </p>

                  {/* Illustrated Mini Phone / Message Card */}
                  <motion.div
                    aria-hidden="true"
                    whileHover={{ rotate: -6, scale: 1.12, y: -3 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 14 }}
                    className="w-12 h-13 sm:w-14 sm:h-15 rounded-2xl bg-brand-pink-soft text-brand-blue border-2 border-brand-lime shadow-md rotate-6 flex items-center justify-center shrink-0 cursor-pointer"
                    onClick={openConsultationModal}
                  >
                    <Phone className="w-5 h-5 text-brand-pink" />
                  </motion.div>
                </div>

                {/* Primary Playful CTA Button */}
                <motion.button
                  type="button"
                  onClick={openConsultationModal}
                  whileHover={{ scale: 1.04, y: -3 }}
                  whileTap={{ scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                  className="group inline-flex items-center gap-3 px-8 py-4 rounded-full bg-brand-lime text-brand-blue text-base font-extrabold hover:bg-white shadow-[0_14px_30px_rgba(0,0,0,0.28)] transition-colors whitespace-nowrap"
                >
                  <MessageCircle className="w-5 h-5 text-brand-pink shrink-0 transition-transform duration-200 group-hover:-rotate-12" />
                  <span>{eventsCopy.ctaLabel || "Let's talk cake!"}</span>
                  <ArrowRight className="w-5 h-5 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
                </motion.button>

                <p className="text-xs text-white/70">
                  Sinh nhật · Tiệc cưới · Workshop · Tea break · Sự kiện doanh nghiệp
                </p>
              </div>
            </EditorialReveal>

            {/* Mobile & Tablet Curated Collage Strip (below CTA so headline & button stay 100% clear) */}
            <div className="lg:hidden grid grid-cols-2 sm:grid-cols-4 gap-3.5 pt-4">
              {COLLAGE_PHOTOS.map((photo, idx) => (
                <button
                  key={photo.id}
                  type="button"
                  onClick={openConsultationModal}
                  className={`relative bg-white p-2 pb-4 shadow-lg text-left transition-transform hover:scale-[1.03] ${
                    idx % 2 === 0 ? '-rotate-2' : 'rotate-2'
                  }`}
                >
                  <WashiTape
                    color={photo.tapeColor}
                    className="absolute -top-2 left-1/2 -translate-x-1/2 w-14 h-3.5 z-20"
                  />
                  <div className="aspect-[4/3.6] overflow-hidden bg-brand-pink-soft">
                    <img
                      src={photo.src}
                      alt={photo.alt}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="mt-1.5 text-[10px] font-extrabold text-brand-blue text-center truncate">
                    {photo.caption}
                  </p>
                </button>
              ))}
            </div>

            {/* Nectar-inspired Hand-Drawn White Looped Arrow pointing into "What's Included?" */}
            <div className="pt-2 flex justify-center">
              <motion.svg
                aria-hidden="true"
                viewBox="0 0 64 78"
                fill="none"
                initial={{ opacity: 0, y: -6 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.4 }}
                transition={{ duration: 0.55, delay: 0.2, ease: EDITORIAL_EASE }}
                className="w-12 h-16 text-brand-lime"
              >
                <path
                  d="M34 4 C 36 22, 34 38, 22 40 C 12 42, 12 28, 24 27 C 37 26, 39 46, 32 70"
                  stroke="currentColor"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <path
                  d="M23 61 L 32 72 L 42 62"
                  stroke="currentColor"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </motion.svg>
            </div>
          </div>
        </div>
      </div>

      {/* =====================================================================
          PART 2: WHAT'S INCLUDED? — Clean Warm Cream Editorial Grid (6 Items)
         ===================================================================== */}
      <div className="bg-brand-cream py-14 sm:py-20 border-b border-brand-blue/8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <EditorialReveal>
            <div className="text-center max-w-2xl mx-auto space-y-2.5">
              <p className="text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.2em] text-brand-pink">
                LỰA CHỌN BÁNH & DỊCH VỤ TƯ VẤN SỰ KIỆN
              </p>
              <h3 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-extrabold text-brand-blue tracking-tight leading-tight">
                What&apos;s Included?
              </h3>
              <p className="text-sm sm:text-base text-text-muted leading-relaxed">
                Linh hoạt kết hợp từng dòng bánh và dịch vụ chuẩn bị theo đúng quy mô, phong cách của buổi tiệc.
              </p>
            </div>
          </EditorialReveal>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {WHATS_INCLUDED_ITEMS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <EditorialReveal key={item.id} delay={idx * 0.05}>
                  <motion.div
                    whileHover={{ y: -4 }}
                    transition={{ type: 'spring', stiffness: 380, damping: 24 }}
                    className="h-full rounded-3xl bg-white border border-brand-blue/10 hover:border-brand-pink/45 p-5 sm:p-6 shadow-xs hover:shadow-md transition-colors flex items-start gap-4"
                  >
                    <div
                      className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${item.iconBg}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="space-y-1.5 min-w-0">
                      <h4 className="text-base sm:text-lg font-extrabold text-brand-blue leading-snug">
                        {item.title}
                      </h4>
                      <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </motion.div>
                </EditorialReveal>
              );
            })}
          </div>

          <EditorialReveal delay={0.12}>
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2 border-t border-brand-blue/10">
              <p className="text-xs text-text-muted text-center sm:text-left leading-relaxed max-w-2xl">
                Mỗi hạng mục trên là lựa chọn sản phẩm và dịch vụ tư vấn riêng — Cake Crush sẽ cùng bạn chọn phương án phù hợp nhất và báo giá cụ thể qua chat.
              </p>
              <button
                type="button"
                onClick={openConsultationModal}
                className="shrink-0 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-brand-blue text-white text-xs sm:text-sm font-bold hover:bg-brand-pink transition-colors whitespace-nowrap"
              >
                <Calendar className="w-4 h-4 text-brand-lime" />
                <span>Gửi yêu cầu tư vấn sự kiện</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </EditorialReveal>
        </div>
      </div>

      {/* =====================================================================
          PART 3: "LET'S TALK CAKE!" EVENT CONSULTATION MODAL
         ===================================================================== */}
      <AnimatePresence>
        {modalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setModalOpen(false)}
            className="fixed inset-0 z-50 bg-brand-blue/55 backdrop-blur-xs flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="cake-events-modal-title"
          >
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-[2rem] bg-white border border-brand-blue/15 shadow-2xl overflow-hidden"
            >
              {/* Modal Header */}
              <div className="px-6 py-4 bg-brand-blue text-white flex items-center justify-between gap-4 shrink-0">
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.18em] text-brand-lime">
                    Got a date? Let&apos;s cake!
                  </p>
                  <h3
                    id="cake-events-modal-title"
                    className="text-lg sm:text-xl font-extrabold text-white"
                  >
                    {submittedRecord
                      ? 'Đã tiếp nhận yêu cầu tư vấn'
                      : 'Tư vấn bánh tiệc & sự kiện'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  aria-label="Đóng biểu mẫu tư vấn"
                  className="w-9 h-9 rounded-full bg-white/15 hover:bg-brand-pink text-white flex items-center justify-center transition-colors shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Modal Content */}
              <div className="p-6 overflow-y-auto">
                {submittedRecord ? (
                  /* -------------------------------------------------------
                     CONFIRMATION & CHAT HANDOFF SCREEN
                     ------------------------------------------------------- */
                  <div className="space-y-6 py-2">
                    <div className="rounded-3xl bg-brand-cream border border-brand-blue/10 p-6 text-center space-y-3">
                      <div className="w-12 h-12 rounded-full bg-brand-lime text-brand-blue flex items-center justify-center mx-auto shadow-xs">
                        <CheckCircle2 className="w-6 h-6" />
                      </div>
                      <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-brand-pink">
                        Yêu cầu đã được lưu thành công
                      </p>
                      <h4 className="text-2xl font-extrabold text-brand-blue">
                        Mã tham chiếu của bạn
                      </h4>
                      <div className="inline-flex items-center gap-2.5 rounded-2xl bg-white border border-brand-blue/15 px-4 py-2.5">
                        <span className="font-mono text-lg sm:text-xl font-extrabold text-brand-blue tabular-nums">
                          {submittedRecord.requestCode}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyReferenceCode}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-brand-pink-soft text-brand-blue text-xs font-bold hover:bg-brand-pink hover:text-white transition-colors"
                        >
                          {copiedCode ? (
                            <>
                              <Check className="w-3.5 h-3.5" />
                              <span>Đã chép</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Sao chép</span>
                            </>
                          )}
                        </button>
                      </div>
                      <p className="text-xs sm:text-sm text-text-muted leading-relaxed max-w-lg mx-auto pt-1">
                        Website không tự động báo giá, chốt đơn hay thanh toán trực tuyến. Đội ngũ Cake Crush sẽ trao đổi trực tiếp qua chat để tư vấn mẫu bánh, số lượng, báo giá và phương án giao nhận phù hợp nhất.
                      </p>
                    </div>

                    {/* Quick Recap */}
                    <div className="rounded-2xl border border-brand-blue/10 bg-white p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="text-text-muted block">Sự kiện & ngày dự kiến</span>
                        <span className="font-bold text-brand-blue">
                          {eventType} · {formatDateVi(eventDate)}
                        </span>
                      </div>
                      <div>
                        <span className="text-text-muted block">Quy mô & nhu cầu</span>
                        <span className="font-bold text-brand-blue">
                          {guestCount} · {selectedNeeds.join(', ')}
                        </span>
                      </div>
                    </div>

                    {/* Chat Handoff Actions */}
                    <div className="space-y-3">
                      <button
                        type="button"
                        onClick={handleChatHandoff}
                        className="w-full inline-flex items-center justify-center gap-2 px-6 py-4 rounded-full bg-brand-blue text-white text-sm font-extrabold hover:bg-brand-pink transition-colors shadow-sm"
                      >
                        <Send className="w-4 h-4 text-brand-lime" />
                        <span>
                          Chuyển sang chat tư vấn ({CONTACT_CHANNEL_LABELS[contactChannel]})
                        </span>
                      </button>

                      {chatHandoffDone && (
                        <p className="text-xs text-emerald-700 font-semibold text-center leading-relaxed">
                          Đã sao chép nội dung kèm mã {submittedRecord.requestCode} — bạn chỉ cần mở {CONTACT_CHANNEL_LABELS[contactChannel]} và dán để đội ngũ tư vấn hỗ trợ ngay!
                        </p>
                      )}

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            const code = submittedRecord.requestCode;
                            setModalOpen(false);
                            navigate(`/yeu-cau/${code}`);
                          }}
                          className="text-xs font-bold text-brand-blue hover:text-brand-pink underline underline-offset-2"
                        >
                          Xem chi tiết phiếu yêu cầu →
                        </button>
                        <button
                          type="button"
                          onClick={resetForNewRequest}
                          className="text-xs font-semibold text-text-muted hover:text-brand-blue"
                        >
                          Gửi thêm yêu cầu khác
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* -------------------------------------------------------
                     SHORT EVENT CONSULTATION FORM
                     ------------------------------------------------------- */
                  <form onSubmit={handleSubmitForm} className="space-y-5">
                    {/* 1. Loại sự kiện */}
                    <div className="space-y-2">
                      <span className="block text-xs font-extrabold text-brand-blue">
                        Loại sự kiện *
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {EVENT_TYPE_OPTIONS.map((type) => {
                          const active = eventType === type;
                          return (
                            <button
                              key={type}
                              type="button"
                              onClick={() => setEventType(type)}
                              className={`px-3.5 py-2 rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
                                active
                                  ? 'bg-brand-blue text-white shadow-xs'
                                  : 'bg-brand-cream text-brand-blue border border-brand-blue/12 hover:border-brand-pink'
                              }`}
                            >
                              {type}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 2 & 3. Ngày tổ chức + Số lượng khách dự kiến */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="cake-evt-date"
                          className="block text-xs font-extrabold text-brand-blue mb-1.5"
                        >
                          Ngày tổ chức *
                        </label>
                        <input
                          id="cake-evt-date"
                          type="date"
                          min={getTodayIso()}
                          value={eventDate}
                          onChange={(e) => setEventDate(e.target.value)}
                          required
                          className="w-full rounded-xl border border-brand-blue/15 bg-brand-cream/45 px-3.5 py-2.5 text-sm text-brand-blue focus:bg-white focus:border-brand-pink focus:outline-none"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="cake-evt-guests"
                          className="block text-xs font-extrabold text-brand-blue mb-1.5"
                        >
                          Số lượng khách dự kiến
                        </label>
                        <select
                          id="cake-evt-guests"
                          value={guestCount}
                          onChange={(e) => setGuestCount(e.target.value)}
                          className="w-full rounded-xl border border-brand-blue/15 bg-brand-cream/45 px-3.5 py-2.5 text-sm text-brand-blue focus:bg-white focus:border-brand-pink focus:outline-none"
                        >
                          {GUEST_COUNT_PRESETS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* 4. Nhu cầu bánh (multi-select) */}
                    <div className="space-y-2">
                      <span className="block text-xs font-extrabold text-brand-blue">
                        Nhu cầu bánh (có thể chọn nhiều)
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {CAKE_NEED_OPTIONS.map((need) => {
                          const active = selectedNeeds.includes(need);
                          return (
                            <button
                              key={need}
                              type="button"
                              onClick={() => handleToggleNeed(need)}
                              aria-pressed={active}
                              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition-colors whitespace-nowrap ${
                                active
                                  ? 'bg-brand-pink text-white shadow-xs'
                                  : 'bg-white text-brand-blue border border-brand-blue/15 hover:border-brand-pink'
                              }`}
                            >
                              {active && <Check className="w-3.5 h-3.5 shrink-0" />}
                              <span>{need}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 5. Ngân sách dự kiến (không bắt buộc) */}
                    <div>
                      <label
                        htmlFor="cake-evt-budget"
                        className="block text-xs font-extrabold text-brand-blue mb-1.5"
                      >
                        Ngân sách dự kiến{' '}
                        <span className="font-normal text-text-muted">(không bắt buộc)</span>
                      </label>
                      <input
                        id="cake-evt-budget"
                        type="text"
                        value={budgetNote}
                        onChange={(e) => setBudgetNote(e.target.value)}
                        placeholder="VD: Khoảng 2 – 4 triệu, hoặc nhờ Cake Crush gợi ý theo số khách"
                        className="w-full rounded-xl border border-brand-blue/15 bg-brand-cream/45 px-3.5 py-2.5 text-sm text-brand-blue placeholder:text-text-muted focus:bg-white focus:border-brand-pink focus:outline-none"
                      />
                    </div>

                    {/* 6. Ghi chú & Hình ảnh tham khảo (không bắt buộc) */}
                    <div className="space-y-2.5">
                      <label
                        htmlFor="cake-evt-note"
                        className="block text-xs font-extrabold text-brand-blue"
                      >
                        Ghi chú hoặc hình ảnh tham khảo{' '}
                        <span className="font-normal text-text-muted">(không bắt buộc)</span>
                      </label>
                      <textarea
                        id="cake-evt-note"
                        rows={3}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="VD: Tông màu tiệc trắng kem & pastel, cần bánh kem chính 2 tầng + 30 phần bánh nhỏ cho tea break..."
                        className="w-full rounded-xl border border-brand-blue/15 bg-brand-cream/45 px-3.5 py-2.5 text-sm text-brand-blue placeholder:text-text-muted focus:bg-white focus:border-brand-pink focus:outline-none"
                      />

                      <div className="flex flex-wrap items-center gap-3">
                        <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-brand-blue/20 bg-white text-xs font-bold text-brand-blue hover:border-brand-pink cursor-pointer transition-colors">
                          <ImagePlus className="w-3.5 h-3.5 text-brand-pink" />
                          <span>
                            {referencePreviewUrl ? 'Đổi ảnh tham khảo' : 'Đính kèm ảnh tham khảo'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleReferencePhotoUpload}
                            className="sr-only"
                          />
                        </label>
                        {referencePreviewUrl && (
                          <div className="inline-flex items-center gap-2">
                            <img
                              src={referencePreviewUrl}
                              alt="Ảnh tham khảo sự kiện"
                              className="w-10 h-10 rounded-lg object-cover border border-brand-blue/15"
                            />
                            <span className="text-xs text-text-muted max-w-[160px] truncate">
                              {referenceImageName}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setReferencePreviewUrl(null);
                                setReferenceImageName('');
                              }}
                              className="text-xs font-semibold text-brand-pink hover:underline"
                            >
                              Xóa
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* 7. Thông tin liên hệ */}
                    <div className="pt-3 border-t border-brand-blue/10 space-y-4">
                      <span className="block text-xs font-extrabold uppercase tracking-[0.14em] text-brand-pink">
                        Thông tin liên hệ
                      </span>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label
                            htmlFor="cake-evt-name"
                            className="block text-xs font-extrabold text-brand-blue mb-1.5"
                          >
                            Họ và tên *
                          </label>
                          <input
                            id="cake-evt-name"
                            type="text"
                            value={contactName}
                            onChange={(e) => setContactName(e.target.value)}
                            placeholder="VD: Nguyễn Minh Anh"
                            required
                            className="w-full rounded-xl border border-brand-blue/15 bg-brand-cream/45 px-3.5 py-2.5 text-sm text-brand-blue placeholder:text-text-muted focus:bg-white focus:border-brand-pink focus:outline-none"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="cake-evt-phone"
                            className="block text-xs font-extrabold text-brand-blue mb-1.5"
                          >
                            Số điện thoại *
                          </label>
                          <input
                            id="cake-evt-phone"
                            type="tel"
                            value={contactPhone}
                            onChange={(e) => setContactPhone(e.target.value)}
                            placeholder="VD: 0905 123 456"
                            required
                            className="w-full rounded-xl border border-brand-blue/15 bg-brand-cream/45 px-3.5 py-2.5 text-sm text-brand-blue placeholder:text-text-muted focus:bg-white focus:border-brand-pink focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <span className="block text-xs font-extrabold text-brand-blue mb-2">
                          Kênh chat tư vấn thuận tiện
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {(['zalo', 'messenger', 'instagram'] as ContactChannel[]).map((ch) => (
                            <button
                              key={ch}
                              type="button"
                              onClick={() => setContactChannel(ch)}
                              className={`px-3.5 py-2 rounded-full border text-xs font-bold transition-colors whitespace-nowrap ${
                                contactChannel === ch
                                  ? 'border-brand-blue bg-brand-blue text-white'
                                  : 'border-brand-blue/15 bg-white text-brand-blue hover:border-brand-pink'
                              }`}
                            >
                              {CONTACT_CHANNEL_LABELS[ch]}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Submit Footer */}
                    <div className="pt-2 space-y-2.5">
                      {submitStatus === 'error' && submitError && (
                        <div
                          role="alert"
                          className="rounded-2xl bg-red-50 border border-red-200 p-3.5 text-xs text-red-900 space-y-2"
                        >
                          <div className="flex items-start gap-2">
                            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                            <p className="leading-relaxed">{submitError}</p>
                          </div>
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => void executeSubmitForm()}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-brand-blue text-white text-xs font-bold hover:bg-brand-pink transition-colors disabled:opacity-60"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            <span>Thử gửi lại</span>
                          </button>
                        </div>
                      )}
                      <motion.button
                        type="submit"
                        disabled={submitting}
                        aria-busy={submitting}
                        whileTap={submitting ? undefined : { scale: 0.98 }}
                        className="w-full inline-flex items-center justify-center gap-2 px-6 py-4 rounded-full bg-brand-lime text-brand-blue text-sm sm:text-base font-extrabold hover:bg-brand-blue hover:text-white disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-sm"
                      >
                        {submitting ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Đang gửi yêu cầu...</span>
                          </>
                        ) : (
                          <>
                            <MessageCircle className="w-4 h-4" />
                            <span>Gửi yêu cầu tư vấn sự kiện</span>
                            <ArrowRight className="w-4 h-4" />
                          </>
                        )}
                      </motion.button>
                      <p className="text-[11px] text-text-muted text-center leading-relaxed">
                        Không thanh toán trực tuyến và không tự động chốt đơn — Cake Crush sẽ tạo mã tham chiếu và tư vấn báo giá chi tiết qua chat.
                      </p>
                    </div>
                  </form>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
