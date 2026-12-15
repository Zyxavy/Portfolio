import pipeline from './selectoryPipeline';
import type { System } from './systems';

const overview: System = {
  id: 'selectory', name: 'Selectory', height: 642,
  summary: 'FastAPI queues the work and returns a run ID. The dashboard uses that ID to check progress or send instructions while a separate worker handles the quiz in the learning management system.',
  decisions: [
    ['Release the browser during review', 'A worker can start another job while the user reviews the quiz. If the Redis context expires, the run history survives but the worker cannot resume the attempt.'],
    ['Reserve once and charge per quiz', 'Postgres reserves credits for the run so two tabs cannot spend the same balance. Each quiz incurs a charge just before its first attempt. Unused credits remain reserved until the run ends.'],
    ['Poll by run ID', 'A refresh can recover progress without keeping a connection open. The dashboard makes repeat requests and can show a change one polling interval late.'],
  ],
  zones: [
    ['Cloudflare', 14, 22, 278, 145],
    ['External', 14, 235, 262, 377],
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
      'FastAPI verifies the user, checks the quiz selection and confirms that the account has enough credits. It returns the run ID once it queues the work.'],
    ['Cloud Tasks', 'Dispatch queues', 'queue', 960, 106,
      'Cloud Tasks limits how much work reaches the worker. Separate queues let cancellation and timeout requests bypass queued quizzes and maintenance jobs.'],
    ['Run worker', 'Playwright subprocess', 'worker', 960, 320,
      'Each phase starts a separate process that controls Chromium. The worker checks stored answers before asking AI providers about unresolved questions.'],
    ['Postgres', 'Supabase run history', 'db', 560, 320,
      'Postgres keeps balances, reservations and results. By default, reserving credits at the start prevents two simultaneous runs from spending the same balance.'],
    ['Upstash Redis', 'Temporary run data', 'db', 560, 530,
      'Redis holds encrypted settings and short-lived attempt data. A lock for each phase helps keep two workers from processing the same task at once.'],
    ['LMS', 'Quiz attempt', 'screen', 960, 530,
      'The LMS hosts the attempt and grades the submission. The worker reads the results the LMS makes available on the review page.'],
    ['Sentry', 'API errors', 'logs', 156, 530,
      'FastAPI includes a request ID with each error report. I use it to find the corresponding request in the server logs.'],
  ],
  routes: [
    ['Start a run', 'The dashboard sends the selected quizzes and a sign-in token. FastAPI reserves credits and saves the settings before it queues the first phase.', [
      [0,'The user signs in through Supabase.',1,'M156 150V276',undefined,['Sign in',197,218]],
      [0,'The dashboard sends the token and quiz selection.',2,'M268 88H448',undefined,['Start',333,74]],
      [2,'FastAPI creates the run and reserves credits.',5,'M560 150V265',undefined,['Reserve credits',623,218]],
      [2,'The API stores the encrypted settings.',6,'M475 150V208H365V530H460',undefined,['Settings',328,418]],
      [2,'FastAPI queues the preparation phase.',3,'M672 106H848','async',['Queue phase',760,91]],
      [2,'The dashboard receives the run ID and can poll for progress.',0,'M448 129H268',undefined,['Run ID',345,152]],
    ]],
    ['Process a run', 'Cloud Tasks sends an authenticated request to the worker. The worker settles each quiz charge just before the first attempt and saves the available results.', [
      [3,'Cloud Tasks dispatches the phase.',4,'M936 150V276','async',['Signed HTTP',879,218]],
      [6,'The worker loads the settings and any saved attempt.',4,'M660 530H767V347H848',undefined,['Context',823,488]],
      [4,'The worker settles the charge for this quiz.',5,'M848 301H660',undefined,['Charge',771,287]],
      [4,'Playwright opens the attempt in the LMS.',7,'M960 364V486',undefined,['Browser',1009,447]],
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
  summary: 'With manual confirmation on, the user reviews the prepared attempt in the LMS and approves submission in Selectory. The first browser closes during the wait. A different worker can finish the run.',
  zones: [
    ['Preparation', 10, 24, 300, 166],
    ['Submission', 810, 24, 300, 166],
    ['Selectory', 382, 230, 726, 392],
  ],
  nodes: [
    ['Phase one', 'Prepare the attempt', 'worker', 160, 110,
      'Playwright opens the LMS, reads the questions and fills the answers. After the worker saves the attempt context and marks the run ready for review, the browser process exits.'],
    ['LMS', 'Attempt summary', 'screen', 560, 110,
      'The user checks the prepared answers here. Selectory waits for confirmation before it asks the LMS to submit the attempt.'],
    ['Phase two', 'Resume and submit', 'worker', 960, 110,
      'The second worker restores the settings and attempt context from Redis. It opens the same attempt, submits it and reads the available review.'],
    ['Upstash Redis', 'Attempt context', 'db', 160, 326,
      'Temporary data identifies the attempt that the next worker needs to resume. The review window ends when those records expire.'],
    ['Dashboard', 'Progress and approval', 'screen', 560, 326,
      'The dashboard polls FastAPI for the run status. Polling lets the user refresh the page, but a change can take until the next request to appear.'],
    ['Postgres', 'Status and results', 'db', 960, 326,
      'Postgres records when a run awaits submission and when it finishes. The run history can outlast the temporary Redis data.'],
    ['Review expired', 'History remains', 'outcome', 160, 538,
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
    ['Review and confirm', 'The user checks the attempt in the LMS and confirms in Selectory. FastAPI checks Redis before it queues the second phase.', [
      [4,'The dashboard sends the confirmation.',7,'M560 370V494',undefined,['Confirm',599,440]],
      [7,'The API checks the saved attempt.',3,'M486 494V430H160V381',undefined,['Check context',284,417]],
      [7,'FastAPI queues submission while the context is available.',8,'M672 538H848','async',['Submit request',760,526]],
    ]],
    ['Submit and finish', 'A worker restores the attempt, submits it in the LMS and saves the results. Selectory releases any unused credit reservation when the run ends.', [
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

export default { ...overview, views: [review, pipeline] } satisfies System;
