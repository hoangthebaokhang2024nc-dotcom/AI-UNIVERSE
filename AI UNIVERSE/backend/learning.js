"use strict";

/* =====================================================
   AI UNIVERSE
   LEARNING SYSTEM
   Version 1.0.0
===================================================== */

const knowledge = require("./knowledge");


/* =====================================================
   1. CONFIGURATION
===================================================== */

const CONFIG = {

    version: "1.0.0",

    maxFeedback: 5000,

    maxLearningRecords: 5000,

    maxTextLength: 12000

};


/* =====================================================
   2. STORAGE
===================================================== */

const feedbackStore = new Map();

const learningStore = new Map();


/* =====================================================
   3. LEARNING STATUS
===================================================== */

const learningStatuses = {

    pending: "Chờ xác minh",

    reviewed: "Đã xem xét",

    approved: "Đã xác nhận",

    rejected: "Bị từ chối"

};


/* =====================================================
   4. VALIDATE TEXT
===================================================== */

function validateText(value, fieldName) {

    if (
        typeof value !== "string" ||
        !value.trim()
    ) {

        throw new Error(
            `${fieldName} không được để trống.`
        );

    }

    const clean = value.trim();

    if (clean.length > CONFIG.maxTextLength) {

        throw new Error(
            `${fieldName} vượt quá giới hạn.`
        );

    }

    return clean;

}


/* =====================================================
   5. RECORD FEEDBACK
===================================================== */

function recordFeedback({

    conversationId = null,

    requestId = null,

    message,

    response,

    rating,

    comment = ""

}) {

    if (feedbackStore.size >= CONFIG.maxFeedback) {

        throw new Error("Kho phản hồi đã đạt giới hạn.");

    }

    const cleanMessage = validateText(
        message,
        "Nội dung yêu cầu"
    );

    const cleanResponse = validateText(
        response,
        "Nội dung phản hồi"
    );

    if (![1, 2, 3, 4, 5].includes(Number(rating))) {

        throw new Error("Đánh giá phải từ 1 đến 5.");

    }

    if (typeof comment !== "string") {

        throw new Error("Nhận xét không hợp lệ.");

    }

    const id =

        "FB-" +

        Date.now().toString(36) +

        "-" +

        Math.random().toString(36).substring(2, 8);


    const record = {

        id,

        conversationId,

        requestId,

        message: cleanMessage,

        response: cleanResponse,

        rating: Number(rating),

        comment: comment.trim().slice(0, 2000),

        createdAt: new Date().toISOString()

    };


    feedbackStore.set(id, record);

    return record;

}


/* =====================================================
   6. CREATE LEARNING RECORD
===================================================== */

function createLearningRecord({

    title,

    content,

    category = "general",

    tags = [],

    source = "",

    feedbackId = null

}) {

    if (learningStore.size >= CONFIG.maxLearningRecords) {

        throw new Error("Kho học hỏi đã đạt giới hạn.");

    }

    const cleanTitle = validateText(
        title,
        "Tiêu đề"
    );

    const cleanContent = validateText(
        content,
        "Nội dung"
    );

    const id =

        "LR-" +

        Date.now().toString(36) +

        "-" +

        Math.random().toString(36).substring(2, 8);


    const record = {

        id,

        title: cleanTitle,

        content: cleanContent,

        category,

        tags,

        source,

        feedbackId,

        status: "pending",

        statusName: learningStatuses.pending,

        reviewHistory: [],

        createdAt: new Date().toISOString(),

        updatedAt: new Date().toISOString()

    };


    learningStore.set(id, record);

    return record;

}


/* =====================================================
   7. REVIEW LEARNING
===================================================== */

