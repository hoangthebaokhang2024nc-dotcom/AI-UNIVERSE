"use strict";

/* =====================================================
   AI UNIVERSE
   TESTING MANAGER
   Version: 1.0.0

   Hệ thống quản lý kiểm thử trung tâm.
===================================================== */

const CONFIG = {
    MAX_TESTS: 2000,
    MAX_RUNS: 500,
    MAX_RESULTS: 10000,
    DEFAULT_TIMEOUT: 10000
};

/* =====================================================
   1. KHO DỮ LIỆU
===================================================== */

const testStore = new Map();
const runStore = new Map();
const testResults = [];
const testLogs = [];

let running = false;

/* =====================================================
   2. TIỆN ÍCH
===================================================== */

function createId(prefix = "test") {
    return `${prefix}_${Date.now()}_${Math.random()
        .toString(36).slice(2, 9)}`;
}

function clone(data) {
    if (data === undefined) return undefined;

    return JSON.parse(JSON.stringify(data));
}

function log(action, details = {}) {
    testLogs.unshift({
        id: createId("log"),
        action,
        details: clone(details),
        timestamp: new Date().toISOString()
    });

    if (testLogs.length > 3000) {
        testLogs.pop();
    }
}

function normalizeName(value) {
    if (typeof value !== "string" || !value.trim()) {
        throw new Error("Tên không hợp lệ.");
    }

    return value.trim();
}

/* =====================================================
   3. ĐĂNG KÝ BÀI KIỂM THỬ
===================================================== */

function registerTest({
    name,
    description = "",
    category = "general",
    module = null,
    handler,
    timeout = CONFIG.DEFAULT_TIMEOUT,
    tags = []
} = {}) {
    name = normalizeName(name);

    if (typeof handler !== "function") {
        throw new Error("Test phải có handler hợp lệ.");
    }

    if (testStore.size >= CONFIG.MAX_TESTS) {
        throw new Error("Đã đạt giới hạn bài kiểm thử.");
    }

    const id = createId("test");

    const test = {
        id,
        name,
        description: String(description).slice(0, 1000),
        category: normalizeName(category),
        module,
        handler,
        timeout: Math.max(100, Number(timeout) || CONFIG.DEFAULT_TIMEOUT),
        tags: Array.isArray(tags) ? tags.map(String) : [],
        enabled: true,
        createdAt: new Date().toISOString(),
        lastRunAt: null,
        lastStatus: "not_run"
    };

    testStore.set(id, test);

    log("TEST_REGISTERED", {
        id,
        name,
        category
    });

    return getTest(id);
}

/* =====================================================
   4. TRUY XUẤT BÀI KIỂM THỬ
===================================================== */

function getTest(id) {
    const test = testStore.get(id);

    if (!test) return null;

    const { handler, ...publicData } = test;

    return clone(publicData);
}

function listTests({
    category = null,
    module = null,
    enabled = null
} = {}) {
    return Array.from(testStore.values())
        .filter(test => {
            if (category && test.category !== category) {
                return false;
            }

            if (module && test.module !== module) {
                return false;
            }

            if (enabled !== null && test.enabled !== enabled) {
                return false;
            }

            return true;
        })
        .map(test => {
            const { handler, ...data } = test;
            return clone(data);
        });
}

/* =====================================================
   5. CẬP NHẬT BÀI KIỂM THỬ
===================================================== */

function updateTest(id, updates = {}) {
    const test = testStore.get(id);

    if (!test) {
        throw new Error("Không tìm thấy bài kiểm thử.");
    }

    if (updates.name !== undefined) {
        test.name = normalizeName(updates.name);
    }

    if (updates.description !== undefined) {
        test.description = String(updates.description).slice(0, 1000);
    }

    if (updates.category !== undefined) {
        test.category = normalizeName(updates.category);
    }

    if (updates.handler !== undefined) {
        if (typeof updates.handler !== "function") {
            throw new Error("Handler không hợp lệ.");
        }

        test.handler = updates.handler;
    }

    if (updates.timeout !== undefined) {
        test.timeout = Math.max(
            100,
            Number(updates.timeout) || CONFIG.DEFAULT_TIMEOUT
        );
    }

    if (updates.enabled !== undefined) {
        test.enabled = Boolean(updates.enabled);
    }

    test.updatedAt = new Date().toISOString();

    log("TEST_UPDATED", { id });

    return getTest(id);
}

