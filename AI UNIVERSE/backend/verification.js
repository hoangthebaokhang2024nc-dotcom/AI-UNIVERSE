"use strict";

/* =====================================================
   AI UNIVERSE
   VERIFICATION ENGINE
   Version 1.0.0

   Bộ kiểm tra và đánh giá độ tin cậy dữ liệu.
===================================================== */

const knowledge = require("./knowledge");

/* =====================================================
   1. CẤU HÌNH
===================================================== */

const CONFIG = {
    maxReports: 5000,
    maxTextLength: 20000,
    maxSimilarResults: 10,
    minimumSimilarity: 0.2
};

/* =====================================================
   2. BỘ LƯU BÁO CÁO
===================================================== */

const verificationReports = new Map();

/* =====================================================
   3. TẠO ID
===================================================== */

function createId() {
    return (
        "verify_" +
        Date.now().toString(36) +
        "_" +
        Math.random().toString(36).slice(2, 9)
    );
}

/* =====================================================
   4. CHUẨN HÓA VĂN BẢN
===================================================== */

function normalizeText(text) {
    return String(text || "")
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/đ/g, "d")
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

/* =====================================================
   5. TÁCH TỪ KHÓA
===================================================== */

function extractKeywords(text) {
    const normalized = normalizeText(text);

    const stopWords = new Set([
        "la", "va", "cua", "cho", "voi",
        "trong", "mot", "nhung", "cac",
        "duoc", "co", "khong", "nay",
        "do", "nay", "theo", "tu", "den",
        "tai", "ve", "khi", "neu", "thi"
    ]);

    return [
        ...new Set(
            normalized
                .split(" ")
                .filter(word =>
                    word.length > 1 &&
                    !stopWords.has(word)
                )
        )
    ];
}

/* =====================================================
   6. TÍNH ĐỘ TƯƠNG ĐỒNG
===================================================== */

function calculateSimilarity(textA, textB) {
    const wordsA = new Set(extractKeywords(textA));
    const wordsB = new Set(extractKeywords(textB));

    if (!wordsA.size || !wordsB.size) {
        return 0;
    }

    let intersection = 0;

    for (const word of wordsA) {
        if (wordsB.has(word)) {
            intersection++;
        }
    }

    const union = new Set([
        ...wordsA,
        ...wordsB
    ]);

    return Number(
        (intersection / union.size).toFixed(4)
    );
}

/* =====================================================
   7. KIỂM TRA CẤU TRÚC THÔNG TIN
===================================================== */

function checkStructure(data = {}) {
    const issues = [];

    if (!data.title || !String(data.title).trim()) {
        issues.push("Thiếu tiêu đề.");
    }

    if (!data.content || !String(data.content).trim()) {
        issues.push("Thiếu nội dung.");
    }

    if (
        data.title &&
        String(data.title).length > 300
    ) {
        issues.push("Tiêu đề vượt quá 300 ký tự.");
    }

    if (
        data.content &&
        String(data.content).length > CONFIG.maxTextLength
    ) {
        issues.push("Nội dung vượt quá giới hạn.");
    }

    if (!data.category) {
        issues.push("Chưa xác định danh mục.");
    }

    return {
        valid: issues.length === 0,
        issues
    };
}

/* =====================================================
   8. KIỂM TRA NGUỒN
===================================================== */

function checkSource(data = {}) {
    const source = String(data.source || "").trim();

    if (!source) {
        return {
            hasSource: false,
            status: "missing_source",
            message: "Thông tin chưa có nguồn tham khảo."
        };
    }

    return {
        hasSource: true,
        status: "source_provided",
        message: "Đã cung cấp thông tin nguồn."
    };
}

/* =====================================================
   9. TÌM KIẾN THỨC TƯƠNG TỰ
===================================================== */

function findSimilarKnowledge(data = {}) {
    if (!data.title && !data.content) {
        return [];
    }

    const query = [
        data.title || "",
        data.content || ""
    ].join(" ");

    const allKnowledge = knowledge.listKnowledge({
        limit: CONFIG.maxReports
    });

    if (!Array.isArray(allKnowledge)) {
        return [];
    }

    return allKnowledge
        .filter(item => item.id !== data.id)
        .map(item => {
            const comparison = [
                item.title || "",
                item.content || ""
            ].join(" ");

            return {
                id: item.id,
                title: item.title,
                category: item.category,
                similarity: calculateSimilarity(
                    query,
                    comparison
                )
            };
        })
        .filter(item =>
            item.similarity >= CONFIG.minimumSimilarity
        )
        .sort((a, b) =>
            b.similarity - a.similarity
        )
        .slice(0, CONFIG.maxSimilarResults);
}

/* =====================================================
   10. KIỂM TRA KIẾN THỨC
===================================================== */

