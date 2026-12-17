# DJ Enterprises invoice recreation

This is an editable HTML, CSS, and vanilla JavaScript reconstruction of the supplied A4 tax invoice. It has no build step or backend.

## Run it

1. Open the invoice-generator folder in VS Code.
2. Confirm that assets/gem-logo.png is present.
3. Right-click index.html and choose **Open with Live Server**.

You can also open index.html directly in a current browser.

## Use it

- Select **Edit Invoice** to make every visible text cell editable, including headings, labels, blank detail cells, product-table rows and columns, totals, and footer text. The PDF rule grid stays fixed.
- While editing, use the keyboard **Up** and **Down** arrows to move to the editable field above or below. The product table keeps the same column when moving between rows.
- Select a product row while editing, then use **Remove Item** to remove that row.
- **Add Item** fills the next preserved blank product row; the fixed A4 form supports up to 11 rows.
- Quantity, tax-inclusive rate, CGST, and SGST percentages recalculate that item's taxable value, GST values, totals, summary, and amount in words. A later calculation replaces a manually typed calculated total.
- The initial source values and source rounding are deliberately left untouched until an amount input is edited.
- **Save Invoice** stores the current data in the browser's local storage. **Reset Invoice** removes that saved data and restores the reference values.
- **Print Invoice** uses the browser's A4 print layout. **Download PDF** opens the same native print dialog; choose **Save as PDF** there.

The controls are outside the paper and excluded from print/PDF output. For the closest print result, disable browser-added headers and footers in the print dialog.
