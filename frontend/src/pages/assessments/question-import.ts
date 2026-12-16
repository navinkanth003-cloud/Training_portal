export interface ImportedQuestion {
  key: string;
  type: string;
  text: string;
  choices: string[];
  correct: string;
  corrects: string[];
  marks: string;
  explanation?: string;
  image: null;
  audio: null;
}

const importedType: Record<string, string> = {
  mcq: 'MCQ', single: 'MCQ', 'single choice': 'MCQ',
  multi: 'MULTI', multiple: 'MULTI', 'multiple select': 'MULTI',
  true_false: 'TRUE_FALSE', tf: 'TRUE_FALSE', 'true or false': 'TRUE_FALSE',
  short: 'SHORT_ANSWER', short_answer: 'SHORT_ANSWER', 'short answer': 'SHORT_ANSWER',
  paragraph: 'PARAGRAPH', long: 'PARAGRAPH', 'long answer': 'PARAGRAPH',
  file: 'FILE', speak: 'SPEAK', spoken: 'SPEAK', image: 'IMAGE', listen: 'LISTEN', listening: 'LISTEN',
};

function freshQuestion(type = 'MCQ'): ImportedQuestion {
  return { key: `${Date.now()}-${Math.random()}`, type, text: '', choices: [], correct: '', corrects: [], marks: '', image: null, audio: null };
}

function splitCsv(line: string): string[] {
  const cells: string[] = [];
  let current = '';
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    if (char === '"') {
      if (quoted && line[index + 1] === '"') {
        current += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (char === ',' && !quoted) {
      cells.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  cells.push(current.trim());
  return cells;
}

function choiceAt(choices: string[], letter: string): string {
  const index = letter.toUpperCase().charCodeAt(0) - 65;
  return index >= 0 && index < choices.length ? choices[index] : '';
}

function pickedChoices(choices: string[], raw: string): string[] {
  const parts = raw.split(/\s*(?:,|\/|\||&|\band\b)\s*/i).map((part) => part.trim()).filter(Boolean);
  if (parts.length === 0) return [];
  if (parts.every((part) => /^[A-Ha-h](?:\s*[\.\)\:]\s*.+)?$/.test(part))) {
    return parts.map((part) => {
      const letter = part[0];
      const written = part.replace(/^[A-Ha-h]\s*[\.\)\:]\s*/, '').trim();
      return choiceAt(choices, letter) || written;
    }).filter(Boolean);
  }
  return parts.map((part) => choices.find((choice) => choice.toLowerCase() === part.toLowerCase()) || part);
}

function applyAnswer(question: ImportedQuestion, raw: string) {
  const picked = pickedChoices(question.choices, raw);
  if (question.type === 'TRUE_FALSE') {
    const letter = raw.trim()[0]?.toUpperCase();
    const fromLetter = letter === 'A' || letter === 'B' ? question.choices[letter === 'A' ? 0 : 1] : '';
    const value = (fromLetter || picked[0] || raw).toLowerCase();
    question.correct = value.startsWith('f') ? 'False' : 'True';
    return;
  }
  if (picked.length > 1) {
    question.type = 'MULTI';
    question.corrects = picked;
    question.correct = '';
    return;
  }
  question.correct = picked[0] || '';
}

function questionsFromCsv(lines: string[]): ImportedQuestion[] {
  const header = splitCsv(lines[0]).map((cell) => cell.toLowerCase());
  const hasHeader = header.includes('prompt') || header.includes('question') || header[0] === 'type' || header[0] === 'question type';
  return (hasHeader ? lines.slice(1) : lines).map((line) => {
    const cells = splitCsv(line);
    const type = importedType[cells[0]?.toLowerCase()] || 'SHORT_ANSWER';
    const choices = [cells[3] || '', cells[4] || '', cells[5] || '', cells[6] || ''].filter(Boolean);
    const question = freshQuestion(type);
    question.text = cells[1] || '';
    question.marks = cells[2] || '';
    question.choices = type === 'MCQ' || type === 'MULTI' ? choices : [];
    if (type === 'TRUE_FALSE') {
      question.correct = /^f/i.test(cells[7] || '') ? 'False' : 'True';
    } else if ((type === 'MCQ' || type === 'MULTI') && cells[7]) {
      applyAnswer(question, cells[7]);
    } else if (cells[7]) {
      question.correct = cells[7];
    }
    if (type === 'MULTI' && question.corrects.length === 0 && question.correct) {
      question.corrects = [question.correct];
      question.correct = '';
      question.type = 'MULTI';
    }
    return question;
  }).filter((question) => question.text.trim() || question.type === 'LISTEN');
}

const questionStart = /^\s*(?:question\s+|q\s*)?(\d+)\s*[\.\)]\s+(\S.*)$/i;
const heading = /^\s*question\s+\d+\s*[·•|:–—\-]+\s*(.+?)\s*$/i;
const optionLine = /^\s*(?:\(([A-Ha-h])\)|([A-Ha-h])[\.\)\:])\s*(.+)$/;
const answerStart = /^\s*(?:suggested\s+answer|model\s+answer|correct(?:\s+answer)?|answer|ans)\s*[:\-]\s*(.*)$/i;
const marksLine = /^\s*marks?\s*[:\-]\s*(\d+(?:\.\d+)?)\s*$/i;

