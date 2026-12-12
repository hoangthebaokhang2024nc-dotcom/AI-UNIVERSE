"use strict";

/* =====================================================
   AI UNIVERSE
   REASONING ENGINE MAX
   Version: 5.0.0

   - Backward compatible với API 4.0.0
   - Phân loại 7 dạng suy luận
   - Phân tích đa lĩnh vực có trọng số
   - Phân tích mục tiêu và dữ kiện
   - Phát hiện thông tin còn thiếu
   - Xây dựng nhiều phương án
   - Tách nhiệm vụ theo cấu trúc
   - Kiểm tra phụ thuộc nhiệm vụ
   - Phát hiện chu trình
   - Kiểm tra thứ tự thực thi
   - Đánh giá độ đầy đủ dữ kiện
   - Giới hạn tài nguyên đầu vào
   - Không sử dụng eval()
   - Không cần API trả phí
===================================================== */

const crypto = require("crypto");


/* =====================================================
   1. CONFIGURATION
===================================================== */

const CONFIG = Object.freeze({
    version: "5.0.0",

    maxInputLength: 12000,
    maxTasks: 30,
    maxSteps: 40,
    maxObjectives: 20,
    maxKeywords: 150,
    maxAlternatives: 8,
    maxMissingInformation: 20,
    maxDependencies: 20,
    maxDescriptionLength: 2000,
    maxDomains: 10,
    maxSentences: 40,
    maxWords: 3000,

    minKeywordLength: 2,

    domainThreshold: 1,
    multiDomainThreshold: 2,

    maxQuotedText: 20,
    maxQuoteLength: 1000,

    maxNumberCount: 100,
    maxObjectiveMatches: 10,

    enableDomainScoring: true,
    enableDependencyValidation: true,
    enableCompletenessAnalysis: true
});


/* =====================================================
   2. REASONING TYPES
===================================================== */

const reasoningTypes = Object.freeze({

    mathematical: {
        name: "Suy luận toán học",
        description:
            "Phân tích biểu thức, công thức, dữ kiện và chứng minh."
    },

    logical: {
        name: "Suy luận logic",
        description:
            "Kiểm tra lập luận, điều kiện, quan hệ và tính nhất quán."
    },

    analytical: {
        name: "Suy luận phân tích",
        description:
            "Phân tích dữ kiện, nguyên nhân, hệ quả và cấu trúc."
    },

    creative: {
        name: "Suy luận sáng tạo",
        description:
            "Phát triển ý tưởng, phương án và cách tiếp cận."
    },

    research: {
        name: "Suy luận nghiên cứu",
        description:
            "Đánh giá nguồn, tổng hợp thông tin và bằng chứng."
    },

    technical: {
        name: "Suy luận kỹ thuật",
        description:
            "Phân tích hệ thống, mã nguồn, thuật toán và quy trình."
    },

    general: {
        name: "Suy luận tổng hợp",
        description:
            "Xử lý yêu cầu tổng quát và kết hợp nhiều lĩnh vực."
    }

});


/* =====================================================
   3. CATEGORY MAPPING
===================================================== */

const categoryMapping = Object.freeze({

    reasoning: "logical",

    mathematical: "mathematical",
    mathematics: "mathematical",
    math: "mathematical",

    writing: "creative",
    creative: "creative",

    coding: "technical",
    technical: "technical",

    research: "research",

    document: "analytical",
    analytical: "analytical",

    media: "creative",

    general: "general"

});


/* =====================================================
   4. KEYWORD DATABASE
===================================================== */

const reasoningKeywords = Object.freeze({

    mathematical: [
        "toán",
        "phương trình",
        "bất phương trình",
        "đạo hàm",
        "nguyên hàm",
        "tích phân",
        "giới hạn",
        "xác suất",
        "hàm số",
        "chứng minh",
        "tính toán",
        "tìm x",
        "lượng giác",
        "vectơ",
        "vector",
        "oxyz",
        "hình học",
        "đại số",
        "logarit",
        "mũ",
        "đường thẳng",
        "mặt phẳng",
        "tọa độ",
        "ma trận",
        "thống kê",
        "bất đẳng thức"
    ],

    logical: [
        "logic",
        "suy luận",
        "lập luận",
        "quy luật",
        "đúng hay sai",
        "mâu thuẫn",
        "điều kiện cần",
        "điều kiện đủ",
        "phản chứng",
        "suy ra",
        "giả thiết",
        "kết luận",
        "tính nhất quán",
        "quan hệ nhân quả",
        "mệnh đề",
        "luận điểm"
    ],

    analytical: [
        "phân tích",
        "nguyên nhân",
        "hệ quả",
        "đánh giá",
        "so sánh",
        "bản chất",
        "thực trạng",
        "ưu điểm",
        "nhược điểm",
        "tác động",
        "ảnh hưởng",
        "khía cạnh",
        "đặc điểm",
        "nhận xét",
        "đối chiếu",
        "phân loại"
    ],

    creative: [
        "sáng tác",
        "ý tưởng",
        "viết truyện",
        "xây dựng nhân vật",
        "thiết kế",
        "sáng tạo",
        "phát triển nội dung",
        "kịch bản",
        "tiểu thuyết",
        "cốt truyện",
        "xây dựng thế giới",
        "phong cách viết",
        "thơ",
        "văn học",
        "hình tượng"
    ],

    research: [
        "nghiên cứu",
        "tìm hiểu",
        "tra cứu",
        "nguồn tài liệu",
        "bằng chứng",
        "dữ liệu",
        "khảo sát",
        "tài liệu tham khảo",
        "nguồn thông tin",
        "kiểm chứng",
        "thống kê",
        "tổng hợp nguồn",
        "độ tin cậy"
    ],

    technical: [
        "lập trình",
        "code",
        "debug",
        "thuật toán",
        "hệ thống",
        "server",
        "database",
        "api",
        "lỗi phần mềm",
        "javascript",
        "nodejs",
        "backend",
        "frontend",
        "html",
        "css",
        "python",
        "typescript",
        "github",
        "render",
        "supabase",
        "json",
        "npm",
        "module"
    ]

});


