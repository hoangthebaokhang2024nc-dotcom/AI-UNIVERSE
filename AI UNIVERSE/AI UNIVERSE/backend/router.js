"use strict";

/* =========================================================
   AI UNIVERSE
   INTELLIGENT ROUTER MAX
   Version 11.0.0

   ADVANCED TASK ROUTING ENGINE

   - Multi-domain classification
   - Intent recognition
   - Context analysis
   - Multi-step detection
   - Task decomposition
   - Complexity analysis
   - Confidence estimation
   - Dependency analysis
   - Execution plan validation
   - Deterministic routing
   - Compatibility with CENTRAL BRAIN v4
========================================================= */


/* =========================================================
   1. CONFIGURATION
========================================================= */

const VERSION = "11.0.0";

const CONFIG = Object.freeze({

    version: VERSION,

    maxInputLength: 30000,

    maxTokens: 5000,

    maxTasks: 200,

    maxDependencies: 500,

    maxKeywordsPerDomain: 200,

    maxContextHistory: 30,

    maxTaskNameLength: 300,

    maxDescriptionLength: 1000,

    minimumConfidence: 0.08,

    multiDomainThreshold: 1.5,

    dominantDomainRatio: 0.72,

    multiWordBonus: 1.5,

    intentBonus: 1.2,

    contextBonus: 0.5,

    enableComplexityAnalysis: true,

    enableContextAnalysis: true,

    enableDependencyAnalysis: true,

    enableMultiStepDetection: true,

    enablePlanValidation: true,

    defaultMode: "auto"

});


/* =========================================================
   2. DOMAIN DATABASE
========================================================= */

