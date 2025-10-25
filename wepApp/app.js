// Example data from user requirements
const exampleCodes = `ECRTB0005
ECRTB0004
ECRTB0001
ECRSE0036
ECRME0067
ECRME0045
ECRME0044
ECRME0016
ECRME0005
ECRME0002
ECREL0035
ECRBT0008
ECRBT0001
ECRBT0002
ECRBT0003
ECRBT0004
ECRBT0006
ECRBT0007`;

const exampleQuantities = `16500
12000
12000
12000
80000
10000
500
10000
500
7000
700000
1300000
2400000
1600000
2600000
1400000
1800000
90000`;

// Store generated code data
let generatedData = [];
let currentCodeType = 'barcode'; // 'barcode' or 'qrcode'
let currentMode = 'batch'; // 'batch' or 'custom'

// In-memory database (replaces localStorage)
const inMemoryDB = {
    codes: [],
    stats: {
        total: 0,
        barcodes: 0,
        qrcodes: 0,
        batch_generated: 0,
        custom_generated: 0
    }
};

// In-memory caches
let usedVendorCodes = new Set();
let usedOuterBoxes = new Set();

// DOM Elements
const codesInput = document.getElementById('codesInput');
const quantitiesInput = document.getElementById('quantitiesInput');
const codesCount = document.getElementById('codesCount');
const quantitiesCount = document.getElementById('quantitiesCount');
const generateBtn = document.getElementById('generateBtn');
const clearBtn = document.getElementById('clearBtn');
const errorMessage = document.getElementById('errorMessage');
const resultsSection = document.getElementById('resultsSection');
const resultsTableBody = document.getElementById('resultsTableBody');
const resultsCount = document.getElementById('resultsCount');
const exportCsvBtn = document.getElementById('exportCsvBtn');
const downloadAllBtn = document.getElementById('downloadAllBtn');
const printBtn = document.getElementById('printBtn');
const btnText = document.getElementById('btnText');
const btnLoader = document.getElementById('btnLoader');
const settingsToggle = document.getElementById('settingsToggle');
const settingsContent = document.getElementById('settingsContent');
const mfgDateRange = document.getElementById('mfgDateRange');
const expiryOffsetMin = document.getElementById('expiryOffsetMin');
const expiryOffsetMax = document.getElementById('expiryOffsetMax');
const vendorPrefix = document.getElementById('vendorPrefix');
const uniquenessBadge = document.getElementById('uniquenessBadge');
const uniqueCount = document.getElementById('uniqueCount');
const totalCount = document.getElementById('totalCount');
const barcodeCount = document.getElementById('barcodeCount');
const qrcodeCount = document.getElementById('qrcodeCount');
const historySection = document.getElementById('historySection');
const historyToggle = document.getElementById('historyToggle');
const historyContent = document.getElementById('historyContent');
const historyTotal = document.getElementById('historyTotal');
const historyBarcodes = document.getElementById('historyBarcodes');
const historyQRCodes = document.getElementById('historyQRCodes');
const historyBatchGen = document.getElementById('historyBatchGen');
const historyCustomGen = document.getElementById('historyCustomGen');
const exportHistoryBtn = document.getElementById('exportHistoryBtn');
const clearHistoryBtn = document.getElementById('clearHistoryBtn');
const codeTypeRadios = document.querySelectorAll('input[name="codeType"]');
const modeTabs = document.querySelectorAll('.mode-tab');
const batchMode = document.getElementById('batchMode');
const customMode = document.getElementById('customMode');
const customInput = document.getElementById('customInput');
const customCount = document.getElementById('customCount');
const customGenerateBtn = document.getElementById('customGenerateBtn');
const customBtnText = document.getElementById('customBtnText');
const customBtnLoader = document.getElementById('customBtnLoader');
const batchGenCount = document.getElementById('batchGenCount');
const customGenCount = document.getElementById('customGenCount');

