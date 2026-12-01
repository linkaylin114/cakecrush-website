import { CartItem, ContactChannel, OrderRequest } from '../types/cake';
import { formatVnd } from './pricingAdapter';

/**
 * Full order summary the customer copies or shares into Zalo / Messenger /
 * Instagram after submitting. The customer sends it themselves, so it may
 * carry the details the shop needs to find and confirm the request.
 */
export type OrderSummarySource = Pick<
  OrderRequest,
  | 'requestCode'
  | 'requestType'
  | 'customer'
  | 'fulfillment'
  | 'items'
  | 'pricingStatus'
  | 'estimatedTotalVnd'
  | 'fromTotalVnd'
> &
  Partial<Pick<OrderRequest, 'customerNote' | 'eventDetails'>>;

function formatDate(value?: string): string {
  if (!value) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : value;
}

function formatSize(size: string): string {
  return /^\d+$/.test(size) ? `${size}cm` : size;
}

function itemPriceLabel(item: CartItem): string {
  if (item.quote.status === 'consultation_required') return 'cần tư vấn giá';
  if (item.quote.totalVnd) return formatVnd(item.quote.totalVnd * item.qty);
  if (item.quote.fromPriceVnd) return `từ ${formatVnd(item.quote.fromPriceVnd * item.qty)}`;
  return 'tư vấn giá';
}

function describeItem(item: CartItem, index: number): string[] {
  const c = item.config;
  const lines = [`${index + 1}. ${item.qty} × ${item.title} — ${itemPriceLabel(item)}`];
  const specs = [c.variantLabel, c.size ? `size ${formatSize(c.size)}` : '', c.flavor, c.colorTone ? `màu ${c.colorTone}` : '']
    .filter(Boolean)
    .join(' · ');
  if (specs) lines.push(`   • ${specs}`);
  if (c.writingText) lines.push(`   • Chữ trên bánh: "${c.writingText}"`);
  if (c.greetingCardMessage) lines.push(`   • Lời chúc thiệp: "${c.greetingCardMessage}"`);
  if (c.includedAccessoryKit) {
    const candle =
      c.includedCandleChoice === 'number' && c.includedCandleNumbers
        ? `nến số ${c.includedCandleNumbers}`
        : 'nến que';
    lines.push(`   • Bộ tặng kèm: ${c.includedAccessoryKit === 'bento' ? 'Bento Kit' : 'Standard Kit'} (${candle})`);
  }
  if (c.extraAccessories && c.extraAccessories.length > 0) {
    lines.push(`   • Phụ kiện thêm: ${c.extraAccessories.map((a) => `${a.label} x${a.qty}`).join(', ')}`);
  }
  if (c.note) lines.push(`   • Ghi chú: ${c.note}`);
  if (c.referenceImageUrl) lines.push('   • Có ảnh tham khảo (mình gửi kèm ảnh trong chat nhé)');
  return lines;
}

function totalLabel(r: OrderSummarySource): string {
  if (r.pricingStatus === 'consultation_required') return 'Cần tư vấn báo giá';
  if (r.estimatedTotalVnd !== undefined && r.pricingStatus !== 'from_price') {
    return `${formatVnd(r.estimatedTotalVnd)} (dự kiến, chờ tiệm xác nhận)`;
  }
  if (r.fromTotalVnd !== undefined) return `Từ ${formatVnd(r.fromTotalVnd)} (chờ tiệm báo giá cuối)`;
  return 'Chờ tiệm báo giá';
}