/* =====================================================
   6. XÓA BÀI KIỂM THỬ
===================================================== */

function deleteTest(id) {
    const deleted = testStore.delete(id);

    if (deleted) {
        log("TEST_DELETED", { id });
    }

    return deleted;
}

/* =====================================================
   7. CHẠY MỘT BÀI KIỂM THỬ
===================================================== */

async function runSingleTest(test) {
    const start = Date.now();

    const result = {
        id: createId("result"),
        testId: test.id,
        testName: test.name,
        category: test.category,
        module: test.module,
        status: "running",
        duration: 0,
        error: null,
        output: null,
        startedAt: new Date().toISOString()
    };

    let timeoutId;

    try {
        const timeoutPromise = new Promise((_, reject) => {
            timeoutId = setTimeout(() => {
                reject(new Error("TEST_TIMEOUT"));
            }, test.timeout);
        });

        const executionPromise = Promise.resolve().then(
            () => test.handler()
        );

        const output = await Promise.race([
            executionPromise,
            timeoutPromise
        ]);

        result.status = "passed";

        result.output = output === undefined
            ? null
            : clone(output);

    } catch (error) {
        result.status = error.message === "TEST_TIMEOUT"
            ? "timeout"
            : "failed";

        result.error = {
            message: error.message || String(error),
            name: error.name || "Error"
        };

    } finally {
        clearTimeout(timeoutId);

        result.duration = Date.now() - start;

        result.finishedAt = new Date().toISOString();

        test.lastRunAt = result.finishedAt;
        test.lastStatus = result.status;

        testResults.unshift(result);

        if (testResults.length > CONFIG.MAX_RESULTS) {
            testResults.pop();
        }

        log("TEST_FINISHED", {
            testId: test.id,
            status: result.status,
            duration: result.duration
        });
    }

    return clone(result);
}

/* =====================================================
   8. CHẠY MỘT TEST THEO ID
===================================================== */

async function runTest(id) {
    const test = testStore.get(id);

    if (!test) {
        throw new Error("Không tìm thấy bài kiểm thử.");
    }

    if (!test.enabled) {
        throw new Error("Bài kiểm thử đang bị vô hiệu hóa.");
    }

    if (running) {
        throw new Error("Một lượt kiểm thử khác đang chạy.");
    }

    running = true;

    try {
        return await runSingleTest(test);
    } finally {
        running = false;
    }
}

/* =====================================================
   9. CHẠY NHIỀU TEST
===================================================== */

async function runAllTests({
    category = null,
    module = null,
    stopOnFailure = false
} = {}) {
    if (running) {
        throw new Error("Hệ thống kiểm thử đang bận.");
    }

    const tests = Array.from(testStore.values())
        .filter(test => test.enabled)
        .filter(test => !category || test.category === category)
        .filter(test => !module || test.module === module);

    if (runStore.size >= CONFIG.MAX_RUNS) {
        const oldest = runStore.keys().next().value;
        runStore.delete(oldest);
    }

    const runId = createId("run");

    const run = {
        id: runId,
        status: "running",
        total: tests.length,
        passed: 0,
        failed: 0,
        timeout: 0,
        results: [],
        startedAt: new Date().toISOString(),
        finishedAt: null
    };

    runStore.set(runId, run);

    running = true;

    try {
        for (const test of tests) {
            const result = await runSingleTest(test);

            run.results.push(result);

            if (result.status === "passed") {
                run.passed++;
            } else if (result.status === "timeout") {
                run.timeout++;
            } else {
                run.failed++;
            }

            if (
                stopOnFailure &&
                result.status !== "passed"
            ) {
                break;
            }
        }

        run.status = run.failed === 0 && run.timeout === 0
            ? "completed"
            : "completed_with_errors";

    } catch (error) {
        run.status = "error";
        run.error = error.message;

    } finally {
        running = false;

        run.finishedAt = new Date().toISOString();

        run.duration =
            new Date(run.finishedAt).getTime() -
            new Date(run.startedAt).getTime();

        log("TEST_RUN_COMPLETED", {
            runId,
            total: run.total,
            passed: run.passed,
            failed: run.failed,
            timeout: run.timeout
        });
    }

    return clone(run);
}

