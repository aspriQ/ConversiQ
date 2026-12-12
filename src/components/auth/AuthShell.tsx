"use client";

import React from "react";
import Link from "next/link";
import { ShieldCheck, Sparkles, MessageSquare } from "lucide-react";
import { BrandLogo } from "@/components/ui/primitives";

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen p-3 sm:p-6 flex items-center justify-center">
      <div className="w-full max-w-5xl rounded-[34px] border border-white/55 bg-white/12 backdrop-blur-sm p-3 sm:p-5 shadow-[0_32px_90px_rgba(2,6,23,0.40),inset_0_1px_0_rgba(255,255,255,0.65)]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left obsidian glass panel */}
          <div className="lg:col-span-5 rounded-[26px] border border-white/22 bg-[#0E131D]/74 backdrop-blur-lg p-7 text-white flex flex-col justify-between shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
            <div>
              <BrandLogo dark />
              <p className="mt-6 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium text-indigo-300">
                <Sparkles className="h-3.5 w-3.5" />
                Support Admin Console
              </p>
              <h2 className="mt-4 text-2xl font-semibold tracking-tight leading-snug">
                Manage AI chatbots & live customer support from one workspace.
              </h2>
              <p className="mt-2.5 text-sm text-slate-300 leading-relaxed">
                Built for business support teams to monitor conversations, train
                their AI agent, and handle escalations.
              </p>
            </div>

            <div className="mt-8 space-y-3">
              <div className="rounded-2xl bg-white/8 p-3.5 border border-white/10 flex items-start gap-3">
                <div className="h-8 w-8 rounded-xl bg-indigo-500/20 text-indigo-300 flex items-center justify-center shrink-0">
                  <MessageSquare className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-white">
                    Team Live Inbox
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Assign tickets, add private notes, and take over from AI anytime.
                  </div>
                </div>
              </div>
              <div className="rounded-2xl bg-white/8 p-3.5 border border-white/10 flex items-start gap-3">
                <div className="h-8 w-8 rounded-xl bg-emerald-500/20 text-emerald-300 flex items-center justify-center shrink-0">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <div>
                  <div className="text-xs font-semibold text-white">
                    Knowledge-Grounded AI
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    Answers from your docs & escalates complex queries to agents.
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-4 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
              <span>© 2026 ConversiQ</span>
              <span>Developed by ASPRIQ</span>
            </div>
          </div>

          {/* Right frosted glass form card */}
          <div className="lg:col-span-7 rounded-[26px] bg-white/54 backdrop-blur-lg p-6 sm:p-10 border border-white/70 shadow-[0_14px_38px_rgba(2,6,23,0.14),inset_0_1px_0_rgba(255,255,255,0.8)] flex flex-col justify-center">
            <div className="mb-6">
              <h1 className="text-2xl font-semibold tracking-tight text-[#181A1F]">
                {title}
              </h1>
              <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
            </div>
            {children}
            <div className="mt-6 pt-5 border-t border-slate-100 text-center text-xs text-slate-400">
              <Link href="/" className="hover:text-slate-600 transition-colors">
                ConversiQ · A product by ASPRIQ
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
