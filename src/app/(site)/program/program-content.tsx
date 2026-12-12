'use client';
import React, { useId, useRef } from 'react';
import Image from 'next/image';
import { withBasePath } from '@/lib/base-path';
import {
  getTalkTitle,
  programDays,
  timeSlots,
  type EventKind,
  type ProgramEvent,
} from './program-data';

const kindStyles: Record<EventKind, string> = {
  keynote: 'bg-primary-500 text-white border-primary-500',
  oral: 'bg-primary-50 text-primary-500 border-primary-100',
  virtual: 'bg-white text-primary-500 border-primary-200 border-dashed',
  student: 'bg-white text-primary-500 border-gray-200',
  break: 'bg-gray-50 text-gray-500 border-transparent',
  ceremony: 'bg-primary-100 text-primary-500 border-primary-200',
  social: 'bg-primary-400 text-white border-primary-400',
  empty: '',
};

// Builds, for every day, a lookup of the event that starts at each slot index.
const startsBySlot = programDays.map((day) => {
  const starts = new Map<number, ProgramEvent>();
  let slot = 0;
  for (const event of day.events) {
    starts.set(slot, event);
    slot += event.span;
  }
  return starts;
});

const endOfProgram = '19:15';

function minutesSinceMidnight(time: string) {
  const [hour, minute] = time.split(':').map(Number);
  return hour * 60 + minute;
}

function CoffeeIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path d="M17 8h1a4 4 0 1 1 0 8h-1" />
      <path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z" />
      <line x1="6" x2="6" y1="2" y2="4" />
      <line x1="10" x2="10" y1="2" y2="4" />
      <line x1="14" x2="14" y1="2" y2="4" />
    </svg>
  );
}

function LunchIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2" />
      <path d="M7 2v20" />
      <path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7" />
    </svg>
  );
}

const breakIcon = (name?: string) => {
  const value = name?.toLowerCase() ?? '';
  if (value.startsWith('coffee')) return <CoffeeIcon />;
  if (value.startsWith('lunch')) return <LunchIcon />;
  return null;
};

function ActivityModal({
  title,
  buttonLabel,
  widthClass,
  children,
  onOpen,
  onClose,
}: {
  title: string;
  buttonLabel: string;
  widthClass: string;
  children: React.ReactNode;
  onOpen?: () => void;
  onClose?: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          dialog.current?.showModal();
          onOpen?.();
        }}
        className="mt-3 cursor-pointer rounded-lg bg-white px-3 py-1.5 text-xs font-bold text-primary-700 hover:bg-primary-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
      >
        {buttonLabel}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        onClose={onClose}
        className={`m-auto max-h-[calc(100dvh-1rem)] w-[calc(100%-1rem)] overflow-y-auto rounded-2xl bg-white p-3 text-left text-primary-700 shadow-xl backdrop:bg-black/70 sm:p-5 ${widthClass}`}
      >
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 id={titleId} className="font-bold">{title}</h2>
          <form method="dialog">
            <button
              type="submit"
              className="cursor-pointer rounded-lg bg-primary-50 px-3 py-1.5 text-sm font-semibold hover:bg-primary-100 focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Close
            </button>
          </form>
        </div>
        {children}
      </dialog>
    </>
  );
}

function ActivityQrCard({
  title,
  description,
  src,
  alt,
}: {
  title: string;
  description: string;
  src: string;
  alt: string;
}) {
  return (
    <figure className="order-1 mx-auto w-full max-w-xs rounded-2xl bg-linear-to-br from-primary-800 via-primary-500 to-primary-400 p-5 text-center text-white shadow-md sm:order-2">
      <figcaption className="mb-4">
        <span className="block text-lg font-bold leading-tight">{title}</span>
        <span className="mt-1 block text-sm text-primary-50">{description}</span>
      </figcaption>
      <Image
        src={withBasePath(src)}
        alt={alt}
        width={1000}
        height={1000}
        className="h-auto w-full rounded-xl bg-white p-2"
      />
    </figure>
  );
}

function ActivityVideo({ title, src, qrSrc }: { title: string; src: string; qrSrc?: string }) {
  const video = useRef<HTMLVideoElement>(null);

  return (
    <ActivityModal
      title={title}
      buttonLabel="Watch video"
      widthClass="max-w-7xl"
      onOpen={() => {
        void video.current?.play().catch(() => {
          // The player controls remain available if playback fails.
        });
      }}
      onClose={() => video.current?.pause()}
    >
      <div className={qrSrc ? 'grid items-start gap-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]' : undefined}>
        <video
          ref={video}
          src={withBasePath(src)}
          controls
          playsInline
          preload="none"
          className="order-2 aspect-video max-h-[82dvh] w-full rounded-lg bg-black object-contain sm:order-1"
        />
        {qrSrc && (
          <ActivityQrCard
            title="Termas Pucón Indómito"
            description="Scan the QR code for the visit."
            src={qrSrc}
            alt="QR code for the Termas Pucón Indómito visit"
          />
        )}
      </div>
    </ActivityModal>
  );
}

