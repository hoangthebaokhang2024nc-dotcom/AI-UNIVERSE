"use strict";

/* =========================================================
   AI UNIVERSE — FILE PROCESSOR
   Version: 1.0.0

   Chức năng:
   - Kiểm tra file
   - Đọc văn bản
   - Đọc CSV / JSON
   - Đọc PDF (nếu có pdf-parse)
   - Đọc DOCX (nếu có mammoth)
   - Đọc XLSX (nếu có xlsx)
   - Trích xuất nội dung cho AI
   - Quản lý lịch sử xử lý
========================================================= */

const crypto = require("crypto");
const path = require("path");

/* =========================================================
   1. CẤU HÌNH
========================================================= */

const CONFIG = {
    MAX_FILE_SIZE: 10 * 1024 * 1024,

    MAX_TEXT_LENGTH: 150000,

    MAX_CSV_ROWS: 10000,

    MAX_EXCEL_SHEETS: 20,

    MAX_HISTORY: 500,

    SUPPORTED_EXTENSIONS: [
        ".txt",
        ".md",
        ".csv",
        ".json",
        ".html",
        ".htm",
        ".xml",
        ".pdf",
        ".docx",
        ".xlsx"
    ]
};

const fileHistory = new Map();

/* =========================================================
   2. TIỆN ÍCH
========================================================= */

function createId() {
    return crypto.randomUUID();
}

function safeString(value) {
    return String(value ?? "");
}

function normalizeExtension(filename) {
    return path.extname(
        safeString(filename).toLowerCase()
    );
}

function normalizeFilename(filename) {
    return path.basename(
        safeString(filename)
            .replace(/\\/g, "/")
            .replace(/\0/g, "")
    );
}

function trimText(text) {
    return safeString(text)
        .replace(/\r\n/g, "\n")
        .replace(/\r/g, "\n")
        .trim()
        .slice(0, CONFIG.MAX_TEXT_LENGTH);
}

function getBuffer(input) {
    if (Buffer.isBuffer(input)) {
        return input;
    }

    if (input instanceof Uint8Array) {
        return Buffer.from(input);
    }

    throw new Error("Dữ liệu file không hợp lệ.");
}

/* =========================================================
   3. KIỂM TRA FILE
========================================================= */

function validateFile(file) {
    if (!file || typeof file !== "object") {
        throw new Error("Không tìm thấy thông tin file.");
    }

    const filename = normalizeFilename(file.name);

    if (!filename) {
        throw new Error("Tên file không hợp lệ.");
    }

    const extension = normalizeExtension(filename);

    if (!CONFIG.SUPPORTED_EXTENSIONS.includes(extension)) {
        throw new Error(
            `Định dạng ${extension || "không xác định"} chưa được hỗ trợ.`
        );
    }

    const buffer = getBuffer(file.buffer);

    if (buffer.length === 0) {
        throw new Error("File đang trống.");
    }

    if (buffer.length > CONFIG.MAX_FILE_SIZE) {
        throw new Error("File vượt quá giới hạn 10 MB.");
    }

    return {
        filename,
        extension,
        size: buffer.length,
        buffer
    };
}

/* =========================================================
   4. ĐỌC FILE TEXT
========================================================= */

function extractText(buffer) {
    return trimText(
        buffer.toString("utf8")
    );
}

/* =========================================================
   5. ĐỌC CSV
========================================================= */

function parseCSVLine(line) {
    const result = [];

    let current = "";
    let insideQuotes = false;

    for (let i = 0; i < line.length; i++) {
        const char = line[i];

        if (char === '"') {
            if (
                insideQuotes &&
                line[i + 1] === '"'
            ) {
                current += '"';
                i++;
            } else {
                insideQuotes = !insideQuotes;
            }
        } else if (char === "," && !insideQuotes) {
            result.push(current);
            current = "";
        } else {
            current += char;
        }
    }

    result.push(current);

    return result;
}