/* =====================================================
   5. DOMAIN DATABASE
===================================================== */

const domainKeywords = Object.freeze({

    reasoning: [
        "suy luận",
        "logic",
        "lập luận",
        "phân tích"
    ],

    mathematical: [
        "toán",
        "phương trình",
        "đạo hàm",
        "tích phân",
        "hình học",
        "xác suất",
        "lượng giác",
        "vectơ",
        "oxyz"
    ],

    writing: [
        "viết",
        "truyện",
        "tiểu thuyết",
        "văn học",
        "bài văn",
        "nghị luận",
        "sáng tác"
    ],

    coding: [
        "code",
        "lập trình",
        "javascript",
        "python",
        "html",
        "css",
        "debug",
        "backend",
        "frontend"
    ],

    research: [
        "nghiên cứu",
        "tra cứu",
        "tìm hiểu",
        "nguồn",
        "bằng chứng",
        "khảo sát"
    ],

    document: [
        "tài liệu",
        "pdf",
        "docx",
        "tệp",
        "văn bản",
        "file"
    ],

    media: [
        "hình ảnh",
        "ảnh",
        "video",
        "âm thanh",
        "thiết kế",
        "đồ họa"
    ]

});


/* =====================================================
   6. UTILITIES
===================================================== */

function generateId() {
    try {
        if (
            crypto &&
            typeof crypto.randomUUID === "function"
        ) {
            return "RSN-" + crypto.randomUUID();
        }

        return "RSN-" +
            crypto.randomBytes(8).toString("hex");

    } catch {
        return "RSN-" +
            Date.now().toString(36) +
            Math.random().toString(36).slice(2, 10);
    }
}


function normalizeInput(input) {
    if (typeof input !== "string") {
        return "";
    }

    return input
        .normalize("NFC")
        .replace(/[\u200B-\u200D\uFEFF]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, CONFIG.maxInputLength);
}


function normalizeText(input) {
    return normalizeInput(input).toLowerCase();
}


function unique(items) {
    return [...new Set(items)];
}


function clamp(value, min, max) {
    const number = Number(value);

    if (!Number.isFinite(number)) {
        return min;
    }

    return Math.max(min, Math.min(max, number));
}


function safeString(value, maxLength = 500) {
    if (typeof value !== "string") {
        return "";
    }

    return value
        .normalize("NFC")
        .trim()
        .slice(0, maxLength);
}


function isPlainObject(value) {
    return Boolean(
        value &&
        typeof value === "object" &&
        !Array.isArray(value)
    );
}


function createError(message) {
    return {
        valid: false,
        error: message
    };
}


function normalizeCategory(category) {
    if (typeof category !== "string") {
        return "general";
    }

    const value = category.trim().toLowerCase();

    return categoryMapping[value] || "general";
}


/* =====================================================
   7. TEXT MATCHING
===================================================== */

function escapeRegex(value) {
    return value.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
    );
}


function containsKeyword(text, keyword) {
    if (
        typeof text !== "string" ||
        typeof keyword !== "string" ||
        !keyword.trim()
    ) {
        return false;
    }

    const normalizedKeyword = normalizeText(keyword);

    if (normalizedKeyword.includes(" ")) {
        return text.includes(normalizedKeyword);
    }

    const escaped = escapeRegex(normalizedKeyword);

    const pattern = new RegExp(
        `(^|[^\\p{L}\\p{N}_])${escaped}($|[^\\p{L}\\p{N}_])`,
        "u"
    );

    return pattern.test(text);
}


function countMatches(text, keywords) {
    if (!Array.isArray(keywords)) {
        return 0;
    }

    let count = 0;

    for (const keyword of keywords) {
        if (containsKeyword(text, keyword)) {
            count++;
        }
    }

    return count;
}


function scoreKeywords(text, keywords) {
    if (!Array.isArray(keywords)) {
        return {
            score: 0,
            matched: []
        };
    }

    const matched = [];

    for (const keyword of keywords) {
        if (containsKeyword(text, keyword)) {
            matched.push(keyword);
        }
    }

    return {
        score: matched.length,
        matched
    };
}


/* =====================================================
   8. REASONING TYPE DETECTION
===================================================== */

