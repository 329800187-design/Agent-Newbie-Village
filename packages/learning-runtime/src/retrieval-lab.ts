import { sha256Json } from "./canonical";

export interface RetrievalDocument {
  id: string;
  title: string;
  text: string;
  source: string;
  confirmed: boolean;
}

export interface RetrievalHit {
  id: string;
  title: string;
  source: string;
  score: number;
  matchedTerms: string[];
  confirmed: boolean;
}

export interface RetrievalLabResult {
  status: "COMPLETED";
  query: string;
  embedding: { dimensions: number; vector: number[] };
  hits: RetrievalHit[];
  context: string;
  trace: Array<Record<string, unknown>>;
  queryHash: string;
  artifactHash: string;
  boundary: string;
}

const STOP_WORDS = new Set(["的", "了", "和", "是", "在", "与", "一个", "这", "那", "请", "把", "from", "the", "and", "to"]);

function tokenize(value: string): string[] {
  return value
    .toLowerCase()
    .split(/[^\p{L}\p{N}_-]+/u)
    .flatMap(part => part.length > 1 ? [part] : [...part])
    .map(part => part.trim())
    .filter(part => part && !STOP_WORDS.has(part));
}

function vectorize(tokens: readonly string[], vocabulary: readonly string[]): number[] {
  const counts = new Map<string, number>();
  for (const token of tokens) counts.set(token, (counts.get(token) ?? 0) + 1);
  const length = Math.sqrt(vocabulary.reduce((sum, token) => sum + (counts.get(token) ?? 0) ** 2, 0)) || 1;
  return vocabulary.map(token => (counts.get(token) ?? 0) / length);
}

function cosine(left: readonly number[], right: readonly number[]): number {
  return left.reduce((sum, value, index) => sum + value * (right[index] ?? 0), 0);
}

export async function runLocalRetrievalLab(query: string, documents: readonly RetrievalDocument[]): Promise<RetrievalLabResult> {
  const normalizedQuery = query.trim();
  if (!normalizedQuery) throw new Error("RETRIEVAL_QUERY_REQUIRED");
  if (!documents.length) throw new Error("RETRIEVAL_DOCUMENTS_REQUIRED");
  const queryTokens = tokenize(normalizedQuery);
  const documentTokens = documents.map(document => ({ document, tokens: tokenize(`${document.title} ${document.text}`) }));
  const vocabulary = [...new Set([...(queryTokens), ...documentTokens.flatMap(item => item.tokens)])].sort();
  const queryVector = vectorize(queryTokens, vocabulary);
  const trace: Array<Record<string, unknown>> = [{ step: "query_tokenized", terms: queryTokens, dimensions: vocabulary.length }];
  const hits = documentTokens.map(({ document, tokens }) => {
    const matchedTerms = [...new Set(queryTokens.filter(token => tokens.includes(token)))];
    const score = cosine(queryVector, vectorize(tokens, vocabulary));
    return { id: document.id, title: document.title, source: document.source, score, matchedTerms, confirmed: document.confirmed } satisfies RetrievalHit;
  }).sort((left, right) => right.score - left.score || left.id.localeCompare(right.id)).slice(0, 3);
  trace.push({ step: "vector_similarity", hits: hits.map(hit => ({ id: hit.id, score: Number(hit.score.toFixed(4)), matchedTerms: hit.matchedTerms })) });
  const context = hits.filter(hit => hit.score > 0).map(hit => `[${hit.source}${hit.confirmed ? ":confirmed" : ":unconfirmed"}] ${hit.title}`).join("\n");
  trace.push({ step: "context_assembled", sources: hits.filter(hit => hit.score > 0).map(hit => hit.source), confirmedOnly: false });
  const queryHash = await sha256Json({ query: normalizedQuery, vocabulary });
  const artifactHash = await sha256Json({ queryHash, hits, context, trace });
  return {
    status: "COMPLETED",
    query: normalizedQuery,
    embedding: { dimensions: vocabulary.length, vector: queryVector },
    hits,
    context,
    trace,
    queryHash,
    artifactHash,
    boundary: "本地教学向量索引；不调用外部 Embedding API，不代表生产级向量数据库或模型质量。",
  };
}