const categories = {

    reasoning: {

        name: "Toán học và suy luận",

        keywords: [

            "toán",
            "toán học",
            "giải toán",
            "tính toán",
            "suy luận",
            "logic",
            "lập luận",
            "chứng minh",
            "phương trình",
            "bất phương trình",
            "đại số",
            "hình học",
            "xác suất",
            "thống kê",
            "đạo hàm",
            "tích phân",
            "nguyên hàm",
            "giới hạn",
            "lượng giác",
            "vector",
            "vectơ",
            "oxyz",
            "ma trận",
            "định thức",
            "quy luật",
            "tư duy logic",
            "phân tích logic",
            "bài toán",
            "tìm x",
            "tìm y",
            "tính giá trị",
            "hệ phương trình"

        ],

        priority: 1.2

    },


    writing: {

        name: "Viết và ngôn ngữ",

        keywords: [

            "viết",
            "soạn",
            "sáng tác",
            "văn học",
            "nghị luận",
            "nghị luận xã hội",
            "nghị luận văn học",
            "phân tích tác phẩm",
            "cảm nhận",
            "bài văn",
            "đoạn văn",
            "truyện",
            "tiểu thuyết",
            "kịch bản",
            "thơ",
            "thơ ca",
            "biên tập",
            "chỉnh sửa câu",
            "diễn đạt",
            "mở bài",
            "kết bài",
            "thân bài",
            "dàn ý",
            "nhân vật",
            "cốt truyện",
            "miêu tả",
            "tự sự",
            "thuyết minh",
            "ngôn từ",
            "phong cách viết",
            "viết lại"

        ],

        priority: 1.1

    },


    coding: {

        name: "Lập trình và công nghệ",

        keywords: [

            "code",
            "coding",
            "lập trình",
            "javascript",
            "typescript",
            "python",
            "java",
            "html",
            "css",
            "nodejs",
            "node.js",
            "react",
            "vue",
            "angular",
            "api",
            "backend",
            "frontend",
            "database",
            "cơ sở dữ liệu",
            "sql",
            "supabase",
            "firebase",
            "github",
            "vercel",
            "render",
            "debug",
            "lỗi code",
            "sửa code",
            "viết code",
            "thuật toán",
            "hàm",
            "biến",
            "class",
            "module",
            "server",
            "website",
            "ứng dụng",
            "phần mềm",
            "giao diện",
            "lỗi chương trình",
            "triển khai",
            "deploy"

        ],

        priority: 1.2

    },


    research: {

        name: "Nghiên cứu và thông tin",

        keywords: [

            "nghiên cứu",
            "tìm hiểu",
            "tra cứu",
            "thông tin",
            "nguồn",
            "tài liệu tham khảo",
            "bằng chứng",
            "dẫn chứng",
            "trích dẫn",
            "sự thật",
            "lịch sử",
            "khoa học",
            "xã hội",
            "kinh tế",
            "chính trị",
            "địa lý",
            "phân tích dữ liệu",
            "số liệu",
            "thống kê thực tế",
            "nguồn tin",
            "kiểm chứng",
            "đối chiếu thông tin",
            "tổng quan nghiên cứu",
            "xu hướng",
            "hiện nay",
            "mới nhất",
            "cập nhật",
            "tin tức"

        ],

        priority: 1.0

    },


    document: {

        name: "Tài liệu và xử lý văn bản",

        keywords: [

            "tài liệu",
            "file",
            "pdf",
            "docx",
            "doc",
            "xlsx",
            "excel",
            "word",
            "powerpoint",
            "pptx",
            "bảng tính",
            "bảng biểu",
            "báo cáo",
            "hồ sơ",
            "hợp đồng",
            "văn bản",
            "đọc file",
            "phân tích file",
            "trích xuất",
            "chuyển đổi file",
            "định dạng",
            "tạo tài liệu",
            "xuất file",
            "tóm tắt tài liệu"

        ],

        priority: 1.0

    },


    media: {

        name: "Hình ảnh và đa phương tiện",

        keywords: [

            "hình ảnh",
            "ảnh",
            "image",
            "video",
            "âm thanh",
            "audio",
            "giọng nói",
            "nhận diện ảnh",
            "tạo ảnh",
            "vẽ ảnh",
            "thiết kế ảnh",
            "chỉnh sửa ảnh",
            "tạo video",
            "dựng video",
            "phân tích video",
            "mô tả ảnh",
            "đồ họa",
            "minh họa",
            "infographic",
            "sơ đồ",
            "biểu đồ"

        ],

        priority: 1.0

    },


    general: {

        name: "Tổng quát",

        keywords: [

            "giải thích",
            "hỏi",
            "trả lời",
            "là gì",
            "như thế nào",
            "tại sao",
            "vì sao",
            "ý nghĩa",
            "khái niệm",
            "định nghĩa",
            "so sánh",
            "đánh giá",
            "nhận xét",
            "tư vấn",
            "hướng dẫn",
            "gợi ý",
            "đề xuất",
            "lập kế hoạch",
            "phương án",
            "ưu điểm",
            "nhược điểm",
            "nguyên nhân",
            "kết quả"

        ],

        priority: 0.8

    }

};


/* =========================================================
   3. INTENT DATABASE
========================================================= */

const intentDatabase = {

    create: [

        "tạo",
        "xây dựng",
        "thiết kế",
        "lập",
        "phát triển",
        "sáng tác",
        "viết mới",
        "dựng"

    ],

    solve: [

        "giải",
        "tính",
        "xử lý",
        "tìm đáp án",
        "giải quyết",
        "tìm nghiệm"

    ],

    explain: [

        "giải thích",
        "làm rõ",
        "trình bày",
        "diễn giải",
        "phân tích ý nghĩa",
        "cho biết"

    ],

    analyze: [

        "phân tích",
        "đánh giá",
        "xem xét",
        "mổ xẻ",
        "nhận định",
        "đánh giá chuyên sâu"

    ],

    search: [

        "tìm kiếm",
        "tra cứu",
        "tìm thông tin",
        "tìm nguồn",
        "cập nhật",
        "kiểm tra thông tin"

    ],

    edit: [

        "sửa",
        "chỉnh sửa",
        "biên tập",
        "cải thiện",
        "tối ưu",
        "nâng cấp",
        "sửa lại"

    ],

    summarize: [

        "tóm tắt",
        "tổng hợp",
        "rút gọn",
        "khái quát",
        "tổng kết"

    ],

    compare: [

        "so sánh",
        "đối chiếu",
        "khác nhau",
        "giống nhau",
        "đặt cạnh nhau"

    ],

    plan: [

        "lập kế hoạch",
        "xây dựng kế hoạch",
        "lộ trình",
        "chiến lược",
        "phương án thực hiện"

    ],

    translate: [

        "dịch",
        "chuyển ngữ",
        "dịch thuật",
        "translate"

    ],

    evaluate: [

        "chấm điểm",
        "nhận xét",
        "đánh giá chất lượng",
        "kiểm tra",
        "thẩm định",
        "xếp hạng"

    ],

    continue: [

        "tiếp tục",
        "viết tiếp",
        "làm tiếp",
        "phần tiếp",
        "tiếp theo"

    ]

};


