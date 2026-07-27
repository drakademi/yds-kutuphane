"use strict";

/*=========================================================
    TUZAK KATEGORİLERİ
    "Tuzak Noktaları" bölümünde her tuzak bu sabit listeden
    bir kategoriye atanır. ChatGPT çıktısında question.traps
    şu formatta olmalı:
    [{ category: "zaman", text: "..." }, ...]
=========================================================*/

const TRAP_CATEGORIES = {

    zaman: {
        label: "Zaman Uyumsuzluğu",
        icon: "⏰",
        color: "#e57373"
    },

    edat: {
        label: "Edat Hatası",
        icon: "🔗",
        color: "#4db6ac"
    },

    anlam: {
        label: "Anlam Çelişkisi",
        icon: "🧩",
        color: "#ba68c8"
    },

    sozcuk_turu: {
        label: "Sözcük Türü Hatası",
        icon: "🔤",
        color: "#f06292"
    },

    modal: {
        label: "Modal Kullanım Hatası",
        icon: "🎯",
        color: "#ffb74d"
    },

    yapi: {
        label: "Yapı / Kalıp Hatası",
        icon: "🏗️",
        color: "#4fc3f7"
    },

    uyum: {
        label: "Tekil-Çoğul Uyumsuzluğu",
        icon: "🔢",
        color: "#aed581"
    },

    baglac: {
        label: "Bağlaç Hatası",
        icon: "🔀",
        color: "#fff176"
    },

    edilgenlik: {
        label: "Edilgen/Etken Çatı Hatası",
        icon: "🔄",
        color: "#90a4ae"
    },

    diger: {
        label: "Diğer",
        icon: "⚠️",
        color: "#bdbdbd"
    }

};

window.TRAP_CATEGORIES = TRAP_CATEGORIES;
