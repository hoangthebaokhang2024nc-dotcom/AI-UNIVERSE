"use strict";

/* =====================================================
   AI UNIVERSE
   LEARNING ENGINE MAX
   Version 2.0.0
===================================================== */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const knowledge = require("./knowledge");


/* =====================================================
   1. CONFIGURATION
===================================================== */

const CONFIG = Object.freeze({

    version: "2.0.0",

    maxFeedback: 5000,

    maxLearningRecords: 5000,

    maxTextLength: 12000,

    maxTitleLength: 300,

    maxTags: 30,

    maxTagLength: 100,

    maxCommentLength: 3000,

    maxHistory: 100,

    maxListLimit: 100,

    storageFile:
        process.env.LEARNING_FILE_PATH ||
        path.join(__dirname, "data", "learning.json")

});


/* =====================================================
   2. DATABASE
===================================================== */

const feedbackStore = new Map();

const learningStore = new Map();

let storageAvailable = true;

let lastStorageError = null;


/* =====================================================
   3. UTILITIES
===================================================== */

function generateId(prefix = "LRN") {

    return (
        prefix +
        "-" +
        Date.now().toString(36) +
        "-" +
        crypto.randomBytes(8).toString("hex")
    );

}


function cloneData(data) {

    if (data === undefined || data === null) {
        return data;
    }

    return JSON.parse(JSON.stringify(data));

}


function cleanText(value, maxLength) {

    if (typeof value !== "string") {
        return "";
    }

    return value
        .normalize("NFC")
        .trim()
        .slice(0, maxLength);

}


function cleanTags(tags) {

    if (!Array.isArray(tags)) {
        return [];
    }

    return [
        ...new Set(

            tags

                .filter(tag => typeof tag === "string")

                .map(tag => cleanText(
                    tag,
                    CONFIG.maxTagLength
                ))

                .filter(Boolean)

        )

    ].slice(0, CONFIG.maxTags);

}


function cleanDate(value) {

    if (typeof value !== "string") {
        return new Date().toISOString();
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return new Date().toISOString();
    }

    return date.toISOString();

}


function cleanRating(value) {

    const rating = Number(value);

    if (!Number.isFinite(rating)) {
        return null;
    }

    if (rating < 1 || rating > 5) {
        return null;
    }

    return rating;

}


function normalizeDecision(decision) {

    const value = String(decision || "")
        .trim()
        .toLowerCase();

    const aliases = {

        approve: "approved",

        approved: "approved",

        accept: "approved",

        accepted: "approved",

        reject: "rejected",

        rejected: "rejected",

        deny: "rejected",

        denied: "rejected",

        review: "reviewed",

        reviewed: "reviewed",

        pending: "pending"

    };

    return aliases[value] || null;

}


function createHistoryEntry(action, reviewer, details = {}) {

    return {

        id: generateId("HIS"),

        action,

        reviewer: cleanText(
            reviewer || "system",
            100
        ),

        details,

        timestamp: new Date().toISOString()

    };

}


/* =====================================================
   4. FEEDBACK VALIDATION
===================================================== */

function validateFeedback(input) {

    if (
        !input ||
        typeof input !== "object" ||
        Array.isArray(input)
    ) {
        throw new Error("Dữ liệu phản hồi không hợp lệ.");
    }

    const message = cleanText(
        input.message,
        CONFIG.maxTextLength
    );

    const response = cleanText(
        input.response,
        CONFIG.maxTextLength
    );

    const comment = cleanText(
        input.comment,
        CONFIG.maxCommentLength
    );

    if (!message && !response && !comment) {

        throw new Error(
            "Phản hồi phải có ít nhất một nội dung."
        );

    }

    const rating = cleanRating(input.rating);

    if (
        input.rating !== undefined &&
        input.rating !== null &&
        rating === null
    ) {

        throw new Error(
            "Điểm đánh giá phải nằm trong khoảng 1 đến 5."
        );

    }

    return {

        conversationId: cleanText(
            input.conversationId,
            200
        ),

        requestId: cleanText(
            input.requestId,
            200
        ),

        message,

        response,

        rating,

        comment

    };

}


/* =====================================================
   5. LEARNING VALIDATION
===================================================== */

function validateLearningRecord(input) {

    if (
        !input ||
        typeof input !== "object" ||
        Array.isArray(input)
    ) {

        throw new Error(
            "Dữ liệu học tập không hợp lệ."
        );

    }

    const title = cleanText(
        input.title,
        CONFIG.maxTitleLength
    );

    const content = cleanText(
        input.content,
        CONFIG.maxTextLength
    );

    if (!title) {

        throw new Error(
            "Tiêu đề bản ghi không được để trống."
        );

    }

    if (!content) {

        throw new Error(
            "Nội dung bản ghi không được để trống."
        );

    }

    return {

        title,

        content,

        category: cleanText(
            input.category || "general",
            100
        ) || "general",

        tags: cleanTags(input.tags),

        source: cleanText(
            input.source,
            500
        ),

        feedbackId: cleanText(
            input.feedbackId,
            200
        )

    };

}


