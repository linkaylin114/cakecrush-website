import React from 'react';
import { useApp } from '../context/AppContext';
import { OFFICIAL_LOGO_URL } from '../data/catalog';

export function Footer() {
  const { navigate } = useApp();

  return (
    <footer className="border-t border-brand-pink/15 bg-brand-pink-soft mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5 space-y-3.5">
            <img
              src={OFFICIAL_LOGO_URL}
              alt="Cake Crush"
              className="h-8 w-auto object-contain"
              referrerPolicy="no-referrer"
            />
            <p className="font-display text-lg sm:text-xl font-extrabold text-brand-blue tracking-tight leading-snug pt-1">
              A little sweetness, a lot of love.
            </p>
            <p className="text-sm text-text-muted leading-relaxed max-w-sm">
              Những chiếc bánh xinh xắn, được làm bằng sự chăm chút để cùng bạn lưu giữ những khoảnh khắc ngọt ngào.
            </p>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="text-sm font-bold text-brand-blue">Khám phá</h3>
            <ul className="space-y-2 text-sm text-text-muted">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/banh')}
                  className="hover:text-brand-pink transition-colors"
                >
                  Đặt bánh trước
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/banh-san')}
                  className="hover:text-brand-pink transition-colors"
                >
                  Có sẵn hôm nay
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/tu-thiet-ke')}
                  className="hover:text-brand-pink transition-colors"
                >
                  Tự thiết kế bánh
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/bo-suu-tap')}
                  className="hover:text-brand-pink transition-colors"
                >
                  Bộ sưu tập
                </button>
              </li>
              <li>
                <a
                  href="/tin-tuc"
                  onClick={(e) => {
                    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
                    e.preventDefault();
                    navigate('/tin-tuc');
                  }}
                  className="hover:text-brand-pink transition-colors"
                >
                  Tin tức
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/gio-hang')}
                  className="hover:text-brand-pink transition-colors"
                >
                  Giỏ bánh của bạn
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h3 className="text-sm font-bold text-brand-blue">Hỗ trợ & Tư vấn</h3>
            <ul className="space-y-2 text-sm text-text-muted">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/chinh-sach-dat-banh')}
                  className="hover:text-brand-pink transition-colors"
                >
                  Cách đặt bánh & Chính sách
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/lien-he')}
                  className="hover:text-brand-pink transition-colors"
                >
                  Liên hệ & Hệ thống cửa hàng
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/lien-he?topic=event')}
                  className="text-brand-pink font-medium hover:underline transition-colors text-left"
                >
                  Tư vấn bánh sự kiện →
                </button>
              </li>
            </ul>
            <p className="text-xs text-text-muted pt-2">
              Mở cửa 08:00 – 21:30 hằng ngày · Zalo OA · Messenger · Instagram
            </p>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-brand-pink/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-text-muted">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p>© {new Date().getFullYear()} Cake Crush. Đà Nẵng.</p>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="hover:text-brand-blue transition-colors"
            >
              Quản trị (Admin)
            </button>
          </div>
          <p className="font-semibold italic text-brand-pink">Our cakes, your crush!</p>
        </div>
      </div>
    </footer>
  );
}
