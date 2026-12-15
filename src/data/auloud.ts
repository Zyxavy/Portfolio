import type { System } from './systems';

const overview: System = {
  id: 'auloud', name: 'Auloud', height: 540,
  summary: 'Scribe turns an English ebook into an audiobook on Windows. Copy the book to Android and switch off the PC. You can also open an EPUB directly on the tablet.',
  decisions: [
    ['Move a self-contained book', 'The tablet can play the character voices with the PC off. A revised Windows recording needs another transfer. Bookmarks and progress stay on each device.'],
    ['Measure before encoding', 'Python measures sentence boundaries in a continuous chapter. A single MP3 encode avoids padding between clips, but a correction requires rebuilding that chapter. The cache preserves unaffected clips.'],
    ['Save a chapter and sentence ID', 'If only chapters one and three have audio, playlist item two means chapter three. Player maps playback back to the book before saving progress. Adding chapter two later leaves the reader at the same sentence.'],
  ],
  zones: [['Windows', 8, 22, 286, 178], ['Android import', 824, 22, 286, 290], ['Android playback', 8, 344, 1102, 176]],
  nodes: [
    ['Scribe', 'EPUB or PDF', 'screen', 150, 115,
      'Review each character\'s voice and choose the chapters to record. Scribe generates speech on the PC.'],
    ['Book bundle', 'Text, cast and audio', 'bundle', 550, 115,
      'A versioned manifest lists the chapters. Each chapter pairs its text and sentence timings with a recording. Reading history stays on the device.'],
    ['Import checks', 'Temporary copy', 'check', 950, 115,
      'For Wi-Fi transfers, Player checks a six-digit session code and a file digest. Use a trusted network because the connection does not encrypt the book.'],
    ['Rejected upload', 'No library entry', 'outcome', 550, 260,
      'If the upload stops early or the digest differs, Player reports the failure. The reader can retry the transfer or copy the folder.'],
    ['Library', 'Books on this tablet', 'db', 950, 430,
      'Player keeps the book files on the tablet. Room stores reading positions, bookmarks and highlights separately.'],
    ['Player', 'Read and listen', 'phone', 550, 430,
      'Tap a sentence to hear it. Player uses the recording when one exists and can speak the text locally when a chapter has no audio.'],
    ['Tablet EPUB', 'No PC required', 'file', 150, 430,
      'Player splits the text into sentences. This edition has its own book ID so you can keep a separate Windows edition.'],
  ],
  routes: [
    ['Transfer a book', 'Scribe exports a folder. Player checks the copy before adding it to the library. The tablet can play the character voices without installing the Windows voice models.', [
      [0,'Scribe packages the chapter recordings and timings.',1,'M262 115H438',undefined,['MP3 and text',350,101]],
      [1,'Copy the folder or send it over local Wi-Fi.',2,'M662 115H838',undefined,['Folder or Wi-Fi',741,101]],
      [2,'Player adds the validated book to the library.',4,'M950 159V375',undefined,['Verified files',950,246]],
      [4,'Player opens the chapter and its recording.',5,'M850 430H662',undefined,['Timed audio',756,416]],
    ]],
    ['Listen on Android', 'Open an EPUB and listen while the tablet generates speech. You can save individual chapters later.', [
      [6,'Player imports the text and reads it aloud.',5,'M262 430H438',undefined,['Text only',350,416]],
    ]],
    ['Incomplete upload', 'A Wi-Fi transfer stops before the book arrives. Player rejects the temporary copy and leaves the library unchanged.', [
      [1,'The tablet receives an incomplete archive.',2,'M662 136H838','async',['Wi-Fi upload',750,156]],
      [2,'Player rejects the upload before import.',3,'M880 159V260H662','optional',['Failed check',735,245]],
    ], 'recovery'],
  ],
};

