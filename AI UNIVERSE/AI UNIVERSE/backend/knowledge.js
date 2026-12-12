"use strict";

/* =====================================================
   AI UNIVERSE
   KNOWLEDGE ENGINE MAX
   Version: 4.0.0

   - Advanced knowledge management
   - Improved keyword retrieval
   - Relevance scoring
   - Related knowledge retrieval
   - Duplicate detection
   - Data validation
   - Persistent JSON storage
   - Import / Export
   - Backward-compatible API
===================================================== */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");


/* =====================================================
   1. CONFIGURATION
===================================================== */

const CONFIG = Object.freeze({

    version: "4.0.0",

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

    minSearchScore: 0,

    titleWeight: 5,

    contentWeight: 2,

    tagWeight: 4,

    sourceWeight: 1,

    exactTitleBonus: 20,

    exactContentBonus: 10,

    phraseBonus: 8,

    verifiedBonus: 3,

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

let lastStorageSave = null;

let lastStorageLoad = null;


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


function safeNumber(value, fallback = 0) {

    const number = Number(value);

    return Number.isFinite(number)
        ? number
        : fallback;

}


function createHistoryEntry(
    action,
    version,
    extra = {}
) {

    return {

        action,

        timestamp: new Date().toISOString(),

        version,

        ...cleanMetadata(extra)

    };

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


function findDuplicate(input, excludeId = null) {

    const title = normalizeForDuplicate(
        input.title
    );

    const content = normalizeForDuplicate(
        input.content
    );

    for (const record of knowledgeStore.values()) {

        if (record.id === excludeId) {
            continue;
        }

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

        verified: input.verified === true,

        verificationStatus:
            input.verified === true
                ? "verified"
                : "unverified",

        version: 1,

        history: [],

        createdAt: now,

        updatedAt: now

    };

    record.history.push(
        createHistoryEntry("created", 1)
    );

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


function getKnowledgeByCategory(category, options = {}) {

    return listKnowledge({

        ...options,

        category

    });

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

    const duplicate = findDuplicate(
        candidate,
        id
    );

    if (duplicate) {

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

    record.history.push(
        createHistoryEntry(
            "updated",
            record.version
        )
    );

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
            Math.floor(
                safeNumber(
                    options.limit,
                    CONFIG.defaultResults
                )
            ),
            1
        ),

        CONFIG.maxResults

    );

    const offset = Math.max(

        Math.floor(
            safeNumber(options.offset, 0)
        ),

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

        const source = normalizeText(
            options.source
        );

        results = results.filter(
            record => normalizeText(
                record.source
            ).includes(source)
        );

    }

    if (options.verified !== undefined) {

        const verified =
            options.verified === true ||
            options.verified === "true";

        results = results.filter(
            record => record.verified === verified
        );

    }

    if (options.search) {

        const query = normalizeText(
            options.search
        );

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
   12. TOKENIZATION
===================================================== */

function tokenize(text) {

    return normalizeText(text)

        .replace(/[^\p{L}\p{N}\s]/gu, " ")

        .split(/\s+/)

        .filter(word => word.length > 1);

}


function getUniqueTokens(text) {

    return [
        ...new Set(tokenize(text))
    ];

}


/* =====================================================
   13. ADVANCED RELEVANCE ENGINE
===================================================== */

function calculateRelevance(query, record) {

    const queryWords = getUniqueTokens(query);

    if (!queryWords.length) {
        return 0;
    }

    const title = normalizeText(record.title);

    const content = normalizeText(record.content);

    const tags = record.tags.map(normalizeText);

    const source = normalizeText(record.source);

    const normalizedQuery = normalizeText(query);

    let score = 0;

    let matchedWords = 0;

    if (title === normalizedQuery) {

        score += CONFIG.exactTitleBonus;

    }
    else if (title.includes(normalizedQuery)) {

        score += CONFIG.titleWeight * 3;

    }

    if (content.includes(normalizedQuery)) {

        score += CONFIG.exactContentBonus;

    }

    if (
        title.includes(normalizedQuery) ||
        content.includes(normalizedQuery)
    ) {

        score += CONFIG.phraseBonus;

    }

    for (const word of queryWords) {

        let matched = false;

        if (title.includes(word)) {

            score += CONFIG.titleWeight;

            matched = true;

        }

        if (content.includes(word)) {

            score += CONFIG.contentWeight;

            matched = true;

        }

        if (tags.some(tag => tag.includes(word))) {

            score += CONFIG.tagWeight;

            matched = true;

        }

        if (source.includes(word)) {

            score += CONFIG.sourceWeight;

            matched = true;

        }

        if (matched) {
            matchedWords++;
        }

    }

    const coverage =
        matchedWords / queryWords.length;

    score += coverage * 5;

    if (record.verified) {

        score += CONFIG.verifiedBonus;

    }

    return Math.round(score * 100) / 100;

}


/* =====================================================
   14. SEARCH FILTERS
===================================================== */

function matchesSearchOptions(record, options = {}) {

    if (
        options.category &&
        record.category !== options.category
    ) {

        return false;

    }

    if (
        options.verified === true &&
        !record.verified
    ) {

        return false;

    }

    if (
        options.verified === false &&
        record.verified
    ) {

        return false;

    }

    if (options.tag) {

        const tag = normalizeText(options.tag);

        if (
            !record.tags.some(
                item => normalizeText(item) === tag
            )
        ) {

            return false;

        }

    }

    if (options.source) {

        if (
            !normalizeText(record.source).includes(
                normalizeText(options.source)
            )
        ) {

            return false;

        }

    }

    return true;

}


/* =====================================================
   15. ADVANCED SEARCH ENGINE
===================================================== */

function searchKnowledge(query, options = {}) {

    if (
        typeof query !== "string" ||
        !query.trim()
    ) {

        return [];

    }

    const limit = Math.min(

        Math.max(
            Math.floor(
                safeNumber(
                    options.limit,
                    CONFIG.defaultResults
                )
            ),
            1
        ),

        CONFIG.maxResults

    );

    const results = [];

    for (const record of knowledgeStore.values()) {

        if (!matchesSearchOptions(record, options)) {
            continue;
        }

        const relevance = calculateRelevance(
            query,
            record
        );

        if (
            relevance <=
            safeNumber(
                options.minRelevance,
                CONFIG.minSearchScore
            )
        ) {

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
   16. KNOWLEDGE RETRIEVAL
===================================================== */

/*
    Backward-compatible alias.

    Brain can call:

    retrieveKnowledge(message, options)

    or:

    searchKnowledge(message, options)
*/

function retrieveKnowledge(query, options = {}) {

    return searchKnowledge(
        query,
        options
    );

}


/* =====================================================
   17. RELATED KNOWLEDGE
===================================================== */

function getRelatedKnowledge(id, options = {}) {

    const sourceRecord = knowledgeStore.get(id);

    if (!sourceRecord) {
        return [];
    }

    const limit = Math.min(

        Math.max(
            Math.floor(
                safeNumber(
                    options.limit,
                    10
                )
            ),
            1
        ),

        CONFIG.maxResults

    );

    const query = [

        sourceRecord.title,

        sourceRecord.tags.join(" "),

        sourceRecord.category

    ].join(" ");

    const results = searchKnowledge(
        query,
        {
            ...options,
            limit: CONFIG.maxResults
        }
    );

    return results

        .filter(record => record.id !== id)

        .slice(0, limit);

}


/* =====================================================
   18. VERIFY KNOWLEDGE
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
   19. UNVERIFY KNOWLEDGE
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
   20. KNOWLEDGE STATISTICS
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
        ),

        averageContentLength:
            records.length > 0
                ? Math.round(
                    records.reduce(
                        (sum, record) =>
                            sum + record.content.length,
                        0
                    ) / records.length
                )
                : 0

    };

}


/* =====================================================
   21. EXPORT KNOWLEDGE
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
   22. IMPORT KNOWLEDGE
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
                    Math.floor(
                        safeNumber(input.version, 1)
                    )
                ),

                history: Array.isArray(input.history)
                    ? input.history
                        .filter(item =>
                            item &&
                            typeof item === "object" &&
                            !Array.isArray(item)
                        )
                        .slice(-CONFIG.maxHistory)
                        .map(item => cleanMetadata(item))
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
   23. CLEAR KNOWLEDGE
===================================================== */

function clearKnowledge() {

    knowledgeStore.clear();

    saveStorage();

    return true;

}


/* =====================================================
   24. PERSISTENT STORAGE
===================================================== */

function saveStorage() {

    let temporaryFile = null;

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

        temporaryFile =
            CONFIG.storageFile +
            "." +
            crypto.randomBytes(6).toString("hex") +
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

        lastStorageSave = new Date().toISOString();

        return true;

    }

    catch (error) {

        storageAvailable = false;

        lastStorageError = error.message;

        if (
            temporaryFile &&
            fs.existsSync(temporaryFile)
        ) {

            try {
                fs.unlinkSync(temporaryFile);
            }
            catch (_) {}

        }

        return false;

    }

}


/* =====================================================
   25. LOAD STORAGE
===================================================== */

function loadStorage() {

    try {

        if (!fs.existsSync(CONFIG.storageFile)) {

            const saved = saveStorage();

            return saved;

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

        for (
            const item of data.knowledge.slice(
                -CONFIG.maxKnowledge
            )
        ) {

            try {

                if (
                    !item ||
                    typeof item.id !== "string" ||
                    !item.id.trim()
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
                        Math.floor(
                            safeNumber(item.version, 1)
                        )
                    ),

                    history: Array.isArray(item.history)
                        ? item.history
                            .filter(entry =>
                                entry &&
                                typeof entry === "object" &&
                                !Array.isArray(entry)
                            )
                            .slice(-CONFIG.maxHistory)
                            .map(entry => cleanMetadata(entry))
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

                // Bỏ qua bản ghi lỗi.
                // Các bản ghi hợp lệ khác vẫn được giữ lại.

            }

        }

        storageAvailable = true;

        lastStorageError = null;

        lastStorageLoad = new Date().toISOString();

        return true;

    }

    catch (error) {

        storageAvailable = false;

        lastStorageError = error.message;

        return false;

    }

}


/* =====================================================
   26. STORAGE STATUS
===================================================== */

function getStorageStatus() {

    let fileExists = false;

    let fileSize = 0;

    try {

        if (fs.existsSync(CONFIG.storageFile)) {

            fileExists = true;

            fileSize = fs.statSync(
                CONFIG.storageFile
            ).size;

        }

    }

    catch (_) {}

    return {

        available: storageAvailable,

        fileExists,

        fileSize,

        filePath: CONFIG.storageFile,

        lastSave: lastStorageSave,

        lastLoad: lastStorageLoad,

        lastError: lastStorageError

    };

}


/* =====================================================
   27. KNOWLEDGE STATUS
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

        searchEngine: "advanced_keyword_relevance",

        semanticSearch: false,

        relatedKnowledge: true,

        categories: Object.keys(CATEGORIES),

        capabilities: getKnowledgeCapabilities()

    };

}


/* =====================================================
   28. CAPABILITIES
===================================================== */

function getKnowledgeCapabilities() {

    return [

        "knowledge_creation",

        "knowledge_retrieval",

        "knowledge_update",

        "knowledge_deletion",

        "knowledge_search",

        "advanced_keyword_relevance",

        "phrase_matching",

        "word_coverage_scoring",

        "category_filtering",

        "tag_filtering",

        "source_filtering",

        "verification_filtering",

        "duplicate_detection",

        "metadata_management",

        "version_tracking",

        "change_history",

        "knowledge_verification",

        "related_knowledge_retrieval",

        "knowledge_export",

        "knowledge_import",

        "knowledge_statistics",

        "persistent_json_storage",

        "storage_health_monitoring",

        "input_validation",

        "backward_compatible_api"

    ];

}


/* =====================================================
   29. EXPORT SYSTEM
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

    getKnowledgeByCategory,

    updateKnowledge,

    deleteKnowledge,

    listKnowledge,

    tokenize,

    getUniqueTokens,

    calculateRelevance,

    searchKnowledge,

    retrieveKnowledge,

    getRelatedKnowledge,

    verifyKnowledge,

    unverifyKnowledge,

    getKnowledgeStats,

    exportKnowledge,

    importKnowledge,

    clearKnowledge,

    saveStorage,

    loadStorage,

    getStorageStatus,

    getKnowledgeStatus,

    getKnowledgeCapabilities

};


/* =====================================================
   30. INITIALIZE
===================================================== */

loadStorage();