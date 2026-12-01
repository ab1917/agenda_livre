import React, { useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Clock, Calendar, Tag } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import SharedHeader from '@/components/SharedHeader';
import SharedFooter from '@/components/SharedFooter';
import { blogPosts } from '@/blog/posts';
import { MarkdownRenderer } from '@/blog/MarkdownRenderer';

const categoryColors: Record<string, string> = {
  Dicas: 'bg-green-500/10 text-green-400 border-green-500/20',
  Marketing: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
  Finanças: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20',
};

export default function BlogPostPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const post = blogPosts.find((p) => p.slug === slug);

  useEffect(() => { window.scrollTo(0, 0); }, [slug]);

  if (!post) {
    return (
      <div className="min-h-screen bg-[#0F172A] flex flex-col">
        <SharedHeader />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-slate-400 mb-4">Artigo não encontrado.</p>
            <Button onClick={() => navigate('/blog')} className="bg-green-500 hover:bg-green-600">
              Voltar ao Blog
            </Button>
          </div>
        </div>
        <SharedFooter />
      </div>
    );
  }

  const related = blogPosts.filter((p) => p.slug !== post.slug && p.category === post.category).slice(0, 2);

  return (
    <div className="min-h-screen bg-[#0F172A] text-white flex flex-col">
      <SharedHeader />

      {/* Cover */}
      <div className="relative h-64 sm:h-80 lg:h-96 overflow-hidden">
        <img src={post.cover.src} alt={post.cover.alt} className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0F172A] via-[#0F172A]/60 to-transparent" />
        <div className="absolute bottom-0 left-0 right-0 max-w-3xl mx-auto px-4 pb-8">
          <Badge className={`mb-3 border ${categoryColors[post.category] ?? ''}`}>{post.category}</Badge>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white leading-tight">{post.title}</h1>
          <div className="flex items-center gap-4 mt-3 text-sm text-slate-400">
            <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{post.dateLabel}</span>
            <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" />{post.readingTime} de leitura</span>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 max-w-3xl mx-auto w-full px-4 py-10">
        <Button
          variant="ghost"
          size="sm"
          className="mb-6 gap-2 text-slate-400 hover:text-white hover:bg-slate-800"
          onClick={() => navigate('/blog')}
        >
          <ArrowLeft className="w-4 h-4" /> Voltar ao Blog
        </Button>

        <article>
          <MarkdownRenderer content={post.content} />
        </article>

        {/* CTA */}
        <div className="mt-12 rounded-2xl border border-green-500/20 bg-green-500/5 p-6 text-center">
          <p className="text-white font-semibold mb-2">Pronto para automatizar seus agendamentos?</p>
          <p className="text-slate-400 text-sm mb-4">Crie seu link público de agendamento grátis e reduza faltas com confirmações automáticas.</p>
          <Button className="bg-green-500 hover:bg-green-600 text-white" onClick={() => navigate('/login', { state: { isSignUp: true } })}>
            Começar grátis agora
          </Button>
        </div>

        {/* Related */}
        {related.length > 0 && (
          <div className="mt-12">
            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
              <Tag className="w-4 h-4 text-green-400" /> Artigos relacionados
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {related.map((r) => (
                <Link
                  key={r.slug}
                  to={`/blog/${r.slug}`}
                  className="group block rounded-xl border border-slate-800 bg-slate-900 overflow-hidden hover:border-slate-700 transition"
                >
                  <img src={r.cover.src} alt={r.cover.alt} className="w-full h-32 object-cover group-hover:scale-105 transition-transform duration-300" />
                  <div className="p-4">
                    <Badge className={`mb-2 text-xs border ${categoryColors[r.category] ?? ''}`}>{r.category}</Badge>
                    <p className="text-sm font-semibold text-white group-hover:text-green-400 transition-colors">{r.title}</p>
                    <p className="text-xs text-slate-500 mt-1">{r.dateLabel} · {r.readingTime}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      <SharedFooter />
    </div>
  );
}
