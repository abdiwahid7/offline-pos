// ---
// TEST MODE INSTRUCTIONS
// To enable test mode (simulate receipt printing, no printer required):
//   - Set the environment variable TEST_MODE=true before starting Electron.
//     Example (Windows PowerShell): $env:TEST_MODE="true"; npm run desktop
//     Example (Linux/macOS): TEST_MODE=true npm run desktop
// To disable test mode (use real printer):
//   - Unset or remove the TEST_MODE variable, or set it to false.
//     Example (Windows PowerShell): Remove-Item Env:TEST_MODE; npm run desktop
//     Example (Linux/macOS): unset TEST_MODE; npm run desktop
// ---
// electron/escpos-printer.js

const escpos = require('escpos');
const EscposUSB = require('escpos-usb');
escpos.USB = EscposUSB;

function printReceipt(data, printerOptions = {}) {
  // Example: data = { storeName, invoiceNumber, date, time, items, total, paid, change, customerName }
  return new Promise((resolve, reject) => {
    try {
      // TEST MODE: If TEST_MODE env variable is set, simulate printing
      if (process.env.TEST_MODE === 'true') {
        console.log('[TEST MODE] Simulating receipt print:', data);
        return resolve(true);
      }
      // Find the first USB printer (customize for your setup)
      const device = new escpos.USB();
      const printer = new escpos.Printer(device, printerOptions);
      device.open(function(error){
        if (error) return reject(error);
        printer
          .align('ct')
          .style('b')
          .size(1, 1)
          .text(data.storeName || 'RECEIPT')
          .text('')
          .style('normal')
          .text(`Invoice: ${data.invoiceNumber}`)
          .text(`Date: ${data.date}`)
          .text(`Time: ${data.time}`)
          .text(data.customerName ? `Customer: ${data.customerName}` : '')
          .text('-----------------------------')
          .tableCustom([
            { text: 'Item', align: 'LEFT', width: 0.4 },
            { text: 'Qty', align: 'CENTER', width: 0.2 },
            { text: 'Total', align: 'RIGHT', width: 0.4 }
          ]);
      
        data.items.forEach(item => {
          printer.tableCustom([
            { text: item.name, align: 'LEFT', width: 0.4 },
            { text: String(item.quantity), align: 'CENTER', width: 0.2 },
            { text: item.total.toFixed(2), align: 'RIGHT', width: 0.4 }
          ]);
        });
        printer
          .text('-----------------------------')
          .text(`Total: ${data.total.toFixed(2)}`)
          .text(`Paid: ${data.paid.toFixed(2)}`)
          .text(`Change: ${data.change.toFixed(2)}`)
          .text('')
          .text('Thank you for your purchase!')
          .cut()
          .close(() => resolve(true));
      });
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = { printReceipt };