// Initialize with example data
window.addEventListener('DOMContentLoaded', () => {
    codesInput.value = exampleCodes;
    quantitiesInput.value = exampleQuantities;
    updateLineCounts();
    loadDatabase();
    updateHistoryDisplay();
    updateTheme();
    updateModeUI();
});

// Mode tab switching
modeTabs.forEach(tab => {
    tab.addEventListener('click', () => {
        const mode = tab.dataset.mode;
        switchMode(mode);
    });
});

function switchMode(mode) {
    currentMode = mode;
    
    // Update tab active states
    modeTabs.forEach(tab => {
        tab.classList.toggle('active', tab.dataset.mode === mode);
    });
    
    // Update UI visibility
    updateModeUI();
    updateTheme();
    hideError();
}

function updateModeUI() {
    if (currentMode === 'batch') {
        batchMode.style.display = 'grid';
        customMode.style.display = 'none';
        generateBtn.style.display = 'inline-flex';
        customGenerateBtn.style.display = 'none';
        document.body.classList.add('batch-mode');
        document.body.classList.remove('custom-mode');
    } else {
        batchMode.style.display = 'none';
        customMode.style.display = 'block';
        generateBtn.style.display = 'none';
        customGenerateBtn.style.display = 'inline-flex';
        document.body.classList.add('custom-mode');
        document.body.classList.remove('batch-mode');
    }
}

// Code type selection
codeTypeRadios.forEach(radio => {
    radio.addEventListener('change', (e) => {
        currentCodeType = e.target.value;
        updateTheme();
        updateButtonText();
    });
});

function updateTheme() {
    const typeClass = currentCodeType + '-mode';
    const modeClass = currentMode + '-mode';
    document.body.className = typeClass + ' ' + modeClass;
}

function updateButtonText() {
    const text = currentCodeType === 'barcode' ? 'Generate Unique Barcodes' : 'Generate Unique QR Codes';
    btnText.textContent = text;
}

// Settings toggle
settingsToggle.addEventListener('click', () => {
    const isOpen = settingsContent.style.display === 'block';
    settingsContent.style.display = isOpen ? 'none' : 'block';
    settingsToggle.querySelector('.toggle-icon').classList.toggle('open', !isOpen);
});

// History toggle
historyToggle.addEventListener('click', () => {
    const isOpen = historyContent.style.display === 'block';
    historyContent.style.display = isOpen ? 'none' : 'block';
    historyToggle.querySelector('.toggle-icon').classList.toggle('open', !isOpen);
});

// In-Memory Database Functions
function loadDatabase() {
    return inMemoryDB;
}

function saveToDatabase(newCodes) {
    inMemoryDB.codes.push(...newCodes);
    return true;
}

function updateStats(barcodeCount, qrcodeCount, mode) {
    inMemoryDB.stats.total = inMemoryDB.codes.length;
    inMemoryDB.stats.barcodes += barcodeCount;
    inMemoryDB.stats.qrcodes += qrcodeCount;
    if (mode === 'batch') {
        inMemoryDB.stats.batch_generated += barcodeCount + qrcodeCount;
    } else {
        inMemoryDB.stats.custom_generated += barcodeCount + qrcodeCount;
    }
}

function isCodeUnique(fullCode) {
    return !inMemoryDB.codes.some(item => item.full_code === fullCode);
}

// Export history
exportHistoryBtn.addEventListener('click', () => {
    const db = loadDatabase();
    const historyData = {
        ...db,
        exportDate: new Date().toISOString()
    };
    downloadFile(JSON.stringify(historyData, null, 2), 'code_history.json', 'application/json');
});

// Clear history
clearHistoryBtn.addEventListener('click', () => {
    if (confirm('Are you sure you want to clear all code history? This cannot be undone.')) {
        inMemoryDB.codes = [];
        inMemoryDB.stats = {
            total: 0,
            barcodes: 0,
            qrcodes: 0,
            batches: 0
        };
        usedVendorCodes.clear();
        usedOuterBoxes.clear();
        updateHistoryDisplay();
        alert('History cleared successfully!');
    }
});

