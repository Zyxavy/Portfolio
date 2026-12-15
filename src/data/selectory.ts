import type { System } from './systems';

const overview: System = {
  id: 'selectory', name: 'Selectory', height: 642,
  summary: 'FastAPI queues the work and returns a run ID. The dashboard uses that ID to check progress or send instructions while a separate worker runs the run in LMS.',
  zones: [
    ['Google Cloud', 382, 22, 726, 166],
    ['Cloud Run', 810, 239, 298, 161],
    ['Run data', 392, 239, 336, 378],
  ],
  nodes: [
    ['Next.js', 'Cloudflare Workers', 'screen', 156, 106,
      'The dashboard checks progress every three seconds while the tab is visible. It requests an update when you return. After a refresh it can retrieve the run by ID.'],
    ['Supabase Auth', 'Sign-in', 'check', 156, 320,
      'Supabase issues a token when the user signs in. The dashboard includes that token with requests to start, check, confirm or cancel a run.'],
    ['FastAPI', 'Cloud Run API', 'api', 560, 106,
      'FastAPI verifies the user, checks the run selection and confirms that the account has enough credits. It returns the run ID once it queues the work.'],
    ['Cloud Tasks', 'Dispatch queues', 'queue', 960, 106,
      'Cloud Tasks limits how much work reaches the worker. Separate queues let cancellation and timeout requests bypass waiting run runs and maintenance jobs.'],
    ['Run worker', 'Playwright subprocess', 'worker', 960, 320,
      'Each phase starts a separate process that controls Chromium. The worker checks stored answers before asking AI providers about unresolved questions.'],
    ['Postgres', 'Supabase run history', 'db', 560, 320,
      'Postgres keeps balances, reservations and results. By default, reserving credits at the start prevents two simultaneous runs from spending the same balance.'],
    ['Upstash Redis', 'Temporary run data', 'db', 560, 530,
      'Redis holds encrypted settings and short-lived attempt data. A lock for each phase helps keep two workers from processing the same task at once.'],
    ['LMS', 'Run attempt', 'screen', 960, 530,
      'LMS hosts the attempt and grades the submission. The worker reads the results LMS makes available on the review page.'],
    ['Sentry', 'API errors', 'logs', 156, 530,
      'FastAPI includes a request ID with each error report. I use it to find the corresponding request in the server logs.'],
  ],
  routes: [
    ['Start a run', 'The dashboard sends the selected instances and a sign-in token. FastAPI reserves credits and saves the settings before it queues the first phase.', [
      [0,'The user signs in through Supabase.',1,'M156 150V276',undefined,['Sign in',197,218]],
      [0,'The dashboard sends the token and run selection.',2,'M268 88H448',undefined,['Start',333,74]],
      [2,'FastAPI creates the run and reserves credits.',5,'M560 150V265',undefined,['Reserve credits',623,218]],
      [2,'The API stores the encrypted settings.',6,'M475 150V208H365V530H460',undefined,['Settings',328,418]],
      [2,'FastAPI queues the preparation phase.',3,'M672 106H848','async',['Queue phase',760,91]],
      [2,'The dashboard receives the run ID and can poll for progress.',0,'M448 129H268',undefined,['Run ID',345,152]],
    ]],
    ['Process a run', 'Cloud Tasks sends an authenticated request to the worker. The worker settles the run charge just before the first attempt and saves the results LMS returns.', [
      [3,'Cloud Tasks dispatches the phase.',4,'M936 150V276','async',['Signed HTTP',879,218]],
      [6,'The worker loads the settings and any saved attempt.',4,'M660 530H767V347H848',undefined,['Context',823,488]],
      [4,'The worker settles the charge for this run.',5,'M848 301H660',undefined,['Charge',771,287]],
      [4,'Playwright opens the attempt in LMS.',7,'M960 364V486',undefined,['Browser',1009,447]],
      [4,'The worker records progress and the available results.',5,'M848 338H660',undefined,['Results',692,361]],
    ]],
    ['Trace an error', 'A request ID connects an API error in Sentry to the server logs. Queue and worker timestamps show how long the task waited before it started.', [
      [2,'FastAPI reports the error with its request ID.',8,'M452 150V174H293V530H268','async',['Error report',232,456]],
    ]],
    ['Repeated start', 'The dashboard retries a start request after losing the response. With the same idempotency key, FastAPI can return the active run instead of creating another one.', [
      [0,'The dashboard repeats the request with its original key.',2,'M268 88H448',undefined,['Start',333,74]],
      [2,'FastAPI returns the existing active run ID.',0,'M448 129H268',undefined,['Run ID',345,152]],
    ], 'recovery'],
    ['Task redelivery', 'Cloud Tasks delivers a phase again while a worker is still running it. A Redis lock helps prevent the second worker from running that phase at the same time.', [
      [3,'Cloud Tasks sends the same phase again.',4,'M1010 150V276','optional',['Retry',1041,218]],
      [4,'The worker checks the lock for this phase in Redis.',6,'M885 364V446H628V479','optional',['Phase lock',676,431]],
    ], 'recovery'],
  ],
};