function declaredType(label: string): string {
  const value = label.toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (/(multiple select|multi select|select all)/.test(value) || value === 'multi') return 'MULTI';
  if (value.includes('mcq') || value.includes('multiple choice') || value === 'single choice') return 'MCQ';
  if (value.includes('true') && value.includes('false')) return 'TRUE_FALSE';
  if (value.includes('spoken') || value === 'speak' || value.includes('oral')) return 'SPEAK';
  if (value.includes('scenario') || value.includes('long') || value.includes('paragraph') || value.includes('essay')) return 'PARAGRAPH';
  if (value.includes('fill') || value.includes('blank') || value.includes('short')) return 'SHORT_ANSWER';
  if (value.includes('listen')) return 'LISTEN';
  if (value.includes('image') || value.includes('picture')) return 'IMAGE';
  if (value.includes('file') || value.includes('upload')) return 'FILE';
  return '';
}

function readQuestion(block: string[]): ImportedQuestion {
  const question = freshQuestion('SHORT_ANSWER');
  const prompt: string[] = [];
  const answer: string[] = [];
  let answering = false;
  let declared = '';
  block.forEach((raw) => {
    const line = raw.trim();
    if (!line) {
      if (answering && answer.length > 0) answer.push('');
      return;
    }
    const head = line.match(heading);
    if (head && !declared && prompt.length === 0 && question.choices.length === 0 && !answering) {
      declared = declaredType(head[1]);
      return;
    }
    const answerMatch = answering ? null : line.match(answerStart);
    if (answerMatch) {
      answering = true;
      if (answerMatch[1].trim()) answer.push(answerMatch[1].trim());
      return;
    }
    if (answering) {
      answer.push(line);
      return;
    }
    const marks = line.match(marksLine);
    if (marks) {
      question.marks = marks[1];
      return;
    }
    const option = line.match(optionLine);
    if (option) {
      question.choices.push((option[3] || '').trim());
      return;
    }
    const started = line.match(questionStart);
    if (started && prompt.length === 0 && question.choices.length === 0) {
      prompt.push(started[2].trim());
      return;
    }
    if (question.choices.length > 0) {
      question.choices[question.choices.length - 1] = `${question.choices[question.choices.length - 1]} ${line}`.trim();
      return;
    }
    prompt.push(line);
  });
  question.text = prompt.join(' ').replace(/\s+/g, ' ').trim();
  const model = answer.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  if (declared) question.type = declared;
  else if (question.choices.length === 2 && question.choices.every((choice) => /^(true|false)$/i.test(choice))) question.type = 'TRUE_FALSE';
  else if (question.choices.length >= 2) question.type = 'MCQ';

  if (question.type === 'TRUE_FALSE') {
    const word = model.match(/^\s*(true|false)\b/i);
    if (word) {
      question.correct = /^f/i.test(word[1]) ? 'False' : 'True';
      const rest = model.replace(/^\s*(true|false)\b[.:\s]*/i, '').trim();
      if (rest) question.explanation = rest;
    } else if (model) {
      applyAnswer(question, model);
    }
  } else if (question.type === 'MCQ' || question.type === 'MULTI') {
    if (model) applyAnswer(question, model.replace(/[.\s]+$/, ''));
  } else if (model) {
    question.correct = model;
  }
  if (question.type !== 'MCQ' && question.type !== 'MULTI') question.choices = [];
  return question;
}

