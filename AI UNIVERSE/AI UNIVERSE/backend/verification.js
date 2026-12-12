"use strict";

/* =====================================================
   AI UNIVERSE
   VERIFICATION ENGINE
   Version 2.0.0

   Chức năng:
   - Kiểm tra cấu trúc dữ liệu.
   - Kiểm tra nguồn tham khảo.
   - Phát hiện nội dung tương tự.
   - Phân tích văn bản.
   - Đánh giá mức độ đầy đủ của dữ liệu.
   - Kiểm tra tính nhất quán cơ bản.
   - Lưu và quản lý báo cáo.
   
   Lưu ý:
   Không tự xác nhận thông tin là sự thật.
===================================================== */

const knowledge = require("./knowledge");


/* =====================================================
   1. CONFIGURATION
===================================================== */

const CONFIG = {
    maxReports: 5000,
    maxTextLength: 20000,
    maxSimilarResults: 10,
    minimumSimilarity: 0.2,
    maxKeywords: 100,
    maxReportLimit: 500
};

const verificationReports = new Map();


/* =====================================================
   2. ID GENERATOR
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
   3. TEXT NORMALIZATION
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
   4. KEYWORD EXTRACTION
===================================================== */

function extractKeywords(text) {
    const normalized = normalizeText(text);

    const stopWords = new Set([
        "la", "va", "cua", "cho", "voi",
        "trong", "mot", "nhung", "cac",
        "duoc", "co", "khong", "nay",
        "do", "theo", "tu", "den",
        "tai", "ve", "khi", "neu", "thi",
        "ra", "vao", "tren", "duoi",
        "cac", "nhu", "se", "da"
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
    ].slice(0, CONFIG.maxKeywords);
}


/* =====================================================
   5. SIMILARITY ENGINE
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
   6. STRUCTURE VALIDATION
===================================================== */

function checkStructure(data = {}) {
    const issues = [];

    if (
        !data ||
        typeof data !== "object" ||
        Array.isArray(data)
    ) {
        return {
            valid: false,
            issues: ["Dữ liệu đầu vào không hợp lệ."]
        };
    }

    if (
        typeof data.title !== "string" ||
        !data.title.trim()
    ) {
        issues.push("Thiếu tiêu đề.");
    }

    if (
        typeof data.content !== "string" ||
        !data.content.trim()
    ) {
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

    if (
        !data.category ||
        !String(data.category).trim()
    ) {
        issues.push("Chưa xác định danh mục.");
    }

    return {
        valid: issues.length === 0,
        issues
    };
}


/* =====================================================
   7. SOURCE VALIDATION
===================================================== */

function checkSource(data = {}) {
    const sources = [];

    if (typeof data.source === "string" && data.source.trim()) {
        sources.push(data.source.trim());
    }

    if (Array.isArray(data.sources)) {
        for (const source of data.sources) {
            if (typeof source === "string" && source.trim()) {
                sources.push(source.trim());
            }
        }
    }

    const uniqueSources = [...new Set(sources)];

    if (!uniqueSources.length) {
        return {
            hasSource: false,
            status: "missing_source",
            sources: [],
            message: "Thông tin chưa có nguồn tham khảo."
        };
    }

    return {
        hasSource: true,
        status: "source_provided",
        sources: uniqueSources,
        sourceCount: uniqueSources.length,
        message: "Đã cung cấp thông tin nguồn."
    };
}


/* =====================================================
   8. KNOWLEDGE RETRIEVAL
===================================================== */

function getAllKnowledge() {
    if (
        !knowledge ||
        typeof knowledge.listKnowledge !== "function"
    ) {
        return [];
    }

    const result = knowledge.listKnowledge({
        limit: CONFIG.maxReports
    });

    return Array.isArray(result) ? result : [];
}


/* =====================================================
   9. SIMILAR KNOWLEDGE DETECTION
===================================================== */

function findSimilarKnowledge(data = {}) {
    if (!data.title && !data.content) {
        return [];
    }

    const query = [
        data.title || "",
        data.content || ""
    ].join(" ");

    const allKnowledge = getAllKnowledge();

    return allKnowledge
        .filter(item => item && item.id !== data.id)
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
   10. BASIC CONSISTENCY CHECK
===================================================== */

function checkConsistency(data = {}) {
    const warnings = [];

    const title = normalizeText(data.title || "");
    const content = normalizeText(data.content || "");

    if (!content) {
        return {
            consistent: false,
            warnings: ["Không có nội dung để kiểm tra."]
        };
    }

    if (title && content && content.length < 10) {
        warnings.push(
            "Nội dung quá ngắn để đánh giá sự phù hợp với tiêu đề."
        );
    }

    const titleWords = new Set(extractKeywords(title));
    const contentWords = new Set(extractKeywords(content));

    let matched = 0;

    for (const word of titleWords) {
        if (contentWords.has(word)) {
            matched++;
        }
    }

    const relevance = titleWords.size
        ? Number((matched / titleWords.size).toFixed(4))
        : null;

    if (
        relevance !== null &&
        relevance < 0.2
    ) {
        warnings.push(
            "Tiêu đề và nội dung có ít từ khóa chung."
        );
    }

    return {
        consistent: warnings.length === 0,
        titleContentRelevance: relevance,
        warnings
    };
}


/* =====================================================
   11. COMPLETENESS ASSESSMENT
===================================================== */

function assessCompleteness(data = {}) {
    const checks = {
        title: Boolean(
            data.title &&
            String(data.title).trim()
        ),

        content: Boolean(
            data.content &&
            String(data.content).trim()
        ),

        category: Boolean(
            data.category &&
            String(data.category).trim()
        ),

        source: checkSource(data).hasSource
    };

    const total = Object.keys(checks).length;

    const completed = Object.values(checks)
        .filter(Boolean).length;

    return {
        score: Math.round((completed / total) * 100),
        completed,
        total,
        checks,
        meaning: "Mức độ đầy đủ dữ liệu, không phải độ chính xác."
    };
}


/* =====================================================
   12. VERIFY KNOWLEDGE RECORD
===================================================== */

function verifyKnowledgeRecord(id) {
    if (
        !knowledge ||
        typeof knowledge.getKnowledge !== "function"
    ) {
        return {
            success: false,
            error: "Knowledge Engine không hỗ trợ truy xuất dữ liệu."
        };
    }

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
    const consistency = checkConsistency(record);
    const completeness = assessCompleteness(record);

    const warnings = [
        ...structure.issues,
        ...consistency.warnings
    ];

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
    } else if (!consistency.consistent) {
        status = "consistency_warning";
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
        consistency,
        completeness,

        warnings,

        checkedAt: new Date().toISOString(),

        note:
            "Báo cáo đánh giá cấu trúc, nguồn, mức độ đầy đủ " +
            "và sự tương đồng. Không chứng minh thông tin là sự thật."
    };

    saveReport(report);

    return {
        success: true,
        report
    };
}


/* =====================================================
   13. FREE TEXT ANALYSIS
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

    const numbers = content.match(
        /-?\d+(?:[.,]\d+)?/g
    ) || [];

    const hasUrl = /https?:\/\/\S+/i.test(content);

    const hasCitation = /\[[^\]]+\]|\([^)]*,\s*\d{4}\)/.test(
        content
    );

    return {
        success: true,

        length: content.length,

        wordCount: content.split(/\s+/).length,

        keywordCount: keywords.length,

        keywords: keywords.slice(0, 50),

        numberCount: numbers.length,

        numbers: numbers.slice(0, 50),

        hasUrl,
        hasCitation,

        hasContent: true,

        verificationStatus: "not_fact_checked",

        warning:
            "Phân tích văn bản không đồng nghĩa với xác minh tính chính xác."
    };
}


/* =====================================================
   14. UNIFIED VERIFICATION
===================================================== */

function verifyData(data = {}) {
    const structure = checkStructure(data);
    const source = checkSource(data);
    const consistency = checkConsistency(data);
    const completeness = assessCompleteness(data);
    const similar = findSimilarKnowledge(data);

    const warnings = [
        ...structure.issues,
        ...consistency.warnings
    ];

    if (!source.hasSource) {
        warnings.push(source.message);
    }

    if (similar.length) {
        warnings.push(
            "Có thể tồn tại dữ liệu trùng lặp."
        );
    }

    let status = "needs_human_review";

    if (!structure.valid) {
        status = "invalid_structure";
    } else if (!source.hasSource) {
        status = "needs_source";
    } else if (similar.length) {
        status = "possible_duplicate";
    } else if (!consistency.consistent) {
        status = "consistency_warning";
    } else {
        status = "structurally_valid";
    }

    const report = {
        id: createId(),
        status,
        structure,
        source,
        consistency,
        completeness,
        similarKnowledge: similar,
        warnings,
        checkedAt: new Date().toISOString(),

        factualAccuracy: "not_verified",

        note:
            "Hệ thống chưa thực hiện đối chiếu với nguồn độc lập."
    };

    saveReport(report);

    return {
        success: true,
        report
    };
}


/* =====================================================
   15. REPORT STORAGE
===================================================== */

function saveReport(report) {
    if (!report || !report.id) {
        throw new Error("Báo cáo không hợp lệ.");
    }

    if (verificationReports.size >= CONFIG.maxReports) {
        const oldestId =
            verificationReports.keys().next().value;

        verificationReports.delete(oldestId);
    }

    verificationReports.set(report.id, report);

    return report;
}


/* =====================================================
   16. GET REPORT
===================================================== */

function getVerificationReport(id) {
    return verificationReports.get(id) || null;
}


/* =====================================================
   17. LIST REPORTS
===================================================== */

function listVerificationReports(options = {}) {
    const limit = Math.max(
        1,
        Math.min(
            Number(options.limit) || 50,
            CONFIG.maxReportLimit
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

    if (options.knowledgeId) {
        reports = reports.filter(
            item => item.knowledgeId === options.knowledgeId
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
   18. STATISTICS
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
        consistencyWarning: 0,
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

            case "consistency_warning":
                stats.consistencyWarning++;
                break;

            default:
                stats.needsHumanReview++;
        }
    }

    return stats;
}


/* =====================================================
   19. SYSTEM STATUS
===================================================== */

function getVerificationStatus() {
    return {
        name: "AI UNIVERSE Verification Engine",

        version: "2.0.0",

        active: true,

        capabilities: {
            structureChecking: true,
            sourceChecking: true,
            similarityDetection: true,
            consistencyChecking: true,
            completenessAssessment: true,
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
   20. DELETE REPORT
===================================================== */

function deleteVerificationReport(id) {
    return verificationReports.delete(id);
}


/* =====================================================
   21. CLEAR REPORTS
===================================================== */

function clearVerificationReports() {
    const deleted = verificationReports.size;

    verificationReports.clear();

    return {
        success: true,
        deleted
    };
}


/* =====================================================
   22. EXPORT
===================================================== */

module.exports = {
    // API cũ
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
    clearVerificationReports,

    // API mới
    checkConsistency,
    assessCompleteness,
    verifyData,
    saveReport,

    // Configuration
    CONFIG
};