function parseCSV(buffer) {
    const content = extractText(buffer);

    const lines = content
        .split("\n")
        .filter(line => line.trim() !== "");

    const rows = lines
        .slice(0, CONFIG.MAX_CSV_ROWS)
        .map(parseCSVLine);

    if (rows.length === 0) {
        return {
            headers: [],
            rows: [],
            totalRows: 0
        };
    }

    const headers = rows[0];

    const data = rows.slice(1).map(row => {
        const item = {};

        headers.forEach((header, index) => {
            item[header || `column_${index + 1}`] =
                row[index] ?? "";
        });

        return item;
    });

    return {
        headers,
        rows: data,
        totalRows: data.length
    };
}

/* =========================================================
   6. ĐỌC JSON
========================================================= */

function parseJSON(buffer) {
    const content = extractText(buffer);

    let data;

    try {
        data = JSON.parse(content);
    } catch (error) {
        throw new Error("File JSON không đúng cấu trúc.");
    }

    return {
        data,
        formatted: JSON.stringify(data, null, 2)
    };
}

/* =========================================================
   7. LÀM SẠCH HTML
========================================================= */

function stripHTML(buffer) {
    let html = extractText(buffer);

    html = html
        .replace(/<script[\s\S]*?<\/script>/gi, " ")
        .replace(/<style[\s\S]*?<\/style>/gi, " ")
        .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
        .replace(/<!--[\s\S]*?-->/g, " ")
        .replace(/<br\s*\/?>/gi, "\n")
        .replace(/<\/(p|div|h[1-6]|li|tr)>/gi, "\n")
        .replace(/<[^>]+>/g, " ")
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'")
        .replace(/[ \t]+/g, " ")
        .replace(/\n\s*\n+/g, "\n");

    return trimText(html);
}

/* =========================================================
   8. ĐỌC PDF
========================================================= */

async function parsePDF(buffer) {
    let pdfParse;

    try {
        pdfParse = require("pdf-parse");
    } catch (error) {
        throw new Error(
            "Chưa cài thư viện đọc PDF. Cần cài pdf-parse."
        );
    }

    const result = await pdfParse(buffer);

    return {
        text: trimText(result.text),
        pages: result.numpages,
        metadata: result.info || {}
    };
}

/* =========================================================
   9. ĐỌC WORD DOCX
========================================================= */

async function parseDOCX(buffer) {
    let mammoth;

    try {
        mammoth = require("mammoth");
    } catch (error) {
        throw new Error(
            "Chưa cài thư viện đọc Word. Cần cài mammoth."
        );
    }

    const result = await mammoth.extractRawText({
        buffer
    });

    return {
        text: trimText(result.value),
        messages: result.messages || []
    };
}

/* =========================================================
   10. ĐỌC EXCEL XLSX
========================================================= */

async function parseXLSX(buffer) {
    let XLSX;

    try {
        XLSX = require("xlsx");
    } catch (error) {
        throw new Error(
            "Chưa cài thư viện đọc Excel. Cần cài xlsx."
        );
    }

    const workbook = XLSX.read(buffer, {
        type: "buffer"
    });

    const sheets = [];

    const sheetNames = workbook.SheetNames.slice(
        0,
        CONFIG.MAX_EXCEL_SHEETS
    );

    for (const sheetName of sheetNames) {
        const sheet = workbook.Sheets[sheetName];

        const rows = XLSX.utils.sheet_to_json(sheet, {
            header: 1,
            defval: ""
        });

        sheets.push({
            name: sheetName,
            rows
        });
    }

    return {
        sheets,
        totalSheets: workbook.SheetNames.length
    };
}

/* =========================================================
   11. CHUYỂN NỘI DUNG THÀNH VĂN BẢN CHO AI
========================================================= */

