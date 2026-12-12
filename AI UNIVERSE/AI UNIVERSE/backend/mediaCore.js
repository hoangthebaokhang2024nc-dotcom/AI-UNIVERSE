"use strict";

/* =========================================================
   AI UNIVERSE - MEDIA CORE
   Quản lý hình ảnh, âm thanh, video và đa phương tiện.

   Đây là lớp quản lý và điều phối.
   Muốn xử lý nội dung thực tế cần đăng ký provider.
========================================================= */

const crypto = require("crypto");

/* =========================================================
   1. CONFIGURATION
========================================================= */

const CONFIG = {
    maxJobs: 500,
    maxHistory: 300,
    maxProviders: 100,
    maxFileSize: 100 * 1024 * 1024,
    maxTextLength: 20000,
    jobTimeout: 120000
};

const MEDIA_TYPES = [
    "image",
    "audio",
    "video",
    "document",
    "animation",
    "unknown"
];

const SUPPORTED_ACTIONS = [
    "analyze",
    "describe",
    "generate",
    "edit",
    "convert",
    "compress",
    "transcribe",
    "summarize",
    "extract_audio",
    "extract_frames",
    "translate",
    "enhance"
];

/* =========================================================
   2. STORAGE
========================================================= */

const jobs = new Map();
const providers = new Map();
const history = [];

const activeJobs = new Set();

/* =========================================================
   3. UTILITIES
========================================================= */

function createId(prefix = "media") {
    return `${prefix}_${crypto.randomUUID()}`;
}

function clone(value) {
    if (value === undefined) return undefined;
    return JSON.parse(JSON.stringify(value));
}

function addHistory(action, details = {}) {
    history.unshift({
        id: createId("history"),
        action,
        details: clone(details),
        timestamp: new Date().toISOString()
    });

    if (history.length > CONFIG.maxHistory) {
        history.length = CONFIG.maxHistory;
    }
}

function validateString(value, label, maxLength = 500) {
    if (
        typeof value !== "string" ||
        !value.trim() ||
        value.length > maxLength
    ) {
        throw new Error(`${label} không hợp lệ.`);
    }

    return value.trim();
}

/* =========================================================
   4. MEDIA TYPE DETECTION
========================================================= */

const MIME_TYPES = {
    image: [
        "image/png",
        "image/jpeg",
        "image/webp",
        "image/gif",
        "image/svg+xml"
    ],

    audio: [
        "audio/mpeg",
        "audio/wav",
        "audio/ogg",
        "audio/mp4",
        "audio/webm"
    ],

    video: [
        "video/mp4",
        "video/webm",
        "video/quicktime",
        "video/x-matroska"
    ],

    document: [
        "application/pdf",
        "text/plain",
        "application/msword",
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ]
};

function detectMediaType(file = {}) {
    const mime = String(file.mimeType || "").toLowerCase();

    for (const [type, mimeList] of Object.entries(MIME_TYPES)) {
        if (mimeList.includes(mime)) {
            return type;
        }
    }

    const filename = String(file.filename || "").toLowerCase();

    const extension = filename.includes(".")
        ? filename.split(".").pop()
        : "";

    const extensions = {
        image: ["png", "jpg", "jpeg", "webp", "gif", "svg"],
        audio: ["mp3", "wav", "ogg", "m4a", "aac", "webm"],
        video: ["mp4", "webm", "mov", "mkv"],
        document: ["pdf", "txt", "doc", "docx"]
    };

    for (const [type, list] of Object.entries(extensions)) {
        if (list.includes(extension)) {
            return type;
        }
    }

    if (mime.startsWith("image/")) return "image";
    if (mime.startsWith("audio/")) return "audio";
    if (mime.startsWith("video/")) return "video";

    return "unknown";
}

/* =========================================================
   5. MEDIA VALIDATION
========================================================= */

function validateMedia(file = {}) {
    const errors = [];

    if (!file.filename || typeof file.filename !== "string") {
        errors.push("Thiếu tên tệp.");
    }

    if (
        file.size !== undefined &&
        (
            !Number.isFinite(file.size) ||
            file.size < 0 ||
            file.size > CONFIG.maxFileSize
        )
    ) {
        errors.push("Kích thước tệp không hợp lệ.");
    }

    const type = detectMediaType(file);

    if (type === "unknown") {
        errors.push("Không nhận diện được định dạng.");
    }

    return {
        valid: errors.length === 0,
        errors,
        type,
        maxFileSize: CONFIG.maxFileSize
    };
}

