import React from 'react';

interface TitleOverlayProps {
  onStart: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({ onStart }) => {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-gradient-to-b from-[#080d16]/55 via-[#080d16]/40 to-[#080d16]/65 px-6">
      <div className="max-w-lg text-center">
        <p className="text-xs tracking-wide text-amber-200/90 mb-3">
          Thế giới pixel góc nhìn ngang · Bốn mùa &amp; Thời tiết động
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-tight text-stone-50 mb-4 text-balance">
          Lạc Bước Rừng Mơ
        </h1>
        <p className="text-sm sm:text-base text-stone-200/90 leading-relaxed mb-8 max-w-md mx-auto">
          Hóa thân thành linh hồn rừng nhỏ bé phát sáng nhẹ, thong thả dạo bước dưới nắng vàng, bóng mây trôi, mưa cầu vồng, đom đóm và sao băng đêm.
        </p>

        <button
          type="button"
          onClick={onStart}
          className="px-7 py-3 rounded-xl bg-amber-200 text-stone-950 font-medium text-sm hover:bg-amber-100 active:scale-[0.98] transition-all shadow-lg cursor-pointer whitespace-nowrap shrink-0"
        >
          Bắt đầu dạo bước
        </button>

        <p className="mt-6 text-xs text-stone-300/85">
          A / D hoặc phím mũi tên để đi dạo · Space để nhún nhẹ · H để ẩn giao diện
        </p>
      </div>
    </div>
  );
};