export function buildOrderSummaryMessage(r: OrderSummarySource, receiptUrl?: string): string {
  const isEvent = r.requestType === 'event_consultation';
  const lines: string[] = [
    `Chào Cake Crush, mình vừa gửi ${isEvent ? 'yêu cầu tư vấn bánh sự kiện' : 'yêu cầu đặt bánh'} trên web.`,
    '',
    `📌 Mã yêu cầu: ${r.requestCode}`,
    `👤 Người đặt: ${[r.customer.name, r.customer.phone].filter(Boolean).join(' · ')}`,
  ];

  const when = [formatDate(r.fulfillment.requestedDate), r.fulfillment.requestedTimeSlot].filter(Boolean).join(', ');
  if (when) lines.push(`📅 Ngày nhận: ${when}`);
  lines.push(
    r.fulfillment.type === 'pickup'
      ? `🏠 Nhận tại: ${r.fulfillment.branch || 'cửa hàng'}`
      : `🚚 Giao tận nơi${r.fulfillment.address ? `: ${r.fulfillment.address}` : ''}`
  );

  if (isEvent && r.eventDetails) {
    const e = r.eventDetails;
    lines.push('', '🎉 Thông tin sự kiện:');
    lines.push(`   • Loại sự kiện: ${e.eventType}`);
    if (e.eventDate) lines.push(`   • Ngày tổ chức: ${formatDate(e.eventDate)}`);
    if (e.guestCount) lines.push(`   • Số khách: ${e.guestCount}`);
    if (e.cakeNeeds && e.cakeNeeds.length > 0) lines.push(`   • Cần: ${e.cakeNeeds.join(', ')}`);
    if (e.budgetNote) lines.push(`   • Ngân sách: ${e.budgetNote}`);
    if (e.referenceImageUrl || e.referenceImageName) lines.push('   • Có ảnh tham khảo (mình gửi kèm ảnh trong chat nhé)');
  }

  if (r.items.length > 0) {
    lines.push('', '🎂 Bánh đã chọn:');
    r.items.forEach((item, i) => lines.push(...describeItem(item, i)));
  }

  lines.push('', `💰 Tạm tính: ${totalLabel(r)}`);
  if (r.customerNote) lines.push(`📝 Ghi chú: ${r.customerNote}`);
  if (receiptUrl) lines.push('', `Xem phiếu yêu cầu: ${receiptUrl}`);
  lines.push('', 'Nhờ Cake Crush kiểm tra và xác nhận giúp mình nhé!');
  return lines.join('\n');
}

/**
 * Real chat link for the customer's chosen channel, or null when the shop
 * has no handle for it (the customer then pastes the copied message).
 * Zalo and Messenger links cannot prefill text, so we always copy first.
 */
export function buildShopChatLink(
  channel: ContactChannel,
  opts: {
    zaloUrl?: string;
    zaloPhone?: string;
    messengerUrl?: string;
    facebookUrl?: string;
    instagramUrl?: string;
  }
): string | null {
  const withScheme = (raw: string) => (/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);

  if (channel === 'zalo') {
    const raw = (opts.zaloUrl || '').trim();
    if (raw) {
      const digits = raw.replace(/\D/g, '');
      return /^[\d\s.+-]+$/.test(raw) && digits.length >= 9 ? `https://zalo.me/${digits}` : withScheme(raw);
    }
    const phone = (opts.zaloPhone || '').replace(/\D/g, '');
    return phone.length >= 9 ? `https://zalo.me/${phone}` : null;
  }

  if (channel === 'messenger') {
    const raw = (opts.messengerUrl || opts.facebookUrl || '').trim();
    if (!raw) return null;
    if (/(m\.me|messenger\.com)\//i.test(raw)) return withScheme(raw);
    // A Facebook page link opens Messenger via m.me/<page id or username>.
    const m = /facebook\.com\/(?:profile\.php\?id=)?([A-Za-z0-9.\-_]+)/i.exec(raw);
    return m ? `https://m.me/${m[1]}` : withScheme(raw);
  }

  const raw = (opts.instagramUrl || '').trim();
  if (!raw) return null;
  // instagram.com/<user> -> ig.me/m/<user> opens the Direct chat.
  const m = /instagram\.com\/([A-Za-z0-9._]+)/i.exec(raw);
  return m ? `https://ig.me/m/${m[1]}` : withScheme(raw);
}