const review: System = {
  id: 'selectory-review', name: 'Manual review', height: 646,
  summary: 'With manual confirmation on, the user reviews the prepared attempt in LMS and approves submission in Selectory. The first browser closes during the wait. A different worker can finish the run.',
  zones: [
    ['Preparation', 10, 24, 300, 166],
    ['Submission', 810, 24, 300, 166],
    ['Selectory', 382, 230, 726, 392],
  ],
  nodes: [
    ['Phase one', 'Prepare the attempt', 'worker', 160, 110,
      'Playwright opens LMS, reads the questions and fills the answers. After the worker saves the attempt context and marks the run ready for review, the browser process exits.'],
    ['LMS', 'Attempt summary', 'screen', 560, 110,
      'The user checks the prepared answers here. Selectory waits for confirmation before it asks LMS to submit the attempt.'],
    ['Phase two', 'Resume and submit', 'worker', 960, 110,
      'The second worker restores the settings and attempt context from Redis. It opens the same attempt, submits it and reads the available review.'],
    ['Upstash Redis', 'Attempt context', 'db', 160, 326,
      'Temporary data identifies the attempt that the next worker needs to resume. The review window ends when those records expire.'],
    ['Dashboard', 'Progress and approval', 'screen', 560, 326,
      'The dashboard polls FastAPI for the run status. Polling lets the user refresh the page, but a change can take until the next request to appear.'],
    ['Postgres', 'Status and results', 'db', 960, 326,
      'Postgres records when a run awaits submission and when it finishes. The run history can outlast the temporary Redis data.'],
    ['Review expired', 'History remains', 'logs', 160, 538,
      'The run record still exists, but it does not contain the temporary context needed to resume the LMS attempt.'],
    ['FastAPI', 'Confirmation check', 'api', 560, 538,
      'When the user confirms, FastAPI checks that the saved attempt still exists before sending a submission task to the queue.'],
    ['Cloud Tasks', 'Submission queue', 'queue', 960, 538,
      'The queue can send the second phase to a different worker. No browser needs to stay open while the user decides.'],
  ],
  routes: [
    ['Prepare and pause', 'The first worker fills the attempt and opens the summary. It saves enough context for another worker to resume, marks the run ready for review and closes the browser.', [
      [0,'The worker prepares the answers without submitting.',1,'M272 110H448',undefined,['Fill answers',366,96]],
      [0,'The worker saves the attempt context.',3,'M160 154V271',undefined,['Save context',222,228]],
      [0,'The worker marks the run as awaiting submission.',5,'M255 154V210H875V278',undefined,['Awaiting review',556,202]],
    ]],
    ['Check progress', 'After a refresh, the dashboard can use the run ID to ask FastAPI for the latest status. The next poll tells the user when the attempt is ready for review.', [
      [4,'The dashboard asks for the run status.',7,'M634 370V494',undefined,['Poll',673,409]],
      [7,'The API looks up the run in Postgres.',5,'M672 505H735V326H860',undefined,['Run ID',794,313]],
      [7,'FastAPI returns the status to the dashboard.',4,'M519 494V370',undefined,['Status',478,402]],
    ]],
    ['Review and confirm', 'The user checks the attempt in LMS and confirms in Selectory. FastAPI checks Redis before it queues the second phase.', [
      [4,'The dashboard sends the confirmation.',7,'M560 370V494',undefined,['Confirm',599,440]],
      [7,'The API checks the saved attempt.',3,'M486 494V430H160V381',undefined,['Check context',284,417]],
      [7,'FastAPI queues submission while the context is available.',8,'M672 538H848','async',['Submit request',760,526]],
    ]],
    ['Submit and finish', 'A worker restores the attempt, submits it in LMS and saves the results. Selectory releases any unused credit reservation when the run ends.', [
      [8,'Cloud Tasks dispatches the second phase.',2,'M1045 494V468H1081V173H1020V154','async',['Dispatch',1032,436]],
      [3,'Redis supplies the saved settings and attempt context.',2,'M236 276V252H790V110H848',undefined,['Restore context',599,268]],
      [2,'The worker submits the same attempt and reads the review.',1,'M848 86H672',undefined,['Submit',740,72]],
      [2,'The worker records the results and completes the run.',5,'M960 154V271',undefined,['Results',1005,219]],
    ]],
    ['Review expired', 'The user confirms after the saved context expires. Postgres still has the run history, but the worker can no longer resume that attempt from Redis.', [
      [4,'The dashboard sends the confirmation.',7,'M560 370V494',undefined,['Confirm',599,440]],
      [7,'FastAPI checks whether the attempt is still available.',3,'M486 494V430H160V381',undefined,['Check context',284,417]],
      [3,'The temporary data has expired. Run history alone cannot restore the attempt.',6,'M98 378V494','optional',['Expired',54,449]],
    ], 'recovery'],
  ],
};