// Update line counts
codesInput.addEventListener('input', updateLineCounts);
quantitiesInput.addEventListener('input', updateLineCounts);
customInput.addEventListener('input', updateCustomCount);

function updateLineCounts() {
    const codes = getLines(codesInput.value);
    const quantities = getLines(quantitiesInput.value);
    codesCount.textContent = `(${codes.length} lines)`;
    quantitiesCount.textContent = `(${quantities.length} lines)`;
}

function updateCustomCount() {
    const lines = getLines(customInput.value);
    customCount.textContent = `(${lines.length} lines)`;
}

function getLines(text) {
    return text.split('\n').filter(line => line.trim() !== '');
}

// Generate Barcodes
generateBtn.addEventListener('click', async () => {
    const codes = getLines(codesInput.value);
    const quantities = getLines(quantitiesInput.value);

    // Validation
    if (codes.length === 0 || quantities.length === 0) {
        showError('Please enter both codes and quantities.');
        return;
    }

    if (codes.length !== quantities.length) {
        showError(`Mismatch! You have ${codes.length} codes but ${quantities.length} quantities. Please ensure they match.`);
        return;
    }

    hideError();
    setLoading(true);

    // Clear previous data
    generatedData = [];
    resultsTableBody.innerHTML = '';

    // Generate unique codes
    setTimeout(() => {
        const settings = {
            mfgDateRange: parseInt(mfgDateRange.value),
            expiryOffsetMin: parseInt(expiryOffsetMin.value),
            expiryOffsetMax: parseInt(expiryOffsetMax.value),
            vendorPrefix: vendorPrefix.value.trim()
        };

        let generatedCount = 0;
        let newBarcodeCount = 0;
        let newQRCodeCount = 0;
        const newCodes = [];

        for (let i = 0; i < codes.length; i++) {
            const code = codes[i].trim();
            const quantity = quantities[i].trim();
            
            // Generate unique code fields
            const codeData = generateUniqueCodeFields(code, quantity, settings);
            const formattedString = `${codeData.code},${codeData.vendorCode},${codeData.vendorBatch},${codeData.mfgDate},${codeData.expDate},${codeData.quantity},${codeData.outerBox}`;
            
            // Generate image based on code type
            const imageDataUrl = currentCodeType === 'barcode' 
                ? generateBarcode(formattedString)
                : generateQRCode(formattedString);

            const itemData = {
                index: i + 1,
                ...codeData,
                codeType: currentCodeType,
                formattedString: formattedString,
                imageDataUrl: imageDataUrl
            };

            generatedData.push(itemData);
            
            // Save to database
            newCodes.push({
                full_code: formattedString,
                code_type: currentCodeType,
                product_code: codeData.code,
                vendor_code: codeData.vendorCode,
                vendor_batch: codeData.vendorBatch,
                mfg_date: codeData.mfgDate,
                exp_date: codeData.expDate,
                quantity: codeData.quantity,
                outer_box: codeData.outerBox,
                generation_mode: 'batch',
                generated_at: new Date().toISOString(),
                image_base64: imageDataUrl
            });

            if (currentCodeType === 'barcode') newBarcodeCount++;
            else newQRCodeCount++;

            addRowToTable(itemData);
            generatedCount++;
        }

        // Save to database
        saveToDatabase(newCodes);
        updateStats(newBarcodeCount, newQRCodeCount, 'batch');

        resultsCount.textContent = `(${generatedData.length} items)`;
        resultsSection.style.display = 'block';
        
        // Show uniqueness badge
        const db = loadDatabase();
        uniqueCount.textContent = generatedCount;
        totalCount.textContent = db.stats.total;
        barcodeCount.textContent = db.stats.barcodes;
        qrcodeCount.textContent = db.stats.qrcodes;
        batchGenCount.textContent = db.stats.batch_generated;
        customGenCount.textContent = db.stats.custom_generated;
        uniquenessBadge.style.display = 'flex';
        
        // Show and update history
        historySection.style.display = 'block';
        updateHistoryDisplay();
        
        setLoading(false);

        // Scroll to results
        uniquenessBadge.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 100);
});

// Custom mode generation
customGenerateBtn.addEventListener('click', async () => {
    const lines = getLines(customInput.value);
    
    if (lines.length === 0) {
        showError('Please enter at least one code.');
        return;
    }
    
    hideError();
    setCustomLoading(true);
    
    // Clear previous data
    generatedData = [];
    resultsTableBody.innerHTML = '';
    
    setTimeout(() => {
        let generatedCount = 0;
        let newBarcodeCount = 0;
        let newQRCodeCount = 0;
        const newCodes = [];
        const errors = [];
        
        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            const lineNum = i + 1;
            
            // Minimal validation - only check not empty
            if (!line || line.length === 0) {
                errors.push(`Line ${lineNum}: Empty line`);
                continue;
            }
            
            // Split by comma and check at least one field
            const fields = line.split(',').map(f => f.trim());
            if (fields.length === 0 || (fields.length === 1 && !fields[0])) {
                errors.push(`Line ${lineNum}: No valid fields found`);
                continue;
            }
            
            const formattedString = line;
            
            // Check uniqueness
            if (!isCodeUnique(formattedString)) {
                errors.push(`Line ${lineNum}: ❌ Duplicate - This code already exists!`);
                continue;
            }
            
            // Generate image
            const imageDataUrl = currentCodeType === 'barcode'
                ? generateBarcode(formattedString)
                : generateQRCode(formattedString);
            
            // Parse fields flexibly
            const parsed = parseFlexibleFormat(fields);
            
            const itemData = {
                index: generatedCount + 1,
                ...parsed,
                codeType: currentCodeType,
                generationMode: 'custom',
                formattedString: formattedString,
                imageDataUrl: imageDataUrl,
                fieldCount: fields.length
            };
            
            generatedData.push(itemData);
            
            // Save to database
            newCodes.push({
                full_code: formattedString,
                code_type: currentCodeType,
                fields: fields,
                field_count: fields.length,
                generation_mode: 'custom',
                generated_at: new Date().toISOString(),
                image_base64: imageDataUrl
            });
            
            if (currentCodeType === 'barcode') newBarcodeCount++;
            else newQRCodeCount++;
            
            addRowToTable(itemData);
            generatedCount++;
        }
        
        // Show errors if any
        if (errors.length > 0) {
            showError(`⚠️ ${errors.length} error(s) found:\n\n${errors.join('\n\n')}`);
        }
        
        if (generatedCount > 0) {
            // Save to database
            saveToDatabase(newCodes);
            updateStats(newBarcodeCount, newQRCodeCount, 'custom');
            
            resultsCount.textContent = `(${generatedData.length} items)`;
            resultsSection.style.display = 'block';
            
            // Show uniqueness badge
            const db = loadDatabase();
            uniqueCount.textContent = generatedCount;
            totalCount.textContent = db.stats.total;
            barcodeCount.textContent = db.stats.barcodes;
            qrcodeCount.textContent = db.stats.qrcodes;
            batchGenCount.textContent = db.stats.batch_generated;
            customGenCount.textContent = db.stats.custom_generated;
            uniquenessBadge.style.display = 'flex';
            
            // Show and update history
            historySection.style.display = 'block';
            updateHistoryDisplay();
            
            // Scroll to results
            if (errors.length === 0) {
                uniquenessBadge.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        } else {
            if (errors.length === 0) {
                showError('No valid codes to generate.');
            }
        }
        
        setCustomLoading(false);
    }, 100);
});

// Parse flexible format (any comma-separated values)
function parseFlexibleFormat(fields) {
    // Try to map to common fields if format matches, otherwise use generic
    if (fields.length >= 7) {
        // Might be the 7-field format
        return {
            code: fields[0] || 'N/A',
            vendorCode: fields[1] || 'N/A',
            vendorBatch: fields[2] || 'N/A',
            mfgDate: fields[3] || 'N/A',
            expDate: fields[4] || 'N/A',
            quantity: fields[5] || 'N/A',
            outerBox: fields[6] || 'N/A'
        };
    } else {
        // Generic format - use first field as code, rest as generic
        return {
            code: fields[0] || 'N/A',
            vendorCode: fields[1] || 'N/A',
            vendorBatch: fields[2] || 'N/A',
            mfgDate: fields[3] || 'N/A',
            expDate: fields[4] || 'N/A',
            quantity: fields[5] || 'N/A',
            outerBox: fields[6] || 'N/A'
        };
    }
}

// Clear all inputs and results
clearBtn.addEventListener('click', () => {
    codesInput.value = '';
    quantitiesInput.value = '';
    customInput.value = '';
    updateLineCounts();
    updateCustomCount();
    hideError();
    resultsSection.style.display = 'none';
    uniquenessBadge.style.display = 'none';
    generatedData = [];
    resultsTableBody.innerHTML = '';
});

// Generate unique code fields
function generateUniqueCodeFields(code, quantity, settings) {
    let vendorCode, vendorBatch, outerBox, dates, formattedString;
    let attempts = 0;
    const maxAttempts = 100;
    
    // Keep generating until we get a unique combination
    do {
        vendorCode = generateVendorCode(settings.vendorPrefix);
        vendorBatch = generateVendorBatch();
        dates = generateDates(settings.mfgDateRange, settings.expiryOffsetMin, settings.expiryOffsetMax);
        outerBox = generateOuterBox();
        
        formattedString = `${code},${vendorCode},${vendorBatch},${dates.mfgDate},${dates.expDate},${quantity},${outerBox}`;
        attempts++;
        
        if (attempts > maxAttempts) {
            console.warn('Max attempts reached, using current values');
            break;
        }
    } while (!isCodeUnique(formattedString));
    
    // Store used values
    usedVendorCodes.add(vendorCode);
    usedOuterBoxes.add(outerBox);
    
    return {
        code: code,
        vendorCode: vendorCode,
        vendorBatch: vendorBatch,
        mfgDate: dates.mfgDate,
        expDate: dates.expDate,
        quantity: quantity,
        outerBox: outerBox
    };
}

// Generate random 8-digit vendor code
function generateVendorCode(prefix) {
    let code;
    do {
        if (prefix) {
            const randomDigits = Math.floor(Math.random() * 100000000).toString().padStart(8, '0');
            code = prefix + randomDigits.substring(prefix.length);
        } else {
            code = Math.floor(10000000 + Math.random() * 90000000).toString();
        }
    } while (usedVendorCodes.has(code));
    
    return code;
}

// Generate vendor batch number (VB-XX/YY format)
function generateVendorBatch() {
    const part1 = Math.floor(1 + Math.random() * 99).toString().padStart(2, '0');
    const part2 = Math.floor(1 + Math.random() * 99).toString().padStart(2, '0');
    return `VB-${part1}/${part2}`;
}

// Generate manufacturing and expiry dates
function generateDates(mfgRangeDays, expiryMinDays, expiryMaxDays) {
    // Manufacturing date - random within past X days
    const now = new Date();
    const mfgOffset = Math.floor(Math.random() * mfgRangeDays);
    const mfgDate = new Date(now.getTime() - (mfgOffset * 24 * 60 * 60 * 1000));
    
    // Expiry date - random between min and max offset from mfg date
    const expiryOffset = Math.floor(expiryMinDays + Math.random() * (expiryMaxDays - expiryMinDays));
    const expDate = new Date(mfgDate.getTime() + (expiryOffset * 24 * 60 * 60 * 1000));
    
    return {
        mfgDate: formatDate(mfgDate),
        expDate: formatDate(expDate)
    };
}

// Format date as DD-MM-YYYY
function formatDate(date) {
    const day = date.getDate().toString().padStart(2, '0');
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const year = date.getFullYear();
    return `${day}-${month}-${year}`;
}

// Generate outer box number (OBXXXXXX format)
function generateOuterBox() {
    let outerBox;
    do {
        const num = Math.floor(100000 + Math.random() * 900000);
        outerBox = `OB${num}`;
    } while (usedOuterBoxes.has(outerBox));
    
    return outerBox;
}

// Update history display
function updateHistoryDisplay() {
    const db = loadDatabase();
    historyTotal.textContent = db.stats.total;
    historyBarcodes.textContent = db.stats.barcodes;
    historyQRCodes.textContent = db.stats.qrcodes;
    historyBatchGen.textContent = db.stats.batch_generated;
    historyCustomGen.textContent = db.stats.custom_generated;
}

// Export to CSV with base64 images
// Export to Excel with TRUE embedded images using ExcelJS
exportCsvBtn.addEventListener('click', async () => {
    if (generatedData.length === 0) {
        alert('No data to export!');
        return;
    }

    alert('Generating Excel file with embedded images. Please wait...');

    try {
        // Create workbook
        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Generated Codes');
        
        // Add headers with styling
        worksheet.columns = [
            { header: '#', key: 'index', width: 5 },
            { header: 'TYPE', key: 'type', width: 8 },
            { header: 'MODE', key: 'mode', width: 10 },
            { header: 'PRODUCT CODE', key: 'productCode', width: 15 },
            { header: 'VENDOR CODE', key: 'vendorCode', width: 12 },
            { header: 'VENDOR BATCH', key: 'vendorBatch', width: 12 },
            { header: 'MFG DATE', key: 'mfgDate', width: 12 },
            { header: 'EXP DATE', key: 'expDate', width: 12 },
            { header: 'QUANTITY', key: 'quantity', width: 10 },
            { header: 'OUTER BOX', key: 'outerBox', width: 12 },
            { header: 'COMPLETE CODE', key: 'completeCode', width: 60 },
            { header: 'CODE IMAGE', key: 'image', width: 35 }
        ];
        
        // Style header row
        worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
        worksheet.getRow(1).fill = {
            type: 'pattern',
            pattern: 'solid',
            fgColor: { argb: 'FF4472C4' }
        };
        worksheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };
        
        // Add data and images
        for (let i = 0; i < generatedData.length; i++) {
            const item = generatedData[i];
            const rowNumber = i + 2; // +2 because of header row
            
            // Add row data
            worksheet.addRow({
                index: item.index,
                type: item.codeType.toUpperCase(),
                mode: (item.generationMode || 'batch').toUpperCase(),
                productCode: item.code,
                vendorCode: item.vendorCode,
                vendorBatch: item.vendorBatch,
                mfgDate: item.mfgDate,
                expDate: item.expDate,
                quantity: item.quantity,
                outerBox: item.outerBox,
                completeCode: item.formattedString,
                image: ''
            });
            
            // Set row height
            worksheet.getRow(rowNumber).height = 160;
            
            // Add image
            // Convert base64 to buffer
            const base64Data = item.imageDataUrl.replace(/^data:image\/png;base64,/, '');
            const imageId = workbook.addImage({
                base64: base64Data,
                extension: 'png'
            });
            
            // Add image to cell
            worksheet.addImage(imageId, {
                tl: { col: 11, row: rowNumber - 1 }, // Top-left position (column L, row index)
                ext: { width: 120, height: 120 }
            });
        }
        
        // Generate file
        const buffer = await workbook.xlsx.writeBuffer();
        const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
        a.href = url;
        a.download = `${currentCodeType}_codes_${timestamp}.xlsx`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
        
        alert(`✓ Excel file exported successfully with embedded images!\n\nFile: ${currentCodeType}_codes_${timestamp}.xlsx`);
        
    } catch (error) {
        console.error('Excel export error:', error);
        alert('Error exporting to Excel. Check console for details.');
    }
});