/* =========================================================
   4. CONTEXT DATABASE
========================================================= */

const contextDatabase = {

    writing: [

        "bài văn",
        "đoạn văn",
        "nhân vật",
        "tác phẩm",
        "cốt truyện",
        "chương truyện",
        "tiểu thuyết",
        "nghị luận"

    ],

    coding: [

        "file",
        "hàm",
        "module",
        "lỗi",
        "code",
        "server",
        "database",
        "api",
        "repository"

    ],

    reasoning: [

        "phương trình",
        "biểu thức",
        "đạo hàm",
        "tích phân",
        "chứng minh",
        "bất đẳng thức",
        "hệ phương trình"

    ],

    research: [

        "nguồn",
        "dẫn chứng",
        "số liệu",
        "tài liệu",
        "nghiên cứu",
        "thông tin"

    ],

    document: [

        "tệp",
        "tài liệu",
        "pdf",
        "word",
        "excel",
        "báo cáo"

    ],

    media: [

        "ảnh",
        "video",
        "âm thanh",
        "hình",
        "thiết kế"

    ]

};


/* =========================================================
   5. TEXT UTILITIES
========================================================= */

function normalizeText(text) {

    return String(text || "")

        .toLowerCase()

        .normalize("NFC")

        .replace(/\s+/g, " ")

        .trim();

}