function EventCell({ event, slot }: { event: ProgramEvent; slot: number }) {
  if (event.kind === 'empty') {
    return <td rowSpan={event.span} className="p-1" />;
  }

  // The final 15-minute slot begins at 19:00 and has no following row.
  const endTime = timeSlots[slot + event.span] ?? endOfProgram;
  const timeLabel = event.startTimeOnly ? timeSlots[slot] : `${timeSlots[slot]}–${endTime}`;
  const title = getTalkTitle(event.name);
  const interactive = Boolean(title);
  const centered = event.kind === 'break' || event.kind === 'social';
  const icon = event.kind === 'break' ? breakIcon(event.name) : null;
  const faceBase = `rounded-xl border px-3 pt-1 pb-5 ${kindStyles[event.kind]}`;

  const front = (
    <div
      className={`relative flex h-full flex-col justify-center ${faceBase} ${
        centered ? 'items-center text-center' : ''
      }`}
      style={interactive ? { backfaceVisibility: 'hidden' } : undefined}
    >
      {event.label && (
        <span className="text-[9px] font-bold uppercase tracking-wider">{event.label}</span>
      )}
      <span className="absolute bottom-1 right-2 whitespace-nowrap text-[11px] font-semibold leading-none tabular-nums">
        {timeLabel}
      </span>
      <span
        className={`flex items-center gap-1.5 leading-snug ${
          event.kind === 'break' ? 'text-xs font-semibold' : 'text-xs md:text-sm font-bold'
        }`}
      >
        {icon}
        {event.name}
      </span>
      {event.videoSrc && (
        <ActivityVideo
          title={event.name ?? 'Activity video'}
          src={event.videoSrc}
          qrSrc={event.videoQrSrc}
        />
      )}
      {event.menuSrc && (
        <div className="absolute bottom-1 left-2 [&>button]:mt-0 [&>button]:py-0.5">
          <ActivityModal title="Gala Dinner Menu" buttonLabel="View menu" widthClass="max-w-5xl">
            <div className="grid items-start gap-5 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
              <Image
                src={withBasePath(event.menuSrc)}
                alt="Gala Dinner menu"
                width={913}
                height={1280}
                className="order-2 h-auto w-full rounded-lg sm:order-1"
              />
              <ActivityQrCard
                title="Choose your dinner dish"
                description="Scan the QR code to make your selection."
                src="/dinner/qr_new.jpeg?v=2203f7c090ca"
                alt="Gala Dinner QR code"
              />
            </div>
          </ActivityModal>
        </div>
      )}
      {interactive && (
        <span
          aria-hidden="true"
          className={`absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full ${
            event.kind === 'keynote' ? 'bg-primary-200' : 'bg-primary-400'
          }`}
        />
      )}
    </div>
  );

  if (!interactive) {
    return (
      <td rowSpan={event.span} className="p-1 align-top">
        <div className="relative h-full">{front}</div>
      </td>
    );
  }

  return (
    <td rowSpan={event.span} className="p-1 align-top">
      <div
        tabIndex={0}
        aria-label={`${timeLabel}, ${event.label}: ${event.name} — ${title}`}
        className="program-talk relative z-0 h-full cursor-help rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-300"
        style={{ perspective: '1200px' }}
      >
        <div
          className="program-talk-faces pointer-events-none relative h-full"
        >
          {front}
          {/* Back face: grows downward when the title is longer than the cell. */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 flex min-h-full flex-col items-center justify-center rounded-xl border border-primary-700 bg-primary-700 px-3 py-2 text-center text-[11px] font-semibold leading-snug text-white shadow-xl"
            style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
          >
            {title}
          </div>
        </div>
      </div>
    </td>
  );
}

export default function ProgramContent() {
  return (
    <main className="min-h-screen py-16 lg:py-24 bg-[#FAFAFA] relative overflow-hidden">
      {/* Blue-only background gradients */}
      <div className="absolute top-20 -left-20 w-96 h-96 bg-blue-100 rounded-full mix-blend-multiply filter blur-3xl animate-blob opacity-60" />
      <div className="absolute top-20 -right-20 w-96 h-96 bg-blue-100 rounded-full mix-blend-multiply filter blur-3xl animate-blob opacity-60" style={{ animationDelay: '2000ms' }} />

      <div className="container px-4 mx-auto relative z-10 max-w-7xl">
        <div className="text-center mb-12 section-title-motion">
          <h1 className="text-4xl md:text-5xl font-extrabold text-primary-500 mb-4">
            Conference Program
          </h1>
          <span className="text-primary-500 font-bold tracking-widest uppercase text-xs mb-6 block">
            December 14 – 17, 2026
          </span>
        </div>

        <div className="bg-white rounded-[24px] shadow-lg shadow-gray-200/50 border border-gray-100 overflow-hidden animate-fade-up animate-delay-2">
          <div className="overflow-x-auto p-4 md:p-6">
            <table className="program-timetable w-full min-w-[880px] table-fixed border-separate border-spacing-0">
              <colgroup>
                <col className="w-20" />
                {programDays.map((day) => (
                  <col key={day.id} />
                ))}
              </colgroup>
              <thead>
                <tr>
                  <th className="p-1 text-left align-bottom">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Time</span>
                  </th>
                  {programDays.map((day) => (
                    <th key={day.id} className="p-1 pb-3">
                      <div className="bg-primary-500/5 border border-primary-100 rounded-xl p-3 text-center">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                          {day.weekday}
                        </div>
                        <div className="text-sm md:text-base font-bold text-primary-500">{day.date}</div>
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {timeSlots.map((time, slot) => {
                  const nextTime = timeSlots[slot + 1] ?? endOfProgram;
                  const minutes = minutesSinceMidnight(nextTime) - minutesSinceMidnight(time);
                  return (
                    <tr key={time} style={{ height: `${minutes * 0.3}rem` }}>
                      <th scope="row" className="p-1 pr-3 text-left align-top">
                        <span className="text-xs font-bold text-primary-500 tabular-nums">{time}</span>
                      </th>
                      {programDays.map((day, dayIndex) => {
                        const event = startsBySlot[dayIndex].get(slot);
                        return event ? <EventCell key={day.id} event={event} slot={slot} /> : null;
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}