// Download all images
downloadAllBtn.addEventListener('click', () => {
    if (generatedData.length === 0) return;

    alert(`Downloading ${generatedData.length} ${currentCodeType} images. Please wait...`);
    
    generatedData.forEach((item, index) => {
        setTimeout(() => {
            const filename = `${item.codeType}_${item.code}_${item.outerBox}.png`;
            downloadBarcodeImage(item.imageDataUrl, filename);
        }, index * 100);
    });
});

// Print barcodes
printBtn.addEventListener('click', () => {
    window.print();
});

// Helper functions
function showError(message) {
    errorMessage.textContent = message;
    errorMessage.classList.add('show');
}

function hideError() {
    errorMessage.classList.remove('show');
    errorMessage.textContent = '';
}

function setLoading(loading) {
    if (loading) {
        generateBtn.disabled = true;
        btnText.style.display = 'none';
        btnLoader.style.display = 'block';
    } else {
        generateBtn.disabled = false;
        btnText.style.display = 'block';
        btnLoader.style.display = 'none';
    }
}

function setCustomLoading(loading) {
    if (loading) {
        customGenerateBtn.disabled = true;
        customBtnText.style.display = 'none';
        customBtnLoader.style.display = 'block';
    } else {
        customGenerateBtn.disabled = false;
        customBtnText.style.display = 'block';
        customBtnLoader.style.display = 'none';
    }
}

