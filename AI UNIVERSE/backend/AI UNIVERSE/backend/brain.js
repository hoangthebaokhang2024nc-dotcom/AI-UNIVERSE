"use strict";

/*
=========================================================
 AI UNIVERSE
 CENTRAL BRAIN
 Version 2.0.0
 Math Integration
=========================================================
*/

const { analyzeTasks } = require("./router");

const memory = require("./memory");
const knowledge = require("./knowledge");
const reasoning = require("./reasoning");
const learning = require("./learning");

const mathIntegration = require("./mathIntegration");

/* =====================================================
   1. CORE CONFIGURATION
===================================================== */

const CORE = {
    name: "AI UNIVERSE",

    version: "2.0.0",

    architecture: "Unified Intelligence",

    providerConnected: false,

    memoryConnected: true,

    knowledgeConnected: true,

    reasoningConnected: true,

    learningConnected: true,

    mathConnected: true
};

/* =====================================================
   2. CAPABILITIES
===================================================== */

const capabilities = {

    general: "Trí tuệ tổng quát",

    reasoning: "Toán học và suy luận",

    writing: "Văn học và sáng tạo",

    coding: "Lập trình",

    research: "Nghiên cứu",

    document: "Xử lý tài liệu",

    media: "Đa phương tiện",

    mathematics: "Giải toán bằng Math Engine"

};

/* =====================================================
   3. MESSAGE VALIDATION
===================================================== */

function normalizeMessage(message) {

    if (typeof message !== "string") {
        throw new Error("Yêu cầu phải là văn bản.");
    }

    const cleanMessage = message.trim();

    if (!cleanMessage) {
        throw new Error("Nội dung yêu cầu đang trống.");
    }

    if (cleanMessage.length > 12000) {
        throw new Error("Yêu cầu vượt quá giới hạn.");
    }

    return cleanMessage;
}

/* =====================================================
   4. REQUEST ANALYSIS
===================================================== */

function analyzeRequest(message, mode) {

    const analysis = analyzeTasks(message, mode);

    return {

        primaryTask: analysis.primaryTask,

        totalTasks: analysis.totalTasks,

        isMultiDomain: analysis.isMultiDomain,

        capabilities: analysis.tasks.map(task => ({

            id: task.id,

            name: capabilities[task.id] || task.name,

            score: task.score

        }))

    };
}

/* =====================================================
   5. MATHEMATICS DETECTION
===================================================== */

function isMathRequest(message) {

    const text = message.toLowerCase().trim();

    const mathKeywords = [
        "giải phương trình",
        "giải hệ phương trình",
        "tính giá trị",
        "rút gọn biểu thức",
        "khai triển",
        "phân tích đa thức",
        "giải toán",
        "tính toán",
        "solve",
        "calculate"
    ];

    if (
        mathKeywords.some(keyword =>
            text.includes(keyword)
        )
    ) {
        return true;
    }

    const hasEquation =
        /[xy]\s*[\^]?\s*\d*\s*[+\-=]/i.test(text) &&
        /=/.test(text);

    if (hasEquation) {
        return true;
    }

    const hasArithmetic =
        /^\s*[-+*/().\d\s]+$/.test(text);

    if (hasArithmetic) {
        return true;
    }

    const hasMathOperators =
        /\d\s*[+\-*/^×÷]\s*\d/.test(text);

    return hasMathOperators;
}

/* =====================================================
   6. MEMORY RETRIEVAL
===================================================== */

function retrieveMemory(conversationId) {

    if (!conversationId) {
        return [];
    }

    return memory.getHistory(
        conversationId,
        20
    );
}

/* =====================================================
   7. KNOWLEDGE RETRIEVAL
===================================================== */

function retrieveKnowledge(message, analysis) {

    const category = analysis.primaryTask;

    const results = knowledge.searchKnowledge(
        message,
        {
            category,
            limit: 5
        }
    );

    return results.map(item => ({

        id: item.id,

        title: item.title,

        content: item.content,

        category: item.category,

        relevance: item.relevance

    }));
}

/* =====================================================
   8. REASONING
===================================================== */

