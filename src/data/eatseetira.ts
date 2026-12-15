import type { System } from './systems';

const overview: System = {
  id: 'eatseetira', name: 'EatSeeTira', height: 608,
  summary: 'The Windows laptop can run the stand on its own. An optional Android tablet gives the cashier a second register. Each device updates its own stock as soon as it records a sale.',
  decisions: [
    ['Keep a database on each device', 'Both registers can sell offline. Laptop reports and backups exclude tablet sales until the next import.'],
    ['Save the outbox with each sale', 'The sale, payment, stock changes and pending sync rows commit together. If any write fails, the cashier must retry the whole checkout.'],
    ['Exchange files after each shift', 'A flash drive works when USB sync fails. The owner still needs to transfer both files so each device knows which records arrived.'],
  ],
  zones: [
    ['Optional Android tablet', 12, 24, 308, 360],
    ['Windows laptop', 800, 24, 308, 360],
    ['Backup and recovery', 400, 428, 708, 156],
  ],
  nodes: [
    ['Cashier', 'Checkout and shifts', 'phone', 165, 110,
      'The cashier can take payments and close a shift while the laptop is away. The tablet uses the prices and recipes it last received.'],
    ['Tablet SQLite', 'Local sales and stock', 'db', 165, 300,
      'The tablet saves each sale and its stock changes together. It keeps a list of records the laptop still needs.'],
    ['File exchange', 'USB or flash drive', 'file', 560, 300,
      'The owner imports tablet.json on the laptop first. The return file, laptop.json, confirms which records arrived and carries the latest menu changes.'],
    ['Laptop SQLite', 'Sales and inventory', 'db', 955, 300,
      'The laptop records its own sales immediately. Its reports and backups exclude new tablet sales until the owner imports them.'],
    ['Owner', 'Checkout and reports', 'screen', 955, 110,
      'The owner can sell drinks, set prices, change recipes and record deliveries on the laptop. The tablet can keep selling during those changes.'],
    ['Backup', 'Removable drive', 'file', 955, 510,
      'The owner saves an encrypted backup to a removable drive. It contains only the records on the laptop at that time.'],
    ['Recovery sync', 'Paired tablet', 'worker', 560, 510,
      'After a restore, the paired tablet can replay missing tablet activity. It cannot replace newer records that existed only on the laptop.'],
  ],
  routes: [
    ['Laptop checkout', 'The owner can take orders and check stock on the laptop without a tablet or an internet connection.', [
      [4,'The laptop saves the sale and deducts ingredients.',3,'M1005 154V247',undefined,['Sale',1038,208]],
      [3,'The owner reads totals from the local database.',4,'M905 247V154',undefined,['Reports',862,208],'parallel'],
    ]],
    ['Two registers', 'The tablet keeps selling offline. At shift close the owner imports the sales, then sends prices and recipes back to the tablet.', [
      [0,'The tablet records the sale locally.',1,'M165 154V245',undefined,['Sale',198,205]],
      [1,'The tablet exports sales, payments and counts.',2,'M265 280H448',undefined,['tablet.json',381,266]],
      [2,'The laptop imports the tablet records.',3,'M672 280H855',undefined,['Shift records',736,266]],
      [3,'The laptop exports menu changes and a receipt for the import.',2,'M855 322H672',undefined,['laptop.json',739,347]],
      [2,'The tablet receives the new prices and recipes.',1,'M448 322H265',undefined,['Menu',384,347]],
    ]],
    ['Save a backup', 'Sync before backing up if the copy needs to include the latest tablet sales.', [
      [3,'The owner writes an encrypted copy to a removable drive.',5,'M955 355V466',undefined,['Encrypted copy',1027,409]],
    ]],
    ['Older backup', 'The owner restores an older laptop backup. The paired tablet can resend missing sales, but newer laptop-only records may be lost.', [
      [5,'The owner starts recovery after restoring the backup.',6,'M843 510H672',undefined,['After restore',758,496]],
      [1,'The tablet supplies its missing records.',6,'M165 355V510H448','optional',['Tablet activity',280,495]],
      [6,'The laptop imports the recovered tablet records.',3,'M628 466V403H892V351','optional',['Replay',733,393]],
    ], 'recovery'],
  ],
};

