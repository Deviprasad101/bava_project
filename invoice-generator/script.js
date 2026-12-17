(function () {
  "use strict";

  const PAGE_HEIGHT = 841.92;
  const STORAGE_KEY = "dj-enterprises-tax-invoice-v1";
  const page = document.getElementById("invoicePage");
  const productRows = document.getElementById("productRows");
  const saveStatus = document.getElementById("saveStatus");
  const roundOffElement = document.getElementById("roundOff");

  let editing = false;
  let selectedRow = null;
  let sourcePristine = true;
  let activeEditCell = null;

  const initialProducts = [
    {
      serial: "1",
      description: "CAT-6 CABLE",
      unit: "MTR",
      hsn: "8544",
      qty: "100",
      rate: "120.62",
      taxable: "10,222.03",
      cgst: "9",
      cgstValue: "919.98",
      sgst: "9",
      sgstValue: "919.98",
      total: "12,062.00"
    },
    {
      serial: "2",
      description: "BNC CONNECTER",
      unit: "NOS",
      hsn: "8544",
      qty: "15",
      rate: "236.00",
      taxable: "3,000.00",
      cgst: "9",
      cgstValue: "270.00",
      sgst: "9",
      sgstValue: "270",
      total: "3,540.00"
    },
    {
      serial: "3",
      description: "SMPS POWER SUPPLEY",
      unit: "NOS",
      hsn: "8504",
      qty: "1",
      rate: "5428.00",
      taxable: "4,600.00",
      cgst: "9",
      cgstValue: "414.00",
      sgst: "9",
      sgstValue: "414",
      total: "5428.00"
    },
    {
      serial: "4",
      description: "POWER CARD",
      unit: "NOS",
      hsn: "8504",
      qty: "2",
      rate: "735.00",
      taxable: "1,245.76",
      cgst: "9",
      cgstValue: "112.12",
      sgst: "9",
      sgstValue: "112.119",
      total: "1470.00"
    }
  ];

  const productColumns = [
    { key: "serial", x: 17.88, width: 27.60, className: "serial" },
    { key: "description", x: 45.48, width: 119.18, className: "description" },
    { key: "unit", x: 164.66, width: 37.464, className: "unit" },
    { key: "hsn", x: 202.13, width: 37.44, className: "number" },
    { key: "qty", x: 239.57, width: 22.56, className: "number" },
    { key: "rate", x: 262.13, width: 37.44, className: "number rate" },
    { key: "taxable", x: 299.57, width: 37.464, className: "number taxable" },
    { key: "cgst", x: 337.03, width: 37.08, className: "number" },
    { key: "cgstValue", x: 374.11, width: 50.28, className: "number" },
    { key: "sgst", x: 424.39, width: 37.11, className: "number" },
    { key: "sgstValue", x: 461.50, width: 38.52, className: "number" },
    { key: "total", x: 500.38, width: 63.14, className: "number total" }
  ];

  const firstFourBaselines = [
    {
      serial: 388.85, description: 389.21, unit: 386.33, hsn: 388.85,
      qty: 388.85, rate: 389.33, taxable: 389.33, cgst: 388.85,
      cgstValue: 388.85, sgst: 388.85, sgstValue: 388.85, total: 389.21
    },
    {
      serial: 374.57, description: 374.57, unit: 374.57, hsn: 374.57,
      qty: 374.57, rate: 375.17, taxable: 375.17, cgst: 374.57,
      cgstValue: 374.57, sgst: 374.57, sgstValue: 374.57, total: 374.93
    },
    {
      serial: 362.81, description: 363.17, unit: 362.81, hsn: 362.81,
      qty: 362.81, rate: 363.41, taxable: 363.41, cgst: 362.81,
      cgstValue: 362.81, sgst: 362.81, sgstValue: 362.81, total: 363.17
    },
    {
      serial: 351.05, description: 351.05, unit: 351.05, hsn: 351.05,
      qty: 351.05, rate: 351.65, taxable: 351.65, cgst: 351.05,
      cgstValue: 351.05, sgst: 351.05, sgstValue: 351.05, total: 351.05
    }
  ];

  const blankRowLowerEdges = [336.17, 324.41, 312.65, 300.89, 289.13, 277.37, 265.61];
  const derivedColumns = new Set(["taxable", "cgstValue", "sgstValue", "total"]);
  const calculationInputs = new Set(["qty", "rate", "cgst", "sgst"]);

  let products = initialProducts.map(cloneProduct);
  padProducts();

  function cloneProduct(product) {
    return {
      serial: product.serial || "",
      description: product.description || "",
      unit: product.unit || "",
      hsn: product.hsn || "",
      qty: product.qty || "",
      rate: product.rate || "",
      taxable: product.taxable || "",
      cgst: product.cgst || "",
      cgstValue: product.cgstValue || "",
      sgst: product.sgst || "",
      sgstValue: product.sgstValue || "",
      total: product.total || ""
    };
  }

  function emptyProduct() {
    return cloneProduct({});
  }

  function padProducts() {
    products = products.slice(0, 11);
    while (products.length < 11) {
      products.push(emptyProduct());
    }
  }

  function setStatus(message) {
    saveStatus.textContent = message;
  }

  function hydratePdfCoordinates() {
    document.querySelectorAll("[data-pdf-rect]").forEach(function (element) {
      const values = element.dataset.pdfRect.trim().split(/\s+/).map(Number);
      const x = values[0];
      const y = values[1];
      const width = values[2];
      const height = values[3];
      element.style.left = x + "pt";
      element.style.top = (PAGE_HEIGHT - y - height) + "pt";
      element.style.width = width + "pt";
      element.style.height = height + "pt";
    });

    document.querySelectorAll("[data-pdf-x][data-pdf-y]").forEach(function (element) {
      element.style.left = Number(element.dataset.pdfX) + "pt";
      element.style.top = (PAGE_HEIGHT - Number(element.dataset.pdfY)) + "pt";
    });
  }

  function setEditing(nextEditing) {
    editing = nextEditing;
    page.classList.toggle("editing", editing);
    // A complete PDF text cell is the editing host. This makes compound cells
    // (for example "State: TAMIL NADU") editable wherever the user clicks,
    // rather than requiring a click on one small nested value span.
    document.querySelectorAll(".pdf-text, .product-field").forEach(function (element) {
      element.contentEditable = editing ? "true" : "false";
      element.tabIndex = editing ? 0 : -1;
      element.spellcheck = false;
    });
    // Nested spans inherit their parent cell's editing state. Removing their
    // own setting avoids browser-dependent nested contenteditable behavior.
    document.querySelectorAll(".page-field:not(.pdf-text), .manual-field:not(.pdf-text)").forEach(function (element) {
      element.removeAttribute("contenteditable");
      element.tabIndex = -1;
      element.spellcheck = false;
    });
    document.getElementById("editButton").textContent = editing ? "Finish Editing" : "Edit Invoice";
    if (!editing) {
      activeEditCell = null;
    }
    setStatus(editing ? "Editing enabled - every text cell can be changed" : "Viewing invoice");
  }

  function getProductBaseline(rowIndex, key) {
    if (rowIndex < firstFourBaselines.length) {
      return firstFourBaselines[rowIndex][key];
    }
    const lowerEdge = blankRowLowerEdges[rowIndex - 4] || blankRowLowerEdges[blankRowLowerEdges.length - 1];
    return lowerEdge + 3.12;
  }

  function createProductField(rowIndex, column, row) {
    const field = document.createElement("span");
    field.className = "product-field " + column.className;
    field.dataset.row = String(rowIndex);
    field.dataset.column = column.key;
    field.style.left = column.x + "pt";
    field.style.top = (PAGE_HEIGHT - getProductBaseline(rowIndex, column.key)) + "pt";
    field.style.width = column.width + "pt";
    field.textContent = row[column.key];
    field.contentEditable = editing ? "true" : "false";
    field.tabIndex = editing ? 0 : -1;
    field.spellcheck = false;
    if (selectedRow === rowIndex) {
      field.classList.add("selected");
    }
    return field;
  }

  function renderProducts() {
    productRows.textContent = "";
    products.forEach(function (row, rowIndex) {
      productColumns.forEach(function (column) {
        productRows.appendChild(createProductField(rowIndex, column, row));
      });
    });
  }

  function refreshCalculatedFields(rowIndex) {
    productColumns.forEach(function (column) {
      if (!derivedColumns.has(column.key)) {
        return;
      }
      const selector = '.product-field[data-row="' + rowIndex + '"][data-column="' + column.key + '"]';
      const field = productRows.querySelector(selector);
      if (field) {
        field.textContent = products[rowIndex][column.key];
      }
    });
  }

  function parseAmount(value) {
    const numeric = Number(String(value || "").replace(/,/g, "").trim());
    return Number.isFinite(numeric) ? numeric : 0;
  }

  function formatMoney(value) {
    const safeValue = Number.isFinite(value) ? value : 0;
    return new Intl.NumberFormat("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(safeValue);
  }

  function formatSummaryNumber(value) {
    const safeValue = Number.isFinite(value) ? value : 0;
    if (Math.abs(safeValue - Math.round(safeValue)) < 0.00001) {
      return String(Math.round(safeValue));
    }
    return safeValue.toFixed(2);
  }

  function isOccupied(row) {
    return Object.keys(row).some(function (key) {
      return key !== "serial" && String(row[key] || "").trim() !== "";
    });
  }

  function recalculateRow(rowIndex) {
    const row = products[rowIndex];
    const quantity = parseAmount(row.qty);
    const rate = parseAmount(row.rate);
    const cgst = parseAmount(row.cgst);
    const sgst = parseAmount(row.sgst);
    const gross = quantity * rate;
    const taxFactor = 1 + ((cgst + sgst) / 100);
    const taxable = taxFactor ? gross / taxFactor : gross;

    row.taxable = formatMoney(taxable);
    row.cgstValue = formatMoney(taxable * (cgst / 100));
    row.sgstValue = formatMoney(taxable * (sgst / 100));
    row.total = formatMoney(gross);
  }

  function summaryValues() {
    return products.filter(isOccupied).reduce(function (totals, row) {
      totals.cgst += parseAmount(row.cgstValue);
      totals.sgst += parseAmount(row.sgstValue);
      totals.total += parseAmount(row.total);
      return totals;
    }, { cgst: 0, sgst: 0, total: 0 });
  }

  function underOneThousand(value) {
    const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
    const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
    let number = Math.floor(value);
    const words = [];
    if (number >= 100) {
      words.push(ones[Math.floor(number / 100)] + " Hundred");
      number %= 100;
    }
    if (number >= 20) {
      words.push(tens[Math.floor(number / 10)] + (number % 10 ? " " + ones[number % 10] : ""));
    } else if (number > 0) {
      words.push(ones[number]);
    }
    return words.join(" ");
  }

  function amountInIndianWords(value) {
    let number = Math.round(Math.max(0, value));
    if (number === 0) {
      return "Rupees Zero Only";
    }
    const chunks = [
      { divisor: 10000000, label: "Crore" },
      { divisor: 100000, label: "Lakh" },
      { divisor: 1000, label: "Thousand" }
    ];
    const words = [];
    chunks.forEach(function (chunk) {
      if (number >= chunk.divisor) {
        words.push(underOneThousand(Math.floor(number / chunk.divisor)) + " " + chunk.label);
        number %= chunk.divisor;
      }
    });
    if (number > 0) {
      words.push(underOneThousand(number));
    }
    return "Rupees " + words.join(" ") + " Only";
  }

  function renderSummary() {
    if (sourcePristine) {
      return;
    }
    const values = summaryValues();
    const roundOff = parseAmount(roundOffElement.textContent);
    const invoiceTotal = values.total + roundOff;
    document.getElementById("cgstTotal").textContent = formatMoney(values.cgst);
    document.getElementById("sgstTotal").textContent = formatMoney(values.sgst);
    document.getElementById("taxableTotal").textContent = formatSummaryNumber(values.total);
    document.getElementById("invoiceTotal").textContent = formatMoney(invoiceTotal);
    document.getElementById("amountWords").textContent = amountInIndianWords(invoiceTotal);
  }

  function setSelectedRow(rowIndex) {
    selectedRow = rowIndex;
    productRows.querySelectorAll(".product-field.selected").forEach(function (field) {
      field.classList.remove("selected");
    });
    productRows.querySelectorAll('.product-field[data-row="' + rowIndex + '"]').forEach(function (field) {
      field.classList.add("selected");
    });
  }

  function normalizeSerials() {
    let serial = 1;
    products.forEach(function (row) {
      if (isOccupied(row)) {
        row.serial = String(serial++);
      } else {
        row.serial = "";
      }
    });
  }

  function addItem() {
    if (!editing) {
      setEditing(true);
    }
    let index = products.findIndex(function (row) {
      return !isOccupied(row);
    });
    if (index === -1) {
      setStatus("The fixed A4 table has room for 11 item rows");
      return;
    }
    products[index] = {
      serial: "",
      description: "New item",
      unit: "NOS",
      hsn: "",
      qty: "1",
      rate: "0.00",
      taxable: "",
      cgst: "9",
      cgstValue: "",
      sgst: "9",
      sgstValue: "",
      total: ""
    };
    sourcePristine = false;
    recalculateRow(index);
    normalizeSerials();
    selectedRow = index;
    renderProducts();
    renderSummary();
    setStatus("New item added in row " + (index + 1));
  }

  function removeItem() {
    const occupiedIndices = products.map(function (row, index) {
      return isOccupied(row) ? index : -1;
    }).filter(function (index) {
      return index !== -1;
    });
    if (!occupiedIndices.length) {
      setStatus("There is no item to remove");
      return;
    }
    const index = selectedRow !== null && isOccupied(products[selectedRow])
      ? selectedRow
      : occupiedIndices[occupiedIndices.length - 1];
    products.splice(index, 1);
    products.push(emptyProduct());
    padProducts();
    sourcePristine = false;
    normalizeSerials();
    selectedRow = null;
    renderProducts();
    renderSummary();
    setStatus("Item removed");
  }

  function collectStaticFields() {
    const values = {};
    document.querySelectorAll(".page-field[data-key]").forEach(function (field) {
      values[field.dataset.key] = field.textContent;
    });
    return values;
  }

  // The original PDF includes both data values and fixed text within its
  // cells. Tag every fixed text fragment so Edit Invoice can unlock labels,
  // headings, totals, and footer text as well as the pre-existing data fields.
  function prepareManualFields() {
    let index = 0;
    document.querySelectorAll(".pdf-text").forEach(function (cell) {
      if (!cell.querySelector(".page-field")) {
        cell.classList.add("manual-field");
        cell.dataset.manualKey = "manual-" + index++;
      }
    });
    document.querySelectorAll(".pdf-text span:not(.page-field)").forEach(function (label) {
      if (!label.textContent.trim()) {
        return;
      }
      label.classList.add("manual-field");
      label.dataset.manualKey = "manual-" + index++;
    });
  }

  function collectManualFields() {
    const values = {};
    document.querySelectorAll(".manual-field[data-manual-key]").forEach(function (field) {
      values[field.dataset.manualKey] = field.textContent;
    });
    return values;
  }

  function prepareTextCellKeys() {
    document.querySelectorAll(".pdf-text").forEach(function (cell, index) {
      cell.dataset.textCellKey = "text-cell-" + index;
    });
  }

  function collectTextCells() {
    const values = {};
    document.querySelectorAll(".pdf-text[data-text-cell-key]").forEach(function (cell) {
      values[cell.dataset.textCellKey] = cell.innerHTML;
    });
    return values;
  }

  function applyTextCells(values) {
    if (!values || typeof values !== "object") {
      return;
    }
    document.querySelectorAll(".pdf-text[data-text-cell-key]").forEach(function (cell) {
      if (Object.prototype.hasOwnProperty.call(values, cell.dataset.textCellKey)) {
        cell.innerHTML = values[cell.dataset.textCellKey];
      }
    });
  }

  function applyManualFields(values) {
    if (!values || typeof values !== "object") {
      return;
    }
    document.querySelectorAll(".manual-field[data-manual-key]").forEach(function (field) {
      if (Object.prototype.hasOwnProperty.call(values, field.dataset.manualKey)) {
        field.textContent = values[field.dataset.manualKey];
      }
    });
  }

  function applyStaticFields(values) {
    if (!values || typeof values !== "object") {
      return;
    }
    document.querySelectorAll(".page-field[data-key]").forEach(function (field) {
      if (Object.prototype.hasOwnProperty.call(values, field.dataset.key)) {
        field.textContent = values[field.dataset.key];
      }
    });
  }

  function saveInvoice() {
    const invoiceData = {
      fields: collectStaticFields(),
      manualFields: collectManualFields(),
      textCells: collectTextCells(),
      products: products.map(cloneProduct),
      sourcePristine: sourcePristine
    };
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(invoiceData));
      setStatus("Invoice saved locally");
    } catch (error) {
      setStatus("Local saving is unavailable in this browser");
    }
  }

  function restoreInvoice() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return;
      }
      const saved = JSON.parse(raw);
      applyTextCells(saved.textCells);
      applyManualFields(saved.manualFields);
      applyStaticFields(saved.fields);
      if (Array.isArray(saved.products)) {
        products = saved.products.map(cloneProduct);
        padProducts();
      }
      sourcePristine = saved.sourcePristine === true;
      setStatus("Saved invoice restored");
    } catch (error) {
      setStatus("Reference layout loaded");
    }
  }

  function resetInvoice() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (error) {
      // Reloading still restores the untouched HTML source.
    }
    window.location.reload();
  }

  function printInvoice(isPdfRequest) {
    setStatus(isPdfRequest
      ? "Choose Save as PDF in the browser print dialog"
      : "Opening print dialog");
    window.print();
  }

  function syncFields(field) {
    const syncName = field.dataset.sync;
    if (!syncName) {
      return;
    }
    document.querySelectorAll('.page-field[data-sync="' + syncName + '"]').forEach(function (peer) {
      if (peer !== field) {
        peer.textContent = field.textContent;
      }
    });
  }

  function editableCells() {
    return Array.from(document.querySelectorAll(".pdf-text, .product-field")).filter(function (cell) {
      return cell.isContentEditable && cell.getClientRects().length > 0;
    });
  }

  function placeCaretAtEnd(cell) {
    cell.focus({ preventScroll: true });
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(cell);
    range.collapse(false);
    selection.removeAllRanges();
    selection.addRange(range);
    cell.scrollIntoView({ block: "nearest", inline: "nearest" });
    activeEditCell = cell;
    if (cell.classList.contains("product-field")) {
      setSelectedRow(Number(cell.dataset.row));
    }
  }

  function nearestCellInDirection(currentCell, direction) {
    const directionStep = direction === "up" ? -1 : 1;

    // In the product grid, preserve the exact current column and move one row.
    if (currentCell.classList.contains("product-field")) {
      const currentRow = Number(currentCell.dataset.row);
      const targetRow = currentRow + directionStep;
      if (targetRow >= 0 && targetRow < products.length) {
        const sameColumn = productRows.querySelector(
          '.product-field[data-row="' + targetRow + '"][data-column="' + currentCell.dataset.column + '"]'
        );
        if (sameColumn) {
          return sameColumn;
        }
      }
    }

    const currentRect = currentCell.getBoundingClientRect();
    const currentCenterY = currentRect.top + (currentRect.height / 2);
    const currentCenterX = currentRect.left + (currentRect.width / 2);
    const candidates = editableCells().filter(function (cell) {
      if (cell === currentCell) {
        return false;
      }
      const rect = cell.getBoundingClientRect();
      const centerY = rect.top + (rect.height / 2);
      return direction === "up" ? centerY < currentCenterY - 1 : centerY > currentCenterY + 1;
    }).map(function (cell) {
      const rect = cell.getBoundingClientRect();
      const centerY = rect.top + (rect.height / 2);
      const centerX = rect.left + (rect.width / 2);
      const overlapsColumn = rect.left < currentRect.right && rect.right > currentRect.left;
      return {
        cell: cell,
        columnPenalty: overlapsColumn ? 0 : 1,
        verticalDistance: Math.abs(centerY - currentCenterY),
        horizontalDistance: Math.abs(centerX - currentCenterX)
      };
    });

    candidates.sort(function (left, right) {
      return left.columnPenalty - right.columnPenalty
        || left.verticalDistance - right.verticalDistance
        || left.horizontalDistance - right.horizontalDistance;
    });
    return candidates.length ? candidates[0].cell : null;
  }

  function moveEditFocus(direction, startCell) {
    if (!editing) {
      return;
    }
    const cells = editableCells();
    if (!cells.length) {
      return;
    }
    const currentCell = startCell || activeEditCell || (direction === "up" ? cells[cells.length - 1] : cells[0]);
    const destination = nearestCellInDirection(currentCell, direction);
    if (destination) {
      placeCaretAtEnd(destination);
      setStatus("Moved to the " + (direction === "up" ? "previous" : "next") + " editable field");
    } else {
      setStatus("No editable field " + (direction === "up" ? "above" : "below"));
    }
  }

  document.addEventListener("focusin", function (event) {
    const cell = event.target.closest && event.target.closest(".pdf-text, .product-field");
    if (editing && cell && cell.isContentEditable) {
      activeEditCell = cell;
    }
  });

  document.addEventListener("keydown", function (event) {
    const editable = event.target.closest && event.target.closest(".pdf-text, .product-field");
    if (!editing || !editable || !editable.isContentEditable) {
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      editable.blur();
      return;
    }
    if ((event.key === "ArrowUp" || event.key === "ArrowDown")
      && !event.ctrlKey && !event.altKey && !event.metaKey && !event.shiftKey) {
      event.preventDefault();
      moveEditFocus(event.key === "ArrowUp" ? "up" : "down", editable);
    }
  });

  document.addEventListener("input", function (event) {
    const pageField = event.target.closest && event.target.closest(".page-field");
    if (pageField) {
      syncFields(pageField);
      if (pageField === roundOffElement) {
        sourcePristine = false;
        renderSummary();
      }
    }
  });

  productRows.addEventListener("click", function (event) {
    const field = event.target.closest(".product-field");
    if (field && editing) {
      setSelectedRow(Number(field.dataset.row));
    }
  });

  productRows.addEventListener("input", function (event) {
    const field = event.target.closest(".product-field");
    if (!field) {
      return;
    }
    const rowIndex = Number(field.dataset.row);
    const column = field.dataset.column;
    products[rowIndex][column] = field.textContent.replace(/\n/g, "").trim();
    if (calculationInputs.has(column)) {
      sourcePristine = false;
      recalculateRow(rowIndex);
      refreshCalculatedFields(rowIndex);
      renderSummary();
    }
  });

  productRows.addEventListener("blur", function (event) {
    const field = event.target.closest(".product-field");
    if (!field) {
      return;
    }
    const rowIndex = Number(field.dataset.row);
    products[rowIndex][field.dataset.column] = field.textContent.replace(/\n/g, "").trim();
  }, true);

  document.getElementById("editButton").addEventListener("click", function () {
    setEditing(!editing);
  });
  document.getElementById("addItemButton").addEventListener("click", addItem);
  document.getElementById("removeItemButton").addEventListener("click", removeItem);
  document.getElementById("saveButton").addEventListener("click", saveInvoice);
  document.getElementById("resetButton").addEventListener("click", resetInvoice);
  document.getElementById("printButton").addEventListener("click", function () {
    printInvoice(false);
  });
  document.getElementById("pdfButton").addEventListener("click", function () {
    printInvoice(true);
  });

  hydratePdfCoordinates();
  prepareTextCellKeys();
  prepareManualFields();
  restoreInvoice();
  renderProducts();
  renderSummary();
  setEditing(false);
}());
