"use strict";

if (typeof window.QuestionModel === "undefined") {

    window.QuestionModel = {};

}

const QuestionModel = window.QuestionModel;
QuestionModel.version = "CORE_UI_V01";

QuestionModel.get = function (exam, period, number) {

    exam = String(exam ?? "").trim();
    period = String(period ?? "").trim();
    number = Number(number);

    if (!QUESTIONS[exam]) return null;
    if (!QUESTIONS[exam][period]) return null;

    return QUESTIONS[exam][period][number] ?? null;

};

QuestionModel.getTotal = function (exam, period) {

    exam = String(exam ?? "").trim();
    period = String(period ?? "").trim();

    if (!QUESTIONS[exam]) return 0;
    if (!QUESTIONS[exam][period]) return 0;

    return Object.keys(QUESTIONS[exam][period]).length;

};

QuestionModel.exists = function (exam, period, number) {

    exam = String(exam ?? "").trim();
    period = String(period ?? "").trim();
    number = Number(number);

    return QuestionModel.get(exam, period, number) !== null;

};

QuestionModel.getExamList = function () {

    return Object.keys(QUESTIONS).sort();

};

QuestionModel.getPeriodList = function (exam) {

    exam = String(exam ?? "").trim();

    if (!QUESTIONS[exam]) return [];

    return Object.keys(QUESTIONS[exam]).sort();

};

QuestionModel.getQuestionNumbers = function (exam, period) {

    exam = String(exam ?? "").trim();
    period = String(period ?? "").trim();

    if (!QUESTIONS[exam]) return [];

    if (!QUESTIONS[exam][period]) return [];

    return Object.keys(QUESTIONS[exam][period])
        .map(Number)
        .filter(Number.isFinite)
        .sort((a, b) => a - b);

};

QuestionModel.add = function (data) {

    const question = createQuestion(data);

    question.exam = String(question.exam).trim();
    question.period = String(question.period).trim();
    question.questionNumber = Number(question.questionNumber);

    if (!QUESTIONS[question.exam]) {

        QUESTIONS[question.exam] = {};

    }

    if (!QUESTIONS[question.exam][question.period]) {

        QUESTIONS[question.exam][question.period] = {};

    }

    QUESTIONS[question.exam][question.period][question.questionNumber] = question;

    // BİRLEŞİK (COMPOUND) SORU TEMİZLİĞİ: Bu soru bir compound ise,
    // aralığındaki (questionNumber+1 .. questionNumberEnd) eski
    // TEKİL kayıtları hem bellekten hem kalıcı depodan hemen
    // temizle — hayalet sayfa/eksik gramer görünümü sorununu
    // kaynağında çözer.
    if (question.isCompound && question.questionNumberEnd) {

        for (let n = question.questionNumber + 1; n <= question.questionNumberEnd; n++) {

            if (QUESTIONS[question.exam][question.period][n]) {

                delete QUESTIONS[question.exam][question.period][n];

            }

            if (window.Loader) {

                Loader.deleteStoredQuestion(question.exam, question.period, n);

            }

        }

    }

    return question;

};

QuestionModel.first = function (exam, period) {

    const list = QuestionModel.getQuestionNumbers(exam, period);

    return list.length ? QuestionModel.get(exam, period, list[0]) : null;

};

QuestionModel.last = function (exam, period) {

    const list = QuestionModel.getQuestionNumbers(exam, period);

    return list.length
        ? QuestionModel.get(exam, period, list[list.length - 1])
        : null;

};

QuestionModel.next = function (exam, period, number) {

    number = Number(number);

    const list = QuestionModel.getQuestionNumbers(exam, period);

    const index = list.indexOf(number);

    if (index === -1) return null;

    if (index >= list.length - 1) return null;

    return QuestionModel.get(exam, period, list[index + 1]);

};

QuestionModel.previous = function (exam, period, number) {

    number = Number(number);

    const list = QuestionModel.getQuestionNumbers(exam, period);

    const index = list.indexOf(number);

    if (index <= 0) return null;

    return QuestionModel.get(exam, period, list[index - 1]);

};

window.QuestionModel = QuestionModel;

