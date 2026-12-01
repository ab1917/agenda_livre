import * as React from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, ChevronLeft, Menu } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { TableOfContents, TocItem } from "./TableOfContents";
import SharedHeader from "@/components/SharedHeader";
import SharedFooter from "@/components/SharedFooter";

type Props = {
  title: string;
  subtitle: string;
  updatedAt: string;
  items: TocItem[];
  children: React.ReactNode;
};

export function LegalLayout({ title, subtitle, updatedAt, items, children }: Props) {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-[#0F172A] text-white flex flex-col">
      <SharedHeader />

      {/* Page header / breadcrumb */}
      <div className="border-b border-slate-800 bg-[#0F172A]">
        <div className="mx-auto max-w-6xl px-4 py-6">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="ghost" size="sm" className="gap-2 text-slate-400 hover:text-white hover:bg-slate-800" onClick={() => navigate(-1)}>
                  <ChevronLeft className="h-4 w-4" />
                  Voltar
                </Button>
                <Badge variant="secondary" className="bg-slate-800 text-slate-300 border-slate-700">Você Agenda</Badge>
                <Badge variant="outline" className="gap-2 border-slate-700 text-slate-400">
                  <CalendarDays className="h-3.5 w-3.5" />
                  Atualizado em {updatedAt}
                </Badge>
              </div>
              <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl text-white">{title}</h1>
              <p className="max-w-3xl text-sm text-slate-400">{subtitle}</p>
            </div>

            {/* Mobile TOC */}
            <div className="sm:hidden">
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="outline" size="icon" aria-label="Abrir sumário" className="border-slate-700 text-slate-300 hover:bg-slate-800">
                    <Menu className="h-4 w-4" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="w-[320px] bg-[#0F172A] border-slate-800">
                  <div className="space-y-3">
                    <div className="text-sm font-semibold text-white">Sumário</div>
                    <Separator className="bg-slate-800" />
                    <TableOfContents items={items} onNavigate={() => {}} />
                  </div>
                </SheetContent>
              </Sheet>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-500">
            <span>Contato:</span>
            <a className="hover:text-slate-300 transition" href="https://wa.me/5579999811098">(79) 9 9981-1098</a>
            <span>•</span>
            <a className="hover:text-slate-300 transition" href="mailto:suporte@ab7digital.com.br">suporte@ab7digital.com.br</a>
            <span>•</span>
            <a className="hover:text-slate-300 transition" href="mailto:financeiro@ab7digital.com.br">financeiro@ab7digital.com.br</a>
            <span>•</span>
            <a className="hover:text-slate-300 transition" href="mailto:privacidade@ab7digital.com.br">privacidade@ab7digital.com.br</a>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="mx-auto max-w-6xl px-4 py-8 flex-1 w-full">
        <div className="grid gap-6 sm:grid-cols-[260px_1fr]">
          {/* Desktop TOC */}
          <div className="hidden sm:block">
            <Card className="sticky top-24 p-3 bg-slate-900 border-slate-800">
              <div className="px-2 pb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Sumário
              </div>
              <Separator className="mb-2 bg-slate-800" />
              <TableOfContents items={items} />
            </Card>
          </div>

          <Card className={cn("p-5 sm:p-6 bg-slate-900 border-slate-800 text-slate-300")}>{children}</Card>
        </div>

        <p className="mt-6 text-xs text-slate-600">
          Observação: condições específicas exibidas no checkout podem prevalecer quando aplicável.
        </p>
      </div>

      <SharedFooter />
    </div>
  );
}
