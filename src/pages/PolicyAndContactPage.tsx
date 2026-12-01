import React, { useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from 'motion/react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Loader2,
  MapPin,
  MessageCircle,
  RefreshCw,
  Store,
  Wand2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ContactChannel } from '../types/cake';
import {
  CONTACT_CHANNEL_LABELS,
  generateIdempotencyKey,
  generateRequestCode,
} from '../services/requestStore';
import { OrderSubmissionError } from '../services/firestoreSync';
import { STORE_BRANCHES } from '../data/readyCakes';
import { CAKE_IMAGES } from '../data/catalog';
import { CakeCutoutStage } from '../components/CakeCutoutStage';
import {
  BlockRibbonDivider,
  CakeCrushSticker,
  EDITORIAL_EASE,
  EditorialReveal,
  NotebookPunchHeader,
  ScallopLip,
  SquiggleDivider,
  WashiTape,
  WaveDivider,
} from '../components/EditorialMotion';

interface PolicyAndContactPageProps {
  mode: 'policy' | 'contact';
}

interface OrderStepItem {
  num: string;
  eyebrow: string;
  title: string;
  desc: string;
  stageKicker: string;
  stageTitle: string;
  image: string;
  stageTone: 'blush' | 'cream' | 'powder' | 'rose';
  stagePattern: 'disc' | 'diagonal' | 'halo';
  ctaLabel: string;
  ctaPath: string;
}

const ORDERING_STEPS: OrderStepItem[] = [
  {
    num: '01',
    eyebrow: 'Bắt đầu thật nhẹ nhàng',
    title: 'Chọn bánh yêu thích',
    desc: 'Khám phá các mẫu bánh có sẵn, đặt trước hoặc bắt đầu với ý tưởng riêng.',
    stageKicker: 'Bước 01 · Chọn điểm bắt đầu',
    stageTitle: 'CHOOSE YOUR CAKE',
    image: CAKE_IMAGES.freshCreamHero,
    stageTone: 'blush',
    stagePattern: 'disc',
    ctaLabel: 'Khám phá các mẫu bánh',
    ctaPath: '/banh',
  },
  {
    num: '02',
    eyebrow: 'Tùy chỉnh theo dịp của bạn',
    title: 'Thêm dấu ấn riêng',
    desc: 'Chọn kích thước, hương vị, trang trí và ngày nhận bánh phù hợp.',
    stageKicker: 'Bước 02 · Cá nhân hóa',
    stageTitle: 'MAKE IT YOURS',
    image: CAKE_IMAGES.mousseBerry,
    stageTone: 'cream',
    stagePattern: 'halo',
    ctaLabel: 'Thử tự thiết kế bánh',
    ctaPath: '/tu-thiet-ke',
  },
  {
    num: '03',
    eyebrow: 'Nhanh gọn trong một phút',
    title: 'Gửi yêu cầu đặt bánh',
    desc: 'Kiểm tra thông tin và gửi yêu cầu đến Cake Crush.',
    stageKicker: 'Bước 03 · Gửi thông tin',
    stageTitle: 'SEND REQUEST',
    image: CAKE_IMAGES.bentoMini,
    stageTone: 'powder',
    stagePattern: 'diagonal',
    ctaLabel: 'Xem giỏ bánh của bạn',
    ctaPath: '/gio-hang',
  },
  {
    num: '04',
    eyebrow: 'Hoàn thiện cùng đội ngũ tiệm',
    title: 'Xác nhận cùng Cake Crush',
    desc: 'Đội ngũ tư vấn sẽ trao đổi về mẫu bánh, giá cuối cùng và thời gian nhận.',
    stageKicker: 'Bước 04 · Trao đổi qua chat',
    stageTitle: 'SWEET CONFIRMATION',
    image: CAKE_IMAGES.tiramisuClassic,
    stageTone: 'rose',
    stagePattern: 'halo',
    ctaLabel: 'Xem kênh trò chuyện',
    ctaPath: '/lien-he',
  },
];

const DELIVERY_AND_PREORDER_NOTES = [
  {
    num: '01',
    label: 'Đặt bánh trước',
    title: 'Gửi yêu cầu sớm cho mẫu đặt riêng',
    desc: 'Với các mẫu bánh đặt trước hoặc có chi tiết trang trí theo yêu cầu, gửi sớm giúp Cake Crush có thêm thời gian chăm chút. Thời gian hoàn thiện cụ thể sẽ được tư vấn theo từng mẫu bạn chọn.',
  },
  {
    num: '02',
    label: 'Giao & nhận bánh',
    title: 'Nhận tại tiệm hoặc giao tận nơi',
    desc: 'Bạn có thể chọn ghé nhận bánh trực tiếp tại tiệm hoặc đăng ký giao tận nơi. Khung giờ nhận phù hợp và chi phí giao bánh (nếu có) sẽ được trao đổi rõ ràng cùng bạn qua chat.',
  },
  {
    num: '03',
    label: 'Xác nhận yêu cầu',
    title: 'Trò chuyện trực tiếp trước khi chốt',
    desc: 'Website chỉ tiếp nhận yêu cầu đặt bánh, không tự động xác nhận đơn hay thanh toán trực tuyến. Đội ngũ tư vấn Cake Crush sẽ trao đổi và xác nhận giá cuối cùng với bạn qua chat.',
  },
];