const scribe: System = {
  id: 'auloud-scribe', name: 'Scribe', height: 780,
  summary: 'The Rust desktop host starts a local Python helper. A separate Rust orchestrator can divide speech jobs among workers. Python assembles the chapters in either mode.',
  zones: [['Windows', 2, 20, 1116, 740], ['Synthesis', 300, 217, 780, 355], ['Batch processing', 705, 248, 340, 300]],
  nodes: [
    ['Svelte 5', 'Cast and job review', 'screen', 150, 108,
      'You can audition voices and correct a single line. The interface follows the render through server-sent events and can reconnect with the last event ID.'],
    ['Tauri host', 'Rust desktop app', 'api', 150, 308,
      'The host starts the helper, verifies downloaded Kokoro models and sends finished books over Wi-Fi.'],
    ['Python helper', 'Local job API', 'api', 450, 108,
      'The helper listens only on the PC. Svelte sends a token with each request. Reconnecting to the progress display does not restart a render.'],
    ['Build engine', 'Script and voices', 'worker', 850, 108,
      'Python splits the book into numbered sentences and suggests speakers. The command line and desktop app use the same engine for full books and chapter ranges.'],
    ['Rust scheduler', 'Batch orchestrator', 'queue', 870, 320,
      'When available, the Rust program assigns batches of sentences to Python workers. The desktop host runs independently of this program.'],
    ['Python workers', 'Parallel synthesis', 'workers', 870, 480,
      'Each worker generates speech for its assigned sentences and saves the clips in a shared cache.'],
    ['Direct synthesis', 'Python and Kokoro', 'audio', 460, 320,
      'Python can generate speech in the build process. It uses the same sentence cache as the workers.'],
    ['Sentence cache', 'Reusable audio clips', 'db', 460, 480,
      'When you change one voice, Scribe reuses clips for sentences whose text and voice settings still match.'],
    ['Resume check', 'Saved MP3 digest', 'check', 150, 480,
      'Scribe compares the recorded digest with the current MP3. Matching durations alone cannot prove that the timing file belongs to this recording.'],
    ['Assembly', 'Python and FFmpeg', 'audio', 460, 665,
      'Python adds pauses and measures the sentence boundaries. FFmpeg encodes the whole chapter once so padding cannot accumulate between sentences.'],
    ['Book bundle', 'Validated export', 'bundle', 870, 665,
      'Scribe checks file references, speakers, timing order and the duration reported by ffprobe. Only a valid export replaces the previous book.'],
  ],
  routes: [
    ['Prepare a book', 'The interface uses native commands for setup. It sends book edits and render requests directly to the helper on the PC.', [
      [0,'Svelte calls the desktop host.',1,'M150 152V264',undefined,['Native commands',150,213]],
      [1,'The host starts the helper.',2,'M262 308H280V175H410V152',undefined,['Startup',345,170]],
      [0,'Svelte submits the job and follows progress events.',2,'M262 108H338',undefined,['HTTP',300,95]],
      [2,'The helper runs the build with the reviewed cast.',3,'M562 108H738',undefined,['Render request',650,95]],
    ]],
    ['Batch synthesis', 'Rust schedules work across Python processes. Python collects the clips in reading order and checks the finished book before publishing it.', [
      [3,'The build selects the Rust scheduler.',4,'M870 152V276','optional',['Batch plan',870,190]],
      [4,'Rust assigns batches to workers.',5,'M870 364V428','async',['Sentences',870,404]],
      [5,'Workers save sentence audio.',7,'M758 480H560','async',['Clips',630,467]],
      [7,'Python joins the clips and measures each sentence.',9,'M460 535V621',undefined,['Audio',460,601]],
      [9,'Scribe checks the staged export.',10,'M572 665H758',undefined,['MP3 and timings',665,651]],
    ]],
    ['Rust orchestrator unavailable', 'In automatic mode, Scribe checks the packaged orchestrator. If it is missing or invalid, Python generates the speech directly and writes to the same cache.', [
      [3,'The build selects direct synthesis.',6,'M784 152V186H460V276','optional',['Python fallback',599,174]],
      [6,'Python stores the clips for assembly.',7,'M460 364V425',undefined,['Clips',460,398]],
    ], 'recovery'],
    ['Interrupted render', 'Windows stops after Scribe replaces an MP3 but before it saves the new timings. On resume, Scribe rejects the mismatched pair and reuses valid sentence clips.', [
      [8,'Scribe finds the clips it can reuse.',7,'M262 480H360',undefined,['Reuse',311,466]],
      [7,'Python rebuilds the chapter and measures the timings again.',9,'M460 535V621',undefined,['Audio',460,601]],
      [9,'Scribe validates the replacement before publishing.',10,'M572 665H758',undefined,['MP3 and timings',665,651]],
    ], 'recovery'],
  ],
};