function detectReasoningType(
    message,
    primaryTask = "general"
) {
    const text = normalizeText(message);

    const fallback = normalizeCategory(primaryTask);

    if (!text) {
        return fallback;
    }

    const scores = {};

    for (const [type, keywords] of Object.entries(
        reasoningKeywords
    )) {
        scores[type] = scoreKeywords(
            text,
            keywords
        ).score;
    }

    const sorted = Object.entries(scores)
        .sort((a, b) => {
            if (b[1] !== a[1]) {
                return b[1] - a[1];
            }

            return a[0].localeCompare(b[0]);
        });

    const best = sorted[0];

    if (!best || best[1] === 0) {
        return fallback;
    }

    return best[0];
}


function analyzeReasoningType(message, primaryTask = "general") {
    const text = normalizeText(message);

    const scores = {};

    for (const [type, keywords] of Object.entries(
        reasoningKeywords
    )) {
        scores[type] = scoreKeywords(
            text,
            keywords
        );
    }

    const ranking = Object.entries(scores)
        .map(([type, result]) => ({
            type,
            score: result.score,
            matchedKeywords: result.matched
        }))
        .sort((a, b) => b.score - a.score);

    const detected = ranking.find(
        item => item.score > 0
    );

    return {
        primaryType: detected
            ? detected.type
            : normalizeCategory(primaryTask),

        ranking,

        totalMatchedKeywords: ranking.reduce(
            (sum, item) => sum + item.score,
            0
        )
    };
}


/* =====================================================
   9. MULTI-DOMAIN DETECTION
===================================================== */

function detectDomains(message) {
    const text = normalizeText(message);

    if (!text) {
        return [];
    }

    const results = [];

    for (const [domain, keywords] of Object.entries(
        domainKeywords
    )) {
        const result = scoreKeywords(
            text,
            keywords
        );

        if (result.score >= CONFIG.domainThreshold) {
            results.push({
                category: domain,
                score: result.score,
                matchedKeywords: result.matched
            });
        }
    }

    return results
        .sort((a, b) => {
            if (b.score !== a.score) {
                return b.score - a.score;
            }

            return a.category.localeCompare(b.category);
        })
        .slice(0, CONFIG.maxDomains);
}


/* =====================================================
   10. INFORMATION EXTRACTION
===================================================== */

function extractInformation(message) {
    const text = normalizeInput(message);

    if (!text) {
        return {
            originalText: "",
            characterCount: 0,
            wordCount: 0,
            numbers: [],
            quotedText: [],
            sentences: [],
            keywords: [],
            hasNumbers: false,
            hasQuotedText: false,
            hasMultipleSentences: false
        };
    }

    const words = text
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, CONFIG.maxWords);

    const numbers = unique(
        text.match(/-?\d+(?:[.,]\d+)?/g) || []
    ).slice(0, CONFIG.maxNumberCount);

    const quotedText = [];

    const quotePattern = /["“](.+?)["”]/g;

    let match;

    while (
        (match = quotePattern.exec(text)) !== null &&
        quotedText.length < CONFIG.maxQuotedText
    ) {
        quotedText.push(
            match[1].slice(0, CONFIG.maxQuoteLength)
        );
    }

    const sentences = text
        .split(/[.!?;\n]+/)
        .map(item => item.trim())
        .filter(Boolean)
        .slice(0, CONFIG.maxSentences);

    const keywords = unique(
        words.filter(word =>
            word.length >= CONFIG.minKeywordLength
        )
    ).slice(0, CONFIG.maxKeywords);

    return {
        originalText: text,

        characterCount: text.length,
        wordCount: words.length,

        numbers,
        quotedText,
        sentences,
        keywords,

        hasNumbers: numbers.length > 0,
        hasQuotedText: quotedText.length > 0,
        hasMultipleSentences: sentences.length > 1
    };
}


/* =====================================================
   11. OBJECTIVE IDENTIFICATION
===================================================== */

const objectivePatterns = Object.freeze([
    {
        name: "Giải quyết vấn đề",
        keywords: [
            "giải",
            "xử lý",
            "khắc phục",
            "tìm cách"
        ]
    },

    {
        name: "Tạo nội dung",
        keywords: [
            "viết",
            "tạo",
            "soạn",
            "sáng tác",
            "xây dựng"
        ]
    },

    {
        name: "Phân tích",
        keywords: [
            "phân tích",
            "đánh giá",
            "nhận xét",
            "làm rõ"
        ]
    },

    {
        name: "Giải thích",
        keywords: [
            "giải thích",
            "tại sao",
            "vì sao",
            "nguyên nhân"
        ]
    },

    {
        name: "Tìm kiếm thông tin",
        keywords: [
            "tìm kiếm",
            "tra cứu",
            "nghiên cứu",
            "tìm hiểu"
        ]
    },

    {
        name: "So sánh",
        keywords: [
            "so sánh",
            "đối chiếu",
            "khác nhau"
        ]
    },

    {
        name: "Tối ưu hóa",
        keywords: [
            "tối ưu",
            "cải thiện",
            "nâng cấp",
            "hoàn thiện"
        ]
    },

    {
        name: "Kiểm chứng",
        keywords: [
            "kiểm tra",
            "xác minh",
            "chứng minh",
            "đối chứng"
        ]
    }
]);


