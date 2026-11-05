import React from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { StatCard } from '@/components/shared/stat-card';
import { Star, MessageSquare, ThumbsUp, Heart } from 'lucide-react';

export const FeedbackDashboardPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Student Feedback & Ratings"
        description="Session ratings, trainer effectiveness scores, and anonymous student commentary."
      />

      <div className="grid gap-4 md:grid-cols-4">
        <StatCard
          title="Overall Course Rating"
          value="4.7 / 5.0"
          description="From 780 submitted reviews"
          icon={Star}
        />
        <StatCard
          title="Trainer Effectiveness"
          value="4.8 / 5.0"
          description="Average across 10 trainers"
          icon={ThumbsUp}
        />
        <StatCard
          title="Content Relevance"
          value="4.6 / 5.0"
          description="Communication modules"
          icon={Heart}
        />
        <StatCard
          title="Anonymous Submissions"
          value="94%"
          description="Protected privacy"
          icon={MessageSquare}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Student Remarks</CardTitle>
          <CardDescription>Direct feedback on daily training delivery</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {[
            { session: 'Day 4: Speaking Skills (Batch A)', rating: 5, comment: 'The pronunciation exercise helped me understand phonetics and correct common words I was mispronouncing.' },
            { session: 'Day 3: Listening Skills (Batch C)', rating: 4, comment: 'Very practical note-taking tips during mock lectures. Would love more time for peer speaking.' },
            { session: 'Day 2: Basic Vocabulary (Batch B)', rating: 5, comment: 'Trainer was very encouraging and created a supportive space where nobody felt embarrassed to speak.' },
          ].map((f, i) => (
            <div key={i} className="rounded-xl border p-4 bg-card space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-primary">{f.session}</span>
                <div className="flex items-center gap-1 text-amber-500 font-bold text-xs">
                  <Star className="h-3.5 w-3.5 fill-current" /> {f.rating}.0
                </div>
              </div>
              <p className="text-sm italic text-foreground">"{f.comment}"</p>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
};
