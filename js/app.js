"use strict";

window.addEventListener("DOMContentLoaded", () => {

    // Uygulamanın TEK başlangıç noktası burasıdır.
    // (viewer.js içindeki eski ikinci DOMContentLoaded dinleyicisi
    // kaldırıldı — Viewer.start() artık sadece burada, tek sefer çağrılıyor.)

    if (window.Admin) {
        Admin.init();
    }

    if (window.Exam) {
        Exam.init();
    }

    // Admin panelden daha önce eklenmiş / localStorage'da
    // kayıtlı özel soruları QUESTIONS'a geri yükle.
    if (window.Loader) {
        const count = Loader.loadStoredQuestions();
        if (count > 0) {
            console.log(`Loader: ${count} kayıtlı özel soru geri yüklendi.`);
        }
    }

    Viewer.start();

    // ÖNEMLİ DÜZELTME: AudioEngine.detectBoundarySupport() ve
    // loadVoices() önceden sadece AudioEngine.init() içinde
    // çağrılıyordu, ama hiçbir yerden init() çağrılmıyordu.
    // Sonuç: boundarySupported hep false kalıyordu ve okunan
    // kelime ASLA vurgulanmıyordu. Artık açılışta bir kere
    // burada tetikleniyor.
    if (window.AudioEngine) {

        AudioEngine.detectBoundarySupport();
        AudioEngine.loadVoices();

        try {
            speechSynthesis.onvoiceschanged = () => AudioEngine.loadVoices();
        } catch (e) {}

    }

    // Kayıtlı yakınlaştırma seviyesini uygula.
    if (window.Loader) {
        Viewer.applyZoom(Loader.getZoom());
    }

});