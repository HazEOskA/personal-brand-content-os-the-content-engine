export type ContentStatus = 'draft' | 'review' | 'scheduled' | 'published';

export type ContentPillar = 'Education' | 'Storytelling' | 'Tech Tip' | 'Thought Leadership' | 'Promotion';

export type CarouselStyle = 'cyber' | 'minimal' | 'bold' | 'gradient';

export interface BrandVault {
  creatorName: string;
  creatorHandle: string;
  creatorRole: string;
  creatorAvatar: string;
  targetAudience: string;
  toneOfVoice: string;
  bannedWords: string[];
  keyTopics: string[];
  topExamples: {
    id: string;
    platform: 'linkedin' | 'x' | 'carousel' | 'tiktok';
    title: string;
    content: string;
    performanceNote: string;
  }[];
  customSystemPrompt: string;
}

export interface ExtractedInsight {
  coreInsight: string;
  problemStory: string;
  valueLesson: string;
  targetEmotion: 'curiosity' | 'urgency' | 'surprise' | 'empathy' | 'inspiration';
  keyTakeaways: string[];
}

export interface CarouselSlide {
  slideNumber: number;
  headline: string;
  body: string;
  visualIdea: string;
}

export interface TikTokScriptRow {
  id: string;
  voice: string;
  visual: string;
  textOnScreen: string;
}

export interface ContentItem {
  id: string;
  rawNoteId?: string;
  rawNoteText?: string;
  title: string;
  status: ContentStatus;
  scheduledAt: string | null;
  pillar: ContentPillar;
  extractedInsight?: ExtractedInsight;
  
  linkedIn: {
    hooks: string[];
    selectedHookIndex: number;
    body: string;
    hashtags: string[];
    unicodeBold: boolean;
  };
  
  xThread: {
    tweets: string[];
  };
  
  igCarousel: {
    style: CarouselStyle;
    slides: CarouselSlide[];
  };
  
  tiktokScript: {
    hookOptions: string[];
    selectedHookIndex: number;
    rows: TikTokScriptRow[];
  };
  
  visualPrompt: {
    prompt: string;
    imageUrl?: string;
  };
  
  stats: {
    impressions: number;
    likes: number;
    comments: number;
    shares: number;
    clicks: number;
  };
  
  createdAt: string;
  updatedAt: string;
}

export interface RawNoteSample {
  id: string;
  title: string;
  category: string;
  content: string;
}