/* =====================================================
   6. FEEDBACK MANAGEMENT
===================================================== */

function recordFeedback(input = {}) {

    const data = validateFeedback(input);

    if (feedbackStore.size >= CONFIG.maxFeedback) {

        throw new Error(
            "Kho phản hồi đã đạt giới hạn."
        );

    }

    const feedback = {

        id: generateId("FDB"),

        ...data,

        status: "received",

        createdAt: new Date().toISOString()

    };

    feedbackStore.set(
        feedback.id,
        feedback
    );

    saveStorage();

    return cloneData(feedback);

}


function getFeedback(feedbackId) {

    const feedback = feedbackStore.get(feedbackId);

    return feedback
        ? cloneData(feedback)
        : null;

}


function listFeedback(options = {}) {

    const limit = Math.min(

        Math.max(
            Number(options.limit) || 20,
            1
        ),

        CONFIG.maxListLimit

    );

    const offset = Math.max(
        Math.floor(Number(options.offset) || 0),
        0
    );

    let results = Array.from(
        feedbackStore.values()
    );

    if (options.rating !== undefined) {

        const rating = Number(options.rating);

        results = results.filter(
            item => item.rating === rating
        );

    }

    if (options.conversationId) {

        results = results.filter(
            item =>
                item.conversationId === options.conversationId
        );

    }

    results.sort((a, b) => {

        return new Date(b.createdAt) -
            new Date(a.createdAt);

    });

    return results
        .slice(offset, offset + limit)
        .map(cloneData);

}


function deleteFeedback(feedbackId) {

    const deleted = feedbackStore.delete(feedbackId);

    if (deleted) {
        saveStorage();
    }

    return deleted;

}


/* =====================================================
   7. CREATE LEARNING RECORD
===================================================== */

function createLearningRecord(input = {}) {

    const data = validateLearningRecord(input);

    if (
        learningStore.size >=
        CONFIG.maxLearningRecords
    ) {

        throw new Error(
            "Kho dữ liệu học tập đã đạt giới hạn."
        );

    }

    if (data.feedbackId) {

        if (!feedbackStore.has(data.feedbackId)) {

            throw new Error(
                "Không tìm thấy phản hồi liên kết."
            );

        }

    }

    const normalizedContent = data.content
        .toLowerCase()
        .replace(/\s+/g, " ")
        .trim();

    const duplicate = Array.from(
        learningStore.values()
    ).find(record => {

        return (
            record.category === data.category &&
            record.content.toLowerCase()
                .replace(/\s+/g, " ")
                .trim() === normalizedContent
        );

    });

    if (duplicate) {

        return {

            success: false,

            duplicate: true,

            message: "Bản ghi tương tự đã tồn tại.",

            record: cloneData(duplicate)

        };

    }

    const now = new Date().toISOString();

    const record = {

        id: generateId("LRN"),

        ...data,

        status: "pending",

        knowledgeId: null,

        reviewHistory: [],

        createdAt: now,

        updatedAt: now

    };

    record.reviewHistory.push(
        createHistoryEntry(
            "created",
            "system"
        )
    );

    learningStore.set(
        record.id,
        record
    );

    saveStorage();

    return {

        success: true,

        duplicate: false,

        record: cloneData(record)

    };

}


/* =====================================================
   8. GET LEARNING RECORD
===================================================== */

function getLearningRecord(id) {

    const record = learningStore.get(id);

    return record
        ? cloneData(record)
        : null;

}


/* =====================================================
   9. LIST LEARNING RECORDS
===================================================== */

function listLearningRecords(options = {}) {

    const limit = Math.min(

        Math.max(
            Number(options.limit) || 20,
            1
        ),

        CONFIG.maxListLimit

    );

    const offset = Math.max(
        Math.floor(Number(options.offset) || 0),
        0
    );

    let results = Array.from(
        learningStore.values()
    );

    if (options.status) {

        results = results.filter(
            record => record.status === options.status
        );

    }

    if (options.category) {

        results = results.filter(
            record => record.category === options.category
        );

    }

    if (options.tag) {

        results = results.filter(
            record => record.tags.includes(options.tag)
        );

    }

    if (options.search) {

        const query = String(options.search)
            .normalize("NFC")
            .toLowerCase()
            .trim();

        results = results.filter(record => {

            return (

                record.title.toLowerCase().includes(query) ||

                record.content.toLowerCase().includes(query) ||

                record.tags.some(tag =>
                    tag.toLowerCase().includes(query)
                )

            );

        });

    }

    results.sort((a, b) => {

        return new Date(b.updatedAt) -
            new Date(a.updatedAt);

    });

    return results
        .slice(offset, offset + limit)
        .map(cloneData);

}


