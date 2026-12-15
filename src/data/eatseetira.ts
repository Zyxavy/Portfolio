import type { System } from './systems';

export default {
  id: 'eatseetira', name: 'EatSeeTira', height: 566,
  summary: 'The cashier can finish a shift on the Android tablet without an internet connection. The owner syncs the sales to a Windows laptop over USB and sends menu and stock changes back.',
  zones: [['Android tablet at the counter', 8, 22, 1104, 153], ['USB or manual file transfer', 289, 202, 542, 146], ['Windows laptop in the back office', 8, 385, 1104, 159]],
  nodes: [
    ['React cart', 'Tablet checkout', 'phone', 140, 100,
      'The cashier selects items and add-ons. At checkout, React sends the cart, discount and payment to a Tauri command.'],
    ['Tauri and Rust', 'Prices and recipes', 'api', 420, 100,
      'Tauri checks that the cashier can complete a sale. Rust applies discounts and uses the recipe to calculate how much stock each item consumes.'],
    ['Tablet SQLite', 'Sales and stock', 'db', 700, 100,
      'One transaction saves the sale, payment and stock changes along with a copy for the next sync. If any write fails, SQLite rolls back the whole sale.'],
    ['Close shift', 'Cash and stock', 'check', 980, 100,
      'The cashier counts cash and cups at the end of the shift. The tablet compares those counts with its own records and saves the differences.'],
    ['Tablet export', 'Sales and shifts', 'file', 700, 280,
      'The tablet writes every record the laptop has yet to confirm into one file. If the owner skips a sync, the next file still includes those sales.'],
    ['Laptop import', 'Duplicate checks', 'screen', 980, 468,
      'The laptop checks record IDs to avoid counting a sale twice. It rejects the whole file if the tablet tries to change a record another device created.'],
    ['Laptop SQLite', 'Shift records', 'db', 700, 468,
      'The tablet can report extra cups if the owner logged a delivery on the laptop. During import, the laptop adjusts the shift count to include that delivery.'],
    ['Back office', 'Shift checks', 'screen', 420, 468,
      'The owner reviews cash and stock differences on the Checks screen. A warning appears when the tablet data is more than a day old.'],
    ['Laptop export', 'Sync confirmation', 'file', 420, 280,
      'The return file tells the tablet the highest sequence number the laptop imported. It also carries changes to prices, recipes, staff and stock.'],
    ['Next login', 'Apply changes', 'check', 140, 280,
      'The tablet waits until the next login to apply the file. That keeps prices and recipes consistent during checkout.'],
  ],
  routes: [
    ['Checkout', 'Rust calculates the final price and the ingredients each order uses. SQLite saves the payment and the stock changes together so a failed checkout cannot deduct stock.', [
      [0,'The cart sends the order and payment.',1,'M252 100H308'],
      [1,'Rust saves the sale in one transaction.',2,'M532 100H600'],
      [2,'The tablet reads the expected cash and stock totals.',3,'M800 100H868'],
    ]],
    ['Tablet to laptop', 'Closing a shift creates a file on the tablet. The owner selects "Sync tablet" on the laptop to copy it over USB. A flash drive or Nearby Share also works.', [
      [3,'The tablet exports sales and shift counts.',4,'M980 144V280H812','async'],
      [4,'Android Debug Bridge copies the file over USB.',5,'M700 324V366H980V424','async'],
      [5,'The laptop skips duplicate sales.',6,'M868 468H800'],
      [6,'Checks shows the corrected stock counts.',7,'M600 468H532'],
    ]],
    ['Laptop to tablet', 'The laptop confirms which records it received and sends back its own changes. The tablet applies the file at the next login so a price change cannot interrupt a sale.', [
      [7,'The laptop lists changes since the last confirmation.',8,'M420 424V324'],
      [8,'The laptop sends the return file to the tablet.',9,'M308 280H252','async'],
      [9,'The cashier starts with the updated menu.',0,'M140 236V144'],
    ]],
  ],
} satisfies System;
