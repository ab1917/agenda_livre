import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import InstitutionalLayout from '@/components/InstitutionalLayout';
import { Newspaper, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card';
import { blogPosts, BlogCategory } from '@/blog/posts';

const BlogPage = () => {
  const [selectedCategory, setSelectedCategory] = useState<BlogCategory | 'Todos'>('Todos');

  const categories: Array<BlogCategory | 'Todos'> = ['Todos', 'Dicas', 'Marketing', 'Finanças'];

  const filteredPosts = selectedCategory === 'Todos' 
    ? blogPosts 
    : blogPosts.filter(post => post.category === selectedCategory);

  return (
    <InstitutionalLayout 
      title="Blog Você Agenda" 
      subtitle="Dicas, tutoriais e novidades para impulsionar seu negócio"
      heroIcon={<Newspaper className="w-12 h-12 text-blue-600" />}
    >
      {/* Category Filter */}
      <div className="flex flex-wrap gap-3 mb-8 justify-center">
        {categories.map((category) => (
          <Button
            key={category}
            variant={selectedCategory === category ? 'default' : 'outline'}
            onClick={() => setSelectedCategory(category)}
            className="rounded-full"
          >
            {category}
          </Button>
        ))}
      </div>

      {/* Blog Posts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        {filteredPosts.map((post) => (
          <Link key={post.slug} to={`/blog/${post.slug}`}>
            <Card className="overflow-hidden hover:shadow-xl transition-shadow cursor-pointer group h-full">
              <div className="h-48 overflow-hidden">
                <img 
                  src={post.cover.src} 
                  alt={post.cover.alt} 
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
              <CardHeader className="p-6 pb-2">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-sm font-semibold text-blue-600 bg-blue-50 px-2 py-1 rounded">
                    {post.category}
                  </span>
                  <span className="text-xs text-gray-500">{post.dateLabel}</span>
                </div>
                <h3 className="text-xl font-bold text-gray-900 group-hover:text-blue-600 transition-colors">
                  {post.title}
                </h3>
              </CardHeader>
              <CardContent className="p-6 pt-2">
                <p className="text-gray-600 text-sm line-clamp-3">{post.excerpt}</p>
              </CardContent>
              <CardFooter className="p-6 pt-0">
                <div className="flex justify-between items-center w-full">
                  <Button variant="ghost" className="p-0 text-blue-600 hover:text-blue-700 hover:bg-transparent">
                    Ler mais <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                  <span className="text-xs text-gray-500">{post.readingTime}</span>
                </div>
              </CardFooter>
            </Card>
          </Link>
        ))}
      </div>

      {filteredPosts.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500">Nenhum artigo encontrado nesta categoria.</p>
        </div>
      )}
    </InstitutionalLayout>
  );
};

export default BlogPage;