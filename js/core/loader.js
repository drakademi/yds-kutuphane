"use strict";

/*=========================================================
    İNGİLİZCE SORU ANALİZ KÜTÜPHANESİ
    LOADER / KALICI DEPOLAMA KATMANI (localStorage)
    - Admin panelden eklenen özel sorular
    - Favoriler
    - Notlar
    - Bildirimler (soruyu bildir)
    - Yakınlaştırma seviyesi
    Not: Bu dosya tarayıcının kendi localStorage'ını kullanır.
    Bu bir Claude "artifact" değil, kullanıcının kendi
    bilgisayarında dosya olarak çalışan gerçek bir web
    uygulamasıdır; bu yüzden localStorage güvenle kullanılabilir.
=========================================================*/

const Loader = {

    // VERİ SÜRÜM DAMGASI (V23): Uygulama koduyla birlikte gelen
    // gömülü soru verisi (yds_2025-1.js) her güncellemede DEĞİŞEBİLİR.
    // Eski bir sürümden kalma localStorage kayıtları (admin panelden
    // önceden içe aktarılmış, artık GÜNCEL OLMAYAN soru kopyaları)
    // yeni gömülü veriyi SESSİZCE EZEBİLİR — bu da "düzelttim ama
    // hâlâ eski görünüyor" sorununa yol açar. Bunu önlemek için:
    // sürüm numarası uyuşmuyorsa, ESKİ özel soru kayıtlarını bir kez
    // temizleyip yeni sürüm damgasını yazıyoruz. Favoriler/notlar/
    // sınav sonuçları gibi kullanıcı verileri ETKİLENMEZ.
    DATA_VERSION: "2025-1v25_2025-2v01",

    _migrateIfNeeded() {

        try {

            const key = "iaq_data_version";
            const current = localStorage.getItem(key);

            if (current !== this.DATA_VERSION) {

                localStorage.removeItem(this.KEYS.CUSTOM_QUESTIONS);
                localStorage.setItem(key, this.DATA_VERSION);

                console.log(`Loader: veri sürümü ${current ?? "(yok)"} -> ${this.DATA_VERSION}, eski özel soru önbelleği temizlendi.`);

            }

        } catch (e) {

            // localStorage erişilemezse (örn. gizli sekme kısıtlaması) sessizce geç.

        }

    },

    KEYS: {
        CUSTOM_QUESTIONS: "iaq_custom_questions",
        FAVORITES: "iaq_favorites",
        NOTES: "iaq_notes",
        REPORTS: "iaq_reports",
        ZOOM: "iaq_zoom_level",
        EXAM_RESULTS: "iaq_exam_results"
    },

    /* ---------- yardımcı ---------- */

    _questionKey(exam, period, number) {
        return `${exam}|${period}|${number}`;
    },

    _read(key, fallback) {
        try {
            const raw = localStorage.getItem(key);
            if (raw === null) return fallback;
            return JSON.parse(raw);
        } catch (e) {
            console.warn("Loader._read hata:", key, e);
            return fallback;
        }
    },

    _write(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (e) {
            console.warn("Loader._write hata:", key, e);
            return false;
        }
    },

    /* ---------- özel sorular (admin panelden eklenen) ---------- */

    saveQuestionToStorage(question) {

        const all = this._read(this.KEYS.CUSTOM_QUESTIONS, {});

        const key = this._questionKey(
            question.exam,
            question.period,
            question.questionNumber
        );

        all[key] = question;

        return this._write(this.KEYS.CUSTOM_QUESTIONS, all);

    },

    /**
     * Tek bir soruyu kalıcı depodan siler. Birleşik (compound)
     * bir soru kaydedildiğinde, aralığındaki (18,19,20,21 gibi)
     * eski TEKİL kayıtları temizlemek için kullanılır — aksi
     * halde bu eski kayıtlar hayalet sayfalar olarak navigasyonda
     * görünmeye devam eder.
     */
    deleteStoredQuestion(exam, period, number) {

        const all = this._read(this.KEYS.CUSTOM_QUESTIONS, {});

        const key = this._questionKey(exam, period, number);

        if (key in all) {

            delete all[key];
            return this._write(this.KEYS.CUSTOM_QUESTIONS, all);

        }

        return true;

    },

    loadStoredQuestions() {

        this._migrateIfNeeded();

        if (!window.QUESTIONS) return 0;

        const all = this._read(this.KEYS.CUSTOM_QUESTIONS, {});
        let count = 0;

        Object.values(all).forEach(q => {

            if (!q || !q.exam || !q.period || !q.questionNumber) return;

            if (!QUESTIONS[q.exam]) QUESTIONS[q.exam] = {};
            if (!QUESTIONS[q.exam][q.period]) QUESTIONS[q.exam][q.period] = {};

            QUESTIONS[q.exam][q.period][q.questionNumber] = q;

            count++;

        });

        // BİRLEŞİK SORU TEMİZLİĞİ: yüklenen kayıtlar arasında bir
        // compound soru varsa, aralığındaki eski tekil kayıtları
        // (bellekte ve kalıcı depoda) temizle. Bu, geçmiş
        // oturumlardan kalma "hayalet" tekil sayfaları giderir.
        let cleaned = 0;

        Object.values(all).forEach(q => {

            if (!q || !q.isCompound || !q.questionNumberEnd) return;

            for (let n = q.questionNumber + 1; n <= q.questionNumberEnd; n++) {

                if (QUESTIONS[q.exam]?.[q.period]?.[n]) {

                    delete QUESTIONS[q.exam][q.period][n];
                    this.deleteStoredQuestion(q.exam, q.period, n);
                    cleaned++;

                }

            }

        });

        if (cleaned > 0) {
            console.log(`Loader: ${cleaned} eski/hayalet tekil soru kaydı temizlendi (birleşik sorularla çakışıyordu).`);
        }

        return count;

    },

    clearStoredQuestions() {

        return this._write(this.KEYS.CUSTOM_QUESTIONS, {});

    },

    getStoredQuestionCount() {

        const all = this._read(this.KEYS.CUSTOM_QUESTIONS, {});
        return Object.keys(all).length;

    },

    /* ---------- favoriler ---------- */

    isFavorite(exam, period, number) {

        const favs = this._read(this.KEYS.FAVORITES, {});
        return !!favs[this._questionKey(exam, period, number)];

    },

    toggleFavorite(exam, period, number) {

        const favs = this._read(this.KEYS.FAVORITES, {});
        const key = this._questionKey(exam, period, number);

        favs[key] = !favs[key];

        if (!favs[key]) delete favs[key];

        this._write(this.KEYS.FAVORITES, favs);

        return !!favs[key];

    },

    /* ---------- notlar ---------- */

    getNote(exam, period, number) {

        const notes = this._read(this.KEYS.NOTES, {});
        return notes[this._questionKey(exam, period, number)] ?? "";

    },

    saveNote(exam, period, number, text) {

        const notes = this._read(this.KEYS.NOTES, {});
        const key = this._questionKey(exam, period, number);

        if (text && text.trim() !== "") {
            notes[key] = text;
        } else {
            delete notes[key];
        }

        return this._write(this.KEYS.NOTES, notes);

    },

    /* ---------- soruyu bildir ---------- */

    addReport(exam, period, number, reason) {

        const reports = this._read(this.KEYS.REPORTS, []);

        reports.push({
            key: this._questionKey(exam, period, number),
            exam, period, number,
            reason: reason ?? "",
            date: new Date().toISOString()
        });

        return this._write(this.KEYS.REPORTS, reports);

    },

    getReports() {

        return this._read(this.KEYS.REPORTS, []);

    },

    /* ---------- yakınlaştırma ---------- */

    getZoom() {

        return this._read(this.KEYS.ZOOM, 100);

    },

    setZoom(level) {

        return this._write(this.KEYS.ZOOM, level);

    },

    /* ---------- SINAV MODU: sonuçlar / yanlışlar / zayıf konular ---------- */

    /**
     * result şekli:
     * {
     *   id, name, date,
     *   examsIncluded: [{exam,period}],
     *   totalQuestions, correctCount, wrongCount,
     *   wrongList: [{exam,period,questionNumber,question,
     *                selected,correct,topics,traps}],
     * }
     */
    saveExamResult(result) {

        const all = this._read(this.KEYS.EXAM_RESULTS, []);

        all.unshift(result);

        return this._write(this.KEYS.EXAM_RESULTS, all);

    },

    getExamResults() {

        return this._read(this.KEYS.EXAM_RESULTS, []);

    },

    clearExamResults() {

        return this._write(this.KEYS.EXAM_RESULTS, []);

    },

    /**
     * Tüm geçmiş sınavlardaki yanlış soruları, en son sınavdaki
     * durumu esas alarak (aynı soru tekrar doğru yapılmışsa
     * listeden düşer) tekilleştirip döndürür.
     */
    getWrongQuestions() {

        const results = this.getExamResults();

        // Sonuçlar en yeniden en eskiye sıralı (unshift ile eklendi).
        // Bir soru daha eski bir sınavda yanlış, daha yeni bir
        // sınavda doğru yapılmışsa artık "yanlış" sayılmamalı.
        const status = {}; // key -> {wrong:bool, item}

        // En eskiden en yeniye doğru işleyip son durumu üstte bırak.
        [...results].reverse().forEach(r => {

            (r.wrongList ?? []).forEach(w => {

                const key = `${w.exam}|${w.period}|${w.questionNumber}`;
                status[key] = { wrong: true, item: { ...w, examSessionName: r.name, date: r.date } };

            });

            (r.correctList ?? []).forEach(c => {

                const key = `${c.exam}|${c.period}|${c.questionNumber}`;

                if (status[key]) status[key].wrong = false;

            });

        });

        return Object.values(status)
            .filter(s => s.wrong)
            .map(s => s.item);

    },

    /**
     * Tüm sınav geçmişindeki yanlışların konu (topic) bazında
     * sayımını döndürür: { "Modals": 4, "Passive Voice": 2, ... }
     * En çok hata yapılan konu en üstte.
     */
    getWeakTopics() {

        const wrongs = this.getWrongQuestions();

        const counts = {};

        wrongs.forEach(w => {

            (w.topics ?? []).forEach(t => {

                counts[t] = (counts[t] ?? 0) + 1;

            });

        });

        return Object.entries(counts)
            .sort((a, b) => b[1] - a[1])
            .reduce((obj, [k, v]) => { obj[k] = v; return obj; }, {});

    },

    /**
     * Tuzak kategorisi bazında hata sayımı: hangi tuzak
     * kategorisine hep düşüldüğünü gösterir.
     */
    getWeakTrapCategories() {

        const wrongs = this.getWrongQuestions();

        const counts = {};

        wrongs.forEach(w => {

            (w.traps ?? []).forEach(t => {

                const cat = t.category ?? "diger";
                counts[cat] = (counts[cat] ?? 0) + 1;

            });

        });

        return Object.entries(counts)
            .sort((a, b) => b[1] - a[1])
            .reduce((obj, [k, v]) => { obj[k] = v; return obj; }, {});

    }

};

window.Loader = Loader;
