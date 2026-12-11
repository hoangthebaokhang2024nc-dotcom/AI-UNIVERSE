"use strict";

/* =====================================================
   AI UNIVERSE
   KNOWLEDGE ENGINE MAX
   Version 3.0.0
===================================================== */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");


/* =====================================================
   1. CONFIGURATION
===================================================== */

const CONFIG = Object.freeze({

    version: "3.0.0",

    maxKnowledge: 10000,

    maxTitleLength: 300,

    maxContentLength: 20000,

    maxSourceLength: 500,

    maxTags: 30,

    maxTagLength: 100,

    maxResults: 100,

    defaultResults: 20,

    maxImportSize: 5000,

    maxHistory: 50,

    maxMetadataKeys: 30,

    storageFile:
        process.env.KNOWLEDGE_FILE_PATH ||
        path.join(__dirname, "data", "knowledge.json")

});


/* =====================================================
   2. CATEGORIES
===================================================== */

const CATEGORIES = Object.freeze({

    general: "Kiến thức tổng hợp",

    reasoning: "Toán học và suy luận",

    writing: "Viết và ngôn ngữ",

    coding: "Lập trình",

    research: "Nghiên cứu",

    document: "Tài liệu",

    media: "Nội dung đa phương tiện"

});


/* =====================================================
   3. DATABASE
===================================================== */

const knowledgeStore = new Map();

let storageAvailable = true;

let lastStorageError = null;


/* =====================================================
   4. UTILITIES
===================================================== */