const checkout: System = {
  id: 'eatseetira-checkout', name: 'Checkout', height: 648,
  summary: 'Both registers use the same checkout code. React sends the price the cashier saw. Rust checks the active shift and recalculates the order before SQLite saves anything.',
  zones: [
    ['Register', 8, 20, 1104, 608],
    ['Local sale transaction', 358, 216, 736, 388],
  ],
  nodes: [
    ['React checkout', 'TypeScript cart', 'screen', 160, 110,
      'The cashier chooses drinks and extras. The cart sends the displayed quote with the order and payment so Rust can detect a price change.'],
    ['Tauri command', 'Signed-in cashier', 'api', 560, 110,
      'The typed command identifies the signed-in user and passes the checkout request to the local Rust backend.'],
    ['Sale repository', 'Rust', 'worker', 960, 110,
      'The repository starts a transaction on this device, checks the shift and loads the current catalog before it completes the sale.'],
    ['Local SQLite', 'Shift and catalog', 'db', 960, 322,
      'The register reads the shift, prices and recipes from its own database. A tablet sale never waits for the laptop to respond.'],
    ['Price matches?', 'Rust quote', 'decision', 560, 322,
      'Rust works out the total and how much of each ingredient the drinks use. It compares the total with the displayed quote and checks the payment.'],
    ['Revised quote', 'Cashier review', 'outcome', 160, 322,
      'The repository rolls back the transaction. The cashier sees the new total before the register saves a payment or deducts any ingredients.'],
    ['Commit sale', 'One SQLite transaction', 'worker', 560, 540,
      'SQLite saves the sale, payment, stock movements and outbox entries together. If one write fails, none of those changes take effect.'],
    ['Outbox', 'Local SQLite table', 'table', 960, 540,
      'The outbox is part of the local database. It tracks which rows the other device needs so a completed sale cannot miss the next export.'],
    ['Confirmation', 'Saved sale', 'outcome', 160, 540,
      'The cashier sees confirmation only after SQLite commits the transaction. Transferring the sale to another device can wait.'],
  ],
  routes: [
    ['Check the order', 'The register checks who is selling and which shift is open. Rust uses the local catalog to calculate the total and the ingredients each drink uses.', [
      [0,'React sends the order, displayed quote and payment.',1,'M272 110H448',undefined,['Order and quote',360,95]],
      [1,'Tauri passes the request and cashier identity to Rust.',2,'M672 110H848',undefined,['Sale request',760,95]],
      [2,'The repository begins a transaction and checks the shift.',3,'M960 154V267',undefined,['Read catalog',1018,195]],
      [3,'Rust uses the current prices and recipes.',4,'M860 322H686',undefined,['Prices and recipes',766,308]],
    ]],
    ['Save the sale', 'A valid payment and matching quote let the register save the sale. The same transaction also records which rows to send to the other device.', [
      [4,'Rust accepts the quote and payment.',6,'M560 392V496',undefined,['Yes · valid payment',648,448]],
      [6,'SQLite saves the sync entries with the sale.',7,'M672 540H848',undefined,['Pending rows',766,526]],
      [6,'The register confirms the sale after the commit.',8,'M448 540H272',undefined,['Saved',315,526]],
    ]],
    ['Price changed', 'A drink changes price while it sits in the cart. Rust returns the new total for review. The register leaves the payment and stock untouched.', [
      [4,'The displayed price differs from the current price. Rust rolls back the transaction.',5,'M434 322H272','optional',['No',392,309]],
      [5,'The cashier reviews the revised total in the cart.',0,'M160 278V154',undefined,['New price',211,223]],
    ], 'recovery'],
  ],
};