/* =====================================================
   10. REVIEW LEARNING
===================================================== */

function reviewLearning(
    id,
    decision,
    reviewer = "system"
) {

    const record = learningStore.get(id);

    if (!record) {

        throw new Error(
            "Không tìm thấy bản ghi học tập."
        );

    }

    const nextStatus = normalizeDecision(decision);

    if (!nextStatus) {

        throw new Error(
            "Quyết định kiểm duyệt không hợp lệ."
        );

    }

    if (record.status === "approved") {

        if (nextStatus !== "approved") {

            throw new Error(
                "Bản ghi đã được phê duyệt. Không thể thay đổi trạng thái trực tiếp."
            );

        }

        return cloneData(record);

    }

    if (
        record.status === "rejected" &&
        nextStatus === "approved"
    ) {

        throw new Error(
            "Bản ghi bị từ chối không thể tự động phê duyệt lại."
        );

    }

    if (record.status === nextStatus) {
        return cloneData(record);
    }

    let knowledgeId = record.knowledgeId;

    /*
       Chỉ chuyển dữ liệu sang Knowledge
       khi bản ghi được phê duyệt.
    */

    if (nextStatus === "approved") {

        const knowledgeRecord = knowledge.addKnowledge({

            title: record.title,

            content: record.content,

            category: record.category,

            tags: record.tags,

            source: record.source || "AI UNIVERSE LEARNING",

            metadata: {

                learningRecordId: record.id,

                feedbackId: record.feedbackId,

                approvedBy: reviewer,

                approvedAt: new Date().toISOString()

            }

        });

        if (
            !knowledgeRecord ||
            !knowledgeRecord.id
        ) {

            throw new Error(
                "Không thể chuyển dữ liệu sang Knowledge."
            );

        }

        knowledgeId = knowledgeRecord.id;

    }

    record.status = nextStatus;

    record.knowledgeId = knowledgeId;

    record.updatedAt = new Date().toISOString();

    record.reviewHistory.push(

        createHistoryEntry(

            nextStatus,

            reviewer,

            {
                knowledgeId
            }

        )

    );

    if (
        record.reviewHistory.length >
        CONFIG.maxHistory
    ) {

        record.reviewHistory =
            record.reviewHistory.slice(
                -CONFIG.maxHistory
            );

    }

    saveStorage();

    return cloneData(record);

}


/* =====================================================
   11. DELETE LEARNING RECORD
===================================================== */

function deleteLearningRecord(id) {

    const record = learningStore.get(id);

    if (!record) {
        return false;
    }

    /*
       Không tự động xóa kiến thức đã được duyệt.
       Knowledge có thể đang được module khác sử dụng.
    */

    learningStore.delete(id);

    saveStorage();

    return true;

}


/* =====================================================
   12. FEEDBACK STATISTICS
===================================================== */

function getFeedbackStats() {

    const records = Array.from(
        feedbackStore.values()
    );

    const ratings = records
        .map(item => item.rating)
        .filter(Number.isFinite);

    const averageRating = ratings.length

        ? ratings.reduce(
            (sum, rating) => sum + rating,
            0
        ) / ratings.length

        : 0;

    return {

        total: records.length,

        rated: ratings.length,

        averageRating: Number(
            averageRating.toFixed(2)
        ),

        ratingDistribution: {

            1: ratings.filter(x => x === 1).length,

            2: ratings.filter(x => x === 2).length,

            3: ratings.filter(x => x === 3).length,

            4: ratings.filter(x => x === 4).length,

            5: ratings.filter(x => x === 5).length

        }

    };

}


/* =====================================================
   13. LEARNING STATISTICS
===================================================== */

function getLearningStats() {

    const records = Array.from(
        learningStore.values()
    );

    const knowledgeStats =
        knowledge.getKnowledgeStats();

    return {

        total: records.length,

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

        linkedToKnowledge: records.filter(
            item => Boolean(item.knowledgeId)
        ).length,

        knowledge: knowledgeStats

    };

}


/* =====================================================
   14. PERSISTENT STORAGE
===================================================== */

