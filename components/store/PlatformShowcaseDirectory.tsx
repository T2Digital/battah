import React from 'react';
import { Sparkles, ArrowUpLeft, Cpu, MessageSquare, ShoppingBag, ShieldCheck, Layers } from 'lucide-react';

interface PlatformShowcaseDirectoryProps {
  onSelectDemoStore?: (slug: string) => void;
}

const FEATURED_STORES = [
  {
    slug: 'atwr-fkhama-alshrq',
    name: 'عطور فخامة الشرق',
    category: 'عطور وبخور فاخر',
    badge: 'متجر + VIP Gift Boxes',
    desc: 'عود، مسك طهارة، وبوكسات هدايا VIP مع سلة شراء ذكية وربط فوري عبر واتساب.',
    image: 'https://images.unsplash.com/photo-1541643600914-78b084683601?w=700&auto=format&fit=crop&q=80',
    accent: '#f59e0b',
  },
  {
    slug: 'auto-house',
    name: 'أوتو هاوس لقطع غيار السيارات',
    category: 'قطع غيار وصيانة',
    badge: 'متجر + ERP ومخازن',
    desc: 'كتالوج قطع غيار أصلية، إدارة فروع ومخزون لحظي، وفواتير بيع سريعة مع وكيل مبيعات.',
    image: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?w=700&auto=format&fit=crop&q=80',
    accent: '#38bdf8',
  },
  {
    slug: 'mm-shoes',
    name: 'M&M للأحذية الحريمى والاطفالى',
    category: 'أحذية وأزياء',
    badge: 'متجر أزياء ومقاسات',
    desc: 'تشكيلة أحذية حريمي وأطفالي محدثة بأسعار تنافسية وطلب مباشر مع متابعة الشحن.',
    image: 'https://images.unsplash.com/photo-1543163521-1bf539c55dd2?w=700&auto=format&fit=crop&q=80',
    accent: '#a855f7',
  },
];

