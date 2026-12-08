// Report contract: spec section 6.3 is the only source of field names.
export type Pid = string;
export type PerPid<T> = Record<Pid, T>;
export type Top<T = string> = [T, number][];

export interface Meta {
  chat_id: number;
  chat_name: string;
  chat_type: string;
  /** Absent in reports made before group support: treat as "pair". */
  kind?: "pair" | "group";
  participants: { id: Pid; name: string }[];
  /** All authors; `participants` holds at most 12 of them in a group. */
  participants_total?: number;
  message_count: number;
  first_date: string;
  last_date: string;
  days_span: number;
  /** Export source; absent in old reports = "telegram". */
  source?: "telegram" | "whatsapp";
  /** Section keys the source has no data for; absent = show all. */
  unavailable?: string[];
}

export type BucketKey = "lt1m" | "1to5m" | "5to30m" | "30mto2h" | "gt2h";
export type Chronotype = "owl" | "lark" | "day";

export interface Sections {
  volume: {
    messages: PerPid<number>;
    words: PerPid<number>;
    chars: PerPid<number>;
    avg_words: PerPid<number>;
    share: PerPid<number>;
  };
  initiative: {
    sessions_total: number;
    started: PerPid<number>;
    ended: PerPid<number>;
    double_texts: PerPid<number>;
  };
  response: {
    median_sec: PerPid<number | null>;
    p90_sec: PerPid<number | null>;
    count: PerPid<number>;
    buckets: PerPid<Record<BucketKey, number>>;
    by_hour: PerPid<(number | null)[]>;
    longest_ignore: PerPid<{ seconds: number; date: string } | null>;
  };
  activity: {
    heatmap: PerPid<number[][]>;
    calendar: Record<string, number>;
    monthly: Record<string, PerPid<number>>;
    busiest_day: { date: string; count: number } | null;
    longest_streak: { days: number; start: string; end: string } | null;
    chronotype: PerPid<Chronotype>;
    both_active_by_hour: number[];
  };
  night: {
    messages: PerPid<number>;
    last_before_sleep: PerPid<number>;
    first_in_morning: PerPid<number>;
  };
  words: {
    top: PerPid<Top>;
    unique: PerPid<Top>;
    vocabulary: PerPid<number>;
    phrases: PerPid<Top>;
    questions: PerPid<number>;
    profanity: PerPid<number>;
    monthly_top: Record<string, Record<string, PerPid<number>>>;
  };
  contagious: {
    word: string;
    origin: Pid;
    adopter: Pid;
    origin_first: string;
    adopter_first: string;
    origin_uses_before: number;
    adopter_uses: number;
  }[];
  emoji: { total: PerPid<number>; top: PerPid<Top> };
  laughter: { laughs: PerPid<number>; made_laugh: PerPid<number> };
  affection: {
    love: PerPid<number>;
    miss: PerPid<number>;
    thanks: PerPid<number>;
    sorry: PerPid<number>;
    tender: PerPid<number>;
    first_love: PerPid<string | null>;
  };
  style: {
    caps: PerPid<number>;
    exclaim: PerPid<number>;
    ellipsis: PerPid<number>;
    brackets: PerPid<number>;
    edited: PerPid<number>;
  };
  media: {
    voice: PerPid<{ count: number; seconds: number }>;
    video_notes: PerPid<{ count: number; seconds: number }>;
    stickers: PerPid<number>;
    top_stickers: PerPid<Top>;
    photos: PerPid<number>;
    videos: PerPid<number>;
    gifs: PerPid<number>;
    files: PerPid<number>;
    locations: PerPid<number>;
    polls: PerPid<number>;
    links: PerPid<number>;
    link_domains: PerPid<Top>;
    forwarded: PerPid<number>;
    forwarded_sources: PerPid<Top>;
  };
  calls: {
    initiated: PerPid<number>;
    outcomes: PerPid<{ completed: number; missed: number; busy: number }>;
    total_seconds: number;
    avg_seconds: number;
    longest: { seconds: number; date: string; by: Pid } | null;
    monthly: Record<string, number>;
  };
  reactions: { given: PerPid<number>; received: PerPid<number>; top: PerPid<Top> };
  replies: {
    made: PerPid<number>;
    received: PerPid<number>;
    longest_thread: { length: number; date: string } | null;
  };
  dynamics: {
    balance_monthly: Record<string, PerPid<number>>;
    response_monthly: Record<string, PerPid<number | null>>;
    pauses: { start: string; end: string; days: number; returned_by: Pid | null }[];
    first_message: { date: string; by: Pid | null };
  };
  records: {
    longest_session: { start: string; end: string; messages: number; minutes: number };
    longest_message: PerPid<{ words: number; date: string }>;
    peak_hour: { hour_start: string; count: number };
  };
  awards: { key: string; winner: Pid | null; value: number | null }[];
  radar: { axes: string[]; values: PerPid<number[]> };
  /** Groups only: from -> to -> count. */
  interactions?: { replies: PerPid<PerPid<number>>; reactions: PerPid<PerPid<number>> };
}

export interface Report {
  schema: 1;
  meta: Meta;
  sections: Sections;
}
