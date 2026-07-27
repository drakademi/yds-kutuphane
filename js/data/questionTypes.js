"use strict";

/*=========================================================
    SORU TİPİ KATEGORİLERİ
    Çalışma modunda sorunun başında renkli rozet olarak
    gösterilir. Sınav modunda GÖSTERİLMEZ (Exam modülü bu
    dosyayı hiç kullanmıyor, ayrı bir görüntüleme akışı).
=========================================================*/

const QUESTION_TYPES = {

    kelime: {
        label: "Kelime Bilgisi",
        color: "#1E88E5"
    },

    cloze: {
        label: "Cloze / Gramer",
        color: "#E53935"
    },

    okuma: {
        label: "Okuduğunu Anlama",
        color: "#43A047"
    },

    paragraf: {
        label: "Paragraf Tamamlama",
        color: "#FB8C00"
    },

    ceviri: {
        label: "Çeviri",
        color: "#8E24AA"
    },

    diyalog: {
        label: "Diyalog Tamamlama",
        color: "#607D8B"
    },

    restatement: {
        label: "Restatement (Yeniden İfade)",
        color: "#D81B60"
    }

};

window.QUESTION_TYPES = QUESTION_TYPES;