function processReasoning(message, analysis) {

    const plan = reasoning.buildReasoningPlan({

        message,

        primaryTask: analysis.primaryTask

    });

    const validation = reasoning.validateReasoningPlan(
        plan
    );

    return {

        plan,

        validation,

        status: validation.valid
            ? "ready"
            : "invalid"

    };
}

/* =====================================================
   9. EXECUTION PLAN
===================================================== */

function createExecutionPlan({

    analysis,

    memoryContext,

    knowledgeContext,

    reasoningContext,

    mathResult

}) {

    const steps = [

        "Tiếp nhận yêu cầu",

        "Phân tích nội dung",

        "Nhận diện lĩnh vực",

        "Truy xuất lịch sử",

        "Truy xuất tri thức",

        "Phân tích suy luận"

    ];

    if (mathResult) {
        steps.push("Thực thi Math Engine");
    }

    steps.push(
        "Kiểm tra kế hoạch",
        "Chuẩn bị phản hồi"
    );

    return {

        steps,

        primaryTask: analysis.primaryTask,

        selectedCapabilities: analysis.capabilities.map(
            item => item.name
        ),

        memoryResults: memoryContext.length,

        knowledgeResults: knowledgeContext.length,

        reasoningStatus: reasoningContext.status,

        reasoningTasks: reasoningContext.plan.tasks.length,

        mathExecuted: Boolean(mathResult),

        isMultiDomain: analysis.isMultiDomain,

        status: mathResult
            ? "math_completed"
            : "waiting_for_model"

    };
}

/* =====================================================
   10. MATHEMATICS RESPONSE
===================================================== */

function createMathResponse(mathResult) {

    const result = mathResult.result;

    if (!result || !result.success) {

        return [
            "AI UNIVERSE MATH ENGINE",
            "",
            "Bộ giải chưa xử lý được dạng bài này.",
            "",
            result && result.error
                ? result.error
                : "Cần phương pháp giải khác.",
            "",
            "Hệ thống không tự tạo đáp án khi chưa tính được."
        ].join("\n");
    }

    const explanation = Array.isArray(result.explanation)
        ? result.explanation
        : [];

    return [

        "AI UNIVERSE — MATH ENGINE",

        "",

        "Dạng toán: " + result.category,

        "",

        "KẾT QUẢ:",

        result.answer || "Chưa có kết quả.",

        "",

        "CÁC BƯỚC GIẢI:",

        ...explanation.map((step, index) =>
            `${index + 1}. ${step}`
        ),

        "",

        "KIỂM TRA:",

        result.result && result.result.verified === true
            ? "Đã thay nghiệm vào kiểm tra."
            : result.result && result.result.verified === false
                ? "Nghiệm chưa vượt qua bước kiểm tra."
                : "Chưa có bước kiểm tra nghiệm phù hợp.",

        "",

        "Engine: AI UNIVERSE Math Solver 2.0"

    ].join("\n");
}

/* =====================================================
   11. OFFLINE RESPONSE
===================================================== */

function createOfflineResponse({

    analysis,

    executionPlan,

    knowledgeContext,

    reasoningContext

}) {

    const domains = analysis.capabilities.length

        ? analysis.capabilities.map((item, index) => {

            return `${index + 1}. ${item.name}`;

        }).join("\n")

        : "Trí tuệ tổng quát";

    const knowledgeResults = knowledgeContext.length

        ? knowledgeContext.map((item, index) => {

            return `${index + 1}. ${item.title}`;

        }).join("\n")

        : "Chưa tìm thấy tri thức phù hợp.";

    const reasoningTasks = reasoningContext.plan.tasks.map(
        (task, index) => {

            return `${index + 1}. ${task.name}`;

        }
    ).join("\n");

    return [

        "AI UNIVERSE ĐÃ TIẾP NHẬN YÊU CẦU.",

        "",

        "1. PHÂN TÍCH LĨNH VỰC",

        domains,

        "",

        "2. TRUY XUẤT TRI THỨC",

        knowledgeResults,

        "",

        "3. REASONING ENGINE",

        "Loại suy luận: " +
        reasoningContext.plan.reasoningTypeName,

        reasoningTasks,

        "",

        "4. KIỂM TRA KẾ HOẠCH",

        "Trạng thái: " +

        (
            reasoningContext.validation.valid
                ? "Hợp lệ"
                : "Cần kiểm tra"
        ),

        "",

        "5. HỆ THỐNG ĐANG HOẠT ĐỘNG",

        "Memory: Connected",

        "Knowledge: Connected",

        "Reasoning: Connected",

        "Learning: Connected",

        "Math Engine: Connected",

        "AI Model: Not connected",

        "",

        "Bộ não đã hoàn thành quá trình phân tích.",

        "Hiện chưa có mô hình AI ngôn ngữ thực tế được kết nối để tạo câu trả lời tổng quát."

    ].join("\n");

}

