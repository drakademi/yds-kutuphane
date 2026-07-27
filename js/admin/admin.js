"use strict";

const Admin = {

    activeTab: "prompt",

    init() {

        const open = document.getElementById("btnAdmin");
        const close = document.getElementById("btnCloseAdmin");
        const save = document.getElementById("btnAdminSave");

        if (open) {
            open.addEventListener("click", () => {
                document.getElementById("adminPanel").classList.add("open");
                this.showTab("prompt");
            });
        }

        if (close) {
            close.addEventListener("click", () => {
                document.getElementById("adminPanel").classList.remove("open");
            });
        }

        if (save) {
            save.addEventListener("click", () => {
                Admin.save();
            });
        }

        const promptTab = document.getElementById("btnPromptTab");
        const jsonTab = document.getElementById("btnJsonTab");
        const settingsTab = document.getElementById("btnSettingsTab");

        if (promptTab) promptTab.addEventListener("click", () => this.showTab("prompt"));
        if (jsonTab) jsonTab.addEventListener("click", () => this.showTab("json"));
        if (settingsTab) settingsTab.addEventListener("click", () => this.showTab("settings"));

        console.log("Admin READY");

    },

    /**
     * Admin panelindeki 3 sekme arasında geçiş yapar:
     * - prompt   : GPT çıktısını yapıştırıp KAYDET yapılan alan
     * - json     : şu an ekranda görünen sorunun ham JSON'u (kopyalanabilir, salt okunur)
     * - settings : kayıtlı özel soru sayısı, bildirimler, verileri sıfırlama
     */
    showTab(tab) {

        this.activeTab = tab;

        const body = document.querySelector("#adminPanel .adminBody");
        const promptArea = document.getElementById("adminInput");
        const saveBtn = document.getElementById("btnAdminSave");
        const statusEl = document.getElementById("adminStatus");
        const preview = document.getElementById("adminPreview");
        const jsonBox = document.getElementById("adminJson");

        [
            ["btnPromptTab", "prompt"],
            ["btnJsonTab", "json"],
            ["btnSettingsTab", "settings"]
        ].forEach(([id, key]) => {
            const btn = document.getElementById(id);
            if (btn) btn.classList.toggle("activeTab", key === tab);
        });

        if (tab === "prompt") {

            if (promptArea) promptArea.style.display = "block";
            if (saveBtn) saveBtn.style.display = "inline-block";
            if (statusEl) statusEl.style.display = "block";
            if (preview) preview.style.display = "none";
            if (jsonBox) jsonBox.style.display = "none";

        } else if (tab === "json") {

            if (promptArea) promptArea.style.display = "none";
            if (saveBtn) saveBtn.style.display = "none";
            if (statusEl) statusEl.style.display = "none";
            if (preview) preview.style.display = "none";

            if (jsonBox) {

                jsonBox.style.display = "block";

                const q = window.Viewer ? Viewer.question : null;

                if (!q) {

                    jsonBox.innerHTML = "<p>Şu an ekranda bir soru yok.</p>";

                } else {

                    const pretty = JSON.stringify(q, null, 2)
                        .replace(/&/g, "&amp;")
                        .replace(/</g, "&lt;")
                        .replace(/>/g, "&gt;");

                    jsonBox.innerHTML =
                        `<p><b>${q.exam} ${q.period} #${q.questionNumber}</b> — aşağıdaki JSON'u kopyalayabilirsiniz:</p>
                         <textarea readonly style="width:100%;height:400px;">${JSON.stringify(q, null, 2)}</textarea>`;

                }

            }

        } else if (tab === "settings") {

            if (promptArea) promptArea.style.display = "none";
            if (saveBtn) saveBtn.style.display = "none";
            if (statusEl) statusEl.style.display = "none";
            if (preview) preview.style.display = "none";

            if (jsonBox) {

                jsonBox.style.display = "block";

                const customCount = window.Loader ? Loader.getStoredQuestionCount() : 0;
                const reports = window.Loader ? Loader.getReports() : [];

                let examStats = "";

                if (window.QuestionModel) {

                    QuestionModel.getExamList().forEach(exam => {

                        QuestionModel.getPeriodList(exam).forEach(period => {

                            const total = QuestionModel.getTotal(exam, period);

                            if (total > 0) {
                                examStats += `<li>${exam} ${period}: <b>${total}</b> soru</li>`;
                            }

                        });

                    });

                }

                jsonBox.innerHTML = `
                    <h3>Durum</h3>
                    <ul>${examStats || "<li>Henüz soru yok.</li>"}</ul>
                    <p>Tarayıcıda kalıcı olarak saklanan özel soru sayısı: <b>${customCount}</b></p>
                    <p>Bildirilen soru sayısı: <b>${reports.length}</b></p>
                    <button id="btnResetCustomQuestions">Kayıtlı Özel Soruları Sıfırla</button>
                `;

                const resetBtn = document.getElementById("btnResetCustomQuestions");

                if (resetBtn) {

                    resetBtn.addEventListener("click", () => {

                        if (confirm("Tarayıcıda kayıtlı tüm özel sorular silinsin mi? Bu işlem geri alınamaz.")) {

                            Loader.clearStoredQuestions();
                            alert("Silindi. Değişikliklerin geçerli olması için sayfayı yenileyin.");
                            this.showTab("settings");

                        }

                    });

                }

            }

        }

    },

    /**
     * Admin textarea'sındaki metni veri objesine çevirir.
     * Önce saf JSON dener. Başarısız olursa "QUESTIONS...[...] = {...};"
     * veya sade "{...}" biçimindeki JS obje literalini de güvenli
     * biçimde (Function constructor ile, eval değil) parse eder.
     */
    parseInput(raw) {

        let text = (raw ?? "").trim();

        if (!text) {
            throw new Error("Girdi boş.");
        }

        try {
            return JSON.parse(text);
        } catch (jsonErr) {
            // devam et, JS literal olarak dene
        }

        // Hem tek obje {...} hem de dizi [...] destekle.
        const isArray = text.startsWith("[");

        const openChar = isArray ? "[" : "{";
        const closeChar = isArray ? "]" : "}";

        const braceStart = text.indexOf(openChar);
        const braceEnd = text.lastIndexOf(closeChar);

        if (braceStart === -1 || braceEnd === -1 || braceEnd < braceStart) {
            throw new Error("Geçerli bir obje/dizi bulunamadı.");
        }

        const objectLiteral = text.slice(braceStart, braceEnd + 1);

        try {
            const build = new Function(`"use strict"; return (${objectLiteral});`);
            return build();
        } catch (literalErr) {
            throw new Error("JSON/JS obje ayrıştırma hatası: " + literalErr.message);
        }

    },

    save() {

        const input = document.getElementById("adminInput").value;
        const status = document.getElementById("adminStatus");

        try {

            const parsed = this.parseInput(input);

            if (!window.QUESTIONS || !window.QuestionModel) {
                console.error("QUESTIONS / QuestionModel not found");
                status.textContent = "QUESTIONS HATA ❌";
                return;
            }

            // ÖZELLİK: Tek bir soru yerine, bir DİZİ (array) yapıştırılırsa
            // hepsini tek seferde ekler — 80 soruluk bir sınavı tek tek
            // yapıştırmak yerine gruplar halinde toplu yüklemek için.
            const list = Array.isArray(parsed) ? parsed : [parsed];

            let savedCount = 0;
            let failedList = [];
            let lastQuestion = null;

            list.forEach((data, i) => {

                if (!data || !data.exam || !data.period || !data.questionNumber) {
                    failedList.push(`#${i + 1} (eksik alan)`);
                    return;
                }

                try {

                    const question = QuestionModel.add(data);

                    if (window.Loader) {
                        Loader.saveQuestionToStorage(question);
                    }

                    lastQuestion = question;
                    savedCount++;

                } catch (e) {
                    failedList.push(`#${i + 1} (${e.message})`);
                }

            });

            if (list.length === 1) {

                status.textContent = savedCount === 1
                    ? `KAYDEDİLDİ ✔ (${lastQuestion.exam} ${lastQuestion.period} #${lastQuestion.questionNumber}) — kalıcı olarak saklandı`
                    : `HATA ❌: ${failedList.join(", ")}`;

            } else {

                status.textContent = `${savedCount} / ${list.length} soru kaydedildi ✔` +
                    (failedList.length ? ` — Başarısız: ${failedList.join(", ")}` : "");

            }

            if (window.Viewer && lastQuestion) {

                if (Viewer.getExam() === lastQuestion.exam && Viewer.getPeriod() === lastQuestion.period) {
                    Viewer.goToQuestion(lastQuestion.questionNumber);
                } else {
                    Viewer.loadPeriodList();
                }

            }

            console.log(`SAVED ${savedCount}/${list.length} QUESTIONS`);

        } catch (e) {

            status.textContent = "HATA ❌: " + e.message;
            console.log("ADMIN SAVE ERROR:", e);

        }

    }

};

window.Admin = Admin;