function tokenize(text) {

    return normalizeText(text)

        .split(/[\s,.;:!?()[\]{}"'`]+/)

        .filter(Boolean)

        .slice(0, CONFIG.maxTokens);

}


function escapeRegex(text) {

    return String(text).replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
    );

}


function containsKeyword(text, keyword) {

    const normalizedText =
        normalizeText(text);

    const normalizedKeyword =
        normalizeText(keyword);

    if (
        !normalizedText ||
        !normalizedKeyword
    ) {

        return false;

    }

    if (normalizedKeyword.includes(" ")) {

        return normalizedText.includes(
            normalizedKeyword
        );

    }

    const regex = new RegExp(
        `(^|[^\\p{L}\\p{N}_])${escapeRegex(normalizedKeyword)}($|[^\\p{L}\\p{N}_])`,
        "u"
    );

    return regex.test(normalizedText);

}


/* =========================================================
   6. KEYWORD SCORING
========================================================= */

function calculateKeywordScore(
    text,
    keywords,
    priority = 1
) {

    let score = 0;

    const matchedKeywords = [];

    for (const keyword of keywords) {

        if (!containsKeyword(text, keyword)) {
            continue;
        }

        const weight =
            keyword.trim().includes(" ")
                ? CONFIG.multiWordBonus
                : 1;

        score += weight;

        matchedKeywords.push(keyword);

    }

    return {

        score: score * priority,

        matchedKeywords

    };

}


/* =========================================================
   7. DOMAIN SIGNAL DETECTION
========================================================= */

function detectDomainSignals(text) {

    const scores = {};

    const details = {};

    for (const [domain, data] of Object.entries(categories)) {

        const result = calculateKeywordScore(

            text,

            data.keywords,

            data.priority

        );

        scores[domain] = result.score;

        details[domain] = {

            name: data.name,

            score: result.score,

            matchedKeywords: result.matchedKeywords

        };

    }

    return {

        scores,

        details

    };

}


/* =========================================================
   8. CONTEXT ANALYSIS
========================================================= */

function analyzeContext(text) {

    const result = {};

    if (!CONFIG.enableContextAnalysis) {

        return result;

    }

    for (const [domain, keywords] of Object.entries(contextDatabase)) {

        const matches = keywords.filter(
            keyword => containsKeyword(text, keyword)
        );

        result[domain] = {

            score: matches.length * CONFIG.contextBonus,

            matches

        };

    }

    return result;

}


/* =========================================================
   9. SCORE NORMALIZATION
========================================================= */

function calculateScores(text) {

    const signals = detectDomainSignals(text);

    const context = analyzeContext(text);

    const scores = {};

    for (const domain of Object.keys(categories)) {

        const base =
            signals.scores[domain] || 0;

        const contextScore =
            context[domain]
                ? context[domain].score
                : 0;

        scores[domain] = {

            score: base + contextScore,

            baseScore: base,

            contextScore,

            matchedKeywords:
                signals.details[domain].matchedKeywords,

            contextMatches:
                context[domain]
                    ? context[domain].matches
                    : []

        };

    }

    return {

        scores,

        details: signals.details,

        context

    };

}


/* =========================================================
   10. INTENT DETECTION
========================================================= */

function detectIntent(text) {

    const scores = {};

    const matches = {};

    for (
        const [intent, keywords]
        of Object.entries(intentDatabase)
    ) {

        const result = calculateKeywordScore(

            text,

            keywords,

            1

        );

        scores[intent] = result.score;

        matches[intent] = result.matchedKeywords;

    }

    const ranked = Object.entries(scores)

        .sort((a, b) => b[1] - a[1]);

    const best = ranked[0];

    const intent =
        best && best[1] > 0
            ? best[0]
            : "answer";

    return {

        intent,

        confidence:
            best && best[1] > 0
                ? Math.min(
                    0.99,
                    0.35 + best[1] * 0.1
                )
                : 0.25,

        scores,

        matches,

        alternatives: ranked

            .filter(item => item[0] !== intent)

            .slice(0, 3)

            .map(item => ({

                intent: item[0],

                score: item[1]

            }))

    };

}


/* =========================================================
   11. MODE NORMALIZATION
========================================================= */

function normalizeMode(mode) {

    const allowed = [

        "auto",
        "math",
        "reasoning",
        "knowledge",
        "writing",
        "coding",
        "general"

    ];

    const normalized = String(

        mode || CONFIG.defaultMode

    ).toLowerCase().trim();

    return allowed.includes(normalized)

        ? normalized

        : CONFIG.defaultMode;

}


function modeToDomain(mode) {

    const mapping = {

        math: "reasoning",

        reasoning: "reasoning",

        knowledge: "research",

        writing: "writing",

        coding: "coding",

        general: "general"

    };

    return mapping[mode] || null;

}


/* =========================================================
   12. DOMAIN RANKING
========================================================= */

function rankTasks(scores, selectedMode = "auto") {

    const ranked = Object.entries(scores)

        .map(([domain, data]) => {

            let score = data.score;

            if (selectedMode !== "auto") {

                const preferred =
                    modeToDomain(selectedMode);

                if (domain === preferred) {

                    score += CONFIG.intentBonus;

                }

            }

            return {

                domain,

                name: categories[domain].name,

                score,

                baseScore: data.baseScore,

                contextScore: data.contextScore,

                matchedKeywords:
                    data.matchedKeywords,

                contextMatches:
                    data.contextMatches

            };

        })

        .sort((a, b) => b.score - a.score);

    return ranked;

}


/* =========================================================
   13. PRIMARY TASK DETECTION
========================================================= */

function detectTask(ranked, selectedMode = "auto") {

    const preferred =
        modeToDomain(selectedMode);

    if (
        selectedMode !== "auto" &&
        preferred
    ) {

        return preferred;

    }

    const best = ranked.find(
        item => item.score > 0
    );

    return best
        ? best.domain
        : "general";

}


/* =========================================================
   14. MULTI-DOMAIN DETECTION
========================================================= */

function detectMultiDomain(ranked) {

    const active = ranked.filter(
        item =>
            item.score >=
            CONFIG.multiDomainThreshold
    );

    if (active.length < 2) {

        return {

            isMultiDomain: false,

            domains: active.map(
                item => item.domain
            )

        };

    }

    const best = active[0];

    const second = active[1];

    const ratio =
        best.score > 0
            ? second.score / best.score
            : 0;

    return {

        isMultiDomain:
            ratio >=
            (1 - CONFIG.dominantDomainRatio),

        domains: active.map(
            item => item.domain
        ),

        dominantRatio: ratio

    };

}


/* =========================================================
   15. MULTI-STEP REQUEST DETECTION
========================================================= */

function detectMultiStepRequest(text) {

    if (!CONFIG.enableMultiStepDetection) {

        return {

            isMultiStep: false,

            signals: []

        };

    }

    const signals = [];

    const patterns = [

        {
            name: "sequence",
            regex: /\b(đầu tiên|sau đó|tiếp theo|cuối cùng|bước một|bước hai|bước ba)\b/iu
        },

        {
            name: "multiple_actions",
            regex: /\b(vừa .* vừa .*|đồng thời|kết hợp với)\b/iu
        },

        {
            name: "ordered_tasks",
            regex: /\b(rồi sau đó|tiếp đến|kế tiếp|sau khi .* thì)\b/iu
        },

        {
            name: "explicit_steps",
            regex: /\b(các bước|từng bước|theo từng giai đoạn|quy trình)\b/iu
        }

    ];

    for (const pattern of patterns) {

        if (pattern.regex.test(text)) {

            signals.push(pattern.name);

        }

    }

    return {

        isMultiStep: signals.length > 0,

        signals

    };

}


/* =========================================================
   16. COMPLEXITY ANALYSIS
========================================================= */

function calculateComplexity({

    text,

    taskCount = 1,

    isMultiDomain = false,

    isMultiStep = false,

    intent = "answer"

}) {

    if (!CONFIG.enableComplexityAnalysis) {

        return {

            score: 1,

            level: "unknown"

        };

    }

    let score = 1;

    const words = tokenize(text);

    score += Math.min(
        words.length / 30,
        3
    );

    score += Math.min(
        taskCount - 1,
        5
    );

    if (isMultiDomain) {
        score += 2;
    }

    if (isMultiStep) {
        score += 2;
    }

    if (
        intent === "analyze" ||
        intent === "plan" ||
        intent === "evaluate"
    ) {

        score += 1;

    }

    let level = "low";

    if (score >= 9) {

        level = "very_high";

    } else if (score >= 6) {

        level = "high";

    } else if (score >= 3.5) {

        level = "medium";

    }

    return {

        score: Number(score.toFixed(2)),

        level,

        wordCount: words.length,

        taskCount,

        isMultiDomain,

        isMultiStep

    };

}


/* =========================================================
   17. CONFIDENCE ESTIMATION
========================================================= */

function calculateConfidence(ranked) {

    const positive = ranked.filter(
        item => item.score > 0
    );

    if (positive.length === 0) {

        return {

            score: 0.25,

            level: "low",

            reason: "No clear domain signal."

        };

    }

    const best = positive[0];

    const second = positive[1];

    const total = positive.reduce(
        (sum, item) => sum + item.score,
        0
    );

    const dominance =
        total > 0
            ? best.score / total
            : 0;

    const separation =
        second
            ? (
                best.score - second.score
            ) / Math.max(best.score, 1)
            : 1;

    let confidence =
        0.35 +
        dominance * 0.4 +
        separation * 0.25;

    confidence = Math.max(
        0.05,
        Math.min(0.99, confidence)
    );

    let level = "low";

    if (confidence >= 0.8) {

        level = "high";

    } else if (confidence >= 0.6) {

        level = "medium";

    }

    return {

        score: Number(
            confidence.toFixed(4)
        ),

        level,

        dominance: Number(
            dominance.toFixed(4)
        ),

        separation: Number(
            separation.toFixed(4)
        ),

        reason: "Keyword and domain-score estimation."

    };

}


/* =========================================================
   18. TASK DECOMPOSITION
========================================================= */

function decomposeTask({

    primaryTask,

    domains,

    intent,

    isMultiStep,

    text

}) {

    const tasks = [];

    const selectedDomains =
        Array.isArray(domains) && domains.length
            ? domains
            : [primaryTask];

    const orderedDomains = [

        primaryTask,

        ...selectedDomains.filter(
            domain => domain !== primaryTask
        )

    ];

    const uniqueDomains = [
        ...new Set(orderedDomains)
    ].slice(0, CONFIG.maxTasks);

    uniqueDomains.forEach(
        (domain, index) => {

            const task = {

                id: `task_${index + 1}`,

                domain,

                name:
                    categories[domain]
                        ? categories[domain].name
                        : domain,

                intent,

                description:
                    index === 0
                        ? `Xử lý nhiệm vụ chính: ${text.slice(0, 300)}`
                        : `Hỗ trợ nhiệm vụ chính từ lĩnh vực ${domain}.`,

                priority:
                    index === 0 ? 1 : 2,

                dependencies:
                    index === 0
                        ? []
                        : ["task_1"]

            };

            tasks.push(task);

        }
    );

    if (
        isMultiStep &&
        tasks.length === 1
    ) {

        tasks.push({

            id: "task_2",

            domain: primaryTask,

            name: "Kiểm tra và hoàn thiện",

            intent: "evaluate",

            description:
                "Kiểm tra kết quả sau khi hoàn thành nhiệm vụ chính.",

            priority: 2,

            dependencies: ["task_1"]

        });

    }

    return tasks;

}


/* =========================================================
   19. DEPENDENCY ANALYSIS
========================================================= */

function analyzeDependencies(tasks) {

    if (!CONFIG.enableDependencyAnalysis) {

        return {

            dependencies: [],

            totalDependencies: 0

        };

    }

    const dependencies = [];

    for (const task of tasks) {

        if (
            !Array.isArray(task.dependencies)
        ) {

            continue;

        }

        for (const dependency of task.dependencies) {

            if (
                dependencies.length >=
                CONFIG.maxDependencies
            ) {

                break;

            }

            dependencies.push({

                taskId: task.id,

                dependsOn: dependency

            });

        }

    }

    return {

        dependencies,

        totalDependencies:
            dependencies.length

    };

}


/* =========================================================
   20. EXECUTION PLAN VALIDATION
========================================================= */

function validateExecutionPlan(tasks) {

    const errors = [];

    const warnings = [];

    if (!Array.isArray(tasks)) {

        return {

            valid: false,

            errors: [
                "Tasks must be an array."
            ],

            warnings

        };

    }

    if (tasks.length > CONFIG.maxTasks) {

        errors.push(
            "Task count exceeds maximum."
        );

    }

    const ids = new Set();

    for (const task of tasks) {

        if (
            !task ||
            typeof task !== "object"
        ) {

            errors.push(
                "Invalid task object."
            );

            continue;

        }

        if (
            typeof task.id !== "string" ||
            !task.id.trim()
        ) {

            errors.push(
                "Task has missing ID."
            );

            continue;

        }

        if (ids.has(task.id)) {

            errors.push(
                `Duplicate task ID: ${task.id}`
            );

        }

        ids.add(task.id);

    }

    const graph = new Map();

    for (const task of tasks) {

        if (
            !task ||
            typeof task.id !== "string"
        ) {

            continue;

        }

        const dependencies =
            Array.isArray(task.dependencies)
                ? task.dependencies
                : [];

        graph.set(
            task.id,
            dependencies
        );

        for (const dependency of dependencies) {

            if (dependency === task.id) {

                errors.push(
                    `Self dependency: ${task.id}`
                );

            }

        }

    }

    for (const task of tasks) {

        if (!task || !Array.isArray(task.dependencies)) {
            continue;
        }

        for (const dependency of task.dependencies) {

            if (!ids.has(dependency)) {

                errors.push(
                    `Missing dependency: ${dependency}`
                );

            }

        }

    }

    const visiting = new Set();

    const visited = new Set();

    function detectCycle(id) {

        if (visiting.has(id)) {
            return true;
        }

        if (visited.has(id)) {
            return false;
        }

        visiting.add(id);

        const dependencies =
            graph.get(id) || [];

        for (const dependency of dependencies) {

            if (
                graph.has(dependency) &&
                detectCycle(dependency)
            ) {

                return true;

            }

        }

        visiting.delete(id);

        visited.add(id);

        return false;

    }

    for (const id of graph.keys()) {

        if (detectCycle(id)) {

            errors.push(
                "Circular dependency detected."
            );

            break;

        }

    }

    return {

        valid: errors.length === 0,

        errors,

        warnings,

        totalTasks: tasks.length,

        totalDependencies:
            tasks.reduce(
                (sum, task) =>
                    sum +
                    (
                        Array.isArray(task.dependencies)
                            ? task.dependencies.length
                            : 0
                    ),
                0
            )

    };

}


/* =========================================================
   21. DOMAIN CONFLICT RESOLUTION
========================================================= */

function resolveDomainConflicts(ranked) {

    const result = ranked.map(
        item => ({ ...item })
    );

    const positive = result.filter(
        item => item.score > 0
    );

    if (positive.length < 2) {
        return result;
    }

    const best = positive[0];

    const second = positive[1];

    const closeScores =
        second.score / best.score >= 0.8;

    if (closeScores) {

        best.conflictDetected = true;

        second.conflictDetected = true;

    }

    return result;

}


/* =========================================================
   22. MAIN ROUTER
========================================================= */

function analyzeTasks(
    input,
    selectedMode = "auto"
) {

    const startedAt = Date.now();

    const text = normalizeText(input);

    const mode = normalizeMode(selectedMode);

    if (!text) {

        return {

            success: false,

            error: "Empty input.",

            version: VERSION,

            status: "invalid"

        };

    }

    if (
        text.length >
        CONFIG.maxInputLength
    ) {

        return {

            success: false,

            error: "Input exceeds maximum length.",

            version: VERSION,

            status: "invalid"

        };

    }

    /* ---------------------------------------------
       A. DOMAIN SCORING
    --------------------------------------------- */

    const scoreData = calculateScores(text);

    let ranked = rankTasks(
        scoreData.scores,
        mode
    );

    ranked = resolveDomainConflicts(ranked);


    /* ---------------------------------------------
       B. PRIMARY TASK
    --------------------------------------------- */

    const primaryTask = detectTask(
        ranked,
        mode
    );


    /* ---------------------------------------------
       C. INTENT
    --------------------------------------------- */

    const intent = detectIntent(text);


    /* ---------------------------------------------
       D. MULTI-DOMAIN
    --------------------------------------------- */

    const multiDomain = detectMultiDomain(
        ranked
    );

    const domains = multiDomain.domains.length
        ? multiDomain.domains
        : [primaryTask];


    /* ---------------------------------------------
       E. MULTI-STEP
    --------------------------------------------- */

    const multiStep = detectMultiStepRequest(
        text
    );


    /* ---------------------------------------------
       F. TASK DECOMPOSITION
    --------------------------------------------- */

    const tasks = decomposeTask({

        primaryTask,

        domains,

        intent: intent.intent,

        isMultiStep: multiStep.isMultiStep,

        text

    });


    /* ---------------------------------------------
       G. DEPENDENCIES
    --------------------------------------------- */

    const dependencyAnalysis =
        analyzeDependencies(tasks);


    /* ---------------------------------------------
       H. COMPLEXITY
    --------------------------------------------- */

    const complexity = calculateComplexity({

        text,

        taskCount: tasks.length,

        isMultiDomain:
            multiDomain.isMultiDomain,

        isMultiStep:
            multiStep.isMultiStep,

        intent: intent.intent

    });


    /* ---------------------------------------------
       I. CONFIDENCE
    --------------------------------------------- */

    const confidence =
        calculateConfidence(ranked);


    /* ---------------------------------------------
       J. PLAN VALIDATION
    --------------------------------------------- */

    const planValidation =
        CONFIG.enablePlanValidation
            ? validateExecutionPlan(tasks)
            : null;


    /* ---------------------------------------------
       K. ROUTING STATUS
    --------------------------------------------- */

    let status = "completed";

    if (
        confidence.score <
        CONFIG.minimumConfidence
    ) {

        status = "low_confidence";

    }

    if (
        planValidation &&
        !planValidation.valid
    ) {

        status = "validation_warning";

    }


    /* ---------------------------------------------
       L. RESULT
    --------------------------------------------- */

    const result = {

        success: true,

        version: VERSION,

        primaryTask,

        primaryTaskName:
            categories[primaryTask].name,

        tasks,

        totalTasks: tasks.length,

        isMultiDomain:
            multiDomain.isMultiDomain,

        domains,

        intent: intent.intent,

        intentAnalysis: intent,

        complexity,

        confidence,

        rankedDomains: ranked,

        domainScores:
            scoreData.scores,

        domainDetails:
            scoreData.details,

        context:
            scoreData.context,

        multiStep,

        dependencies:
            dependencyAnalysis.dependencies,

        dependencyAnalysis,

        executionPlan: {

            tasks,

            totalTasks: tasks.length,

            dependencies:
                dependencyAnalysis.dependencies

        },

        planValidation,

        selectedMode: mode,

        routingMode:
            mode === "auto"
                ? "automatic"
                : "manual",

        processingTime:
            Date.now() - startedAt,

        timestamp: Date.now(),

        status

    };

    return result;

}


/* =========================================================
   23. ROUTE REQUEST ALIAS
========================================================= */

function routeRequest(
    input,
    selectedMode = "auto"
) {

    return analyzeTasks(
        input,
        selectedMode
    );

}


/* =========================================================
   24. CATEGORY DETAILS
========================================================= */

function getCategoryDetails(domain) {

    const category = categories[domain];

    if (!category) {
        return null;
    }

    return {

        domain,

        name: category.name,

        priority: category.priority,

        keywords: [
            ...category.keywords
        ]

    };

}


/* =========================================================
   25. ROUTER STATUS
========================================================= */

function getRouterStatus() {

    return {

        name: "AI UNIVERSE INTELLIGENT ROUTER",

        version: VERSION,

        status: "operational",

        totalDomains:
            Object.keys(categories).length,

        totalIntents:
            Object.keys(intentDatabase).length,

        configuration: CONFIG,

        capabilities: {

            domainClassification: true,

            intentRecognition: true,

            contextAnalysis:
                CONFIG.enableContextAnalysis,

            multiDomainDetection: true,

            multiStepDetection:
                CONFIG.enableMultiStepDetection,

            taskDecomposition: true,

            dependencyAnalysis:
                CONFIG.enableDependencyAnalysis,

            complexityAnalysis:
                CONFIG.enableComplexityAnalysis,

            confidenceEstimation: true,

            executionPlanValidation:
                CONFIG.enablePlanValidation

        },

        timestamp: Date.now()

    };

}


/* =========================================================
   26. ROUTER CAPABILITIES
========================================================= */

function getRouterCapabilities() {

    return {

        version: VERSION,

        domains: Object.keys(categories),

        intents: Object.keys(intentDatabase),

        maxTasks: CONFIG.maxTasks,

        maxInputLength:
            CONFIG.maxInputLength,

        features: {

            intelligentRouting: true,

            multiDomain: true,

            multiStep: true,

            taskDecomposition: true,

            contextAnalysis: true,

            dependencyGraph: true,

            complexityAnalysis: true,

            confidenceScoring: true,

            planValidation: true

        }

    };

}


/* =========================================================
   27. EXPORTS
========================================================= */

module.exports = {

    VERSION,

    CONFIG,

    categories,

    intentDatabase,

    contextDatabase,

    normalizeText,

    tokenize,

    escapeRegex,

    containsKeyword,

    calculateKeywordScore,

    detectDomainSignals,

    analyzeContext,

    calculateScores,

    detectIntent,

    normalizeMode,

    modeToDomain,

    rankTasks,

    detectTask,

    detectMultiDomain,

    detectMultiStepRequest,

    calculateComplexity,

    calculateConfidence,

    decomposeTask,

    analyzeDependencies,

    validateExecutionPlan,

    resolveDomainConflicts,

    analyzeTasks,

    routeRequest,

    getCategoryDetails,

    getRouterStatus,

    getRouterCapabilities

};