function addRowToTable(item) {
    const row = document.createElement('tr');
    const imageClass = item.codeType === 'qrcode' ? 'qrcode-image' : 'barcode-image';
    const badgeClass = item.codeType === 'qrcode' ? 'qrcode' : 'barcode';
    const badgeText = item.codeType === 'qrcode' ? 'QR' : 'BAR';
    const mode = item.generationMode || 'batch';
    const modeBadgeClass = mode === 'custom' ? 'custom' : 'batch';
    const modeBadgeText = mode === 'custom' ? 'Custom' : 'Batch';
    
    row.innerHTML = `
        <td>${item.index}</td>
        <td><span class="code-type-badge ${badgeClass}">${badgeText}</span></td>
        <td><span class="mode-badge ${modeBadgeClass}">${modeBadgeText}</span></td>
        <td class="code-cell">${item.code}</td>
        <td class="vendor-code-cell">${item.vendorCode}</td>
        <td class="vendor-batch-cell">${item.vendorBatch}</td>
        <td class="date-cell">${item.mfgDate}</td>
        <td class="date-cell">${item.expDate}</td>
        <td class="quantity-cell">${item.quantity}</td>
        <td class="outerbox-cell">${item.outerBox}</td>
        <td class="formatted-cell" title="${item.formattedString}">${item.formattedString}</td>
        <td class="barcode-cell">
            <img src="${item.imageDataUrl}" alt="${item.codeType} for ${item.code}" class="${imageClass}">
        </td>
        <td class="action-cell">
            <a href="#" class="download-link" data-index="${item.index - 1}">Download</a>
        </td>
    `;

    // Add download event listener
    const downloadLink = row.querySelector('.download-link');
    downloadLink.addEventListener('click', (e) => {
        e.preventDefault();
        const index = parseInt(e.target.dataset.index);
        const filename = `${generatedData[index].codeType}_${generatedData[index].code}.png`;
        downloadBarcodeImage(generatedData[index].imageDataUrl, filename);
    });

    resultsTableBody.appendChild(row);
}