/* =========================================================
   6. PROVIDER REGISTRY
========================================================= */

function registerProvider(options = {}) {
    const id = validateString(
        options.id,
        "Provider ID"
    );

    const name = validateString(
        options.name || id,
        "Provider name"
    );

    if (providers.has(id)) {
        throw new Error("Provider đã tồn tại.");
    }

    if (providers.size >= CONFIG.maxProviders) {
        throw new Error("Đã đạt giới hạn provider.");
    }

    const handler = options.handler;

    if (typeof handler !== "function") {
        throw new Error("Provider cần có handler hợp lệ.");
    }

    const types = Array.isArray(options.types)
        ? options.types.filter(type => MEDIA_TYPES.includes(type))
        : [];

    const actions = Array.isArray(options.actions)
        ? options.actions.filter(action =>
            SUPPORTED_ACTIONS.includes(action)
        )
        : [];

    const provider = {
        id,
        name,
        types,
        actions,
        enabled: options.enabled !== false,
        handler,
        createdAt: new Date().toISOString()
    };

    providers.set(id, provider);

    addHistory("PROVIDER_REGISTERED", {
        id,
        name
    });

    return {
        id,
        name,
        types,
        actions,
        enabled: provider.enabled
    };
}

function unregisterProvider(id) {
    const result = providers.delete(id);

    if (result) {
        addHistory("PROVIDER_REMOVED", { id });
    }

    return result;
}

function listProviders() {
    return Array.from(providers.values()).map(provider => ({
        id: provider.id,
        name: provider.name,
        types: [...provider.types],
        actions: [...provider.actions],
        enabled: provider.enabled
    }));
}

function setProviderEnabled(id, enabled) {
    const provider = providers.get(id);

    if (!provider) {
        throw new Error("Không tìm thấy provider.");
    }

    provider.enabled = Boolean(enabled);

    return {
        id,
        enabled: provider.enabled
    };
}

/* =========================================================
   7. PROVIDER SELECTION
========================================================= */

function selectProvider(type, action) {
    const candidates = Array.from(providers.values()).filter(
        provider =>
            provider.enabled &&
            provider.types.includes(type) &&
            provider.actions.includes(action)
    );

    return candidates.length > 0
        ? candidates[0]
        : null;
}

/* =========================================================
   8. JOB MANAGEMENT
========================================================= */

function createMediaJob(options = {}) {
    const action = validateString(
        options.action,
        "Action"
    );

    if (!SUPPORTED_ACTIONS.includes(action)) {
        throw new Error("Action chưa được hỗ trợ.");
    }

    const type = options.type || "unknown";

    if (!MEDIA_TYPES.includes(type)) {
        throw new Error("Media type không hợp lệ.");
    }

    if (jobs.size >= CONFIG.maxJobs) {
        const completed = Array.from(jobs.values())
            .filter(job =>
                ["completed", "failed", "cancelled"].includes(job.status)
            );

        for (const job of completed) {
            jobs.delete(job.id);

            if (jobs.size < CONFIG.maxJobs) break;
        }
    }

    if (jobs.size >= CONFIG.maxJobs) {
        throw new Error("Đã đạt giới hạn công việc.");
    }

    const job = {
        id: createId("job"),
        type,
        action,
        input: clone(options.input || {}),
        status: "pending",
        result: null,
        error: null,
        createdAt: new Date().toISOString(),
        startedAt: null,
        completedAt: null,
        providerId: null
    };

    jobs.set(job.id, job);

    addHistory("JOB_CREATED", {
        id: job.id,
        type,
        action
    });

    return clone(job);
}

/* =========================================================
   9. EXECUTE MEDIA JOB
========================================================= */