function identifyObjectives(message) {
    const text = normalizeText(message);

    if (!text) {
        return [];
    }

    const objectives = [];

    for (const pattern of objectivePatterns) {
        const matched = pattern.keywords.filter(
            keyword => containsKeyword(text, keyword)
        );

        if (matched.length) {
            objectives.push({
                id: generateId(),

                name: pattern.name,

                matchedKeywords: matched.slice(
                    0,
                    CONFIG.maxObjectiveMatches
                ),

                priority: objectives.length + 1
            });
        }

        if (objectives.length >= CONFIG.maxObjectives) {
            break;
        }
    }

    if (!objectives.length) {
        objectives.push({
            id: generateId(),
            name: "Hiểu và phản hồi yêu cầu",
            matchedKeywords: [],
            priority: 1
        });
    }

    return objectives;
}


/* =====================================================
   12. MISSING INFORMATION DETECTION
===================================================== */

function identifyMissingInformation(
    message,
    reasoningType = "general"
) {
    const text = normalizeText(message);

    const type = normalizeCategory(reasoningType);

    const missing = [];

    if (!text) {
        return [
            "Nội dung yêu cầu",
            "Mục tiêu cần đạt"
        ];
    }

    if (text.length < 10) {
        missing.push(
            "Yêu cầu có thể cần thêm ngữ cảnh."
        );
    }

    if (
        /so sánh|đối chiếu/.test(text) &&
        !/với|giữa|và/.test(text)
    ) {
        missing.push(
            "Đối tượng cần so sánh."
        );
    }

    if (
        /phân tích/.test(text) &&
        !/về|nhân vật|tác phẩm|vấn đề|hiện tượng/.test(text)
    ) {
        missing.push(
            "Đối tượng cần phân tích."
        );
    }

    const hasMathExpression =
        /[a-z]\s*[\^=+\-*/()]|\d\s*[\^=+\-*/()]|[=<>]/i.test(text);

    if (
        type === "mathematical" &&
        /giải|tính|chứng minh|tìm/.test(text) &&
        !hasMathExpression
    ) {
        missing.push(
            "Biểu thức hoặc dữ kiện toán học."
        );
    }

    if (
        type === "technical" &&
        /sửa lỗi|debug|khắc phục|kiểm tra lỗi/.test(text) &&
        !/lỗi|error|code|đoạn mã|file|tệp|server/i.test(text)
    ) {
        missing.push(
            "Thông tin về lỗi hoặc đoạn mã cần kiểm tra."
        );
    }

    if (
        /dựa trên tài liệu|theo tài liệu/.test(text) &&
        !/tệp|file|pdf|văn bản|nội dung/.test(text)
    ) {
        missing.push(
            "Tài liệu được yêu cầu sử dụng."
        );
    }

    if (
        /tính đạo hàm|tính tích phân/.test(text) &&
        !hasMathExpression
    ) {
        missing.push(
            "Biểu thức cần tính."
        );
    }

    if (
        /lập trình|viết code|sửa code/.test(text) &&
        !/javascript|python|java|html|css|code|mã/.test(text)
    ) {
        missing.push(
            "Ngôn ngữ hoặc môi trường lập trình."
        );
    }

    if (
        type === "research" &&
        /nghiên cứu|tra cứu|tìm hiểu/.test(text) &&
        text.length < 25
    ) {
        missing.push(
            "Phạm vi hoặc mục tiêu nghiên cứu cụ thể."
        );
    }

    return unique(missing).slice(
        0,
        CONFIG.maxMissingInformation
    );
}


/* =====================================================
   13. TASK DECOMPOSITION
===================================================== */

function decomposeTask(
    message,
    primaryTask = "general"
) {
    const text = normalizeInput(message);

    if (!text) {
        return [];
    }

    const category = normalizeCategory(primaryTask);

    const tasks = [];

    function addTask(
        name,
        description,
        priority,
        dependencies = []
    ) {
        if (tasks.length >= CONFIG.maxTasks) {
            return null;
        }

        const task = {
            id: generateId(),

            name: safeString(name, 200),

            description: safeString(
                description,
                CONFIG.maxDescriptionLength
            ),

            priority,

            dependencies: unique(
                dependencies
            ).slice(0, CONFIG.maxDependencies),

            status: "pending"
        };

        tasks.push(task);

        return task;
    }

    const intake = addTask(
        "Tiếp nhận yêu cầu",
        "Đọc và xác định nội dung người dùng cung cấp.",
        1
    );

    const objective = addTask(
        "Phân tích mục tiêu",
        "Xác định mục tiêu chính và kết quả mong muốn.",
        2,
        [intake.id]
    );

    const information = addTask(
        "Phân tích dữ kiện",
        "Xác định thông tin đầu vào và dữ kiện liên quan.",
        3,
        [objective.id]
    );

    const method = addTask(
        "Xác định phương pháp",
        "Lựa chọn hướng xử lý phù hợp với lĩnh vực.",
        4,
        [information.id]
    );

    const specializedTasks = {

        logical: [
            "Phân tích cấu trúc lập luận",
            "Kiểm tra điều kiện và giả thiết",
            "Đánh giá tính nhất quán"
        ],

        mathematical: [
            "Phân tích dữ kiện toán học",
            "Lựa chọn phương pháp giải",
            "Kiểm tra điều kiện và kết quả"
        ],

        analytical: [
            "Xác định các khía cạnh cần phân tích",
            "Đánh giá nguyên nhân và hệ quả",
            "Tổng hợp nhận định"
        ],

        creative: [
            "Xác định mục đích và phong cách",
            "Xây dựng cấu trúc nội dung",
            "Kiểm tra tính mạch lạc"
        ],

        research: [
            "Xác định phạm vi nghiên cứu",
            "Đánh giá dữ liệu và nguồn",
            "Tổng hợp thông tin"
        ],

        technical: [
            "Phân tích cấu trúc kỹ thuật",
            "Kiểm tra logic xử lý",
            "Đánh giá tính tương thích"
        ],

        general: [
            "Phân tích khía cạnh chính",
            "Đánh giá các phương án",
            "Tổng hợp kết quả"
        ]

    };

    const selectedTasks =
        specializedTasks[category] ||
        specializedTasks.general;

    const specialistTasks = [];

    for (const name of selectedTasks) {
        const task = addTask(
            name,
            "Thực hiện bước chuyên môn: " + name + ".",
            tasks.length + 1,
            [method.id]
        );

        if (task) {
            specialistTasks.push(task);
        }
    }

    const specialistIds = specialistTasks.map(
        task => task.id
    );

    const checkTask = addTask(
        "Kiểm tra kết quả",
        "Kiểm tra tính đầy đủ, nhất quán và phù hợp của kết quả.",
        tasks.length + 1,
        specialistIds.length
            ? specialistIds
            : [method.id]
    );

    if (checkTask) {
        addTask(
            "Hoàn thiện phản hồi",
            "Tổng hợp và trình bày kết quả cuối cùng.",
            tasks.length + 1,
            [checkTask.id]
        );
    }

    return tasks;
}