const POLICY_FAQS = [
  {
    id: 'confirm-payment',
    tag: 'Xác nhận & Giá bánh',
    question: 'Website có tự động chốt đơn hay thanh toán trực tuyến không?',
    answer:
      'Không. Website giúp bạn chọn mẫu, thêm các tùy chọn yêu thích và gửi yêu cầu đặt bánh. Sau đó, đội ngũ tư vấn của Cake Crush sẽ liên hệ qua chat để trao đổi chi tiết về mẫu bánh, thời gian nhận và xác nhận giá cuối cùng cùng bạn.',
  },
  {
    id: 'today-cake',
    tag: 'Bánh có sẵn',
    question: 'Nếu cần bánh ngay hôm nay thì nên chọn mục nào?',
    answer:
      'Bạn có thể ghé mục "Có sẵn hôm nay" để xem những mẫu bánh đang có tại tiệm, hoặc nhắn trực tiếp để đội ngũ tư vấn hỗ trợ gợi ý mẫu phù hợp với nhu cầu của bạn.',
  },
  {
    id: 'customize-options',
    tag: 'Tùy chỉnh bánh',
    question: 'Tôi có thể thay đổi kích thước, hương vị và trang trí theo ý thích không?',
    answer:
      'Có. Mỗi dòng bánh tại Cake Crush có những tùy chọn kích thước, hương vị và chi tiết trang trí riêng để giữ trọn hương vị cũng như thẩm mỹ của bánh. Nếu có ý tưởng riêng, bạn có thể bắt đầu tại mục "Tự thiết kế".',
  },
  {
    id: 'delivery-time',
    tag: 'Giao nhận bánh',
    question: 'Thời gian nhận bánh và chi phí giao bánh được xác nhận ra sao?',
    answer:
      'Khi gửi yêu cầu, bạn chọn hình thức nhận tại tiệm hoặc giao tận nơi cùng ngày nhận mong muốn. Đội ngũ tư vấn Cake Crush sẽ trao đổi trực tiếp qua chat để thống nhất thời gian nhận thuận tiện và thông tin phí giao (nếu có).',
  },
  {
    id: 'event-wedding',
    tag: 'Bánh sự kiện',
    question: 'Cake Crush có nhận bánh tiệc, bánh cưới hoặc thiết kế theo chủ đề riêng không?',
    answer:
      'Có. Với các dịp đặc biệt như tiệc kỷ niệm, lễ cưới hay sự kiện riêng, bạn có thể bắt đầu từ mục "Tự thiết kế" hoặc gửi yêu cầu tư vấn sự kiện để Cake Crush cùng bạn tạo nên chiếc bánh phù hợp nhất.',
  },
];

const STARRY_NAVY_CARD_STYLE: React.CSSProperties = {
  backgroundColor: '#000F7F',
  backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56" viewBox="0 0 56 56"><path d="M14 6 L15.8 11.4 L21.4 11.4 L16.9 14.7 L18.6 20.1 L14 16.8 L9.4 20.1 L11.1 14.7 L6.6 11.4 L12.2 11.4 Z" fill="#D6F000" opacity="0.24"/><circle cx="42" cy="18" r="2" fill="#FFE6EC" opacity="0.3"/><path d="M40 38 L41.4 42.2 L45.8 42.2 L42.2 44.8 L43.6 49 L40 46.4 L36.4 49 L37.8 44.8 L34.2 42.2 L38.6 42.2 Z" fill="#F0547A" opacity="0.3"/></svg>'
  )}")`,
  backgroundSize: '56px 56px',
};