const pipeline: System = {
  id: 'selectory-ai', name: 'AI pipeline', height: 624,
  summary: 'The worker checks stored answers before it calls a model. Only unresolved questions need a provider request. The optional similarity search runs separately for evaluation.',
  zones: [
    ['Automation worker', 10, 22, 1100, 166],
    ['Evaluation only', 10, 232, 298, 370],
    ['Models', 390, 232, 718, 370],
  ],
  nodes: [
    ['Playwright', 'LMS questions', 'screen', 160, 106,
      'A browser subprocess reads the questions from the open LMS attempt. It passes the question data to the answer checks.'],
    ['Answer checks', 'Stored results first', 'check', 560, 106,
      'The worker checks answers LMS previously marked correct and looks for cached image matches before requesting a model response.'],
    ['Prepared answers', 'LMS attempt', 'file', 960, 106,
      'Playwright fills the attempt with the answers it found. In manual review mode, the user checks the summary before confirming submission.'],
    ['Upstash Vector', 'Similarity search', 'db', 160, 320,
      'The optional evaluation path retrieves similar questions. In this mode the worker never uses those matches to fill the attempt.'],
    ['Evaluation', 'Similar questions', 'search', 160, 510,
      'This path lets me evaluate the search results independently. Two similar questions can have different answers.'],
    ['Model pool', 'Provider priority', 'ai', 560, 320,
      'The worker tries providers in priority order. Each attempt can use at most a third of the time budget so another provider has time to respond.'],
    ['Upstash Redis', 'Shared cooldowns', 'db', 960, 320,
      'Workers share temporary keys for providers that hit a limit. A key expires when the cooldown ends so workers can try the provider again.'],
    ['AI provider', 'Model request', 'cloud', 560, 510,
      'The selected provider receives the remaining question. A rate limit can trigger a retry with another provider.'],
    ['Next provider', 'Retry within budget', 'cloud', 960, 510,
      'The worker skips providers that are still cooling down and tries the next available model while time remains.'],
  ],
  routes: [
    ['Check stored answers', 'A previous LMS review can supply a confirmed answer. The worker also checks cached images before it sends any remaining questions to a model.', [
      [0,'Playwright reads the questions in the attempt.',1,'M272 106H448',undefined,['Question data',360,92]],
      [1,'The worker fills the answers it found in stored results.',2,'M672 106H848',undefined,['Stored answers',760,92]],
    ]],
    ['Ask a model', 'The worker checks which providers are available, selects one and adds the response to the prepared attempt.', [
      [1,'The worker passes unresolved questions to the model pool.',5,'M560 150V276',undefined,['Unresolved',616,215]],
      [5,'The worker checks cooldowns shared by other workers.',6,'M672 320H860',undefined,['Availability',766,305]],
      [5,'The worker asks an available provider.',7,'M560 364V466',undefined,['Ask',594,418]],
      [7,'The worker uses the response to prepare the attempt.',2,'M448 510H340V164H884V150',undefined,['Response',751,154]],
    ]],
    ['Evaluate search', 'Upstash Vector returns similar questions for evaluation. This path ends at the comparison and leaves the prepared answers unchanged.', [
      [0,'The worker can look up similar questions.',3,'M204 150V267','optional',['Lookup',242,210]],
      [3,'The comparison stays separate from the answer checks.',4,'M160 375V466',undefined,['Matches',207,427]],
    ]],
    ['Provider rate limit', 'A provider hits its limit. The worker records a cooldown in Redis so other workers can skip it. The current worker can try the next provider while time remains.', [
      [7,'The worker shares the cooldown with other workers.',6,'M641 466V397H904V372','optional',['Cooldown',815,386]],
      [5,'The worker checks which providers it can still use.',6,'M672 320H860',undefined,['Availability',766,305]],
      [5,'The worker retries with another available provider.',8,'M630 364V437H960V466','optional',['Retry',833,458]],
    ], 'recovery'],
  ],
};

export default { ...overview, views: [review, pipeline] } satisfies System;
