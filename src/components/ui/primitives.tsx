"use client";

import React from "react";
import { cn, getInitials } from "@/lib/utils";

export function BrandLogo({
  dark = false,
  compact = false,
}: {
  dark?: boolean;
  compact?: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div
        className={cn(
          "flex h-9 w-9 items-center justify-center rounded-2xl shadow-sm",
          dark ? "bg-white text-[#1E1F23]" : "bg-[#1E1F23] text-white"
        )}
      >
        <svg
          width="19"
          height="19"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 12C4 7.58172 7.58172 4 12 4C16.4183 4 20 7.58172 20 12C20 16.4183 16.4183 20 12 20H5.5L4 21.5V12Z"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="9.5" cy="12" r="1.4" fill="#6366F1" />
          <circle cx="14.5" cy="12" r="1.4" fill="currentColor" />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span
            className={cn(
              "text-[17px] font-bold tracking-tight",
              dark ? "text-white" : "text-[#181A1F]"
            )}
          >
            ConversiQ
          </span>
          <span
            className={cn(
              "mt-0.5 text-[10px] font-medium tracking-wider uppercase",
              dark ? "text-slate-400" : "text-slate-400"
            )}
          >
            by ASPRIQ
          </span>
        </div>
      )}
    </div>
  );
}

export function Avatar({
  name,
  color = "#4F46E5",
  size = "md",
  online,
}: {
  name: string;
  color?: string;
  size?: "xs" | "sm" | "md" | "lg";
  online?: boolean;
}) {
  const sizeClass = {
    xs: "h-6 w-6 text-[10px]",
    sm: "h-8 w-8 text-xs",
    md: "h-10 w-10 text-xs",
    lg: "h-12 w-12 text-sm",
  }[size];

  return (
    <div className="relative inline-flex shrink-0">
      <div
        className={cn(
          "flex items-center justify-center rounded-full font-semibold text-white shadow-xs",
          sizeClass
        )}
        style={{ backgroundColor: color }}
      >
        {getInitials(name)}
      </div>
      {online !== undefined && (
        <span
          className={cn(
            "absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full ring-2 ring-white",
            online ? "bg-emerald-500" : "bg-slate-300"
          )}
        />
      )}
    </div>
  );
}

export function StatusPill({
  status,
}: {
  status: "open" | "pending_human" | "ai_handled" | "resolved";
}) {
  const styles = {
    open: {
      label: "Open",
      cls: "bg-indigo-50 text-indigo-700 border-indigo-200/70",
      dot: "bg-indigo-500",
    },
    pending_human: {
      label: "Needs Human",
      cls: "bg-amber-50 text-amber-800 border-amber-200/70",
      dot: "bg-amber-500",
    },
    ai_handled: {
      label: "AI Handled",
      cls: "bg-violet-50 text-violet-700 border-violet-200/70",
      dot: "bg-violet-500",
    },
    resolved: {
      label: "Resolved",
      cls: "bg-emerald-50 text-emerald-700 border-emerald-200/70",
      dot: "bg-emerald-500",
    },
  }[status];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium",
        styles.cls
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", styles.dot)} />
      {styles.label}
    </span>
  );
}

export function BentoCard({
  children,
  className,
  dark = false,
}: {
  children: React.ReactNode;
  className?: string;
  dark?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-[26px] border p-5 backdrop-blur-lg transition-all",
        dark
          ? "border-white/22 bg-[#0E131D]/74 text-white shadow-[0_20px_50px_rgba(2,6,23,0.36),inset_0_1px_0_rgba(255,255,255,0.18)]"
          : "border-white/70 bg-white/54 text-[#181A1F] shadow-[0_14px_38px_rgba(2,6,23,0.13),inset_0_1px_0_rgba(255,255,255,0.8)]",
        className
      )}
    >
      {children}
    </div>
  );
}
