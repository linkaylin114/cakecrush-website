/** Local preview only: the real Admin Portal, opened without a login (see portalAuth and portalData). */
import React from 'react';
import { AdminPage as Portal } from '../src/pages/AdminPage';

export function AdminPage() {
  return (
    <>
      <p className="bg-[#D6F000] px-4 py-2 text-center text-xs font-semibold text-[#000F7F]">
        Bản chạy thử trên máy: bài viết ở đây không lên web thật. Các mục khác chỉ để xem.
      </p>
      <Portal />
    </>
  );
}