async function executeMediaJob(jobId) {
    const job = jobs.get(jobId);

    if (!job) {
        throw new Error("Không tìm thấy media job.");
    }

    if (job.status !== "pending") {
        throw new Error("Job không ở trạng thái chờ xử lý.");
    }

    if (activeJobs.has(jobId)) {
        throw new Error("Job đang được xử lý.");
    }

    const provider = selectProvider(job.type, job.action);

    if (!provider) {
        throw new Error(
            `Không có provider hỗ trợ ${job.type}/${job.action}.`
        );
    }

    activeJobs.add(jobId);

    job.status = "processing";
    job.startedAt = new Date().toISOString();
    job.providerId = provider.id;

    addHistory("JOB_STARTED", {
        jobId,
        providerId: provider.id
    });

    let timeoutId;

    try {
        const timeoutPromise = new Promise((_, reject) => {
            timeoutId = setTimeout(() => {
                reject(new Error("Media job đã quá thời gian."));
            }, CONFIG.jobTimeout);
        });

        const executionPromise = Promise.resolve().then(() =>
            provider.handler({
                jobId,
                type: job.type,
                action: job.action,
                input: clone(job.input)
            })
        );

        const result = await Promise.race([
            executionPromise,
            timeoutPromise
        ]);

        job.result = result === undefined
            ? null
            : result;

        job.status = "completed";
        job.completedAt = new Date().toISOString();

        addHistory("JOB_COMPLETED", {
            jobId,
            providerId: provider.id
        });

        return clone(job);

    } catch (error) {
        job.status = "failed";
        job.error = error.message;
        job.completedAt = new Date().toISOString();

        addHistory("JOB_FAILED", {
            jobId,
            error: error.message
        });

        throw error;

    } finally {
        clearTimeout(timeoutId);
        activeJobs.delete(jobId);
    }
}

/* =========================================================
   10. JOB QUERIES
========================================================= */

function getMediaJob(id) {
    const job = jobs.get(id);

    return job ? clone(job) : null;
}

function listMediaJobs(options = {}) {
    let result = Array.from(jobs.values());

    if (options.type) {
        result = result.filter(
            job => job.type === options.type
        );
    }

    if (options.status) {
        result = result.filter(
            job => job.status === options.status
        );
    }

    if (options.action) {
        result = result.filter(
            job => job.action === options.action
        );
    }

    const limit = Math.max(
        1,
        Math.min(Number(options.limit) || 50, CONFIG.maxJobs)
    );

    return result.slice(-limit).reverse().map(clone);
}

/* =========================================================
   11. CANCEL JOB
========================================================= */

function cancelMediaJob(id) {
    const job = jobs.get(id);

    if (!job) {
        throw new Error("Không tìm thấy job.");
    }

    if (job.status !== "pending") {
        return {
            success: false,
            message: "Chỉ có thể hủy job đang chờ."
        };
    }

    job.status = "cancelled";
    job.completedAt = new Date().toISOString();

    addHistory("JOB_CANCELLED", { id });

    return {
        success: true,
        job: clone(job)
    };
}

/* =========================================================
   12. TEXT MEDIA ANALYSIS
========================================================= */

function analyzeMediaRequest(text) {
    if (
        typeof text !== "string" ||
        !text.trim()
    ) {
        throw new Error("Nội dung phân tích không hợp lệ.");
    }

    const normalized = text.trim().slice(
        0,
        CONFIG.maxTextLength
    );

    const lower = normalized.toLowerCase();

    const keywords = {
        image: [
            "ảnh", "hình ảnh", "hình", "picture", "image"
        ],

        audio: [
            "âm thanh", "giọng nói", "audio", "sound", "mp3"
        ],

        video: [
            "video", "phim", "clip", "đoạn phim"
        ],

        document: [
            "pdf", "tài liệu", "document"
        ]
    };

    const detectedTypes = [];

    for (const [type, words] of Object.entries(keywords)) {
        if (words.some(word => lower.includes(word))) {
            detectedTypes.push(type);
        }
    }

    const detectedActions = {
        describe: ["mô tả", "miêu tả", "describe"],
        analyze: ["phân tích", "đánh giá", "analyze"],
        generate: ["tạo", "sáng tạo", "generate"],
        edit: ["chỉnh sửa", "sửa ảnh", "edit"],
        compress: ["nén", "giảm dung lượng"],
        transcribe: ["chuyển giọng nói", "ghi lời"],
        summarize: ["tóm tắt"],
        translate: ["dịch", "translate"],
        enhance: ["nâng cao chất lượng", "làm rõ"]
    };

    const actions = [];

    for (const [action, words] of Object.entries(detectedActions)) {
        if (words.some(word => lower.includes(word))) {
            actions.push(action);
        }
    }

    return {
        originalText: normalized,
        detectedTypes,
        detectedActions: actions,
        needsMediaInput: detectedTypes.length > 0,
        needsProvider: true,
        analyzedAt: new Date().toISOString()
    };
}