/* =====================================================
   10. KIỂM TRA MODULE
===================================================== */

function inspectModule(moduleName, moduleInstance, requiredFunctions = []) {
    const result = {
        module: moduleName,
        loaded: Boolean(moduleInstance),
        requiredFunctions: [...requiredFunctions],
        missingFunctions: [],
        valid: false
    };

    if (!moduleInstance) {
        result.missingFunctions = [...requiredFunctions];
        return result;
    }

    result.missingFunctions = requiredFunctions.filter(
        name => typeof moduleInstance[name] !== "function"
    );

    result.valid = result.missingFunctions.length === 0;

    return result;
}

/* =====================================================
   11. KIỂM TRA NHIỀU MODULE
===================================================== */

function inspectModules(moduleRegistry, requirements = {}) {
    const results = [];

    for (const [name, requiredFunctions] of Object.entries(
        requirements
    )) {
        results.push(
            inspectModule(
                name,
                moduleRegistry[name],
                requiredFunctions
            )
        );
    }

    return {
        total: results.length,
        valid: results.filter(item => item.valid).length,
        invalid: results.filter(item => !item.valid).length,
        results
    };
}

/* =====================================================
   12. LẤY KẾT QUẢ KIỂM THỬ
===================================================== */

function getResult(id) {
    const result = testResults.find(
        item => item.id === id
    );

    return result ? clone(result) : null;
}

function listResults({
    status = null,
    category = null,
    limit = 100
} = {}) {
    limit = Math.max(
        1,
        Math.min(Number(limit) || 100, CONFIG.MAX_RESULTS)
    );

    return testResults
        .filter(item => !status || item.status === status)
        .filter(item => !category || item.category === category)
        .slice(0, limit)
        .map(clone);
}

/* =====================================================
   13. LỊCH SỬ CÁC LƯỢT KIỂM THỬ
===================================================== */

function getRun(id) {
    const run = runStore.get(id);

    return run ? clone(run) : null;
}

function listRuns(limit = 50) {
    limit = Math.max(
        1,
        Math.min(Number(limit) || 50, CONFIG.MAX_RUNS)
    );

    return Array.from(runStore.values())
        .slice(-limit)
        .reverse()
        .map(clone);
}

/* =====================================================
   14. THỐNG KÊ
===================================================== */

function getStatistics() {
    const total = testResults.length;

    const passed = testResults.filter(
        item => item.status === "passed"
    ).length;

    const failed = testResults.filter(
        item => item.status === "failed"
    ).length;

    const timeout = testResults.filter(
        item => item.status === "timeout"
    ).length;

    return {
        registeredTests: testStore.size,
        totalRuns: runStore.size,
        totalResults: total,
        passed,
        failed,
        timeout,
        pendingTests: Array.from(testStore.values()).filter(
            test => test.lastStatus === "not_run"
        ).length,
        passRate: total
            ? Number((passed / total * 100).toFixed(2))
            : 0,
        running
    };
}

/* =====================================================
   15. NHẬT KÝ
===================================================== */

function getLogs(limit = 100) {
    limit = Math.max(
        1,
        Math.min(Number(limit) || 100, 3000)
    );

    return testLogs.slice(0, limit).map(clone);
}

function clearLogs() {
    testLogs.length = 0;
    log("LOGS_CLEARED");

    return true;
}

/* =====================================================
   16. XÓA LỊCH SỬ KẾT QUẢ
===================================================== */

function clearResults() {
    if (running) {
        throw new Error("Không thể xóa khi đang kiểm thử.");
    }

    testResults.length = 0;
    runStore.clear();

    log("RESULTS_CLEARED");

    return true;
}

/* =====================================================
   17. TRẠNG THÁI MODULE
===================================================== */

function getStatus() {
    return {
        name: "Testing Manager",
        version: "1.0.0",
        status: running ? "testing" : "ready",
        storage: "memory",
        automaticTesting: false,
        stats: getStatistics()
    };
}

/* =====================================================
   18. EXPORT
===================================================== */

module.exports = {
    registerTest,
    getTest,
    listTests,
    updateTest,
    deleteTest,

    runTest,
    runAllTests,

    inspectModule,
    inspectModules,

    getResult,
    listResults,

    getRun,
    listRuns,

    getStatistics,
    getLogs,
    clearLogs,
    clearResults,

    getStatus
};