"use strict";

/* =====================================================
   1. DANH SÁCH LĨNH VỰC
===================================================== */

const categories = {

    reasoning: {
        name: "Toán học và suy luận",
        keywords: [
            "toán", "tính toán", "giải toán",
            "phương trình", "đạo hàm", "tích phân",
            "hình học", "vector", "vectơ",
            "logic", "suy luận", "chứng minh",
            "xác suất", "thống kê", "đại số"
        ]
    },

    writing: {
        name: "Văn học và sáng tạo",
        keywords: [
            "viết văn", "sáng tác", "viết truyện",
            "bài thơ", "kịch bản", "tiểu thuyết",
            "biên tập", "phân tích tác phẩm",
            "nghị luận", "nhân vật", "cốt truyện"
        ]
    },

    coding: {
        name: "Lập trình",
        keywords: [
            "lập trình", "viết code", "javascript",
            "python", "html", "css", "debug",
            "website", "phần mềm", "thuật toán",
            "cơ sở dữ liệu", "database", "api"
        ]
    },

    research: {
        name: "Nghiên cứu",
        keywords: [
            "nghiên cứu", "tìm kiếm", "thông tin",
            "phân tích", "nguồn", "tài liệu tham khảo",
            "so sánh", "đánh giá", "khảo sát",
            "lịch sử", "khoa học"
        ]
    },

    document: {
        name: "Xử lý tài liệu",
        keywords: [
            "pdf", "tóm tắt tài liệu",
            "đọc tài liệu", "phân tích file",
            "văn bản", "tệp tin", "docx",
            "excel", "word", "báo cáo"
        ]
    },

    media: {
        name: "Đa phương tiện",
        keywords: [
            "tạo ảnh", "tạo hình ảnh",
            "tạo video", "tạo nhạc",
            "sáng tác nhạc", "âm thanh",
            "chỉnh sửa ảnh", "thiết kế",
            "đồ họa", "animation"
        ]
    }

};


/* =====================================================
   2. CHUẨN HÓA NỘI DUNG
===================================================== */

function normalizeText(message) {

    return String(message || "")
        .toLowerCase()
        .normalize("NFC")
        .trim();

}


/* =====================================================
   3. TÍNH ĐIỂM TỪNG LĨNH VỰC
===================================================== */

function calculateScores(message) {

    const text = normalizeText(message);

    const scores = {};

    for (const category in categories) {

        scores[category] = 0;

        const keywords = categories[category].keywords;

        for (const keyword of keywords) {

            if (text.includes(keyword)) {

                scores[category]++;

            }

        }

    }

    return scores;

}


/* =====================================================
   4. NHẬN DIỆN NHIỀU LĨNH VỰC
===================================================== */

function detectTasks(message) {

    const scores = calculateScores(message);

    const detected = Object.keys(scores)

        .filter(category => scores[category] > 0)

        .sort((a, b) => scores[b] - scores[a])

        .map(category => ({

            id: category,

            name: categories[category].name,

            score: scores[category]

        }));

    return detected;

}


/* =====================================================
   5. CHỌN LĨNH VỰC CHÍNH
===================================================== */

function detectTask(message, selectedMode = "auto") {

    if (
        selectedMode !== "auto" &&
        categories[selectedMode]
    ) {

        return selectedMode;

    }

    const detected = detectTasks(message);

    if (detected.length === 0) {

        return "general";

    }

    return detected[0].id;

}


/* =====================================================
   6. PHÂN TÍCH TOÀN BỘ YÊU CẦU
===================================================== */

function analyzeTasks(message, selectedMode = "auto") {

    const detected = detectTasks(message);

    const primary = detectTask(message, selectedMode);

    return {

        primaryTask: primary,

        tasks: detected,

        totalTasks: detected.length,

        isMultiDomain: detected.length > 1

    };

}


/* =====================================================
   7. XUẤT HỆ THỐNG
===================================================== */

module.exports = {

    categories,

    detectTask,

    detectTasks,

    analyzeTasks,

    calculateScores

};