function generateId() {

    return (
        "KNW-" +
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


function normalizeText(value) {

    return String(value || "")
        .normalize("NFC")
        .toLowerCase()
        .trim();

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


function cleanMetadata(metadata) {

    if (
        !metadata ||
        typeof metadata !== "object" ||
        Array.isArray(metadata)
    ) {
        return {};
    }

    const result = {};

    for (
        const key of Object.keys(metadata)
            .slice(0, CONFIG.maxMetadataKeys)
    ) {

        if (
            typeof key !== "string" ||
            key.length > 100
        ) {
            continue;
        }

        const value = metadata[key];

        if (
            value === null ||
            typeof value === "string" ||
            typeof value === "boolean" ||
            (
                typeof value === "number" &&
                Number.isFinite(value)
            )
        ) {

            result[key] = value;

        }

    }

    return result;

}


function cleanCategory(category) {

    const value = cleanText(
        category || "general",
        100
    ).toLowerCase();

    return Object.prototype.hasOwnProperty.call(
        CATEGORIES,
        value
    )
        ? value
        : "general";

}


/* =====================================================
   5. VALIDATION
===================================================== */

function validateKnowledge(input) {

    if (
        !input ||
        typeof input !== "object" ||
        Array.isArray(input)
    ) {

        throw new Error(
            "Dữ liệu kiến thức không hợp lệ."
        );

    }

    const title = cleanText(
        input.title,
        CONFIG.maxTitleLength
    );

    const content = cleanText(
        input.content,
        CONFIG.maxContentLength
    );

    if (!title) {

        throw new Error(
            "Tiêu đề kiến thức không được để trống."
        );

    }

    if (!content) {

        throw new Error(
            "Nội dung kiến thức không được để trống."
        );

    }

    return {

        title,

        content,

        category: cleanCategory(input.category),

        tags: cleanTags(input.tags),

        source: cleanText(
            input.source,
            CONFIG.maxSourceLength
        ),

        metadata: cleanMetadata(input.metadata)

    };

}


/* =====================================================
   6. DUPLICATE DETECTION
===================================================== */

function normalizeForDuplicate(text) {

    return normalizeText(text)
        .replace(/[^\p{L}\p{N}\s]/gu, " ")
        .replace(/\s+/g, " ")
        .trim();

}


function findDuplicate(input) {

    const title = normalizeForDuplicate(input.title);

    const content = normalizeForDuplicate(input.content);

    for (const record of knowledgeStore.values()) {

        if (record.category !== input.category) {
            continue;
        }

        const existingTitle = normalizeForDuplicate(
            record.title
        );

        const existingContent = normalizeForDuplicate(
            record.content
        );

        if (
            existingTitle === title &&
            existingContent === content
        ) {

            return record;

        }

    }

    return null;

}


/* =====================================================
   7. ADD KNOWLEDGE
===================================================== */

function addKnowledge(input = {}) {

    const data = validateKnowledge(input);

    if (knowledgeStore.size >= CONFIG.maxKnowledge) {

        throw new Error(
            "Kho kiến thức đã đạt giới hạn."
        );

    }

    const duplicate = findDuplicate(data);

    if (duplicate) {

        return {

            ...cloneData(duplicate),

            duplicate: true

        };

    }

    const now = new Date().toISOString();

    const record = {

        id: generateId(),

        ...data,

        verified: Boolean(input.verified),

        verificationStatus:
            input.verified === true
                ? "verified"
                : "unverified",

        version: 1,

        history: [],

        createdAt: now,

        updatedAt: now

    };

    record.history.push({

        action: "created",

        timestamp: now,

        version: 1

    });

    knowledgeStore.set(
        record.id,
        record
    );

    saveStorage();

    return cloneData(record);

}


/* =====================================================
   8. GET KNOWLEDGE
===================================================== */

function getKnowledge(id) {

    const record = knowledgeStore.get(id);

    return record
        ? cloneData(record)
        : null;

}


/* =====================================================
   9. UPDATE KNOWLEDGE
===================================================== */

function updateKnowledge(id, updates = {}) {

    const record = knowledgeStore.get(id);

    if (!record) {

        throw new Error(
            "Không tìm thấy kiến thức."
        );

    }

    if (
        !updates ||
        typeof updates !== "object" ||
        Array.isArray(updates)
    ) {

        throw new Error(
            "Dữ liệu cập nhật không hợp lệ."
        );

    }

    const candidate = validateKnowledge({

        title:
            updates.title !== undefined
                ? updates.title
                : record.title,

        content:
            updates.content !== undefined
                ? updates.content
                : record.content,

        category:
            updates.category !== undefined
                ? updates.category
                : record.category,

        tags:
            updates.tags !== undefined
                ? updates.tags
                : record.tags,

        source:
            updates.source !== undefined
                ? updates.source
                : record.source,

        metadata:
            updates.metadata !== undefined
                ? {
                    ...record.metadata,
                    ...cleanMetadata(updates.metadata)
                }
                : record.metadata

    });

    const duplicate = findDuplicate(candidate);

    if (
        duplicate &&
        duplicate.id !== id
    ) {

        throw new Error(
            "Nội dung cập nhật trùng với kiến thức đã tồn tại."
        );

    }

    const changed =
        JSON.stringify({

            title: record.title,

            content: record.content,

            category: record.category,

            tags: record.tags,

            source: record.source,

            metadata: record.metadata

        }) !== JSON.stringify(candidate);

    if (!changed) {
        return cloneData(record);
    }

    Object.assign(record, candidate);

    record.version++;

    record.updatedAt = new Date().toISOString();

    record.history.push({

        action: "updated",

        timestamp: record.updatedAt,

        version: record.version

    });

    if (record.history.length > CONFIG.maxHistory) {

        record.history =
            record.history.slice(-CONFIG.maxHistory);

    }

    saveStorage();

    return cloneData(record);

}


/* =====================================================
   10. DELETE KNOWLEDGE
===================================================== */

function deleteKnowledge(id) {

    const deleted = knowledgeStore.delete(id);

    if (deleted) {
        saveStorage();
    }

    return deleted;

}


/* =====================================================
   11. LIST KNOWLEDGE
===================================================== */

function listKnowledge(options = {}) {

    const limit = Math.min(

        Math.max(
            Number(options.limit) || CONFIG.defaultResults,
            1
        ),

        CONFIG.maxResults

    );

    const offset = Math.max(
        Math.floor(Number(options.offset) || 0),
        0
    );

    let results = Array.from(
        knowledgeStore.values()
    );

    if (options.category) {

        const category = cleanText(
            options.category,
            100
        ).toLowerCase();

        results = results.filter(
            record => record.category === category
        );

    }

    if (options.tag) {

        const tag = normalizeText(options.tag);

        results = results.filter(
            record => record.tags.some(
                item => normalizeText(item) === tag
            )
        );

    }

    if (options.source) {

        const source = normalizeText(options.source);

        results = results.filter(
            record => normalizeText(record.source).includes(source)
        );

    }

    if (options.verified !== undefined) {

        const verified = options.verified === true ||
            options.verified === "true";

        results = results.filter(
            record => record.verified === verified
        );

    }

    if (options.search) {

        const query = normalizeText(options.search);

        results = results.filter(record => {

            return (

                normalizeText(record.title).includes(query) ||

                normalizeText(record.content).includes(query) ||

                record.tags.some(tag =>
                    normalizeText(tag).includes(query)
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
   12. SEARCH ENGINE
===================================================== */

function tokenize(text) {

    return normalizeText(text)

        .replace(/[^\p{L}\p{N}\s]/gu, " ")

        .split(/\s+/)

        .filter(word => word.length > 1);

}


function calculateRelevance(query, record) {

    const queryWords = [
        ...new Set(tokenize(query))
    ];

    if (!queryWords.length) {
        return 0;
    }

    const title = normalizeText(record.title);

    const content = normalizeText(record.content);

    const tags = record.tags.map(normalizeText);

    const source = normalizeText(record.source);

    let score = 0;

    const normalizedQuery = normalizeText(query);

    if (title.includes(normalizedQuery)) {
        score += 15;
    }

    if (content.includes(normalizedQuery)) {
        score += 8;
    }

    for (const word of queryWords) {

        if (title.includes(word)) {
            score += 5;
        }

        if (content.includes(word)) {
            score += 2;
        }

        if (tags.some(tag => tag.includes(word))) {
            score += 4;
        }

        if (source.includes(word)) {
            score += 1;
        }

    }

    if (record.verified) {
        score += 2;
    }

    return score;

}


function searchKnowledge(query, options = {}) {

    if (
        typeof query !== "string" ||
        !query.trim()
    ) {

        return [];

    }

    const limit = Math.min(

        Math.max(
            Number(options.limit) || CONFIG.defaultResults,
            1
        ),

        CONFIG.maxResults

    );

    const results = [];

    for (const record of knowledgeStore.values()) {

        if (
            options.category &&
            record.category !== options.category
        ) {
            continue;
        }

        if (
            options.verified === true &&
            !record.verified
        ) {
            continue;
        }

        const relevance = calculateRelevance(
            query,
            record
        );

        if (relevance <= 0) {
            continue;
        }

        results.push({

            ...cloneData(record),

            relevance

        });

    }

    return results

        .sort((a, b) => {

            if (b.relevance !== a.relevance) {
                return b.relevance - a.relevance;
            }

            return new Date(b.updatedAt) -
                new Date(a.updatedAt);

        })

        .slice(0, limit);

}


/* =====================================================
   13. VERIFY KNOWLEDGE
===================================================== */

function verifyKnowledge(id, reviewer = "system") {

    const record = knowledgeStore.get(id);

    if (!record) {

        throw new Error(
            "Không tìm thấy kiến thức."
        );

    }

    record.verified = true;

    record.verificationStatus = "verified";

    record.metadata = {

        ...record.metadata,

        verifiedBy: cleanText(reviewer, 100),

        verifiedAt: new Date().toISOString()

    };

    record.updatedAt = new Date().toISOString();

    record.history.push({

        action: "verified",

        reviewer: cleanText(reviewer, 100),

        timestamp: record.updatedAt,

        version: record.version

    });

    if (record.history.length > CONFIG.maxHistory) {

        record.history =
            record.history.slice(-CONFIG.maxHistory);

    }

    saveStorage();

    return cloneData(record);

}


/* =====================================================
   14. UNVERIFY KNOWLEDGE
===================================================== */

function unverifyKnowledge(id, reviewer = "system") {

    const record = knowledgeStore.get(id);

    if (!record) {
        return null;
    }

    record.verified = false;

    record.verificationStatus = "unverified";

    record.metadata = {

        ...record.metadata,

        verificationRevokedBy: cleanText(reviewer, 100),

        verificationRevokedAt: new Date().toISOString()

    };

    record.updatedAt = new Date().toISOString();

    record.history.push({

        action: "verification_revoked",

        reviewer: cleanText(reviewer, 100),

        timestamp: record.updatedAt,

        version: record.version

    });

    if (record.history.length > CONFIG.maxHistory) {

        record.history =
            record.history.slice(-CONFIG.maxHistory);

    }

    saveStorage();

    return cloneData(record);

}


/* =====================================================
   15. KNOWLEDGE STATISTICS
===================================================== */

function getKnowledgeStats() {

    const records = Array.from(
        knowledgeStore.values()
    );

    const categories = {};

    for (const category of Object.keys(CATEGORIES)) {

        categories[category] = records.filter(
            record => record.category === category
        ).length;

    }

    return {

        total: records.length,

        verified: records.filter(
            record => record.verified
        ).length,

        unverified: records.filter(
            record => !record.verified
        ).length,

        categories,

        totalTags: new Set(
            records.flatMap(record => record.tags)
        ).size,

        totalCharacters: records.reduce(
            (sum, record) =>
                sum + record.content.length,
            0
        )

    };

}


/* =====================================================
   16. EXPORT KNOWLEDGE
===================================================== */

function exportKnowledge() {

    const records = Array.from(
        knowledgeStore.values()
    ).map(cloneData);

    return {

        system: "AI UNIVERSE KNOWLEDGE ENGINE",

        version: CONFIG.version,

        exportedAt: new Date().toISOString(),

        total: records.length,

        knowledge: records

    };

}


/* =====================================================
   17. IMPORT KNOWLEDGE
===================================================== */

function importKnowledge(data) {

    if (
        !data ||
        !Array.isArray(data.knowledge)
    ) {

        throw new Error(
            "Dữ liệu nhập Knowledge không hợp lệ."
        );

    }

    if (
        data.knowledge.length >
        CONFIG.maxImportSize
    ) {

        throw new Error(
            "Dữ liệu nhập vượt giới hạn."
        );

    }

    const imported = [];

    const errors = [];

    for (
        let index = 0;
        index < data.knowledge.length;
        index++
    ) {

        try {

            if (
                knowledgeStore.size >=
                CONFIG.maxKnowledge
            ) {

                throw new Error(
                    "Kho kiến thức đã đạt giới hạn."
                );

            }

            const input = data.knowledge[index];

            const validated = validateKnowledge(input);

            const duplicate = findDuplicate(validated);

            if (duplicate) {

                throw new Error(
                    "Kiến thức đã tồn tại."
                );

            }

            const now = new Date().toISOString();

            const record = {

                id: generateId(),

                ...validated,

                verified: input.verified === true,

                verificationStatus:
                    input.verified === true
                        ? "verified"
                        : "unverified",

                version: Math.max(
                    1,
                    Number(input.version) || 1
                ),

                history: Array.isArray(input.history)
                    ? input.history.slice(-CONFIG.maxHistory)
                    : [],

                createdAt: cleanDate(input.createdAt),

                updatedAt: cleanDate(input.updatedAt)

            };

            knowledgeStore.set(
                record.id,
                record
            );

            imported.push(record.id);

        }

        catch (error) {

            errors.push({

                index,

                message: error.message

            });

        }

    }

    saveStorage();

    return {

        success: errors.length === 0,

        imported: imported.length,

        failed: errors.length,

        ids: imported,

        errors

    };

}


/* =====================================================
   18. CLEAR KNOWLEDGE
===================================================== */

function clearKnowledge() {

    knowledgeStore.clear();

    saveStorage();

    return true;

}


/* =====================================================
   19. PERSISTENT STORAGE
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

            system: "AI UNIVERSE KNOWLEDGE ENGINE",

            version: CONFIG.version,

            savedAt: new Date().toISOString(),

            knowledge: Array.from(
                knowledgeStore.values()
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
   20. LOAD STORAGE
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

        if (
            !data ||
            !Array.isArray(data.knowledge)
        ) {

            throw new Error(
                "Cấu trúc dữ liệu Knowledge không hợp lệ."
            );

        }

        knowledgeStore.clear();

        for (const item of data.knowledge.slice(
            -CONFIG.maxKnowledge
        )) {

            try {

                if (
                    !item ||
                    typeof item.id !== "string"
                ) {
                    continue;
                }

                const validated = validateKnowledge(item);

                const record = {

                    id: item.id,

                    ...validated,

                    verified: item.verified === true,

                    verificationStatus:
                        item.verified === true
                            ? "verified"
                            : "unverified",

                    version: Math.max(
                        1,
                        Number(item.version) || 1
                    ),

                    history: Array.isArray(item.history)
                        ? item.history.slice(-CONFIG.maxHistory)
                        : [],

                    createdAt: cleanDate(item.createdAt),

                    updatedAt: cleanDate(item.updatedAt)

                };

                knowledgeStore.set(
                    record.id,
                    record
                );

            }

            catch (_) {

                // Bỏ qua bản ghi lỗi, giữ lại bản ghi hợp lệ.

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
   21. KNOWLEDGE STATUS
===================================================== */

function getKnowledgeStatus() {

    return {

        name: "AI UNIVERSE KNOWLEDGE ENGINE MAX",

        version: CONFIG.version,

        status: "online",

        storage: "json_file",

        storageAvailable,

        storageFile: CONFIG.storageFile,

        storageError: lastStorageError,

        totalKnowledge: knowledgeStore.size,

        maxKnowledge: CONFIG.maxKnowledge,

        searchEngine: "keyword_relevance",

        semanticSearch: false,

        categories: Object.keys(CATEGORIES),

        capabilities: getKnowledgeCapabilities()

    };

}


/* =====================================================
   22. CAPABILITIES
===================================================== */

function getKnowledgeCapabilities() {

    return [

        "knowledge_creation",

        "knowledge_retrieval",

        "knowledge_update",

        "knowledge_deletion",

        "knowledge_search",

        "keyword_relevance",

        "category_filtering",

        "tag_filtering",

        "source_filtering",

        "verification_filtering",

        "duplicate_detection",

        "metadata_management",

        "version_tracking",

        "change_history",

        "knowledge_verification",

        "knowledge_export",

        "knowledge_import",

        "knowledge_statistics",

        "persistent_json_storage",

        "automatic_data_recovery",

        "input_validation"

    ];

}


/* =====================================================
   23. EXPORT SYSTEM
===================================================== */

module.exports = {

    CONFIG,

    CATEGORIES,

    normalizeText,

    cloneData,

    generateId,

    normalizeTags: cleanTags,

    validateKnowledge,

    addKnowledge,

    getKnowledge,

    updateKnowledge,

    deleteKnowledge,

    listKnowledge,

    tokenize,

    calculateRelevance,

    searchKnowledge,

    verifyKnowledge,

    unverifyKnowledge,

    getKnowledgeStats,

    exportKnowledge,

    importKnowledge,

    clearKnowledge,

    getKnowledgeStatus,

    getKnowledgeCapabilities

};


/* =====================================================
   24. INITIALIZE
===================================================== */

loadStorage();