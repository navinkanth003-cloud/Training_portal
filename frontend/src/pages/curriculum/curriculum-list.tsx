import React from 'react';
import { PageHeader } from '@/components/shared/page-header';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { BookOpen, Clock, FileText, CheckCircle2 } from 'lucide-react';

export const CurriculumListPage: React.FC = () => {
  const modules = [
    { day: 1, title: 'Introduction to Communication Skills', duration: '3 Hours', topics: ['Core communication loop', 'Overcoming speaking barriers', 'Active mindset'] },
    { day: 2, title: 'Basic English Speaking and Vocabulary', duration: '3 Hours', topics: ['Everyday business vocabulary', 'Sentence starters', 'Self-introduction'] },
    { day: 3, title: 'Listening Skills', duration: '3 Hours', topics: ['Active listening protocols', 'Note taking strategies', 'Clarification questions'] },
    { day: 4, title: 'Speaking Skills and Pronunciation', duration: '3 Hours', topics: ['Phonetics & neutral accent', 'Syllable stress', 'Intonation patterns'] },
    { day: 5, title: 'Non-Verbal Communication and Body Language', duration: '3 Hours', topics: ['Workplace posture & hand gestures', 'Eye contact rules', 'Professional appearance'] },
    { day: 6, title: 'Interpersonal and Social Communication', duration: '3 Hours', topics: ['Empathetic conversation', 'Handling disagreements', 'Peer feedback'] },
    { day: 7, title: 'Reading and Writing Skills', duration: '3 Hours', topics: ['Skimming & comprehension', 'Professional business emails', 'Paragraph structure'] },
    { day: 8, title: 'Group Discussion and Team Communication', duration: '3 Hours', topics: ['Initiating a GD', 'Disagreeing politely', 'Consensus building'] },
    { day: 9, title: 'Presentation Skills and Interview Skills', duration: '3 Hours', topics: ['Slide delivery etiquette', 'Elevator pitch', 'HR behavioral questions'] },
    { day: 10, title: 'Practical Communication and Final Assessment', duration: '3 Hours', topics: ['Mock panel interviews', 'Speaking rubric evaluation', 'Post-training test'] },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Curriculum & Learning Content"
        description="Approved 30-Hour Beginner Communication Skills Programme (10 Modules × 3 Hours)."
      >
        <Badge variant="outline" className="px-3 py-1 font-semibold text-emerald-700 bg-emerald-50 dark:bg-emerald-950 border-emerald-300">
          <CheckCircle2 className="mr-1.5 h-3.5 w-3.5 text-emerald-600" /> PUBLISHED VERSION 1.0
        </Badge>
      </PageHeader>

      <div className="grid gap-4 md:grid-cols-2">
        {modules.map((m) => (
          <Card key={m.day} className="hover:border-primary/50 transition-colors">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-primary">
                  Day {m.day}
                </span>
                <span className="flex items-center text-xs text-muted-foreground font-medium">
                  <Clock className="mr-1 h-3.5 w-3.5" /> {m.duration}
                </span>
              </div>
              <CardTitle className="text-base font-bold mt-1">{m.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted-foreground">Topics Covered:</p>
                <div className="flex flex-wrap gap-1.5">
                  {m.topics.map((t) => (
                    <Badge key={t} variant="secondary" className="text-xs font-normal">
                      {t}
                    </Badge>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};