/* =====================================================
   14. BUILD ALTERNATIVES
===================================================== */

const alternativeMethods = Object.freeze({

    mathematical: [
        {
            name: "Phương pháp trực tiếp",
            description:
                "Áp dụng công thức và phép biến đổi phù hợp."
        },
        {
            name: "Phương pháp phân tích",
            description:
                "Chia bài toán thành các phần nhỏ."
        },
        {
            name: "Phương pháp đồ thị",
            description:
                "Sử dụng biểu diễn hình học khi phù hợp."
        },
        {
            name: "Phương pháp kiểm chứng",
            description:
                "Thay ngược hoặc đối chiếu kết quả."
        }
    ],

    logical: [
        {
            name: "Lập luận trực tiếp",
            description:
                "Đi từ giả thiết đến kết luận."
        },
        {
            name: "Phản chứng",
            description:
                "Kiểm tra kết luận thông qua giả định ngược."
        },
        {
            name: "Phân tích trường hợp",
            description:
                "Chia vấn đề thành các trường hợp."
        }
    ],

    analytical: [
        {
            name: "Phân tích nguyên nhân",
            description:
                "Tìm các yếu tố dẫn đến vấn đề."
        },
        {
            name: "Phân tích hệ quả",
            description:
                "Đánh giá tác động và kết quả."
        },
        {
            name: "Phân tích đa chiều",
            description:
                "Xem xét vấn đề từ nhiều góc độ."
        }
    ],

    creative: [
        {
            name: "Phát triển ý tưởng",
            description:
                "Tạo ra nhiều hướng triển khai."
        },
        {
            name: "Xây dựng cấu trúc",
            description:
                "Tổ chức ý tưởng thành một hệ thống."
        },
        {
            name: "Biến đổi góc nhìn",
            description:
                "Tiếp cận vấn đề bằng cách nhìn khác."
        }
    ],

    research: [
        {
            name: "Nghiên cứu theo chủ đề",
            description:
                "Tổ chức thông tin theo từng chủ đề."
        },
        {
            name: "Đối chiếu nguồn",
            description:
                "So sánh và kiểm tra độ tin cậy của nguồn."
        },
        {
            name: "Tổng hợp bằng chứng",
            description:
                "Kết hợp các dữ kiện phù hợp."
        }
    ],

    technical: [
        {
            name: "Phân tích hệ thống",
            description:
                "Kiểm tra cấu trúc và thành phần."
        },
        {
            name: "Phân tích lỗi",
            description:
                "Xác định nguyên nhân và phạm vi lỗi."
        },
        {
            name: "Kiểm tra tương thích",
            description:
                "Đánh giá ảnh hưởng đến các thành phần liên quan."
        }
    ],

    general: [
        {
            name: "Phương pháp trực tiếp",
            description:
                "Giải quyết yêu cầu theo hướng đơn giản."
        },
        {
            name: "Phương pháp phân tích",
            description:
                "Chia nhỏ và xử lý từng khía cạnh."
        },
        {
            name: "Phương pháp tổng hợp",
            description:
                "Kết hợp thông tin để tạo kết quả."
        }
    ]

});


function buildAlternatives(
    message,
    reasoningType = "general"
) {
    const type = normalizeCategory(reasoningType);

    const selected =
        alternativeMethods[type] ||
        alternativeMethods.general;

    return selected
        .slice(0, CONFIG.maxAlternatives)
        .map((item, index) => ({
            id: generateId(),

            name: item.name,

            description: item.description,

            priority: index + 1,

            recommended: index === 0
        }));
}


/* =====================================================
   15. INFORMATION COMPLETENESS
===================================================== */