function downloadFile(content, filename, type) {
    const blob = new Blob([content], { type: type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

function downloadBarcodeImage(dataUrl, filename) {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
}

// Barcode Generation using Code 128
function generateBarcode(text) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');

    // Canvas dimensions
    const width = 400;
    const height = 100;
    canvas.width = width;
    canvas.height = height;

    // Fill white background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);

    // Draw simplified barcode pattern
    // For a production app, you'd implement proper Code 128 encoding
    // This creates a visual barcode representation
    const barWidth = 2;
    const startX = 20;
    const startY = 15;
    const barHeight = 60;
    let currentX = startX;

    // Convert text to a pattern (simplified)
    const pattern = textToPattern(text);

    ctx.fillStyle = '#000000';
    for (let i = 0; i < pattern.length; i++) {
        if (pattern[i] === '1') {
            ctx.fillRect(currentX, startY, barWidth, barHeight);
        }
        currentX += barWidth;
    }

    // Draw text below barcode
    ctx.fillStyle = '#000000';
    ctx.font = '10px monospace';
    ctx.textAlign = 'center';
    const textY = startY + barHeight + 15;
    
    // Split text into multiple lines if too long
    const maxLength = 50;
    if (text.length > maxLength) {
        const line1 = text.substring(0, maxLength);
        const line2 = text.substring(maxLength);
        ctx.fillText(line1, width / 2, textY);
        ctx.fillText(line2, width / 2, textY + 12);
    } else {
        ctx.fillText(text, width / 2, textY);
    }

    return canvas.toDataURL('image/png');
}

function textToPattern(text) {
    // Simple pattern generation based on character codes
    // This creates a unique visual pattern for each string
    let pattern = '11011010'; // Start pattern

    for (let i = 0; i < text.length; i++) {
        const charCode = text.charCodeAt(i);
        // Create a pattern based on character code
        const binary = (charCode % 128).toString(2).padStart(7, '0');
        pattern += binary;
        // Add separator
        pattern += '0';
    }

    pattern += '11010110'; // Stop pattern

    // Ensure pattern has reasonable length for display
    const maxPatternLength = 180;
    if (pattern.length > maxPatternLength) {
        // Use a hash-like approach to compress while maintaining uniqueness
        let compressed = '11011010';
        const chunks = Math.ceil(pattern.length / 10);
        for (let i = 0; i < maxPatternLength - 16; i++) {
            const index = Math.floor((i / maxPatternLength) * pattern.length);
            compressed += pattern[index] || '0';
        }
        compressed += '11010110';
        return compressed;
    }

    return pattern;
}

// QR Code Generation using QRCode.js library
function generateQRCode(text) {
    // Create a temporary container for QR code generation
    const tempContainer = document.createElement('div');
    tempContainer.style.display = 'none';
    document.body.appendChild(tempContainer);
    
    try {
        // Generate QR code using QRCode.js library
        const qrcode = new QRCode(tempContainer, {
            text: text,
            width: 256,
            height: 256,
            colorDark: '#000000',
            colorLight: '#ffffff',
            correctLevel: QRCode.CorrectLevel.H // High error correction
        });
        
        // Wait a moment for rendering
        setTimeout(() => {
            const canvas = tempContainer.querySelector('canvas');
            if (canvas) {
                const dataUrl = canvas.toDataURL('image/png');
                document.body.removeChild(tempContainer);
                return dataUrl;
            }
        }, 50);
        
        // Get the canvas that was created
        const canvas = tempContainer.querySelector('canvas');
        if (canvas) {
            const dataUrl = canvas.toDataURL('image/png');
            document.body.removeChild(tempContainer);
            return dataUrl;
        }
        
        // Fallback: create image from img element if canvas not found
        const img = tempContainer.querySelector('img');
        if (img) {
            const dataUrl = img.src;
            document.body.removeChild(tempContainer);
            return dataUrl;
        }
        
        document.body.removeChild(tempContainer);
        return createFallbackQRCode(text);
        
    } catch (error) {
        console.error('QR Code generation error:', error);
        document.body.removeChild(tempContainer);
        return createFallbackQRCode(text);
    }
}

// Fallback QR code if library fails
function createFallbackQRCode(text) {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    canvas.width = 256;
    canvas.height = 256;
    
    // White background
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 256, 256);
    
    // Draw error message
    ctx.fillStyle = '#000000';
    ctx.font = '14px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('QR Code Error', 128, 120);
    ctx.fillText('Check console', 128, 140);
    
    return canvas.toDataURL('image/png');
}