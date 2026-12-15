import type { System } from './systems';

type Node = System['nodes'][number];
const nodes = {
  extract: (x: number, y: number): Node => ['Playwright', 'Extraction', 'screen', x, y,
    'The browser reads the questions, choices and images. Each question keeps its original index through lookup, generation and validation.'],
  history: (x: number, y: number): Node => ['Supabase', 'Postgres history', 'db', x, y,
    'Postgres stores LMS review outcomes, confirmed image answers and previously rejected choices. It also tracks course document versions and passages.'],
  cache: (x: number, y: number): Node => ['Upstash Redis', 'Shared cache and limits', 'db', x, y,
    'Redis caches image answers by hash and passages by course and index version. Workers also share search budgets, model quotas and provider cooldowns here.'],
  lookup: (x: number, y: number): Node => ['Answer lookup', 'Course history', 'search', x, y,
    'The worker checks prior answers for this course. A verified answer can fill a question directly. Weaker matches supply hints, and the worker can exclude choices the LMS previously rejected.'],
  vector: (x: number, y: number): Node => ['Upstash Vector', 'Course namespaces', 'db', x, y,
    'Separate indexes within each course keep past questions apart from document passages. Both searches are off by default. In shadow mode, question matches go to evaluation. Automatic reuse requires a separate setting.'],
  excerpts: (x: number, y: number): Node => ['Course excerpts', 'Sources and citations', 'file', x, y,
    'The index covers authorized PDFs, Word documents and slides. The retriever filters passages by relevance and can rerank them. It trims excerpts to fit the prompt and keeps the document title and page or slide number.'],
  prompt: (x: number, y: number): Node => ['Prompt builder', 'Questions and hints', 'worker', x, y,
    'The prompt includes unresolved questions, choices and useful history. A cited slide can help the model reason about a question. Its relevance score cannot verify an answer.'],
  pool: (x: number, y: number): Node => ['Provider pool', 'Limits and quotas', 'queue', x, y,
    'The router checks image support, prompt size, quota and cooldowns before choosing a provider. Redis shares those limits across workers.'],
  provider: (x: number, y: number): Node => ['AI provider', 'Model prediction', 'ai', x, y,
    'The pool can call Gemini, Groq, Workers AI, NVIDIA, OpenRouter, Kilo or OpenCode. The response still needs format checks and LMS feedback.'],
  validate: (x: number, y: number): Node => ['Validation', 'Index and format', 'check', x, y,
    'The parser checks the original question indexes and the expected answer format. A prediction can pass both checks and still be wrong.'],
  merge: (x: number, y: number): Node => ['Answer merge', 'Original order', 'worker', x, y,
    'User input takes priority, followed by LMS-verified answers, confirmed image answers and finally model predictions. The worker restores the original question order.'],
  lms: (x: number, y: number): Node => ['LMS', 'Attempt', 'screen', x, y,
    'Playwright fills the attempt with the merged answers. With manual review on, the worker waits for confirmation before submission.'],
  user: (x: number, y: number): Node => ['User corrections', 'Highest priority', 'screen', x, y,
    'When a user supplies an answer, it takes precedence over a stored match or model prediction for that question.'],
  feedback: (x: number, y: number): Node => ['Review reader', 'LMS feedback', 'logs', x, y,
    'After submission the worker reads the feedback the LMS makes available. It records the assessment separately from the original prediction.'],
};

