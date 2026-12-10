"use strict";

/* =====================================================
   AI UNIVERSE
   CENTRAL BRAIN
   Version 2.0.0

   CENTRAL REQUEST PROCESSING SYSTEM
===================================================== */


/* =====================================================
   1. IMPORT MODULES
===================================================== */

const { analyzeTasks } = require("./router");

const memory = require("./memory");

const knowledge = require("./knowledge");

const reasoning = require("./reasoning");

const learning = require("./learning");

const answerEngine = require("./answerEngine");

const mathCore = require("./mathCore");


/* =====================================================
   2. CORE CONFIGURATION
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

    answerEngineConnected: true,

    mathCoreConnected: true

};


/* =====================================================
   3. CAPABILITIES
===================================================== */

const capabilities = {

    general: "Trí tuệ tổng quát",

    reasoning: "Toán học và suy luận",

    writing: "Văn học và sáng tạo",

    coding: "Lập trình",

    research: "Nghiên cứu",

    document: "Xử lý tài liệu",

    media: "Đa phương tiện",

    arithmetic: "Tính toán số học"

};


/* =====================================================
   4. MESSAGE VALIDATION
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
   5. REQUEST ANALYSIS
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

    reasoningContext

}) {

    return {

        steps: [

            "Tiếp nhận yêu cầu",

            "Phân tích nội dung",

            "Nhận diện lĩnh vực",

            "Truy xuất lịch sử",

            "Truy xuất tri thức",

            "Phân tích suy luận",

            "Kiểm tra kế hoạch",

            "Chọn Answer Engine",

            "Tạo phản hồi",

            "Lưu kết quả"

        ],

        primaryTask: analysis.primaryTask,

        selectedCapabilities: analysis.capabilities.map(

            item => item.name

        ),

        memoryResults: memoryContext.length,

        knowledgeResults: knowledgeContext.length,

        reasoningStatus: reasoningContext.status,

        reasoningTasks: reasoningContext.plan.tasks.length,

        isMultiDomain: analysis.isMultiDomain,

        status: "processing"

    };

}


/* =====================================================
   10. UNIFIED ANSWER GENERATION
===================================================== */

function generateUnifiedAnswer(message, analysis) {

    /*
       Giai đoạn 1:
       Chuyển yêu cầu tới Answer Engine.
    */

    const answerResult = answerEngine.generateAnswer(

        message

    );


    /*
       Giai đoạn 2:
       Nếu là phép tính cơ bản,
       trả về kết quả thực tế.
    */

    if (answerResult.success) {

        return {

            success: true,

            engine: "Answer Engine",

            type: answerResult.type,

            answer: answerResult.answer,

            details: answerResult.details,

            data: answerResult.result

        };

    }


    /*
       Giai đoạn 3:
       Chưa có mô hình AI bên ngoài.
       Không tự tạo câu trả lời giả.
    */

    return {

        success: false,

        engine: "Central Brain",

        type: "model_required",

        answer: [

            "AI UNIVERSE đã tiếp nhận yêu cầu.",

            "",

            "Hệ thống đã hoàn thành bước phân tích.",

            "Tuy nhiên, yêu cầu này chưa nằm trong",

            "phạm vi xử lý ngoại tuyến hiện tại.",

            "",

            "AI Model: Not connected.",

            "",

            "Cần kết nối mô hình AI thực tế",

            "để xử lý yêu cầu tổng quát."

        ].join("\n"),

        error: answerResult.error,

        detectedTask: analysis.primaryTask

    };

}


/* =====================================================
   11. MAIN PROCESS
===================================================== */

async function processRequest({

    message,

    mode = "auto",

    conversationId = null

} = {}) {

    const cleanMessage = normalizeMessage(message);


    /*
       Tạo hoặc khôi phục cuộc trò chuyện.
    */

    let activeConversationId = conversationId;


    if (

        !activeConversationId ||

        !memory.getConversation(activeConversationId)

    ) {

        activeConversationId = memory.createConversation();

    }


    /*
       Lưu câu hỏi.
    */

    memory.addMessage(

        activeConversationId,

        "user",

        cleanMessage

    );


    /*
       Phân tích yêu cầu.
    */

    const analysis = analyzeRequest(

        cleanMessage,

        mode

    );


    /*
       Truy xuất bộ nhớ.
    */

    const memoryContext = retrieveMemory(

        activeConversationId

    );


    /*
       Truy xuất tri thức.
    */

    const knowledgeContext = retrieveKnowledge(

        cleanMessage,

        analysis

    );


    /*
       Suy luận.
    */

    const reasoningContext = processReasoning(

        cleanMessage,

        analysis

    );


    /*
       Lập kế hoạch.
    */

    const executionPlan = createExecutionPlan({

        analysis,

        memoryContext,

        knowledgeContext,

        reasoningContext

    });


    /*
       Tạo câu trả lời.
    */

    const answerResult = generateUnifiedAnswer(

        cleanMessage,

        analysis

    );


    const response = answerResult.answer;


    /*
       Lưu phản hồi.
    */

    memory.addMessage(

        activeConversationId,

        "assistant",

        response

    );


    /*
       Trả dữ liệu.
    */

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

        answerEngine: {

            success: answerResult.success,

            engine: answerResult.engine,

            type: answerResult.type

        },

        math: {

            connected: CORE.mathCoreConnected,

            status: mathCore.getMathStatus()

        },

        response,

        connected: CORE.providerConnected,

        context: {

            historyLength: memoryContext.length,

            knowledgeResults: knowledgeContext.length,

            memoryConnected: true,

            knowledgeConnected: true,

            reasoningConnected: true,

            learningConnected: true,

            answerEngineConnected: true

        },

        timestamp: new Date().toISOString()

    };

}


/* =====================================================
   12. FEEDBACK MANAGEMENT
===================================================== */

function submitFeedback(data) {

    return learning.recordFeedback(data);

}


/* =====================================================
   13. LEARNING MANAGEMENT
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
   14. CORE STATUS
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

        answerEngine: answerEngine.getAnswerEngineStatus(),

        math: mathCore.getMathStatus()

    };

}


/* =====================================================
   15. EXPORT
===================================================== */

module.exports = {

    processRequest,

    getCoreStatus,

    submitFeedback,

    submitLearning,

    reviewLearning,

    capabilities

};
