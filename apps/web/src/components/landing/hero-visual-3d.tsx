'use client';

import { useRef } from 'react';
import Image from 'next/image';

export function HeroVisual3D() {
  const ref = useRef<HTMLDivElement>(null);

  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    const rotY = (x - 0.5) * 14;
    const rotX = (0.5 - y) * 10;
    el.style.transform = `rotateY(${rotY - 6}deg) rotateX(${rotX + 3}deg) translateY(-4px)`;
  }

  function onLeave() {
    const el = ref.current;
    if (!el) return;
    el.style.transform = '';
  }

  return (
    <div className="scene-3d animate-fade relative mx-auto w-full max-w-lg lg:max-w-none">
      <div className="orb animate-pulse-glow -inset-8 left-1/2 top-1/2 h-[70%] w-[80%] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(circle,rgba(37,211,102,0.45),transparent_70%)]" />
      <div
        ref={ref}
        className="card-3d animate-float-3d relative overflow-hidden p-2 sm:p-3"
        onMouseMove={onMove}
        onMouseLeave={onLeave}
      >
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-white/40 via-transparent to-wa/10" />
        <Image
          src="/brand/flow-whatsapp.png"
          alt="Parcours WhatsInvoice : créer, envoyer, payer et confirmer sur WhatsApp"
          width={1200}
          height={900}
          className="relative z-[1] h-auto w-full rounded-xl object-contain"
          priority
        />
        <div className="pointer-events-none absolute -bottom-6 left-1/2 h-8 w-3/4 -translate-x-1/2 rounded-[100%] bg-black/25 blur-xl" />
      </div>
    </div>
  );
}