function questionsFromQuiz(text: string): ImportedQuestion[] {
  const lines = text.split('\n');
  const headed = lines.some((line) => heading.test(line.trim()));
  const blocks: string[][] = [];
  let current: string[] = [];
  lines.forEach((line) => {
    const starts = headed ? heading.test(line.trim()) : questionStart.test(line);
    if (starts && current.some((item) => item.trim())) {
      blocks.push(current);
      current = [line];
    } else {
      current.push(line);
    }
  });
  if (current.some((item) => item.trim())) blocks.push(current);
  return blocks.map(readQuestion).filter((question) => question.text.trim());
}

export function questionsFromSheet(text: string): ImportedQuestion[] {
  const cleaned = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
  if (!cleaned) return [];
  const lines = cleaned.split('\n').map((line) => line.trim()).filter(Boolean);
  const first = splitCsv(lines[0] || '').map((cell) => cell.toLowerCase());
  const header = first.includes('prompt') || first.includes('question') || first[0] === 'type' || first[0] === 'question type';
  const typedRow = Boolean(importedType[first[0]]) && (lines[0] || '').includes(',');
  if (header || typedRow) return questionsFromCsv(lines);
  return questionsFromQuiz(cleaned);
}

export function importSummary(questions: ImportedQuestion[]): string {
  const labels: Record<string, string> = {
    MCQ: 'multiple choice',
    MULTI: 'multiple select',
    TRUE_FALSE: 'true or false',
    SHORT_ANSWER: 'short answer',
    PARAGRAPH: 'long answer',
    FILE: 'file upload',
    SPEAK: 'spoken',
    IMAGE: 'picture',
    LISTEN: 'listening',
  };
  const counts = new Map<string, number>();
  questions.forEach((question) => counts.set(question.type, (counts.get(question.type) || 0) + 1));
  const kinds = Array.from(counts.entries()).map(([type, count]) => `${count} ${labels[type] || type}`);
  const missing = questions.filter((question) => (question.type === 'MCQ' && !question.correct) || (question.type === 'MULTI' && question.corrects.length === 0) || question.type === 'LISTEN').length;
  const detail = kinds.join(', ');
  const missingText = missing === 0 ? '' : missing === 1
    ? ' 1 still needs a correct option or a listening clip before you publish.'
    : ` ${missing} still need a correct option or a listening clip before you publish.`;
  return `Added ${questions.length} question${questions.length === 1 ? '' : 's'}${detail ? `: ${detail}` : ''}.${missingText}`;
}

export const QUIZ_SAMPLE = `QUESTION 1 · MCQ

1. What is a volcano?

A) A large underground lake
B) An opening in Earth's crust through which magma escapes
C) A type of mountain formed by glaciers
D) A deep ocean trench

Answer: B) An opening in Earth's crust through which magma escapes.

QUESTION 2 · TRUE OR FALSE

2. A shield volcano has broad, gently sloping sides.

Answer: True.

QUESTION 3 · SHORT ANSWER

3. What is magma?

Answer: Magma is molten rock beneath the Earth's surface.

QUESTION 4 · SPOKEN ANSWER

4. Explain a volcano to someone who has never heard of one.

Suggested Answer: A volcano is an opening in the Earth's crust through which molten rock, gases and ash escape.
`;