function calculateInformationCompleteness(
    message,
    missingInformation = []
) {
    const text = normalizeInput(message);

    if (!text) {
        return 0;
    }

    let score = 0.35;

    if (text.length >= 30) {
        score += 0.12;
    }

    if (text.length >= 100) {
        score += 0.10;
    }

    if (text.length >= 250) {
        score += 0.05;
    }

    if (/\d/.test(text)) {
        score += 0.05;
    }

    if (/[.!?]/.test(text)) {
        score += 0.05;
    }

    if (/\b(vì|do|bởi vì|nên|và|hoặc)\b/i.test(text)) {
        score += 0.05;
    }

    if (/yêu cầu|mục tiêu|cần|muốn/.test(text)) {
        score += 0.08;
    }

    const missingCount = Array.isArray(missingInformation)
        ? missingInformation.length
        : 0;

    score -= missingCount * 0.05;

    return Number(
        clamp(score, 0, 1).toFixed(3)
    );
}


function explainCompleteness(score) {
    if (score >= 0.85) {
        return "Đầu vào có nhiều thông tin và tương đối rõ ràng.";
    }

    if (score >= 0.65) {
        return "Đầu vào tương đối đầy đủ, có thể cần làm rõ một số chi tiết.";
    }

    if (score >= 0.4) {
        return "Đầu vào còn thiếu một số dữ kiện quan trọng.";
    }

    return "Đầu vào chưa đủ rõ để xây dựng kế hoạch chi tiết.";
}


/* =====================================================
   16. DEPENDENCY GRAPH
===================================================== */

function analyzeDependencies(tasks) {
    if (!Array.isArray(tasks)) {
        return {
            valid: false,
            totalTasks: 0,
            totalDependencies: 0,
            cycles: [],
            missingDependencies: [],
            selfDependencies: [],
            duplicateIds: [],
            executionOrder: []
        };
    }

    const ids = new Set();
    const duplicateIds = [];
    const missingDependencies = [];
    const selfDependencies = [];

    const taskMap = new Map();

    for (const task of tasks) {
        if (!isPlainObject(task)) {
            continue;
        }

        if (
            typeof task.id !== "string" ||
            !task.id.trim()
        ) {
            continue;
        }

        if (ids.has(task.id)) {
            duplicateIds.push(task.id);
        }

        ids.add(task.id);
        taskMap.set(task.id, task);
    }

    let totalDependencies = 0;

    for (const task of taskMap.values()) {
        const dependencies = Array.isArray(
            task.dependencies
        )
            ? task.dependencies
            : [];

        totalDependencies += dependencies.length;

        for (const dependency of dependencies) {
            if (!ids.has(dependency)) {
                missingDependencies.push({
                    taskId: task.id,
                    dependency
                });
            }

            if (dependency === task.id) {
                selfDependencies.push(task.id);
            }
        }
    }

    const visiting = new Set();
    const visited = new Set();

    const cycles = [];
    const executionOrder = [];

    function visit(id, stack = []) {
        if (visiting.has(id)) {
            const start = stack.indexOf(id);

            cycles.push(
                start >= 0
                    ? [...stack.slice(start), id]
                    : [id, id]
            );

            return false;
        }

        if (visited.has(id)) {
            return true;
        }

        visiting.add(id);

        const task = taskMap.get(id);

        const dependencies = task &&
            Array.isArray(task.dependencies)
            ? task.dependencies
            : [];

        let valid = true;

        for (const dependency of dependencies) {
            if (!taskMap.has(dependency)) {
                continue;
            }

            if (
                !visit(
                    dependency,
                    [...stack, id]
                )
            ) {
                valid = false;
            }
        }

        visiting.delete(id);
        visited.add(id);

        executionOrder.push(id);

        return valid;
    }

    for (const id of taskMap.keys()) {
        visit(id);
    }

    const errors = [];

    if (duplicateIds.length) {
        errors.push("Có ID nhiệm vụ bị trùng.");
    }

    if (missingDependencies.length) {
        errors.push("Có phụ thuộc không tồn tại.");
    }

    if (selfDependencies.length) {
        errors.push("Có nhiệm vụ phụ thuộc vào chính nó.");
    }

    if (cycles.length) {
        errors.push("Phát hiện chu trình phụ thuộc.");
    }

    return {
        valid: errors.length === 0,

        totalTasks: taskMap.size,

        totalDependencies,

        duplicateIds: unique(duplicateIds),

        missingDependencies,

        selfDependencies: unique(selfDependencies),

        cycles,

        executionOrder: unique(executionOrder),

        errors
    };
}


/* =====================================================
   17. BUILD REASONING PLAN
===================================================== */

