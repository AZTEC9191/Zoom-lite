import React from 'react';
import { ZoomLogo } from '../common/ZoomLogo';

export function PromoBanner({ onCtaClick }) {
  return (
    <div className="w-full max-w-[610px] h-[420px] flex overflow-hidden shadow-card rounded-[2px] bg-[#6C004E]">
      {/* Left magenta content column matching Screenshot 1 */}
      <div className="w-[57%] bg-[#6C004E] text-white p-9 flex flex-col justify-between">
        <div>
          <ZoomLogo variant="white" size="md" className="mb-8" />
          <h2 className="text-[31px] leading-[1.15] font-serif font-normal tracking-tight mb-5">
            AI decisions
            <br />
            that organizations
            <br />
            need to get right
            <br />
            in 2027.
          </h2>
          <p className="text-[14px] text-white/85 font-medium tracking-wide">
            Feb 18, 2027 | 11:30 a.m. SGT
          </p>
        </div>

        <div>
          <button
            type="button"
            onClick={onCtaClick}
            className="bg-[#0B5CFF] hover:bg-[#004EEB] text-white font-semibold text-[14px] px-7 py-2.5 rounded-full transition-colors shadow-sm"
          >
            Save your spot
          </button>
        </div>
      </div>

      {/* Right editorial image half */}
      <div className="w-[43%] bg-[#EAE3D9] relative overflow-hidden">
        <img
          src="/promo-editorial.jpg"
          alt="Workspace session"
          className="w-full h-full object-cover object-center"
        />
      </div>
    </div>
  );
}