const player: System = {
  id: 'auloud-player', name: 'Player', height: 770,
  summary: 'The tablet chooses recorded or live speech for each chapter. A separate service can save chapters while you listen. Room keeps your place on this device.',
  zones: [['Android', 2, 20, 1116, 734], ['Storage', 26, 212, 262, 501], ['Media3 playback', 318, 212, 496, 508]],
  nodes: [
    ['Library', 'Book repository', 'api', 156, 108,
      'Player checks imported books and indexes them in Room. A tablet EPUB and a Windows edition can coexist because each has a distinct book ID.'],
    ['Compose reader', 'Text and controls', 'phone', 565, 108,
      'The Kotlin app loads the active chapter. Tapping a sentence requests its start time in a recording or its sentence ID during live speech.'],
    ['RenderService', 'Save a chapter', 'worker', 970, 108,
      'The service writes M4A audio first, timed text next and the manifest last. Player checks for interrupted writes on restart.'],
    ['Room', 'Progress and marks', 'db', 156, 320,
      'Room stores the book, chapter and sentence alongside bookmarks and highlights. The position stays on this tablet when you copy the book.'],
    ['Bundle storage', 'Text and audio files', 'db', 156, 651,
      'Player streams audio from app storage or a folder you select. The background renderer saves new recordings only in books the app manages.'],
    ['Playback service', 'Media3 session', 'api', 565, 320,
      'The reader, lock screen and Bluetooth controls share one session. Playback can continue after the reader screen closes.'],
    ['ExoPlayer', 'Recorded audio', 'audio', 443, 665,
      'The previous sentence stays highlighted through a pause. The highlight moves when the next sentence starts. Recorded word highlighting needs separate timing data.'],
    ['StreamPlayer', 'Live speech', 'audio', 688, 580,
      'The reader follows the current sentence ID. Compatible speech engines can also report the current word. Listening live does not save a recording.'],
    ['Device voices', 'System voices or Piper', 'audio', 970, 580,
      'Both builds support installed voices for narration and dialogue. The Full build adds Piper voice packs. Windows recordings already contain the character voices.'],
    ['Has audio?', 'Chapter', 'decision', 565, 454,
      'Player checks the current chapter. It can play a recording for one chapter and use live speech for the next.'],
  ],
  routes: [
    ['Play a recording', 'The reader controls a background playback session. ExoPlayer reads one chapter at a time, so the tablet can play a long book without loading it all into memory.', [
      [1,'The reader opens the book through the library.',0,'M453 108H268',undefined,['Open book',360,94]],
      [0,'The library indexes the book in Room.',3,'M211 152V267',undefined,['Book ID',211,184]],
      [1,'The reader sends a playback command.',5,'M565 152V276',undefined,['Play or seek',565,197]],
      [5,'Media3 checks the selected chapter.',9,'M565 364V384'],
      [9,'The service selects recorded playback.',6,'M439 454H390V621',undefined,['Yes',415,535]],
      [6,'ExoPlayer reads the chapter recording.',4,'M331 665H256',undefined,['Audio',294,652]],
    ]],
    ['Listen live', 'When a chapter has no recording, Player can read its sentences aloud on the device. The text follows the sentence currently playing.', [
      [5,'Media3 checks the selected chapter.',9,'M565 364V384'],
      [9,'The service routes a text-only chapter to live speech.',7,'M691 454H739V536',undefined,['No',764,494]],
      [7,'StreamPlayer requests speech from a local voice.',8,'M800 580H858',undefined,['Speak',830,567]],
    ]],
    ['Save a chapter', 'You can save selected chapters for replay. The renderer updates the book only after the recording and its sentence timings are ready.', [
      [1,'The reader requests a recording.',2,'M677 108H858',undefined,['Save request',765,94]],
      [2,'The service generates speech in the background.',8,'M970 152V536','async',['Local speech',970,303]],
      [2,'The service publishes the recording and updated manifest.',4,'M1060 152V192H1098V738H156V706','async',['M4A and timed text',927,726]],
    ]],
    ['Partially rendered book', 'Only chapters one and three have audio. You stop during live narration of chapter two. Once you save that chapter, Player resumes at the same sentence in the recording.', [
      [7,'The live player reports the current sentence.',5,'M777 536V320H677'],
      [5,'The service saves the book chapter and sentence instead of a playlist number.',3,'M453 302H256',undefined,['Save position',369,289]],
      [3,'Player restores the same sentence after the chapter has audio.',5,'M256 338H453',undefined,['Restore position',367,359]],
      [5,'The service looks up the start time and seeks to it.',6,'M453 355H340V569H362V621',undefined,['Seek',365,409]],
    ], 'recovery'],
  ],
};

export default { ...overview, views: [scribe, player] } satisfies System;