/* =========================================================
   13. MEDIA PIPELINE
========================================================= */

function createMediaPipeline(steps = []) {
    if (!Array.isArray(steps) || steps.length === 0) {
        throw new Error("Pipeline cần ít nhất một bước.");
    }

    const normalizedSteps = steps.map((step, index) => {
        if (!step || typeof step !== "object") {
            throw new Error(`Bước ${index + 1} không hợp lệ.`);
        }

        if (!SUPPORTED_ACTIONS.includes(step.action)) {
            throw new Error(
                `Action ở bước ${index + 1} không hợp lệ.`
            );
        }

        if (!MEDIA_TYPES.includes(step.type)) {
            throw new Error(
                `Media type ở bước ${index + 1} không hợp lệ.`
            );
        }

        return {
            index: index + 1,
            type: step.type,
            action: step.action,
            input: clone(step.input || {})
        };
    });

    return {
        id: createId("pipeline"),
        steps: normalizedSteps,
        totalSteps: normalizedSteps.length,
        status: "created",
        createdAt: new Date().toISOString()
    };
}

/* =========================================================
   14. HISTORY
========================================================= */

function getMediaHistory(options = {}) {
    const limit = Math.max(
        1,
        Math.min(Number(options.limit) || 50, CONFIG.maxHistory)
    );

    return history.slice(0, limit).map(clone);
}

/* =========================================================
   15. STATISTICS
========================================================= */

function getMediaStats() {
    const allJobs = Array.from(jobs.values());

    return {
        totalJobs: allJobs.length,

        pendingJobs: allJobs.filter(
            job => job.status === "pending"
        ).length,

        processingJobs: allJobs.filter(
            job => job.status === "processing"
        ).length,

        completedJobs: allJobs.filter(
            job => job.status === "completed"
        ).length,

        failedJobs: allJobs.filter(
            job => job.status === "failed"
        ).length,

        cancelledJobs: allJobs.filter(
            job => job.status === "cancelled"
        ).length,

        totalProviders: providers.size,

        enabledProviders: Array.from(providers.values())
            .filter(provider => provider.enabled).length,

        activeJobs: activeJobs.size,

        historyRecords: history.length
    };
}

/* =========================================================
   16. SYSTEM STATUS
========================================================= */

function getMediaStatus() {
    return {
        name: "AI UNIVERSE Media Core",
        version: "1.0.0",
        status: "online",

        supportedTypes: MEDIA_TYPES,
        supportedActions: SUPPORTED_ACTIONS,

        capabilities: [
            "image_management",
            "audio_management",
            "video_management",
            "document_management",
            "media_validation",
            "media_analysis",
            "provider_management",
            "job_management",
            "media_pipeline",
            "media_history",
            "media_statistics"
        ],

        limitations: [
            "Chưa có provider mặc định.",
            "Chưa tự tạo hoặc chỉnh sửa ảnh.",
            "Chưa tự xử lý âm thanh và video.",
            "Chưa kết nối dịch vụ AI bên ngoài.",
            "Chưa có API upload file.",
            "Dữ liệu hiện được lưu trong RAM."
        ],

        stats: getMediaStats()
    };
}

/* =========================================================
   17. EXPORT
========================================================= */

module.exports = {
    // Configuration
    CONFIG,
    MEDIA_TYPES,
    SUPPORTED_ACTIONS,

    // Detection and validation
    detectMediaType,
    validateMedia,
    analyzeMediaRequest,

    // Providers
    registerProvider,
    unregisterProvider,
    listProviders,
    setProviderEnabled,
    selectProvider,

    // Jobs
    createMediaJob,
    executeMediaJob,
    getMediaJob,
    listMediaJobs,
    cancelMediaJob,

    // Pipeline
    createMediaPipeline,

    // History and statistics
    getMediaHistory,
    getMediaStats,
    getMediaStatus
};