const overview: System = {
  id: 'selectory-ai', name: 'AI pipeline', height: 608,
  summary: 'The worker checks stored answers first. A trusted match skips the model. For each remaining question, the worker builds a prompt and checks the response before merging answers in quiz order.',
  zones: [['Generation', 26, 231, 1064, 155]],
  nodes: [
    nodes.extract(150,110),
    ['Trusted match?', 'Course lookup', 'decision', 560,110,
      'A verified answer or confirmed image match can resolve a question immediately. Weaker matches can supply hints.'],
    nodes.merge(970,110),
    nodes.prompt(560,310),
    nodes.provider(150,310),
    nodes.validate(970,310),
    nodes.lms(970,510),
    nodes.feedback(560,510),
    nodes.history(150,510),
  ],
  routes: [
    ['Reuse a match', 'The worker keeps the original question index and the source of each trusted match. These answers go straight to the merge step.', [
      [0,'Playwright extracts the questions, choices and images.',1,'M262 110H434',undefined,['Check history',348,96]],
      [1,'The worker keeps the confirmed answer.',2,'M686 110H858',undefined,['Yes · reuse',772,96]],
    ]],
    ['Ask a model', 'Without a trusted match, the worker sends the question and available context to an eligible model. The parser checks the question index and answer format.', [
      [1,'The worker collects choices, hints and any cited excerpts.',3,'M560 180V266',undefined,['No',585,220]],
      [3,'The provider pool selects a model.',4,'M448 310H262',undefined,['Prompt',355,295]],
      [4,'The parser reads the prediction.',5,'M150 354V410H970V354',undefined,['Model response',560,430]],
      [5,'The worker maps valid predictions to their original positions.',2,'M970 266V154',undefined,['Validated',1024,213]],
    ]],
    ['Review feedback', 'After submission the worker saves the feedback the learning platform makes available. Future lookups can reuse confirmed answers and avoid rejected choices.', [
      [2,'Playwright fills the attempt in quiz order.',6,'M1082 110H1102V510H1082'],
      [6,'The worker reads the available review.',7,'M858 510H672','async',['After submission',765,496]],
      [7,'Postgres stores the assessment separately from the prediction.',8,'M448 510H250',undefined,['Outcomes',350,496]],
      [8,'The next lookup checks this history.',1,'M50 510H0V196H405L467 128','optional',['Next run',300,182]],
    ]],
  ],
};

const retrieval: System = {
  id: 'selectory-retrieval', name: 'Retrieval and RAG', height: 660,
  summary: 'Selectory can search past questions or retrieve cited passages for a prompt. Both searches are off by default. Each course has separate namespaces for questions and documents.',
  zones: [['Document indexing', 8, 20, 1104, 170], ['Course retrieval', 8, 233, 1104, 405]],
  nodes: [
    ['Course files','PDFs, slides and Word','file',150,110,'An ingestion job extracts text from authorized course files and keeps the document title and page or slide number.'],
    ['Passages','Overlapping chunks','worker',560,110,'The job splits text into overlapping passages. Postgres tracks document versions and the passages that belong to each version.'],
    nodes.vector(960,110),
    nodes.cache(150,330),
    ['Cache hit?', 'Same version','decision',560,330,'The cache key includes the course and index version. On a miss the worker checks the daily search budget.'],
    nodes.excerpts(960,330),
    nodes.prompt(560,550),
    nodes.history(150,550),
    nodes.lookup(960,550),
  ],
  routes: [
    ['Index documents','The ingestion job keeps the source location with every passage so the prompt can cite a page or slide.',[
      [0,'The job extracts and splits the text.',1,'M262 110H448',undefined,['Source text',355,96]],
      [1,'Upstash Vector indexes passages within the course.',2,'M672 110H860',undefined,['Passages',766,96]],
    ]],
    ['Course search','On a cache miss, the retriever checks the budget and searches course materials. It filters low scores and can rerank the remaining passages.',[
      [3,'The worker checks for a cached result.',4,'M250 330H434',undefined,['Excerpts',342,316]],
      [4,'If budget remains, the retriever searches the course index.',2,'M560 260V210H960V165','optional',['Miss · within budget',754,204]],
      [2,'The retriever filters and trims passages.',5,'M1036 160V286',undefined,['Matches',991,259]],
      [5,'The prompt includes the passage and citation.',6,'M908 374V442H560V506',undefined,['Cited excerpts',744,428]],
    ]],
    ['Cached excerpts','A cached result for this course and index version saves another vector search. The worker keeps the citations.',[
      [3,'The worker checks Redis.',4,'M250 330H434',undefined,['Excerpts',342,316]],
      [4,'The worker reuses the saved passages.',5,'M686 330H848',undefined,['Hit',770,316]],
      [5,'The prompt includes the passage and citation.',6,'M908 374V442H560V506',undefined,['Cited excerpts',744,428]],
    ]],
    ['Similar questions','In shadow mode, the worker records similar questions for evaluation. Automatic reuse requires a separate setting.',[
      [8,'The worker searches the question namespace independently of course documents.',2,'M1072 550H1095V110H1060','optional'],
    ]],
    ['Image cache miss','If Redis lacks the image hash, the worker looks for a confirmed image answer in Postgres before calling a model.',[
      [3,'The worker checks the underlying confirmation.',7,'M150 385V495','optional',['Image hash',212,441]],
    ],'recovery'],
    ['Search budget reached','When search fails or the daily budget runs out, the worker can still use the question, choices and available history.',[
      [4,'The prompt builder proceeds without course excerpts.',6,'M513 374V506','optional',['Skip search',451,447]],
    ],'recovery'],
  ],
};