function reviewLearning(id, decision, reviewer = "system") {

    const record = learningStore.get(id);

    if (!record) {

        throw new Error("Không tìm thấy dữ liệu học hỏi.");

    }

    if (!learningStatuses[decision]) {

        throw new Error("Trạng thái xác minh không hợp lệ.");

    }

    if (
        decision !== "approved" &&
        decision !== "rejected" &&
        decision !== "reviewed"
    ) {

        throw new Error("Không thể sử dụng trạng thái này.");

    }


    record.status = decision;

    record.statusName = learningStatuses[decision];

    record.updatedAt = new Date().toISOString();


    record.reviewHistory.push({

        decision,

        reviewer: String(reviewer).slice(0, 100),

        reviewedAt: new Date().toISOString()

    });


    // Chỉ thêm vào kho tri thức khi được xác nhận.

    if (decision === "approved") {

        if (!record.knowledgeId) {

            const savedKnowledge = knowledge.addKnowledge({

                title: record.title,

                content: record.content,

                category: record.category,

                tags: record.tags,

                source: record.source

            });

            record.knowledgeId = savedKnowledge.id;

        }

    }


    // Nếu bị từ chối sau khi đã được xác nhận,
    // gỡ kiến thức tương ứng khỏi kho tri thức.

    if (
        decision === "rejected" &&
        record.knowledgeId
    ) {

        knowledge.deleteKnowledge(record.knowledgeId);

        record.knowledgeId = null;

    }


    learningStore.set(id, record);

    return record;

}


/* =====================================================
   8. GET LEARNING RECORD
===================================================== */

function getLearningRecord(id) {

    return learningStore.get(id) || null;

}


/* =====================================================
   9. LIST LEARNING RECORDS
===================================================== */

function listLearningRecords(options = {}) {

    const status = options.status || null;

    const limit = Math.min(

        Math.max(Number(options.limit) || 50, 1),

        100

    );


    let results = Array.from(
        learningStore.values()
    );


    if (status) {

        results = results.filter(
            item => item.status === status
        );

    }


    return results

        .sort((a, b) => {

            return new Date(b.updatedAt) -
                new Date(a.updatedAt);

        })

        .slice(0, limit);

}


/* =====================================================
   10. DELETE LEARNING RECORD
===================================================== */

function deleteLearningRecord(id) {

    const record = learningStore.get(id);

    if (!record) return false;


    if (record.knowledgeId) {

        knowledge.deleteKnowledge(
            record.knowledgeId
        );

    }


    return learningStore.delete(id);

}


/* =====================================================
   11. FEEDBACK STATISTICS
===================================================== */

function getFeedbackStats() {

    const records = Array.from(
        feedbackStore.values()
    );

    const total = records.length;

    const averageRating = total

        ? records.reduce(
            (sum, item) => sum + item.rating,
            0
        ) / total

        : 0;


    return {

        totalFeedback: total,

        averageRating: Number(
            averageRating.toFixed(2)
        ),

        ratings: {

            one: records.filter(
                item => item.rating === 1
            ).length,

            two: records.filter(
                item => item.rating === 2
            ).length,

            three: records.filter(
                item => item.rating === 3
            ).length,

            four: records.filter(
                item => item.rating === 4
            ).length,

            five: records.filter(
                item => item.rating === 5
            ).length

        }

    };

}


/* =====================================================
   12. LEARNING STATISTICS
===================================================== */

function getLearningStats() {

    const records = Array.from(
        learningStore.values()
    );

    return {

        totalRecords: records.length,

        pending: records.filter(
            item => item.status === "pending"
        ).length,

        reviewed: records.filter(
            item => item.status === "reviewed"
        ).length,

        approved: records.filter(
            item => item.status === "approved"
        ).length,

        rejected: records.filter(
            item => item.status === "rejected"
        ).length,

        feedback: getFeedbackStats(),

        knowledge: knowledge.getKnowledgeStats()

    };

}


/* =====================================================
   13. SYSTEM STATUS
===================================================== */

function getLearningStatus() {

    return {

        name: "Learning System",

        version: CONFIG.version,

        status: "online",

        automaticTraining: false,

        humanReview: true,

        knowledgeIntegration: true,

        statistics: getLearningStats()

    };

}


/* =====================================================
   14. EXPORT
===================================================== */

module.exports = {

    recordFeedback,

    createLearningRecord,

    reviewLearning,

    getLearningRecord,

    listLearningRecords,

    deleteLearningRecord,

    getFeedbackStats,

    getLearningStats,

    getLearningStatus

};