function convertToAIText(extension, result) {
    switch (extension) {
        case ".txt":
        case ".md":
        case ".xml":
            return safeString(result.text);

        case ".html":
        case ".htm":
            return safeString(result.text);

        case ".csv":
            return JSON.stringify(
                result,
                null,
                2
            );

        case ".json":
            return result.formatted;

        case ".pdf":
        case ".docx":
            return safeString(result.text);

        case ".xlsx":
            return JSON.stringify(
                result.sheets,
                null,
                2
            );

        default:
            return "";
    }
}

/* =========================================================
   12. BỘ ĐIỀU PHỐI ĐỌC FILE
========================================================= */

async function extractFileContent(file) {
    const validated = validateFile(file);

    const {
        filename,
        extension,
        size,
        buffer
    } = validated;

    let result;

    switch (extension) {
        case ".txt":
        case ".md":
        case ".xml":
            result = {
                text: extractText(buffer)
            };
            break;

        case ".html":
        case ".htm":
            result = {
                text: stripHTML(buffer)
            };
            break;

        case ".csv":
            result = parseCSV(buffer);
            break;

        case ".json":
            result = parseJSON(buffer);
            break;

        case ".pdf":
            result = await parsePDF(buffer);
            break;

        case ".docx":
            result = await parseDOCX(buffer);
            break;

        case ".xlsx":
            result = await parseXLSX(buffer);
            break;

        default:
            throw new Error("Không thể đọc định dạng file này.");
    }

    const aiText = trimText(
        convertToAIText(extension, result)
    );

    const record = {
        id: createId(),
        filename,
        extension,
        size,
        processedAt: new Date().toISOString(),
        extractedLength: aiText.length,
        status: "completed"
    };

    saveHistory(record);

    return {
        success: true,
        file: record,
        content: result,
        aiText
    };
}

/* =========================================================
   13. LỊCH SỬ XỬ LÝ FILE
========================================================= */

function saveHistory(record) {
    fileHistory.set(record.id, record);

    while (fileHistory.size > CONFIG.MAX_HISTORY) {
        const oldestKey = fileHistory.keys().next().value;
        fileHistory.delete(oldestKey);
    }
}

function getFileHistory(limit = 50) {
    return Array.from(fileHistory.values())
        .slice(-Math.max(1, limit))
        .reverse();
}

function getFileRecord(id) {
    return fileHistory.get(id) || null;
}

function deleteFileRecord(id) {
    return fileHistory.delete(id);
}

function clearFileHistory() {
    fileHistory.clear();

    return true;
}

/* =========================================================
   14. THỐNG KÊ
========================================================= */

function getFileProcessorStats() {
    const records = Array.from(fileHistory.values());

    const extensionStats = {};

    for (const record of records) {
        extensionStats[record.extension] =
            (extensionStats[record.extension] || 0) + 1;
    }

    return {
        totalProcessed: records.length,
        supportedExtensions: CONFIG.SUPPORTED_EXTENSIONS,
        extensionStats,
        maxFileSize: CONFIG.MAX_FILE_SIZE,
        maxTextLength: CONFIG.MAX_TEXT_LENGTH
    };
}

/* =========================================================
   15. KIỂM TRA TRẠNG THÁI
========================================================= */

function getFileProcessorStatus() {
    const optionalLibraries = {};

    for (const library of [
        "pdf-parse",
        "mammoth",
        "xlsx"
    ]) {
        try {
            require.resolve(library);
            optionalLibraries[library] = true;
        } catch (error) {
            optionalLibraries[library] = false;
        }
    }

    return {
        name: "AI Universe File Processor",
        version: "1.0.0",
        status: "ready",
        optionalLibraries,
        supportedExtensions: CONFIG.SUPPORTED_EXTENSIONS,
        historyCount: fileHistory.size
    };
}

/* =========================================================
   16. EXPORT
========================================================= */

module.exports = {
    CONFIG,

    validateFile,
    extractFileContent,

    parseCSV,
    parseJSON,
    stripHTML,

    parsePDF,
    parseDOCX,
    parseXLSX,

    getFileHistory,
    getFileRecord,
    deleteFileRecord,
    clearFileHistory,

    getFileProcessorStats,
    getFileProcessorStatus
};