const routing: System = {
  id: 'selectory-routing', name: 'Provider routing', height: 602,
  summary: 'The router checks image support, prompt size, quota and cooldowns. After a retryable failure, it checks both the remaining time and the number of attempts left.',
  zones: [['Model selection', 10, 22, 716, 550]],
  nodes: [
    nodes.prompt(160,115), nodes.pool(550,115), nodes.cache(160,310), nodes.provider(960,115),
    ['Retry allowed?', 'Time and attempts','decision',550,310,'A retry needs a retryable error, time left and another allowed attempt. The pool checks eligibility again before the next call.'],
    nodes.validate(960,490),
    ['Stop retries','Budget exhausted','outcome',550,490,'The router stops sending requests once it reaches either limit.'],
  ],
  routes: [
    ['Select a provider','Workers share provider quotas and cooldowns through Redis. The pool checks that a model can handle the input before making the request.',[
      [0,'The prompt supplies the input requirements.',1,'M272 115H438',undefined,['Input size and type',355,101]],
      [2,'Redis supplies the current limits.',1,'M260 310H342V146H438',undefined,['Quota',388,165],'parallel'],
      [1,'The pool calls an eligible provider.',3,'M662 115H848',undefined,['Model call',788,100]],
      [3,'The parser checks the returned prediction.',5,'M1000 159V446',undefined,['Response',1049,280]],
    ]],
    ['Provider rate limit','The worker records a cooldown in Redis. If the request can be retried, the pool can select another eligible model.',[
      [3,'The router checks whether another attempt is possible.',4,'M909 159V310H676','optional',['Rate limit',806,295]],
      [4,'The pool checks the available providers again.',1,'M550 240V159','optional',['Yes · retry',608,208]],
      [1,'The router can select a different provider.',3,'M662 115H848',undefined,['Model call',788,100]],
    ],'recovery'],
    ['Retry limit','When the time or retry budget runs out, the router stops trying additional providers.',[
      [3,'The request fails and the router checks its limits.',4,'M909 159V310H676','optional',['Rate limit',806,295]],
      [4,'The router stops making calls for this request.',6,'M550 380V446',undefined,['No',580,416]],
    ],'recovery'],
  ],
};

const feedback: System = {
  id: 'selectory-feedback', name: 'Validation and feedback', height: 560,
  summary: 'A valid response can still be wrong. The worker checks the format, applies the highest-priority answer for each question and records the assessment separately after submission.',
  priority: ['User correction', 'LMS-verified answer', 'Confirmed image answer', 'Model prediction'],
  zones: [['Answer selection', 8,22,1104,310]],
  nodes: [
    nodes.validate(150,114), nodes.merge(560,114), nodes.lms(970,114),
    nodes.lookup(150,420), nodes.history(560,420), nodes.feedback(970,420), nodes.user(560,260),
  ],
  routes: [
    ['Apply priority','The parser checks indexes and answer formats. A user correction overrides every other source. Predictions fill the remaining gaps.',[
      [0,'The parser maps predictions to the original question indexes.',1,'M262 114H448',undefined,['Valid predictions',355,100]],
      [3,'The worker keeps verified answers and confirmed image matches.',1,'M150 376V191H490V158',undefined,['Trusted matches',314,180],'parallel'],
      [6,'A correction takes precedence for its question.',1,'M560 216V158',undefined,['User input',620,194],'parallel'],
      [1,'Playwright fills the attempt in display order.',2,'M672 114H858',undefined,['Ordered answers',765,100]],
    ]],
    ['Record outcomes','The worker reads available feedback after submission. A future run can reuse confirmed answers and exclude choices the platform rejected.',[
      [2,'The worker reads the review after submission.',5,'M970 158V376','async',['Review',1015,265]],
      [5,'Postgres keeps the assessment separate from the model prediction.',4,'M858 420H660',undefined,['Outcomes',759,406]],
      [4,'A later lookup checks the stored results for this course.',3,'M460 420H262',undefined,['Next run',360,406]],
    ]],
  ],
};

export default { ...overview, views: [retrieval, routing, feedback] } satisfies System;