function verifyKnowledgeRecord(id) {
    const record = knowledge.getKnowledge(id);

    if (!record) {
        return {
            success: false,
            error: "Không tìm thấy dữ liệu kiến thức."
        };
    }

    const structure = checkStructure(record);
    const source = checkSource(record);
    const similar = findSimilarKnowledge(record);

    const warnings = [];

    if (!structure.valid) {
        warnings.push(...structure.issues);
    }

    if (!source.hasSource) {
        warnings.push(source.message);
    }

    if (similar.length > 0) {
        warnings.push(
            "Tìm thấy dữ liệu có nội dung tương tự."
        );
    }

    let status = "needs_human_review";

    if (!structure.valid) {
        status = "invalid_structure";
    } else if (!source.hasSource) {
        status = "needs_source";
    } else if (similar.length > 0) {
        status = "possible_duplicate";
    } else {
        status = "structurally_valid";
    }

    const report = {
        id: createId(),
        knowledgeId: id,

        status,

        structure,
        source,

        similarKnowledge: similar,

        warnings,

        checkedAt: new Date().toISOString(),

        note:
            "Kết quả chỉ đánh giá cấu trúc và sự tương đồng. " +
            "Không chứng minh thông tin là sự thật."
    };

    saveReport(report);

    return {
        success: true,
        report
    };
}

/* =====================================================
   11. KIỂM TRA VĂN BẢN TỰ DO
===================================================== */

function checkText(text) {
    const content = String(text || "").trim();

    if (!content) {
        return {
            success: false,
            error: "Văn bản đang trống."
        };
    }

    if (content.length > CONFIG.maxTextLength) {
        return {
            success: false,
            error: "Văn bản vượt quá giới hạn."
        };
    }

    const keywords = extractKeywords(content);

    return {
        success: true,

        length: content.length,

        keywordCount: keywords.length,

        keywords: keywords.slice(0, 50),

        hasContent: true,

        warning:
            "Chưa có nguồn tham khảo để xác minh tính chính xác."
    };
}

/* =====================================================
   12. LƯU BÁO CÁO
===================================================== */

function saveReport(report) {
    if (verificationReports.size >= CONFIG.maxReports) {
        const oldestId =
            verificationReports.keys().next().value;

        verificationReports.delete(oldestId);
    }

    verificationReports.set(report.id, report);

    return report;
}

/* =====================================================
   13. LẤY BÁO CÁO
===================================================== */

function getVerificationReport(id) {
    return verificationReports.get(id) || null;
}

/* =====================================================
   14. DANH SÁCH BÁO CÁO
===================================================== */

function listVerificationReports(options = {}) {
    const limit = Math.max(
        1,
        Math.min(
            Number(options.limit) || 50,
            500
        )
    );

    let reports = [
        ...verificationReports.values()
    ];

    if (options.status) {
        reports = reports.filter(
            item => item.status === options.status
        );
    }

    return reports
        .sort((a, b) =>
            new Date(b.checkedAt) -
            new Date(a.checkedAt)
        )
        .slice(0, limit);
}

/* =====================================================
   15. THỐNG KÊ
===================================================== */

function getVerificationStats() {
    const reports = [
        ...verificationReports.values()
    ];

    const stats = {
        total: reports.length,

        invalidStructure: 0,
        needsSource: 0,
        possibleDuplicate: 0,
        structurallyValid: 0,
        needsHumanReview: 0
    };

    for (const report of reports) {
        switch (report.status) {
            case "invalid_structure":
                stats.invalidStructure++;
                break;

            case "needs_source":
                stats.needsSource++;
                break;

            case "possible_duplicate":
                stats.possibleDuplicate++;
                break;

            case "structurally_valid":
                stats.structurallyValid++;
                break;

            default:
                stats.needsHumanReview++;
        }
    }

    return stats;
}

/* =====================================================
   16. TRẠNG THÁI HỆ THỐNG
===================================================== */

function getVerificationStatus() {
    return {
        name: "AI UNIVERSE Verification Engine",

        version: "1.0.0",

        active: true,

        capabilities: {
            structureChecking: true,
            sourceChecking: true,
            similarityDetection: true,
            reportStorage: true,
            textAnalysis: true,

            externalFactChecking: false,
            automaticTruthConfirmation: false
        },

        reportCount: verificationReports.size,

        storage: "memory"
    };
}

/* =====================================================
   17. XÓA BÁO CÁO
===================================================== */

function deleteVerificationReport(id) {
    return verificationReports.delete(id);
}

function clearVerificationReports() {
    const deleted = verificationReports.size;

    verificationReports.clear();

    return {
        success: true,
        deleted
    };
}

/* =====================================================
   18. EXPORT
===================================================== */

module.exports = {
    verifyKnowledgeRecord,

    checkText,

    checkStructure,
    checkSource,

    findSimilarKnowledge,
    calculateSimilarity,

    getVerificationReport,
    listVerificationReports,

    getVerificationStats,
    getVerificationStatus,

    deleteVerificationReport,
    clearVerificationReports
};