export const PlatformShowcaseDirectory: React.FC<PlatformShowcaseDirectoryProps> = () => {
  return (
    <div
      dir="rtl"
      className="min-h-screen bg-[#03060e] text-slate-100 font-['Cairo'] flex flex-col justify-between px-4 sm:px-8 py-8 relative overflow-hidden"
    >
      {/* Obsidian Deep Glass Atmospheric Grid */}
      <div
        className="pointer-events-none fixed inset-0 opacity-65"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(56,189,248,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(56,189,248,0.04) 1px, transparent 1px)',
          backgroundSize: '42px 42px',
        }}
      />
      <div
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at 18% 12%, rgba(56,189,248,0.14), transparent 45%), radial-gradient(circle at 84% 86%, rgba(129,140,248,0.12), transparent 45%)',
        }}
      />

      {/* Top Ecosystem Navigation Header */}
      <header className="relative z-10 max-w-6xl w-full mx-auto rounded-2xl bg-slate-900/55 border border-white/10 backdrop-blur-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-[0_12px_40px_rgba(0,0,0,0.45)]">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-sky-500/15 border border-sky-400/35 flex items-center justify-center text-sky-300">
            <ShoppingBag className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[10px] font-mono text-sky-300 tracking-wider">T2OS COMMERCE FLEET • STORE.T2OS.APP</div>
            <div className="text-sm font-black text-white">محرك المتاجر الذكية — منظومة T2OS</div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="https://tech.t2os.app"
            className="px-3 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-bold text-indigo-200 flex items-center gap-1.5 transition"
          >
            <Cpu className="w-3.5 h-3.5 text-indigo-400" />
            <span>مصنع التطبيقات T2 Tech</span>
          </a>
          <a
            href="https://t2os.app/?persona=visitor&startTrial=1"
            className="px-3.5 py-1.5 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-black transition"
          >
            افتح متجرك الآن
          </a>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 max-w-6xl w-full mx-auto py-10 space-y-10">
        <section className="text-center max-w-3xl mx-auto space-y-5">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/[0.04] border border-sky-400/30 text-sky-300 text-xs font-bold backdrop-blur-md">
            <Sparkles className="w-3.5 h-3.5" />
            <span>تحت مظلة تيتو ديجيتال للحلول الرقمية وتطوير الأعمال</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-[1.2] text-white">
            متاجر ذكية شغالة بالكامل في <span className="text-sky-400">أقل من دقيقتين</span>
          </h1>

          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            كل متجر على <span className="font-mono text-sky-300">store.t2os.app/s/&lt;brand&gt;</span> مزود بكتالوج تفاعلي، سلة مشتريات، نظام ERP للمخزون والفواتير، وربط مباشر مع <strong className="text-white">T2 Studio</strong> للتسويق و<strong className="text-white">T2 Sales</strong> للرد على العملاء.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <a
              href="https://t2os.app/?persona=visitor&startTrial=1"
              className="px-6 py-3 rounded-2xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-black text-sm shadow-[0_0_35px_rgba(56,189,248,0.3)] transition flex items-center gap-2"
            >
              <span>أسّس متجرك مع جارفيس (7 أيام مجانًا)</span>
              <ArrowUpLeft className="w-4 h-4" />
            </a>
            <a
              href="https://tech.t2os.app"
              className="px-5 py-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/15 text-white font-bold text-sm transition flex items-center gap-2"
            >
              <Layers className="w-4 h-4 text-indigo-300" />
              <span>معاينة الموكب والهوية الحية</span>
            </a>
          </div>
        </section>

        {/* Live Storefront Cards */}
        <section className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="text-base font-black text-white flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              نماذج متاجر حية تعمل الآن على المنظومة
            </h2>
            <span className="text-xs text-slate-400">تعمل لحظيًا مع سلة وواتساب وإدارة المخزون</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {FEATURED_STORES.map((s) => (
              <a
                key={s.slug}
                href={`/s/${s.slug}`}
                className="group rounded-3xl bg-slate-900/55 border border-white/10 hover:border-sky-400/45 backdrop-blur-xl overflow-hidden transition-all hover:-translate-y-1 flex flex-col justify-between shadow-[0_18px_45px_rgba(0,0,0,0.4)]"
              >
                <div className="relative h-44 w-full overflow-hidden bg-slate-950">
                  <img
                    src={s.image}
                    alt={s.name}
                    className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#03060e] via-[#03060e]/35 to-transparent" />
                  <span
                    className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-black border backdrop-blur-md"
                    style={{
                      backgroundColor: 'rgba(3,6,14,0.72)',
                      borderColor: `${s.accent}55`,
                      color: s.accent,
                    }}
                  >
                    {s.badge}
                  </span>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-bold text-slate-400">{s.category}</div>
                    <h3 className="text-lg font-black text-white group-hover:text-sky-300 transition">{s.name}</h3>
                    <p className="text-xs text-slate-300 leading-relaxed">{s.desc}</p>
                  </div>

                  <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs font-black text-sky-300">
                    <span>فتح المتجر لايف</span>
                    <ArrowUpLeft className="w-4 h-4 transition-transform group-hover:-translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </div>
              </a>
            ))}
          </div>
        </section>

        {/* Bottom Value Strip */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl bg-slate-900/45 border border-white/10 p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center text-emerald-300 shrink-0">
              <MessageSquare className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-black text-white">ربط مباشر بواتساب والسوشيال</div>
              <div className="text-[11px] text-slate-400">تأكيد الطلبات والرد الفوري 24/7</div>
            </div>
          </div>
          <div className="rounded-2xl bg-slate-900/45 border border-white/10 p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-300 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-black text-white">لوحة إدارة SSO وبوابة موحدة</div>
              <div className="text-[11px] text-slate-400">مخزون، فواتير، وشحن في مكان واحد</div>
            </div>
          </div>
          <div className="rounded-2xl bg-slate-900/45 border border-white/10 p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-400/30 flex items-center justify-center text-purple-300 shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-black text-white">متصل باستوديو المحتوى T2 Studio</div>
              <div className="text-[11px] text-slate-400">حملات ومنشورات تلقائية لمنتجات متجرك</div>
            </div>
          </div>
        </section>
      </main>

      <footer className="relative z-10 max-w-6xl w-full mx-auto pt-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
        <span>T2 Digital Solutions • منظومة التطوير والتجارة الذكية</span>
        <span className="font-mono text-sky-300/80">Powered by T2OS Obsidian Charter</span>
      </footer>
    </div>
  );
};

export default PlatformShowcaseDirectory;