function buildReasoningPlan({
    message,
    primaryTask = "general",
    tasks: routedTasks = [],
    isMultiDomain = false
} = {}) {
    const normalized = normalizeInput(message);

    if (!normalized) {
        return {
            id: generateId(),
            version: CONFIG.version,
            status: "invalid",
            error: "Nội dung yêu cầu không được để trống."
        };
    }

    const category = normalizeCategory(primaryTask);

    const reasoningAnalysis = analyzeReasoningType(
        normalized,
        category
    );

    const reasoningType = detectReasoningType(
        normalized,
        category
    );

    const objectives = identifyObjectives(
        normalized
    );

    const information = extractInformation(
        normalized
    );

    const missingInformation =
        identifyMissingInformation(
            normalized,
            reasoningType
        );

    const alternatives = buildAlternatives(
        normalized,
        reasoningType
    );

    const tasks = decomposeTask(
        normalized,
        category
    );

    const completeness =
        calculateInformationCompleteness(
            normalized,
            missingInformation
        );

    const detectedDomains = detectDomains(
        normalized
    );

    const routeCategories = Array.isArray(routedTasks)
        ? routedTasks
            .map(item => {
                if (typeof item === "string") {
                    return item;
                }

                return item && (
                    item.category ||
                    item.id
                );
            })
            .filter(item =>
                typeof item === "string" &&
                item.length > 0
            )
        : [];

    const domains = unique([
        category,
        ...routeCategories,
        ...detectedDomains.map(
            item => item.category
        )
    ]).slice(0, CONFIG.maxDomains);

    const domainAnalysis = detectedDomains;

    const multiDomain =
        Boolean(isMultiDomain) ||
        detectedDomains.length >=
            CONFIG.multiDomainThreshold;

    const plan = {
        id: generateId(),

        version: CONFIG.version,

        reasoningType,

        reasoningTypeName:
            reasoningTypes[reasoningType].name,

        reasoningDescription:
            reasoningTypes[reasoningType].description,

        reasoningAnalysis,

        primaryTask: category,

        objectives,

        information,

        missingInformation,

        alternatives,

        tasks,

        domains,

        domainAnalysis,

        isMultiDomain: multiDomain,

        completeness,

        completenessExplanation:
            explainCompleteness(completeness),

        confidence: Number(
            clamp(
                completeness * 0.9,
                0.1,
                0.95
            ).toFixed(3)
        ),

        confidenceNote:
            "Đây là điểm đánh giá mức độ đầy đủ của đầu vào, không phải xác suất câu trả lời đúng.",

        status:
            missingInformation.length > 0
                ? "needs_context"
                : "ready",

        createdAt: new Date().toISOString(),

        note:
            "Đây là kế hoạch phân tích ngoại tuyến, không phải kết quả suy luận của mô hình ngôn ngữ."
    };

    if (CONFIG.enableDependencyValidation) {
        plan.dependencyAnalysis = analyzeDependencies(
            tasks
        );
    }

    plan.validation = validateReasoningPlan(plan);

    return plan;
}


/* =====================================================
   18. VALIDATE REASONING PLAN
===================================================== */

function validateReasoningPlan(plan) {
    const errors = [];
    const warnings = [];

    if (
        !isPlainObject(plan)
    ) {
        return {
            valid: false,
            errors: ["Kế hoạch không hợp lệ."],
            warnings: []
        };
    }

    if (
        typeof plan.id !== "string" ||
        !plan.id
    ) {
        errors.push("Thiếu ID kế hoạch.");
    }

    if (!reasoningTypes[plan.reasoningType]) {
        errors.push("Loại suy luận không hợp lệ.");
    }

    if (!Array.isArray(plan.tasks)) {
        errors.push("Danh sách nhiệm vụ không hợp lệ.");
    }

    if (!Array.isArray(plan.objectives)) {
        errors.push("Danh sách mục tiêu không hợp lệ.");
    }

    if (!Array.isArray(plan.alternatives)) {
        errors.push("Danh sách phương án không hợp lệ.");
    }

    if (Array.isArray(plan.objectives)) {
        if (
            plan.objectives.length >
            CONFIG.maxObjectives
        ) {
            errors.push(
                "Số lượng mục tiêu vượt giới hạn."
            );
        }

        for (const objective of plan.objectives) {
            if (!isPlainObject(objective)) {
                errors.push(
                    "Phát hiện mục tiêu không hợp lệ."
                );
                continue;
            }

            if (
                typeof objective.name !== "string" ||
                !objective.name.trim()
            ) {
                errors.push(
                    "Mục tiêu thiếu tên."
                );
            }
        }
    }

    if (Array.isArray(plan.alternatives)) {
        if (
            plan.alternatives.length >
            CONFIG.maxAlternatives
        ) {
            errors.push(
                "Số lượng phương án vượt giới hạn."
            );
        }
    }

    if (Array.isArray(plan.tasks)) {
        if (plan.tasks.length > CONFIG.maxTasks) {
            errors.push(
                "Số lượng nhiệm vụ vượt giới hạn."
            );
        }

        const dependencyAnalysis =
            analyzeDependencies(plan.tasks);

        if (!dependencyAnalysis.valid) {
            errors.push(
                ...dependencyAnalysis.errors
            );
        }

        for (const task of plan.tasks) {
            if (!isPlainObject(task)) {
                errors.push(
                    "Phát hiện nhiệm vụ không hợp lệ."
                );
                continue;
            }

            if (
                typeof task.id !== "string" ||
                !task.id.trim()
            ) {
                errors.push(
                    "Nhiệm vụ thiếu ID."
                );
            }

            if (
                typeof task.name !== "string" ||
                !task.name.trim()
            ) {
                errors.push(
                    "Nhiệm vụ thiếu tên."
                );
            }

            if (
                !Array.isArray(task.dependencies)
            ) {
                warnings.push(
                    "Nhiệm vụ không có danh sách phụ thuộc hợp lệ."
                );
            } else if (
                task.dependencies.length >
                CONFIG.maxDependencies
            ) {
                errors.push(
                    "Số lượng phụ thuộc vượt giới hạn."
                );
            }

            if (
                typeof task.priority !== "number" ||
                !Number.isFinite(task.priority)
            ) {
                warnings.push(
                    "Nhiệm vụ có mức ưu tiên không hợp lệ."
                );
            }
        }
    }

    if (
        typeof plan.confidence === "number" &&
        (
            plan.confidence < 0 ||
            plan.confidence > 1
        )
    ) {
        warnings.push(
            "Điểm confidence nằm ngoài khoảng thông thường."
        );
    }

    if (
        typeof plan.completeness === "number" &&
        (
            plan.completeness < 0 ||
            plan.completeness > 1
        )
    ) {
        errors.push(
            "Điểm completeness không hợp lệ."
        );
    }

    if (
        plan.status &&
        ![
            "ready",
            "needs_context",
            "invalid"
        ].includes(plan.status)
    ) {
        warnings.push(
            "Trạng thái kế hoạch chưa được chuẩn hóa."
        );
    }

    return {
        valid: errors.length === 0,

        errors: unique(errors),

        warnings: unique(warnings),

        checkedAt: new Date().toISOString()
    };
}


