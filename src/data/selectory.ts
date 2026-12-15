import type { System } from './systems';

export default {
  id: 'selectory', name: 'Selectory', height: 556,
  summary: 'A Cloud Run worker opens Moodle in its own browser. You can close the Selectory tab and return later to check progress.',
  zones: [['Google Cloud', 285, 22, 830, 145], ['AI services', 568, 378, 545, 146]],
  nodes: [
    ['Next.js', 'Cloudflare Workers', 'screen', 140, 100,
      'The run page checks for progress every three seconds while the tab is visible. It requests an update as soon as you return.'],
    ['FastAPI', 'Cloud Run API', 'api', 420, 100,
      'FastAPI checks the signed-in user, quiz links and available credits. If the browser retries the same request, the server reuses the original run.'],
    ['Cloud Tasks', 'Run queue', 'queue', 700, 100,
      'Cloud Tasks sends each phase to the worker in a signed request. A separate queue handles cancellations so they can reach the worker even when runs are waiting.'],
    ['Playwright', 'Cloud Run worker', 'worker', 980, 100,
      'The worker starts a separate Python process for each run phase. Playwright controls Chromium there and reads the questions on each Moodle page.'],
    ['Sentry', 'Request errors', 'logs', 140, 280,
      'FastAPI tags errors with the request identifier. I can use it to find the matching server logs when a request fails.'],
    ['Supabase', 'Auth and Postgres', 'db', 420, 280,
      'Supabase authenticates users. Postgres tracks results and reserves credits so concurrent runs cannot spend the same balance twice.'],
    ['Upstash Redis', 'Temporary state', 'db', 700, 280,
      'Redis holds encrypted run settings and the current quiz position between phases. Workers also share model cooldowns through keys that expire when the wait ends.'],
    ['AI pipeline', 'Verified answers first', 'ai', 980, 280,
      'The worker checks answers that Moodle has marked correct and looks up cached image matches. Only unanswered questions need a model request.'],
    ['Model pool', 'Provider retries', 'ai', 700, 460,
      'The worker tries providers in priority order. Each attempt can use at most a third of the time budget, which leaves time to try another provider.'],
    ['Upstash Vector', 'Similarity search', 'db', 980, 460,
      'An optional search finds similar questions for evaluation. In the documented test mode, those matches never fill in answers.'],
    ['Moodle', 'Quiz session', 'screen', 140, 460,
      'Moodle hosts the quiz and grades each attempt. The worker reads the review page to record which answers Moodle confirmed.'],
  ],
  routes: [
    ['Run a quiz', 'FastAPI returns a run identifier so the page can check progress while Cloud Tasks dispatches the work. The worker opens Moodle in Chromium.', [
      [0,'Starts the run and checks progress',1,'M252 100H308'],
      [1,'Queues a phase',2,'M532 100H588','async'],
      [2,'Dispatches the phase',3,'M812 100H868','async'],
      [3,'Opens the quiz in Chromium',10,'M1092 100H1119V542H140V504'],
    ]],
    ['Shared state', 'Postgres keeps the credit ledger and run history. Redis holds the settings and quiz position that the worker needs for the next phase.', [
      [1,'Reserves credits and saves the run',5,'M420 144V225'],
      [1,'Stores encrypted settings',6,'M474 144V185H650V229'],
      [3,'Records progress and results',5,'M910 144V204H470V229'],
      [6,'Supplies the current quiz position',3,'M750 229V185H950V144'],
    ]],
    ['AI pipeline', 'The worker checks verified answers before it calls a model. Workers use Redis to skip providers that recently failed. The optional similarity search runs separately for evaluation.', [
      [3,'Sends questions for review',7,'M980 144V236'],
      [7,'Checks provider cooldowns',6,'M868 280H800'],
      [7,'Sends unanswered questions',8,'M910 324V346H738V416'],
      [7,'Looks up similar questions',9,'M980 324V405','optional'],
    ]],
    ['Monitoring', 'FastAPI sends errors to Sentry with the request identifier. Queue and worker timestamps show how long a run waited before processing began.', [
      [1,'Reports request errors',4,'M356 144V194H140V236','async'],
    ]],
  ],
} satisfies System;