export function PolicyAndContactPage({ mode }: PolicyAndContactPageProps) {
  const { search, navigate, submitOrderRequest, showToast } = useApp();
  const prefersReducedMotion = useReducedMotion();
  const policyHeroRef = useRef<HTMLElement | null>(null);

  const { scrollYProgress: policyHeroScroll } = useScroll({
    target: policyHeroRef,
    offset: ['start start', 'end start'],
  });
  const heroLeftStickerY = useTransform(
    policyHeroScroll,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [0, -24]
  );
  const heroRightStickerY = useTransform(
    policyHeroScroll,
    [0, 1],
    prefersReducedMotion ? [0, 0] : [0, 20]
  );

  const isEventTopic = useMemo(() => {
    const params = new URLSearchParams(search);
    return params.get('topic') === 'event';
  }, [search]);

  const [activeStepIdx, setActiveStepIdx] = useState<number>(0);
  const [openFaqId, setOpenFaqId] = useState<string>(POLICY_FAQS[0].id);

  const pendingAttemptRef = useRef<{
    signature: string;
    idempotencyKey: string;
    requestCode: string;
  } | null>(null);
  const submittingRef = useRef(false);
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submitting = submitStatus === 'submitting';

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [contactChannel, setContactChannel] = useState<ContactChannel>('zalo');
  const [eventDate, setEventDate] = useState('');
  const [guestCount, setGuestCount] = useState('30 – 50 khách');
  const [eventNote, setEventNote] = useState('');

  const executeEventRequest = async () => {
    if (submittingRef.current) return;
    if (!name.trim() || !phone.trim() || !eventDate) {
      showToast('Vui lòng nhập họ tên, số điện thoại và ngày dự kiến tổ chức.', 'error');
      return;
    }

    const signature = JSON.stringify({
      name: name.trim(),
      phone: phone.trim(),
      contactChannel,
      eventDate,
      guestCount,
      eventNote: eventNote.trim(),
    });
    const attempt =
      pendingAttemptRef.current && pendingAttemptRef.current.signature === signature
        ? pendingAttemptRef.current
        : {
            signature,
            idempotencyKey: generateIdempotencyKey('evt'),
            requestCode: generateRequestCode(),
          };
    pendingAttemptRef.current = attempt;

    submittingRef.current = true;
    setSubmitStatus('submitting');
    setSubmitError(null);

    try {
      const record = await submitOrderRequest({
        idempotencyKey: attempt.idempotencyKey,
        requestCode: attempt.requestCode,
        requestType: 'event_consultation',
        customer: { name: name.trim(), phone: phone.trim() },
        contactChannel,
        fulfillment: {
          type: 'delivery',
          address: 'Trao đổi chi tiết địa điểm sự kiện qua chat',
          requestedDate: eventDate,
          requestedTimeSlot: 'Thỏa thuận theo lịch tiệc',
        },
        customerNote: `[Tư vấn bánh tiệc / sự kiện] Quy mô: ${guestCount}. Yêu cầu: ${eventNote.trim() || 'Tư vấn mẫu bánh cưới / tiệc nhiều tầng.'}`,
        items: [],
      });

      pendingAttemptRef.current = null;
      setSubmitStatus('success');
      showToast(`Đã tạo hồ sơ tư vấn sự kiện mã ${record.requestCode}!`, 'success');
      navigate(`/yeu-cau/${record.requestCode}`);
    } catch (err) {
      const message =
        err instanceof OrderSubmissionError
          ? err.userMessage
          : 'Chưa thể lưu hồ sơ tư vấn sự kiện vào hệ thống. Thông tin của bạn vẫn được giữ nguyên — vui lòng bấm Thử gửi lại.';
      setSubmitStatus('error');
      setSubmitError(message);
      showToast(message, 'error');
    } finally {
      submittingRef.current = false;
    }
  };

  const handleSubmitEventRequest = (e: React.FormEvent) => {
    e.preventDefault();
    void executeEventRequest();
  };

  if (mode === 'policy') {
    const activeStep = ORDERING_STEPS[activeStepIdx] || ORDERING_STEPS[0];

    return (
      <div className="-mb-20 overflow-x-clip">
        {/* ===================================================================
            1. EDITORIAL HERO — Playful Typographic Opener on Warm Cream Grid
           =================================================================== */}
        <section
          ref={policyHeroRef}
          className="relative bg-editorial-grid pt-4 pb-16 sm:pb-20 lg:pb-22 overflow-hidden"
        >
          <ScallopLip className="-mt-4 mb-10 lg:mb-14" />

          {/* Interactive Official Cake Crush Stickers framing the Hero cleanly */}
          <motion.button
            type="button"
            onClick={() => navigate('/banh-san')}
            aria-label="Joy, baked fresh daily — Xem bánh có sẵn hôm nay"
            style={{ y: heroLeftStickerY }}
            initial={{ opacity: 0, scale: 0.82, rotate: -14 }}
            animate={{ opacity: 1, scale: 1, rotate: -9 }}
            whileHover={{ scale: 1.16, rotate: 4, y: -4 }}
            whileTap={{ scale: 0.95 }}
            transition={{ type: 'spring', stiffness: 400, damping: 16 }}
            className="hidden lg:block absolute top-16 left-6 xl:left-14 z-10 w-24 xl:w-28 cursor-pointer"
          >
            <CakeCrushSticker variant="joy" className="w-full" />
          </motion.button>

          <motion.div
            aria-hidden="true"
            style={{ y: heroRightStickerY }}
            initial={{ opacity: 0, scale: 0.82, rotate: 14 }}
            animate={{ opacity: 1, scale: 1, rotate: 10 }}
            whileHover={{ scale: 1.2, rotate: -10 }}
            transition={{ type: 'spring', stiffness: 380, damping: 15 }}
            className="hidden lg:block absolute top-20 right-6 xl:right-14 z-10 w-20 xl:w-24 cursor-pointer"
          >
            <CakeCrushSticker variant="strawberry-slice" className="w-full" />
          </motion.div>

          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-8 relative z-20">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: EDITORIAL_EASE }}
              className="space-y-5"
            >
              <p className="text-xs font-extrabold uppercase tracking-[0.24em] text-brand-pink">
                HOW TO ORDER · 4 BƯỚC NHẸ NHÀNG
              </p>

              <h1 className="text-[2.55rem] sm:text-5xl lg:text-[4.25rem] font-extrabold text-brand-blue tracking-[-0.03em] leading-[1.04]">
                Chiếc bánh bạn thích,{' '}
                <span className="relative block sm:inline-block text-brand-pink italic font-bold">
                  chỉ vài bước thôi.
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 280 18"
                    fill="none"
                    className="hidden sm:block absolute -bottom-2 left-0 w-full h-3.5 text-brand-lime pointer-events-none"
                    preserveAspectRatio="none"
                  >
                    <motion.path
                      d="M4 12 C 74 3, 200 3, 276 11"
                      stroke="currentColor"
                      strokeWidth="6"
                      strokeLinecap="round"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 1 }}
                      transition={{ duration: 0.62, delay: 0.14, ease: EDITORIAL_EASE }}
                    />
                  </svg>
                </span>
              </h1>

              <p className="text-base sm:text-lg text-text-body leading-relaxed max-w-2xl mx-auto pt-1">
                Chọn chiếc bánh yêu thích, gửi yêu cầu và để Cake Crush cùng bạn hoàn thiện những chi tiết cuối cùng.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.48, delay: 0.1, ease: EDITORIAL_EASE }}
              className="flex flex-wrap items-center justify-center gap-3.5"
            >
              <motion.a
                href="#quy-trinh-dat-banh"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-brand-blue text-white text-sm font-semibold hover:bg-brand-pink transition-colors shadow-[0_8px_20px_rgba(0,15,127,0.16)] whitespace-nowrap"
              >
                <span>Xem 4 bước đặt bánh</span>
                <ArrowDown className="w-4 h-4" />
              </motion.a>
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => navigate('/banh')}
                className="inline-flex items-center gap-1.5 px-6 py-3.5 rounded-full bg-brand-lime text-brand-blue text-sm font-bold hover:bg-brand-lime-hover transition-colors border border-brand-blue/10 whitespace-nowrap"
              >
                <span>Khám phá mẫu bánh</span>
                <ArrowUpRight className="w-4 h-4" />
              </motion.button>
            </motion.div>

            {/* Clean 4-step editorial anchor bar with crisp stagger & hover spring */}
            <div className="pt-8 mt-2 border-t border-brand-blue/10">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 text-left">
                {ORDERING_STEPS.map((s, idx) => (
                  <motion.a
                    key={s.num}
                    href="#quy-trinh-dat-banh"
                    onClick={() => setActiveStepIdx(idx)}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.36, delay: 0.14 + idx * 0.05, ease: EDITORIAL_EASE }}
                    whileHover={{ y: -4 }}
                    className="group rounded-2xl bg-white/95 hover:bg-white border border-brand-blue/12 hover:border-brand-pink/50 px-4 py-3.5 transition-colors shadow-xs hover:shadow-md flex items-center gap-3"
                  >
                    <span className="font-display text-lg font-extrabold text-brand-pink group-hover:scale-110 transition-transform shrink-0 tabular-nums">
                      {s.num}
                    </span>
                    <span className="text-xs sm:text-sm font-bold text-brand-blue leading-snug group-hover:text-brand-pink transition-colors">
                      {s.title}
                    </span>
                  </motion.a>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Crisp Pattern Break */}
        <BlockRibbonDivider colorA="#000F7F" colorB="#FFE6EC" colorC="#D6F000" />

        {/* ===================================================================
            2. VISUAL EDITORIAL STEPPER — Interactive 4-Step Story on Crisp White
           =================================================================== */}
        <section id="quy-trinh-dat-banh" className="bg-white py-16 sm:py-24 scroll-mt-20">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
            <EditorialReveal>
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div className="space-y-2 max-w-xl">
                  <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-pink">
                    THE PROCESS · 01 — 04
                  </p>
                  <h2 className="text-3xl sm:text-5xl font-extrabold text-brand-blue tracking-tight leading-[1.06]">
                    Bốn bước nhẹ nhàng để có chiếc bánh đúng ý
                  </h2>
                </div>
                <p className="text-sm text-text-muted max-w-sm leading-relaxed">
                  Chọn từng bước bên dưới để xem chi tiết cách Cake Crush đồng hành cùng bạn từ lúc chọn mẫu đến khi nhận bánh.
                </p>
              </div>
            </EditorialReveal>

            {/* Horizontal Visual Progress Bar */}
            <div className="hidden lg:grid grid-cols-4 gap-4 relative">
              <div
                aria-hidden="true"
                className="absolute top-5 left-[12.5%] right-[12.5%] h-[2px] bg-brand-blue/10 rounded-full overflow-hidden"
              >
                <motion.div
                  initial={false}
                  animate={{
                    scaleX: activeStepIdx / Math.max(1, ORDERING_STEPS.length - 1),
                  }}
                  transition={{ duration: 0.4, ease: EDITORIAL_EASE }}
                  style={{ transformOrigin: 'left' }}
                  className="h-full w-full bg-gradient-to-r from-brand-blue to-brand-pink"
                />
              </div>
              {ORDERING_STEPS.map((step, idx) => {
                const isActive = idx === activeStepIdx;
                const isPast = idx < activeStepIdx;
                return (
                  <button
                    key={step.num}
                    type="button"
                    onClick={() => setActiveStepIdx(idx)}
                    className="relative z-10 flex flex-col items-center text-center gap-2.5 group focus:outline-none"
                  >
                    <span
                      className={`w-10 h-10 rounded-full font-display text-xs font-extrabold flex items-center justify-center transition-all duration-300 ${
                        isActive
                          ? 'bg-brand-blue text-white scale-110 shadow-md ring-4 ring-[#FFE6EC]'
                          : isPast
                            ? 'bg-brand-pink text-white'
                            : 'bg-[#FFE6EC] text-brand-blue group-hover:bg-brand-pink group-hover:text-white'
                      }`}
                    >
                      {step.num}
                    </span>
                    <span
                      className={`text-xs font-bold transition-colors ${
                        isActive
                          ? 'text-brand-blue'
                          : 'text-text-muted group-hover:text-brand-blue'
                      }`}
                    >
                      {step.title}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Split Editorial Stepper: Left Centered Animated Timeline + Right Animated Visual Cake Stage */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
              {/* Left Column: Perfectly Centered Connected Editorial Step List */}
              <div className="lg:col-span-6">
                {ORDERING_STEPS.map((step, idx) => {
                  const isActive = idx === activeStepIdx;
                  const isCompleted = idx < activeStepIdx;
                  const isLast = idx === ORDERING_STEPS.length - 1;

                  return (
                    <EditorialReveal key={step.num} delay={idx * 0.06}>
                      <div className="flex items-stretch gap-3.5 sm:gap-5">
                        {/* Perfectly Centered Numeral & Animated Connector Rail */}
                        <div className="flex flex-col items-center shrink-0 pt-2">
                          <motion.button
                            type="button"
                            whileTap={{ scale: 0.94 }}
                            onClick={() => setActiveStepIdx(idx)}
                            aria-current={isActive ? 'step' : undefined}
                            aria-label={`Bước ${step.num}: ${step.title}`}
                            className={`relative z-10 w-12 h-12 sm:w-14 sm:h-14 rounded-2xl font-display text-xl sm:text-2xl font-extrabold flex items-center justify-center shrink-0 transition-all duration-300 ${
                              isActive
                                ? 'bg-brand-blue text-white shadow-md ring-4 ring-[#FFE6EC] scale-105'
                                : isCompleted
                                  ? 'bg-brand-pink text-white shadow-xs'
                                  : 'bg-white text-brand-blue border border-brand-blue/15 hover:border-brand-pink'
                            }`}
                          >
                            {step.num}
                          </motion.button>

                          {/* Connector line ONLY between steps (no excess line below step 04) */}
                          {!isLast && (
                            <div
                              aria-hidden="true"
                              className="relative w-[3px] flex-1 my-2 rounded-full bg-[#FFE6EC] overflow-hidden min-h-[28px]"
                            >
                              <motion.div
                                initial={false}
                                animate={{ scaleY: isCompleted ? 1 : 0 }}
                                transition={{ duration: 0.42, ease: EDITORIAL_EASE }}
                                style={{ transformOrigin: 'top' }}
                                className="absolute inset-0 rounded-full bg-gradient-to-b from-brand-blue to-brand-pink"
                              />
                              {idx === activeStepIdx && (
                                <motion.span
                                  initial={{ y: '-100%', opacity: 0.2 }}
                                  animate={{ y: '320%', opacity: [0.2, 1, 0.2] }}
                                  transition={{
                                    duration: 1.5,
                                    repeat: Infinity,
                                    ease: 'easeInOut',
                                  }}
                                  className="absolute inset-x-0 top-0 h-5 rounded-full bg-brand-pink"
                                />
                              )}
                            </div>
                          )}
                        </div>

                        {/* Right Clickable Step Card */}
                        <button
                          type="button"
                          onClick={() => setActiveStepIdx(idx)}
                          aria-current={isActive ? 'step' : undefined}
                          className={`flex-1 text-left rounded-[1.75rem] p-5 sm:p-6 transition-all duration-300 border ${
                            isLast ? 'mb-0' : 'mb-4'
                          } ${
                            isActive
                              ? 'bg-[#FFE6EC]/75 border-brand-pink/40 shadow-sm'
                              : 'bg-brand-cream/45 border-brand-blue/8 hover:bg-brand-cream hover:border-brand-blue/20'
                          }`}
                        >
                          <div className="space-y-1.5">
                            <p
                              className={`text-[11px] font-bold uppercase tracking-[0.14em] transition-colors ${
                                isActive ? 'text-brand-pink' : 'text-text-muted'
                              }`}
                            >
                              {step.eyebrow}
                            </p>
                            <h3 className="text-xl sm:text-2xl font-extrabold text-brand-blue leading-snug">
                              {step.title}
                            </h3>
                            <p className="text-sm text-text-body/85 leading-relaxed">
                              {step.desc}
                            </p>

                            {/* Mobile Inline Cake Visual Preview for Active Step */}
                            <AnimatePresence initial={false}>
                              {isActive && (
                                <motion.div
                                  initial={{ opacity: 0, height: 0 }}
                                  animate={{ opacity: 1, height: 'auto' }}
                                  exit={{ opacity: 0, height: 0 }}
                                  transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
                                  className="lg:hidden overflow-hidden pt-4"
                                >
                                  <CakeCutoutStage
                                    src={step.image}
                                    alt={step.title}
                                    backdropKicker={step.stageKicker}
                                    backdropTitle={step.stageTitle}
                                    tone={step.stageTone}
                                    pattern={step.stagePattern}
                                    posterSize="sm"
                                    aspectClassName="aspect-[16/10]"
                                    className="rounded-2xl"
                                  />
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </button>
                      </div>
                    </EditorialReveal>
                  );
                })}
              </div>

              {/* Right Column: Sticky Animated Visual Stage (Desktop) */}
              <div className="hidden lg:block lg:col-span-6 lg:sticky lg:top-28">
                <div className="relative rounded-[2.5rem] bg-brand-cream border border-brand-blue/12 p-5 sm:p-6 shadow-md space-y-5 overflow-visible">
                  <WashiTape
                    color={activeStepIdx % 2 === 0 ? 'pink' : 'lime'}
                    className="absolute -top-2.5 left-12 -rotate-3 z-20"
                  />

                  {/* Official Cake Crush rotating seal badge popping cleanly on step switch */}
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`step-seal-${activeStep.num}`}
                      initial={{ opacity: 0, scale: 0.5, rotate: -30 }}
                      animate={{ opacity: 1, scale: 1, rotate: 8 }}
                      exit={{ opacity: 0, scale: 0.6, rotate: 20 }}
                      transition={{ type: 'spring', stiffness: 420, damping: 18 }}
                      className="pointer-events-none absolute -top-6 -right-4 z-30 w-16 h-16"
                    >
                      <div className="w-full h-full animate-slow-spin">
                        <CakeCrushSticker
                          variant={activeStepIdx % 2 === 0 ? 'lime-seal' : 'scallop-logo'}
                          className="w-full h-full"
                        />
                      </div>
                    </motion.div>
                  </AnimatePresence>

                  <div className="flex items-center justify-between px-1">
                    <span className="text-xs font-bold uppercase tracking-[0.18em] text-brand-pink">
                      {activeStep.stageKicker}
                    </span>
                    <span className="font-display text-sm font-extrabold text-brand-blue/50 tabular-nums">
                      {activeStep.num} / 04
                    </span>
                  </div>

                  <AnimatePresence mode="wait">
                    <motion.div
                      key={activeStep.num}
                      initial={{ opacity: 0, y: 12, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: -10, scale: 0.98 }}
                      transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
                      className="space-y-5"
                    >
                      <CakeCutoutStage
                        src={activeStep.image}
                        alt={activeStep.title}
                        backdropKicker={activeStep.eyebrow}
                        backdropTitle={activeStep.stageTitle}
                        tone={activeStep.stageTone}
                        pattern={activeStep.stagePattern}
                        posterSize="md"
                        aspectClassName="aspect-[4/3.4]"
                        className="rounded-[1.9rem]"
                      />

                      <div className="bg-white rounded-[1.5rem] p-5 border border-brand-blue/8 flex items-center justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-display text-lg font-extrabold text-brand-pink">
                              {activeStep.num}.
                            </span>
                            <h4 className="text-lg font-extrabold text-brand-blue">
                              {activeStep.title}
                            </h4>
                          </div>
                          <p className="text-sm text-text-muted leading-relaxed">
                            {activeStep.desc}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() => navigate(activeStep.ctaPath)}
                          className="shrink-0 inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-brand-blue text-white text-xs font-bold hover:bg-brand-pink transition-colors"
                        >
                          <span>{activeStep.ctaLabel}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </motion.div>
                  </AnimatePresence>

                  {/* Next / Prev quick step controls */}
                  <div className="flex items-center justify-between pt-1 px-1">
                    <button
                      type="button"
                      onClick={() => setActiveStepIdx((prev) => Math.max(0, prev - 1))}
                      disabled={activeStepIdx === 0}
                      className="text-xs font-bold text-brand-blue hover:text-brand-pink disabled:opacity-30 transition-colors"
                    >
                      ← Bước trước
                    </button>
                    <div className="flex items-center gap-1.5">
                      {ORDERING_STEPS.map((s, idx) => (
                        <button
                          key={s.num}
                          type="button"
                          onClick={() => setActiveStepIdx(idx)}
                          aria-label={`Chuyển đến bước ${s.num}`}
                          className={`h-2 rounded-full transition-all duration-300 ${
                            idx === activeStepIdx
                              ? 'w-7 bg-brand-pink'
                              : 'w-2 bg-brand-blue/20 hover:bg-brand-blue/40'
                          }`}
                        />
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveStepIdx((prev) => Math.min(ORDERING_STEPS.length - 1, prev + 1))
                      }
                      disabled={activeStepIdx === ORDERING_STEPS.length - 1}
                      className="text-xs font-bold text-brand-blue hover:text-brand-pink disabled:opacity-30 transition-colors"
                    >
                      Bước tiếp theo →
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            3. GOOD TO KNOW — Tactile Notebook Card on Soft Blush Band
           =================================================================== */}
        <SquiggleDivider topBgColor="#FFFFFF" bottomBgColor="#FFE6EC" strokeColor="#F0547A" />
        <section className="bg-[#FFE6EC] py-16 sm:py-22">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <EditorialReveal>
              <div className="relative rounded-[2.25rem] bg-brand-cream border border-brand-blue/12 shadow-sm overflow-hidden">
                <NotebookPunchHeader holeColor="#FFE6EC" ringColor="#000F7F" />

                <div className="px-6 pt-6 pb-10 sm:px-12 sm:pt-8 sm:pb-14">
                  <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-brand-blue/12">
                    <div className="space-y-1.5">
                      <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-brand-pink">
                        GOOD TO KNOW
                      </p>
                      <h2 className="text-2xl sm:text-4xl font-extrabold text-brand-blue tracking-tight">
                        Giao nhận & Đặt bánh trước
                      </h2>
                    </div>
                    <p className="text-sm text-text-muted max-w-sm leading-relaxed">
                      Mọi chi tiết về mẫu bánh, thời gian nhận và giá cuối cùng đều được Cake Crush trao đổi rõ ràng trước khi xác nhận.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-brand-blue/12 pt-8">
                    {DELIVERY_AND_PREORDER_NOTES.map((item, idx) => (
                      <div
                        key={item.num}
                        className={`space-y-2.5 ${
                          idx === 0
                            ? 'pb-7 md:pb-0 md:pr-8'
                            : idx === 1
                              ? 'py-7 md:py-0 md:px-8'
                              : 'pt-7 md:pt-0 md:pl-8'
                        }`}
                      >
                        <span className="text-xs font-extrabold text-brand-pink tabular-nums">
                          {item.num} · {item.label}
                        </span>
                        <h3 className="text-lg font-extrabold text-brand-blue leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-sm text-text-muted leading-relaxed">{item.desc}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </EditorialReveal>
          </div>
        </section>
        <SquiggleDivider topBgColor="#FFE6EC" bottomBgColor="#FDF7F0" strokeColor="#D6F000" />

        {/* ===================================================================
            4. FAQ SECTION — Asymmetric Editorial Accordion on Warm Cream
           =================================================================== */}
        <section className="bg-brand-cream py-16 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
              {/* Left Sticky Intro & Mini Cake Accent */}
              <div className="lg:col-span-4 lg:sticky lg:top-28 space-y-6">
                <EditorialReveal>
                  <div className="space-y-3">
                    <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-pink">
                      FAQ
                    </p>
                    <h2 className="text-3xl sm:text-4xl font-extrabold text-brand-blue tracking-tight leading-[1.08]">
                      Câu hỏi thường gặp
                    </h2>
                    <p className="text-sm text-text-muted leading-relaxed">
                      Những điều khách hàng thường hỏi trước khi gửi yêu cầu đặt bánh tại Cake Crush.
                    </p>
                    <button
                      type="button"
                      onClick={() => navigate('/lien-he')}
                      className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-blue hover:text-brand-pink transition-colors pt-1"
                    >
                      <span>Cần tư vấn thêm? Liên hệ tiệm</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </div>
                </EditorialReveal>

                <div className="hidden lg:block max-w-[235px] pt-3 relative">
                  <motion.div
                    whileHover={{ rotate: 0, y: -4 }}
                    transition={{ type: 'spring', stiffness: 340, damping: 20 }}
                    className="relative rounded-[1.75rem] bg-white p-2.5 border border-brand-blue/12 shadow-sm -rotate-2"
                  >
                    <WashiTape
                      color="lime"
                      className="absolute -top-2.5 left-1/2 -translate-x-1/2 rotate-2 z-20"
                    />
                    <CakeCutoutStage
                      src={CAKE_IMAGES.bentoMini}
                      alt="Mini Bento Cake Crush"
                      backdropTitle="SWEET"
                      tone="blush"
                      pattern="disc"
                      posterSize="sm"
                      aspectClassName="aspect-[4/3.6]"
                      className="rounded-2xl"
                    />
                    <motion.div
                      aria-hidden="true"
                      whileHover={{ scale: 1.2, rotate: 16 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                      className="absolute -bottom-5 -right-5 w-14 rotate-12 cursor-pointer z-20"
                    >
                      <CakeCrushSticker variant="croissant" className="w-full" />
                    </motion.div>
                  </motion.div>
                </div>
              </div>

              {/* Right Accordion List */}
              <div className="lg:col-span-8 space-y-3.5">
                {POLICY_FAQS.map((faq) => {
                  const isOpen = openFaqId === faq.id;
                  return (
                    <div
                      key={faq.id}
                      className={`rounded-[1.75rem] border transition-colors overflow-hidden ${
                        isOpen
                          ? 'border-brand-pink/50 bg-white shadow-xs'
                          : 'border-brand-blue/10 bg-white/80 hover:bg-white hover:border-brand-blue/25'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                        aria-expanded={isOpen}
                        className="w-full px-6 py-5 text-left flex items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-brand-pink block">
                            {faq.tag}
                          </span>
                          <span className="text-base sm:text-lg font-extrabold text-brand-blue block leading-snug">
                            {faq.question}
                          </span>
                        </div>
                        <motion.span
                          animate={{ rotate: isOpen ? 180 : 0 }}
                          transition={{ duration: 0.2 }}
                          className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                            isOpen
                              ? 'bg-brand-blue text-white'
                              : 'bg-[#FFE6EC] text-brand-blue'
                          }`}
                        >
                          <ChevronDown className="w-4 h-4" />
                        </motion.span>
                      </button>

                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.24, ease: EDITORIAL_EASE }}
                            className="overflow-hidden"
                          >
                            <div className="px-6 pb-6 text-sm text-text-body/90 leading-relaxed border-t border-brand-blue/8 pt-4">
                              {faq.answer}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* ===================================================================
            5. CLOSING CTA — Starry Imperial Blue Editorial Card on Cream
           =================================================================== */}
        <section className="bg-brand-cream pb-16 sm:pb-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <EditorialReveal>
              <div
                style={STARRY_NAVY_CARD_STYLE}
                className="relative overflow-hidden rounded-[2.5rem] text-white px-7 py-12 sm:px-14 sm:py-16 shadow-xl"
              >
                {/* Subtle soft blush glow accent */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-20 -top-20 w-72 h-72 rounded-full bg-brand-pink/25 blur-3xl"
                />

                <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                  <div className="lg:col-span-8 space-y-4">
                    <p className="text-xs font-extrabold uppercase tracking-[0.22em] text-brand-lime">
                      CAKE CRUSH · READY WHEN YOU ARE
                    </p>
                    <h2 className="text-3xl sm:text-5xl font-extrabold text-white tracking-tight leading-[1.06]">
                      Chiếc bánh tiếp theo của bạn{' '}
                      <span className="text-brand-lime italic font-bold">đang chờ!</span>
                    </h2>
                    <p className="text-sm sm:text-base text-white/80 max-w-xl leading-relaxed">
                      Chọn cách bắt đầu phù hợp nhất với dịp của bạn — đặt bánh trước, xem những mẫu đang có sẵn hôm nay hay tự phác họa chiếc bánh mang dấu ấn riêng.
                    </p>

                    <div className="flex flex-wrap items-center gap-3 pt-3">
                      <motion.button
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => navigate('/banh')}
                        className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-brand-lime text-brand-blue text-sm font-extrabold hover:bg-white transition-colors shadow-sm whitespace-nowrap"
                      >
                        <span>Đặt bánh trước</span>
                        <ArrowRight className="w-4 h-4" />
                      </motion.button>

                      <motion.button
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => navigate('/banh-san')}
                        className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#FFE6EC] text-brand-blue text-sm font-extrabold hover:bg-brand-pink hover:text-white transition-colors whitespace-nowrap"
                      >
                        <Store className="w-4 h-4" />
                        <span>Có sẵn hôm nay</span>
                      </motion.button>

                      <motion.button
                        type="button"
                        whileHover={{ y: -2 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => navigate('/tu-thiet-ke')}
                        className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full border border-white/30 bg-white/10 text-white text-sm font-bold hover:bg-white hover:text-brand-blue transition-colors whitespace-nowrap"
                      >
                        <Wand2 className="w-4 h-4" />
                        <span>Tự thiết kế</span>
                      </motion.button>
                    </div>
                  </div>

                  {/* Subtle Cutout Cake Accent with Official Sticker on Desktop */}
                  <div className="hidden lg:flex lg:col-span-4 justify-end">
                    <motion.div
                      whileHover={{ rotate: 0, scale: 1.03 }}
                      transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                      className="relative w-60 rounded-[2rem] bg-white/10 border border-white/20 p-3 rotate-2 backdrop-blur-xs"
                    >
                      <WashiTape
                        color="pink"
                        className="absolute -top-2.5 left-1/2 -translate-x-1/2 -rotate-3 z-20"
                      />
                      <CakeCutoutStage
                        src={CAKE_IMAGES.chocolateCherry}
                        alt="Bánh Cake Crush"
                        backdropTitle="SWEET"
                        tone="blue"
                        pattern="halo"
                        posterSize="sm"
                        aspectClassName="aspect-square"
                        className="rounded-[1.4rem]"
                      />
                      <motion.div
                        aria-hidden="true"
                        whileHover={{ scale: 1.18, rotate: -14 }}
                        transition={{ type: 'spring', stiffness: 400, damping: 15 }}
                        className="absolute -bottom-5 -left-6 w-20 -rotate-12 cursor-pointer z-20"
                      >
                        <CakeCrushSticker variant="pancake-tag" className="w-full" />
                      </motion.div>
                    </motion.div>
                  </div>
                </div>
              </div>
            </EditorialReveal>
          </div>
        </section>

        <WaveDivider topBgClass="bg-brand-cream" fillColor="#FFE6EC" />
      </div>
    );
  }

  return (
    <div className="-mb-20 overflow-x-clip">
      {/* Contact / Event Consultation Opener */}
      <section ref={policyHeroRef} className="relative bg-editorial-grid pt-4 pb-12 sm:pb-14 overflow-hidden">
        <ScallopLip className="-mt-4 mb-8 sm:mb-10" />

        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.82, rotate: 12 }}
          animate={{ opacity: 1, scale: 1, rotate: 9 }}
          whileHover={{ scale: 1.2, rotate: -10 }}
          transition={{ type: 'spring', stiffness: 380, damping: 15 }}
          className="hidden lg:block absolute top-14 right-10 xl:right-20 z-10 w-20 cursor-pointer"
        >
          <CakeCrushSticker variant="cherry-slice" className="w-full" />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.46, ease: EDITORIAL_EASE }}
          className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3 relative z-20"
        >
          <p className="text-xs font-extrabold uppercase tracking-[0.2em] text-brand-pink">
            {isEventTopic ? 'Bespoke Events & Weddings' : 'Contact Cake Crush'}
          </p>
          <h1 className="text-4xl sm:text-5xl font-extrabold text-brand-blue tracking-tight leading-[1.05]">
            {isEventTopic ? (
              <>
                Tư vấn bánh tiệc,{' '}
                <span className="text-brand-pink italic font-bold">bánh cưới & sự kiện.</span>
              </>
            ) : (
              <>
                Liên hệ{' '}
                <span className="relative inline-block text-brand-pink italic font-bold">
                  Cake Crush.
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 220 18"
                    fill="none"
                    className="absolute -bottom-2 left-0 w-full h-3.5 text-brand-lime pointer-events-none"
                    preserveAspectRatio="none"
                  >
                    <motion.path
                      d="M4 12 C 62 3, 154 3, 216 11"
                      stroke="currentColor"
                      strokeWidth="6"
                      strokeLinecap="round"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 1 }}
                      transition={{ duration: 0.58, delay: 0.12, ease: EDITORIAL_EASE }}
                    />
                  </svg>
                </span>
              </>
            )}
          </h1>
          <p className="text-sm sm:text-base text-text-muted max-w-2xl leading-relaxed pt-1">
            {isEventTopic
              ? 'Bánh nhiều tầng, bánh cưới và bánh lễ sự kiện được tư vấn thiết kế riêng theo chủ đề và quy mô tiệc. Gửi thông tin bên dưới để nhận mã hồ sơ tư vấn.'
              : 'Kết nối trực tiếp với Cake Crush qua Zalo OA, Messenger hoặc ghé trực tiếp hệ thống 5 chi nhánh tại Đà Nẵng.'}
          </p>
        </motion.div>
      </section>
      <BlockRibbonDivider colorA="#000F7F" colorB="#FFE6EC" colorC="#D6F000" />

      {/* Warm Cream Contact & Form Workspace */}
      <section className="bg-brand-cream py-12 sm:py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Event / Wedding Consultation Request Form */}
          <EditorialReveal className="lg:col-span-7">
            <form
              onSubmit={handleSubmitEventRequest}
              className="rounded-[2.25rem] border border-brand-blue/10 bg-white p-6 sm:p-8 space-y-5 shadow-xs"
            >
              <div className="space-y-1.5">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-pink">
                  <CalendarClock className="w-3.5 h-3.5" />
                  <span>Hồ sơ tư vấn riêng</span>
                </span>
                <h2 className="text-2xl font-extrabold text-brand-blue leading-snug">
                  Gửi yêu cầu tư vấn bánh tiệc / bánh cưới / sự kiện
                </h2>
                <p className="text-xs text-text-muted leading-relaxed">
                  Hồ sơ sẽ được gắn trạng thái Cần tư vấn báo giá và cấp mã CC-... để sale làm việc trực tiếp cùng bạn.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="evt-name" className="block text-xs font-bold text-brand-blue mb-1.5">
                    Họ và tên *
                  </label>
                  <input
                    id="evt-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="VD: Phạm Thảo Vy"
                    className="w-full rounded-xl border border-brand-blue/15 bg-brand-cream/40 px-4 py-3 text-sm focus:bg-white focus:border-brand-blue focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="evt-phone" className="block text-xs font-bold text-brand-blue mb-1.5">
                    Số điện thoại *
                  </label>
                  <input
                    id="evt-phone"
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="VD: 0908 123 456"
                    className="w-full rounded-xl border border-brand-blue/15 bg-brand-cream/40 px-4 py-3 text-sm focus:bg-white focus:border-brand-blue focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="evt-date" className="block text-xs font-bold text-brand-blue mb-1.5">
                    Ngày tổ chức dự kiến *
                  </label>
                  <input
                    id="evt-date"
                    type="date"
                    value={eventDate}
                    onChange={(e) => setEventDate(e.target.value)}
                    className="w-full rounded-xl border border-brand-blue/15 bg-brand-cream/40 px-4 py-3 text-sm focus:bg-white focus:border-brand-blue focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="evt-guests" className="block text-xs font-bold text-brand-blue mb-1.5">
                    Quy mô khách mời dự kiến
                  </label>
                  <select
                    id="evt-guests"
                    value={guestCount}
                    onChange={(e) => setGuestCount(e.target.value)}
                    className="w-full rounded-xl border border-brand-blue/15 bg-brand-cream/40 px-4 py-3 text-sm focus:bg-white focus:border-brand-blue focus:outline-none"
                  >
                    <option value="20 – 30 khách">20 – 30 khách</option>
                    <option value="30 – 50 khách">30 – 50 khách</option>
                    <option value="50 – 100 khách">50 – 100 khách</option>
                    <option value="Trên 100 khách">Trên 100 khách</option>
                  </select>
                </div>
              </div>

              <div>
                <span className="block text-xs font-bold text-brand-blue mb-2">Kênh chat tư vấn</span>
                <div className="flex flex-wrap gap-2">
                  {(['zalo', 'messenger', 'instagram'] as ContactChannel[]).map((ch) => (
                    <motion.button
                      key={ch}
                      type="button"
                      whileTap={{ scale: 0.96 }}
                      onClick={() => setContactChannel(ch)}
                      className={`px-4 py-2.5 rounded-full border text-xs font-bold transition-colors ${
                        contactChannel === ch
                          ? 'border-brand-blue bg-brand-blue text-white'
                          : 'border-brand-blue/15 bg-white text-brand-blue hover:border-brand-pink'
                      }`}
                    >
                      {CONTACT_CHANNEL_LABELS[ch]}
                    </motion.button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="evt-note" className="block text-xs font-bold text-brand-blue mb-1.5">
                  Ý tưởng, số tầng hoặc chủ đề sự kiện
                </label>
                <textarea
                  id="evt-note"
                  rows={3}
                  value={eventNote}
                  onChange={(e) => setEventNote(e.target.value)}
                  placeholder="VD: Bánh cưới 2 tầng tông trắng kem hoa tươi, phong cách tối giản..."
                  className="w-full rounded-xl border border-brand-blue/15 bg-brand-cream/40 px-4 py-3 text-sm focus:bg-white focus:border-brand-blue focus:outline-none"
                />
              </div>

              {submitStatus === 'error' && submitError && (
                <div
                  role="alert"
                  className="rounded-2xl bg-red-50 border border-red-200 p-4 text-xs text-red-900 space-y-2"
                >
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    <p className="leading-relaxed">{submitError}</p>
                  </div>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void executeEventRequest()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-brand-blue text-white text-xs font-bold hover:bg-brand-pink transition-colors disabled:opacity-60"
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
                className="inline-flex items-center gap-2 px-7 py-4 rounded-full bg-brand-blue text-white text-sm font-extrabold hover:bg-brand-pink disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-sm"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-brand-lime" />
                    <span>Đang gửi yêu cầu...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-brand-lime" />
                    <span>Gửi yêu cầu tư vấn & nhận mã hồ sơ</span>
                  </>
                )}
              </motion.button>
            </form>
          </EditorialReveal>

          {/* Right: Direct Channels & 5 Đà Nẵng Branches */}
          <aside className="lg:col-span-5 space-y-5">
            <EditorialReveal delay={0.08}>
              <div className="rounded-[2rem] bg-brand-blue text-white p-6 space-y-4 shadow-md">
                <h3 className="text-base font-extrabold text-white flex items-center gap-2">
                  <MessageCircle className="w-4 h-4 text-brand-lime" />
                  <span>Kênh tư vấn trực tiếp</span>
                </h3>
                <ul className="space-y-2 text-sm text-white/85">
                  <li>Zalo OA: Cake Crush Official</li>
                  <li>Messenger: m.me/cakecrush.vn</li>
                  <li>Instagram: @cakecrush.vn</li>
                </ul>
                <p className="text-xs text-brand-lime font-semibold pt-1">
                  Giờ tiếp nhận tư vấn: 08:30 – 21:00 mỗi ngày.
                </p>
              </div>
            </EditorialReveal>

            <EditorialReveal delay={0.14}>
              <div className="rounded-[2rem] border border-brand-blue/10 bg-white p-6 space-y-4 shadow-xs">
                <h3 className="text-base font-extrabold text-brand-blue flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-brand-pink" />
                  <span>Hệ thống 5 chi nhánh Cake Crush Đà Nẵng</span>
                </h3>
                <ul className="space-y-3.5 text-xs text-text-muted leading-relaxed">
                  {STORE_BRANCHES.map((branch) => (
                    <li
                      key={branch.id}
                      className="pb-3.5 border-b border-brand-blue/10 last:border-0 last:pb-0"
                    >
                      <span className="font-bold text-brand-blue block text-sm">
                        {branch.address}
                      </span>
                      <div className="flex items-center justify-between gap-2 mt-1">
                        <span className="tabular-nums">Mở cửa {branch.hours}</span>
                        <button
                          type="button"
                          onClick={() => navigate(`/banh-san?branch=${branch.id}`)}
                          className="text-brand-pink font-bold hover:underline shrink-0"
                        >
                          Xem bánh sẵn →
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </EditorialReveal>
          </aside>
        </div>
      </section>

      <WaveDivider topBgClass="bg-brand-cream" fillColor="#FFE6EC" />
    </div>
  );
}
