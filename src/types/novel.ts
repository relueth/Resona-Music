export type NovelSource = 'narou' | 'kakuyomu' | 'alphapolis' | 'estar' | 'custom';

export interface NovelChapterSummary {
  index: number;
  numberLabel: string;
  title: string;
  url: string;
  publishedAt?: string;
}

export interface NovelWork {
  id: string;
  source: NovelSource;
  workId: string;
  title: string;
  author: string;
  synopsis?: string;
  url: string;
  coverGradient: string;
  totalChapters: number;
  chapters: NovelChapterSummary[];
  totalPages?: number;
  currentPage?: number;
  lastReadChapterIdx?: number;
  lastReadParagraphIdx?: number;
  updatedAt?: number;
}

export interface NovelChapterContent {
  workId: string;
  source: NovelSource;
  chapterIdx: number;
  title: string;
  paragraphs: string[];
  url: string;
  nextChapterUrl?: string;
  prevChapterUrl?: string;
}
