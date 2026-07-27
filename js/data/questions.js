

"use strict";

/*
=========================================================
İNGİLİZCE SORU ANALİZ KÜTÜPHANESİ
CORE UI V01
QUESTION DATABASE
=========================================================
*/

const QUESTIONS = {

    YDS: {

        "2025-1": {},

        "2025-2": {},

        "2024-1": {},

        "2024-2": {}

    },

    YÖKDİL: {

        "2025-1": {},

        "2025-2": {}

    },

    YDT: {},

    TOEFL: {},

    IELTS: {}

};


/*=========================================================
    YDS 2025-1
=========================================================*/


/*=========================================================
    QUESTION TEMPLATE
=========================================================*/

function createQuestion(data){

    return {

        id             : data.id ?? 0,
        exam           : data.exam ?? "",
        period         : data.period ?? "",
        questionNumber : data.questionNumber ?? 0,

        image          : data.image ?? "",

        question       : data.question ?? "",

        options : {

            A : data.options?.A ?? "",
            B : data.options?.B ?? "",
            C : data.options?.C ?? "",
            D : data.options?.D ?? "",
            E : data.options?.E ?? ""

        },

        answer         : data.answer ?? "",

        translation    : data.translation ?? "",

grammar        : data.grammar ?? "",

vocabulary     : data.vocabulary ?? [],
words          : data.words ?? [],

tooltip        : data.tooltip ?? {},

phraseGroups   : data.phraseGroups ?? [],

solution       : data.solution ?? "",

topics         : data.topics ?? [],

traps          : data.traps ?? [],

patterns       : data.patterns ?? [],

// Soru tipi (kelime/cloze/okuma/paragraf/ceviri/diyalog/restatement)
// — çalışma modunda sorunun başında renkli rozet olarak gösterilir.
questionType   : data.questionType ?? "",

// ============================================================
// BİRLEŞİK (COMPOUND) PARAGRAF SORULARI
// Aynı paragrafa bağlı birden fazla boşluk (ör. 17-21) TEK bir
// soru kaydı olarak, tek kayan pencerede gösterilir. Navigasyon
// sistemi zaten sadece GERÇEKTEN VAR OLAN key'leri sıralı gezdiği
// için (bkz. QuestionModel.getQuestionNumbers), bu kayıt sadece
// başlangıç numarasıyla (ör. 17) saklanır — 18/19/20/21 numaraları
// hiç ayrı kayıt olarak var olmaz, navigasyon otomatik atlar.
isCompound        : data.isCompound ?? false,

// Görüntüleme için son numara (ör. 17-21 aralığında 21).
questionNumberEnd : data.questionNumberEnd ?? null,

// Her alt sorunun kendi seçenekleri + cevabı:
// [{ number:17, options:{A..E}, answer:"C" }, ...]
subQuestions      : data.subQuestions ?? [],

// Her alt soru için ayrı çözüm bloğu:
// [{ number:17, html:"..." }, ...]
solutions         : data.solutions ?? [],

// ============================================================
// ŞIK (OPTION) BAZLI ZENGİNLEŞTİRME (V17'de eklendi)
// Ana soru cümlesinde olduğu gibi, her bir şıkkın (A-E) da kendi
// Türkçe çevirisi ve kendi gramer iskeleti olabilir. Bu alanlar
// harfle anahtarlanır ve isteğe bağlıdır (geriye dönük uyumluluk
// için "options" alanı hâlâ düz İngilizce metin olarak kalır).
// ============================================================

// { A: "Türkçe çeviri...", B: "...", ... }
optionTranslations : data.optionTranslations ?? {},

// { A: "<div class='grammarBlock'>...</div>", B: "...", ... }
// Her biri kendi TAM grammarBlock'udur (hem grammarSentence hem
// grammarAnalysis içerir) — tekil sorularda kullanılır.
optionGrammar       : data.optionGrammar ?? {},

// Birleşik (compound) sorularda her alt sorunun kendi şık
// çevirileri/gramerleri: { 17: {A:"...",B:"..."}, 18: {...} }
subOptionTranslations : data.subOptionTranslations ?? {},
subOptionGrammar      : data.subOptionGrammar ?? {}

    };

}

window.QUESTIONS = QUESTIONS;