/* =====================================================
   19. REASONING STATUS
===================================================== */

function getReasoningStatus() {
    return {
        name: "AI UNIVERSE REASONING ENGINE MAX",

        version: CONFIG.version,

        status: "online",

        mode: "offline_rule_based",

        reasoningTypes: Object.keys(reasoningTypes),

        totalReasoningTypes:
            Object.keys(reasoningTypes).length,

        capabilities: getReasoningCapabilities(),

        limits: {
            maxInputLength: CONFIG.maxInputLength,
            maxTasks: CONFIG.maxTasks,
            maxSteps: CONFIG.maxSteps,
            maxObjectives: CONFIG.maxObjectives,
            maxAlternatives: CONFIG.maxAlternatives,
            maxDomains: CONFIG.maxDomains,
            maxDependencies: CONFIG.maxDependencies
        },

        limitations: [
            "Không phải mô hình ngôn ngữ lớn.",
            "Không tự thực hiện huấn luyện mô hình.",
            "Không tự truy cập Internet.",
            "Kế hoạch ngoại tuyến cần Brain điều phối thực thi.",
            "Không thể bảo đảm tính đúng đắn chỉ bằng kiểm tra cấu trúc.",
            "Điểm confidence không đại diện cho xác suất đáp án chính xác.",
            "Nhận diện lĩnh vực dựa trên từ khóa, không phải hiểu ngữ nghĩa hoàn chỉnh."
        ]
    };
}


/* =====================================================
   20. CAPABILITIES
===================================================== */

function getReasoningCapabilities() {
    return [
        "reasoning_type_detection",
        "reasoning_type_scoring",
        "multi_domain_detection",
        "domain_keyword_scoring",
        "mathematical_reasoning_classification",
        "logical_reasoning_classification",
        "analytical_reasoning_classification",
        "creative_reasoning_classification",
        "research_reasoning_classification",
        "technical_reasoning_classification",
        "information_extraction",
        "objective_identification",
        "missing_information_detection",
        "task_decomposition",
        "alternative_generation",
        "information_completeness_estimation",
        "completeness_explanation",
        "reasoning_plan_generation",
        "dependency_analysis",
        "dependency_validation",
        "cycle_detection",
        "execution_order_generation",
        "multi_domain_context",
        "input_validation",
        "reasoning_plan_integrity",
        "resource_limits"
    ];
}


/* =====================================================
   21. QUICK ANALYSIS
===================================================== */

function analyzeReasoning(message, primaryTask = "general") {
    const normalized = normalizeInput(message);

    if (!normalized) {
        return createError(
            "Nội dung phân tích không được để trống."
        );
    }

    const reasoningAnalysis = analyzeReasoningType(
        normalized,
        primaryTask
    );

    const reasoningType =
        reasoningAnalysis.primaryType;

    const missingInformation =
        identifyMissingInformation(
            normalized,
            reasoningType
        );

    const completeness =
        calculateInformationCompleteness(
            normalized,
            missingInformation
        );

    return {
        valid: true,

        reasoningType,

        reasoningTypeName:
            reasoningTypes[reasoningType].name,

        reasoningAnalysis,

        domains: detectDomains(normalized),

        objectives: identifyObjectives(normalized),

        missingInformation,

        completeness,

        completenessExplanation:
            explainCompleteness(completeness)
    };
}


/* =====================================================
   22. EXPORT
===================================================== */

module.exports = {
    CONFIG,

    reasoningTypes,

    normalizeInput,

    buildReasoningPlan,

    validateReasoningPlan,

    detectReasoningType,

    analyzeReasoningType,

    analyzeReasoning,

    detectDomains,

    extractInformation,

    identifyObjectives,

    identifyMissingInformation,

    decomposeTask,

    buildAlternatives,

    analyzeDependencies,

    getReasoningStatus,

    getReasoningCapabilities,

    calculateInformationCompleteness,

    explainCompleteness
};