function saveStorage() {

    try {

        const directory = path.dirname(
            CONFIG.storageFile
        );

        fs.mkdirSync(directory, {
            recursive: true
        });

        const data = {

            system: "AI UNIVERSE LEARNING ENGINE",

            version: CONFIG.version,

            savedAt: new Date().toISOString(),

            feedback: Array.from(
                feedbackStore.values()
            ),

            learning: Array.from(
                learningStore.values()
            )

        };

        const temporaryFile =
            CONFIG.storageFile +
            "." +
            crypto.randomBytes(4).toString("hex") +
            ".tmp";

        fs.writeFileSync(

            temporaryFile,

            JSON.stringify(data, null, 2),

            "utf8"

        );

        fs.renameSync(
            temporaryFile,
            CONFIG.storageFile
        );

        storageAvailable = true;

        lastStorageError = null;

        return true;

    }

    catch (error) {

        storageAvailable = false;

        lastStorageError = error.message;

        return false;

    }

}


/* =====================================================
   15. LOAD STORAGE
===================================================== */

function loadStorage() {

    try {

        if (!fs.existsSync(CONFIG.storageFile)) {

            saveStorage();

            return true;

        }

        const raw = fs.readFileSync(
            CONFIG.storageFile,
            "utf8"
        );

        const data = JSON.parse(raw);

        if (!data || typeof data !== "object") {

            throw new Error(
                "Dữ liệu Learning không hợp lệ."
            );

        }

        feedbackStore.clear();

        learningStore.clear();

        if (Array.isArray(data.feedback)) {

            for (const item of data.feedback.slice(
                -CONFIG.maxFeedback
            )) {

                if (
                    !item ||
                    typeof item.id !== "string"
                ) {
                    continue;
                }

                feedbackStore.set(
                    item.id,
                    {

                        ...item,

                        rating: cleanRating(item.rating),

                        createdAt: cleanDate(item.createdAt)

                    }
                );

            }

        }

        if (Array.isArray(data.learning)) {

            for (const item of data.learning.slice(
                -CONFIG.maxLearningRecords
            )) {

                if (
                    !item ||
                    typeof item.id !== "string"
                ) {
                    continue;
                }

                const validated = validateLearningRecord(item);

                const allowedStatuses = [
                    "pending",
                    "reviewed",
                    "approved",
                    "rejected"
                ];

                const status = allowedStatuses.includes(
                    item.status
                )
                    ? item.status
                    : "pending";

                learningStore.set(

                    item.id,

                    {

                        id: item.id,

                        ...validated,

                        status,

                        knowledgeId:
                            typeof item.knowledgeId === "string"
                                ? item.knowledgeId
                                : null,

                        reviewHistory:
                            Array.isArray(item.reviewHistory)
                                ? item.reviewHistory
                                    .slice(-CONFIG.maxHistory)
                                : [],

                        createdAt: cleanDate(item.createdAt),

                        updatedAt: cleanDate(item.updatedAt)

                    }

                );

            }

        }

        storageAvailable = true;

        lastStorageError = null;

        return true;

    }

    catch (error) {

        storageAvailable = false;

        lastStorageError = error.message;

        return false;

    }

}


/* =====================================================
   16. LEARNING STATUS
===================================================== */

function getLearningStatus() {

    return {

        name: "AI UNIVERSE LEARNING ENGINE MAX",

        version: CONFIG.version,

        status: "online",

        feedbackStorage: feedbackStore.size,

        learningStorage: learningStore.size,

        storageAvailable,

        storageFile: CONFIG.storageFile,

        storageError: lastStorageError,

        automaticTraining: false,

        humanReview: true,

        knowledgeIntegration:
            typeof knowledge.addKnowledge === "function",

        capabilities: getLearningCapabilities()

    };

}


/* =====================================================
   17. CAPABILITIES
===================================================== */

function getLearningCapabilities() {

    return [

        "feedback_collection",

        "feedback_retrieval",

        "feedback_search",

        "feedback_statistics",

        "learning_record_creation",

        "learning_record_retrieval",

        "learning_record_search",

        "learning_record_filtering",

        "learning_record_pagination",

        "learning_record_deletion",

        "human_review",

        "approval_workflow",

        "rejection_workflow",

        "review_history",

        "duplicate_detection",

        "knowledge_integration",

        "persistent_json_storage",

        "automatic_data_recovery",

        "input_validation",

        "learning_statistics"

    ];

}


/* =====================================================
   18. EXPORT
===================================================== */

module.exports = {

    CONFIG,

    recordFeedback,

    getFeedback,

    listFeedback,

    deleteFeedback,

    createLearningRecord,

    getLearningRecord,

    listLearningRecords,

    reviewLearning,

    deleteLearningRecord,

    getFeedbackStats,

    getLearningStats,

    getLearningStatus,

    getLearningCapabilities

};


/* =====================================================
   19. INITIALIZE
===================================================== */

loadStorage();