/* =====================================================
   12. MAIN PROCESS
===================================================== */

async function processRequest({

    message,

    mode = "auto",

    conversationId = null

}) {

    const cleanMessage = normalizeMessage(message);

    let activeConversationId = conversationId;

    if (
        !activeConversationId ||
        !memory.getConversation(activeConversationId)
    ) {

        activeConversationId = memory.createConversation();

    }

    // Lưu câu hỏi

    memory.addMessage(
        activeConversationId,
        "user",
        cleanMessage
    );

    // Phân tích yêu cầu

    const analysis = analyzeRequest(
        cleanMessage,
        mode
    );

    // Truy xuất bộ nhớ

    const memoryContext = retrieveMemory(
        activeConversationId
    );

    // Truy xuất tri thức

    const knowledgeContext = retrieveKnowledge(
        cleanMessage,
        analysis
    );

    // Suy luận

    const reasoningContext = processReasoning(
        cleanMessage,
        analysis
    );

    // Nhận diện toán học

    let mathResult = null;

    if (isMathRequest(cleanMessage)) {

        try {

            mathResult = await mathIntegration.solveMath(
                cleanMessage
            );

        } catch (error) {

            mathResult = {

                result: {

                    success: false,

                    error: error.message

                }

            };

        }

    }

    // Lập kế hoạch

    const executionPlan = createExecutionPlan({

        analysis,

        memoryContext,

        knowledgeContext,

        reasoningContext,

        mathResult

    });

    // Tạo phản hồi

    const response = mathResult

        ? createMathResponse(mathResult)

        : createOfflineResponse({

            analysis,

            executionPlan,

            knowledgeContext,

            reasoningContext

        });

    // Lưu phản hồi

    memory.addMessage(

        activeConversationId,

        "assistant",

        response

    );

    return {

        requestId:

            Date.now().toString(36) +

            Math.random().toString(36).substring(2, 8),

        conversationId: activeConversationId,

        core: CORE.name,

        version: CORE.version,

        analysis,

        plan: executionPlan,

        reasoning: reasoningContext,

        math: mathResult,

        response,

        connected: CORE.providerConnected,

        context: {

            historyLength: memoryContext.length,

            knowledgeResults: knowledgeContext.length,

            memoryConnected: true,

            knowledgeConnected: true,

            reasoningConnected: true,

            learningConnected: true,

            mathConnected: true

        },

        timestamp: new Date().toISOString()

    };

}

/* =====================================================
   13. FEEDBACK MANAGEMENT
===================================================== */

function submitFeedback(data) {

    return learning.recordFeedback(data);

}

/* =====================================================
   14. LEARNING MANAGEMENT
===================================================== */

function submitLearning(data) {

    return learning.createLearningRecord(data);

}

function reviewLearning(id, decision, reviewer) {

    return learning.reviewLearning(
        id,
        decision,
        reviewer
    );

}

/* =====================================================
   15. CORE STATUS
===================================================== */

function getCoreStatus() {

    return {

        name: CORE.name,

        version: CORE.version,

        architecture: CORE.architecture,

        status: "online",

        providerConnected: CORE.providerConnected,

        capabilities: Object.keys(capabilities),

        memory: memory.getMemoryStatus(),

        knowledge: knowledge.getKnowledgeStats(),

        reasoning: reasoning.getReasoningStatus(),

        learning: learning.getLearningStatus(),

        math: mathIntegration.getMathIntegrationStatus()

    };

}

/* =====================================================
   16. EXPORT
===================================================== */

module.exports = {

    processRequest,

    getCoreStatus,

    submitFeedback,

    submitLearning,

    reviewLearning,

    capabilities

};