const sync: System = {
  id: 'eatseetira-sync', name: 'File sync', height: 640,
  summary: 'At shift close the owner moves two files over USB. The laptop imports tablet.json before it creates laptop.json. If the cable fails, a flash drive can carry the same files.',
  zones: [
    ['Android tablet', 10, 22, 306, 596],
    ['Windows laptop', 804, 22, 306, 596],
    ['USB or drive', 402, 216, 316, 402],
  ],
  nodes: [
    ['Close shift', 'Cash and stock counts', 'phone', 160, 112,
      'The cashier counts cash and cups. The tablet compares the counts with its records and saves any differences before it tries to export.'],
    ['Tablet SQLite', 'Closed shift and sales', 'db', 160, 310,
      'The closed shift stays in the database even if the export fails. The outbox identifies the records that still need to travel.'],
    ['Retry export', 'Same closed shift', 'worker', 560, 112,
      'The owner can export the saved records again. The cashier does not need to reopen the shift or repeat the counts.'],
    ['tablet.json', 'Sales and payments', 'file', 560, 310,
      'This file carries sales, payments and shift counts that the laptop has yet to confirm. A later export can include records from an earlier shift.'],
    ['New entry?', 'Sequence ID', 'decision', 960, 310,
      'Each device remembers the highest sequence number it has imported from the other device. It applies only entries above that number.'],
    ['Skip duplicates', 'No second sale', 'outcome', 960, 112,
      'If the same file arrives twice, the laptop skips the entries it already imported. Cash and stock totals stay the same.'],
    ['Laptop SQLite', 'Combined records', 'db', 960, 530,
      'The owner can now review tablet sales alongside laptop sales. The laptop also holds the latest prices, recipes and settings.'],
    ['laptop.json', 'Updates and receipt', 'file', 560, 530,
      'The return file tells the tablet which entries reached the laptop. It also carries changes the owner made on the laptop.'],
    ['Tablet login', 'Apply updates', 'phone', 160, 530,
      'The tablet applies the return file at the next login. The cashier starts with the updated menu and recipes.'],
  ],
  routes: [
    ['Import the shift', 'The tablet saves the counts before it writes the file. The laptop adds new sales to its reports after it checks the incoming records.', [
      [0,'The tablet saves the closed shift.',1,'M160 156V255',undefined,['Counts',203,208]],
      [1,'The tablet exports records that still need confirmation.',3,'M260 310H448',undefined,['Export',359,295]],
      [3,'The owner transfers the file to the laptop.',4,'M672 310H834',undefined,['Import',761,295]],
      [4,'The laptop applies new entries and records the last sequence number.',6,'M960 380V475',undefined,['Yes · apply',1016,431]],
    ]],
    ['Send updates', 'The laptop confirms the records it imported and sends its own changes back. The tablet can then leave confirmed records out of the next export.', [
      [6,'The laptop writes its receipt and menu changes.',7,'M860 530H672',undefined,['Export',764,515]],
      [7,'The tablet reads the return file at login.',8,'M448 530H272',undefined,['Import',360,515]],
      [8,'The tablet saves the updates and the import receipt.',1,'M160 486V365',undefined,['Menu and receipt',228,427]],
    ]],
    ['Failed export', 'The shift closes but the tablet cannot write the file. The owner can export the saved shift again without asking the cashier to recount cash or stock.', [
      [1,'The owner retries the export using the saved shift.',2,'M260 295H294V112H448','optional',['Retry',376,97]],
      [2,'The tablet writes a replacement file.',3,'M560 156V266',undefined,['New file',605,192]],
    ], 'recovery'],
    ['Duplicate file', 'The laptop has already imported every entry in the file. It skips them all, so the second import cannot count a payment or deduct stock twice.', [
      [3,'The owner imports the same file again.',4,'M672 310H834',undefined,['Import',761,295]],
      [4,'The laptop skips entries at or below the last sequence number it saved.',5,'M960 240V156','optional',['No · skip',1005,204]],
    ], 'recovery'],
  ],
};

export default { ...overview, views: [checkout, sync] } satisfies System;
