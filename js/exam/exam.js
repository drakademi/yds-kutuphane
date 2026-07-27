"use strict";

/*=========================================================
    SINAV MODU
    - Yüklü sınav/dönemleri seçip gerçek sınav gibi (cevap
      görmeden) çözme
    - Bitince: puan, yanlış listesi (sınav adı + soru no ile
      kalıcı kayıt), konu bazlı zayıf nokta raporu, tuzak
      kategorisi bazlı zayıf nokta raporu
    - Yanlış bir soruya tıklayınca doğrudan o soruya gidip
      çözümünü inceleme
=========================================================*/

const Exam = {

    pool: [],       // [{exam,period,questionNumber}]
    current: 0,
    answers: {},    // "exam|period|number" -> "A".."E"
    examName: "",
    startTime: null,
    timerInterval: null,

    init() {

        const openBtn = document.getElementById("btnExamMode");
        const closeBtn = document.getElementById("btnCloseExam");

        if (openBtn) {

            openBtn.addEventListener("click", () => {
                this.open();
            });

        }

        if (closeBtn) {

            closeBtn.addEventListener("click", () => {
                this.close();
            });

        }

    },

    open() {

        const overlay = document.getElementById("examOverlay");

        if (overlay) overlay.classList.add("open");

        this.renderSetup();

    },

    close() {

        const overlay = document.getElementById("examOverlay");

        if (overlay) overlay.classList.remove("open");

        this.stopTimer();

    },

    _key(exam, period, number) {

        return `${exam}|${period}|${number}`;

    },

    _esc(s) {

        return (s ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");

    },

    /* ================= KURULUM EKRANI ================= */

    getAvailableExamPeriods() {

        const list = [];

        if (!window.QuestionModel) return list;

        QuestionModel.getExamList().forEach(exam => {

            QuestionModel.getPeriodList(exam).forEach(period => {

                const total = QuestionModel.getTotal(exam, period);

                if (total > 0) {
                    list.push({ exam, period, total });
                }

            });

        });

        return list;

    },

    renderSetup() {

        const container = document.getElementById("examContent");

        if (!container) return;

        const available = this.getAvailableExamPeriods();

        const checkboxesHtml = available.length
            ? available.map((ep, i) => `
                <label class="examCheckRow">
                    <input type="checkbox" class="examPickCheckbox"
                        data-exam="${this._esc(ep.exam)}"
                        data-period="${this._esc(ep.period)}">
                    <span>${this._esc(ep.exam)} ${this._esc(ep.period)}</span>
                    <span class="examCheckCount">${ep.total} soru</span>
                </label>
            `).join("")
            : `<p>Henüz yüklenmiş soru yok. Önce ADMIN panelinden soru ekleyin.</p>`;

        const weakTopics = window.Loader ? Loader.getWeakTopics() : {};
        const weakTraps = window.Loader ? Loader.getWeakTrapCategories() : {};
        const wrongQuestions = window.Loader ? Loader.getWrongQuestions() : [];
        const history = window.Loader ? Loader.getExamResults() : [];

        container.innerHTML = `

            <h2>📝 Sınav Modu</h2>
            <p class="examHint">
                Sınav yapmak istediğiniz sınav/dönemleri işaretleyin.
                Sınav sırasında doğru cevap ve çözüm gösterilmez —
                gerçek sınav gibi çözersiniz. Bitirince yanlışlarınız
                ve zayıf konularınız kalıcı olarak kaydedilir.
            </p>

            <div class="examSetupGrid">

                <div class="examSetupLeft">

                    <h3>Sınav Seç</h3>

                    <div class="examCheckList">
                        ${checkboxesHtml}
                    </div>

                    <input type="text" id="examNameInput" class="examNameInput"
                        placeholder="Bu sınava bir isim verin (örn: Haftalık Deneme 1)">

                    <button id="btnStartExam" class="examStartBtn">▶ Sınava Başla</button>

                </div>

                <div class="examSetupRight">

                    ${this.renderWeakSummary(weakTopics, weakTraps, wrongQuestions)}

                    <h3>Sınav Geçmişi (${history.length})</h3>

                    <div class="examHistoryList">
                        ${
                            history.length
                                ? history.map((r, i) => `
                                    <div class="examHistoryItem" data-index="${i}">
                                        <div class="examHistoryName">${this._esc(r.name)}</div>
                                        <div class="examHistoryMeta">
                                            ${new Date(r.date).toLocaleString("tr-TR")} —
                                            ${r.correctCount}/${r.totalQuestions} doğru
                                            ${typeof r.durationSeconds === "number" ? ` — ⏱ ${this.formatDuration(r.durationSeconds)}` : ""}
                                        </div>
                                    </div>
                                `).join("")
                                : `<p style="color:#888;">Henüz sınav geçmişiniz yok.</p>`
                        }
                    </div>

                    ${history.length ? `<button id="btnClearHistory" class="examDangerBtn">Geçmişi Temizle</button>` : ""}

                </div>

            </div>
        `;

        // Checkbox işaretleme mantığı: en az bir seçim olmadan başlatma.
        const startBtn = document.getElementById("btnStartExam");

        if (startBtn) {

            startBtn.addEventListener("click", () => {

                const checked = [...document.querySelectorAll(".examPickCheckbox:checked")]
                    .map(cb => ({ exam: cb.dataset.exam, period: cb.dataset.period }));

                if (!checked.length) {
                    alert("Lütfen en az bir sınav/dönem seçin.");
                    return;
                }

                const nameInput = document.getElementById("examNameInput");

                const name = (nameInput && nameInput.value.trim())
                    ? nameInput.value.trim()
                    : checked.map(c => `${c.exam} ${c.period}`).join(", ");

                this.start(name, checked);

            });

        }

        const clearBtn = document.getElementById("btnClearHistory");

        if (clearBtn) {

            clearBtn.addEventListener("click", () => {

                if (confirm("Tüm sınav geçmişi ve yanlış kayıtları silinsin mi?")) {
                    Loader.clearExamResults();
                    this.renderSetup();
                }

            });

        }

        // Geçmişteki bir sınava tıklayınca o sınavın sonuç ekranını tekrar göster.
        document.querySelectorAll(".examHistoryItem").forEach(el => {

            el.addEventListener("click", () => {

                const idx = parseInt(el.dataset.index, 10);
                const result = history[idx];

                if (result) this.renderResults(result, true);

            });

        });

    },

    renderWeakSummary(weakTopics, weakTraps, wrongQuestions) {

        const topicEntries = Object.entries(weakTopics);
        const trapEntries = Object.entries(weakTraps);

        if (!topicEntries.length && !trapEntries.length) {

            return `<div class="examWeakBox">
                <h3>Zayıf Nokta Analizi</h3>
                <p style="color:#888;">Henüz sınav geçmişiniz yok, analiz için en az bir sınav tamamlayın.</p>
            </div>`;

        }

        const cats = window.TRAP_CATEGORIES ?? {};

        const topicsHtml = topicEntries.length
            ? `<div class="weakGroup">
                <div class="weakGroupTitle">📚 En Çok Hata Yapılan Konular</div>
                ${topicEntries.slice(0, 8).map(([topic, count]) => `
                    <div class="weakBar">
                        <span class="weakBarLabel">${this._esc(topic)}</span>
                        <span class="weakBarTrack"><span class="weakBarFill" style="width:${Math.min(100, count * 20)}%"></span></span>
                        <span class="weakBarCount">${count}</span>
                    </div>
                `).join("")}
               </div>`
            : "";

        const trapsHtml = trapEntries.length
            ? `<div class="weakGroup">
                <div class="weakGroupTitle">🧭 En Çok Düşülen Tuzak Tipleri</div>
                ${trapEntries.slice(0, 8).map(([cat, count]) => {
                    const c = cats[cat] ?? { label: cat, icon: "⚠️", color: "#bdbdbd" };
                    return `<div class="weakBar">
                        <span class="weakBarLabel" style="color:${c.color};">${c.icon} ${this._esc(c.label)}</span>
                        <span class="weakBarTrack"><span class="weakBarFill" style="width:${Math.min(100, count * 20)}%;background:${c.color};"></span></span>
                        <span class="weakBarCount">${count}</span>
                    </div>`;
                }).join("")}
               </div>`
            : "";

        return `<div class="examWeakBox">
            <h3>Zayıf Nokta Analizi</h3>
            ${topicsHtml}
            ${trapsHtml}
            <p class="examWeakHint">Bu bilgiler tüm geçmiş sınavlarınızdan biriktirilir.</p>
        </div>`;

    },

    /* ================= SINAV EKRANI ================= */

    start(name, selectedList) {

        this.examName = name;
        this.answers = {};
        this.current = 0;

        this.pool = [];

        selectedList.forEach(({ exam, period }) => {

            const qs = QUESTIONS?.[exam]?.[period] ?? {};

            Object.values(qs)
                .sort((a, b) => a.questionNumber - b.questionNumber)
                .forEach(q => {

                    if (q.isCompound && Array.isArray(q.subQuestions) && q.subQuestions.length) {

                        // Birleşik (compound) soru: her alt soru
                        // (17,18,19...) sınavda AYRI bir soru gibi
                        // sorulur, ama hepsi aynı paragrafa/anaya
                        // (parentNumber) referans verir.
                        q.subQuestions.forEach(sq => {

                            this.pool.push({
                                exam, period,
                                questionNumber: sq.number,
                                parentNumber: q.questionNumber,
                                subNumber: sq.number
                            });

                        });

                    } else {

                        this.pool.push({ exam, period, questionNumber: q.questionNumber });

                    }

                });

        });

        if (!this.pool.length) {

            alert("Seçilen sınav/dönemlerde soru bulunamadı.");
            return;

        }

        this.startTime = Date.now();
        this.startTimer();

        this.renderQuestion();

    },

    /**
     * Bir havuz referansının (pool ref) gerçek soru verisini
     * (paragraf metni, seçenekler, doğru cevap) çözer. Normal
     * sorularda doğrudan QUESTIONS'tan gelir; birleşik (compound)
     * sorularda parent kaydın subQuestions dizisinden ilgili alt
     * sorunun seçenek/cevabı bulunur.
     */
    _resolveQuestionData(ref) {

        const parent = QUESTIONS?.[ref.exam]?.[ref.period]?.[ref.parentNumber ?? ref.questionNumber];

        if (!parent) return null;

        if (ref.subNumber) {

            const sub = (parent.subQuestions ?? []).find(sq => sq.number === ref.subNumber);

            if (!sub) return null;

            // Paragraftaki {{N}} işaretlerini düz "(N) ----" olarak göster.
            const passageText = (parent.question ?? "")
                .replace(/\{\{(\d+)\}\}/g, (m, n) => `(${n}) ----`);

            return {
                displayText: passageText,
                options: sub.options,
                answer: sub.answer,
                topics: parent.topics ?? [],
                traps: (parent.traps ?? []).filter(t => t.subNumber === ref.subNumber)
            };

        }

        return {
            displayText: parent.question,
            options: parent.options,
            answer: parent.answer,
            topics: parent.topics ?? [],
            traps: parent.traps ?? []
        };

    },

    startTimer() {

        this.stopTimer();

        this.timerInterval = setInterval(() => {

            const el = document.getElementById("examTimer");

            if (el) el.textContent = this.formatDuration(this.getElapsedSeconds());

        }, 1000);

    },

    stopTimer() {

        if (this.timerInterval) {

            clearInterval(this.timerInterval);
            this.timerInterval = null;

        }

    },

    getElapsedSeconds() {

        if (!this.startTime) return 0;

        return Math.floor((Date.now() - this.startTime) / 1000);

    },

    formatDuration(totalSeconds) {

        const m = Math.floor(totalSeconds / 60);
        const s = totalSeconds % 60;

        return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;

    },

    getCurrentQuestion() {

        const ref = this.pool[this.current];

        if (!ref) return null;

        return QUESTIONS?.[ref.exam]?.[ref.period]?.[ref.questionNumber] ?? null;

    },

    renderQuestion() {

        const container = document.getElementById("examContent");

        if (!container) return;

        const ref = this.pool[this.current];

        const data = this._resolveQuestionData(ref);

        if (!data) return;

        const key = this._key(ref.exam, ref.period, ref.questionNumber);
        const selected = this.answers[key];

        const optionsHtml = ["A", "B", "C", "D", "E"].map(letter => `
            <button class="examOptionBtn ${selected === letter ? "selected" : ""}" data-letter="${letter}">
                <span class="examOptionLetter">${letter}</span>
                <span class="examOptionText">${this._esc(data.options[letter])}</span>
            </button>
        `).join("");

        const answeredCount = Object.keys(this.answers).length;

        container.innerHTML = `

            <div class="examTakingHeader">
                <div class="examProgress">Soru ${this.current + 1} / ${this.pool.length}
                    <span class="examAnsweredCount">(${answeredCount} cevaplandı)</span>
                </div>
                <div id="examTimer" class="examTimer">⏱ ${this.formatDuration(this.getElapsedSeconds())}</div>
                <div class="examSourceTag">${this._esc(ref.exam)} ${this._esc(ref.period)} — #${ref.questionNumber}</div>
            </div>

            <div class="examQuestionText">${this._esc(data.displayText)}</div>

            <div class="examOptions">
                ${optionsHtml}
            </div>

            <div class="examNavRow">
                <button id="btnExamPrev" ${this.current === 0 ? "disabled" : ""}>← Önceki</button>
                <button id="btnExamFinish" class="examFinishBtn">🏁 Sınavı Bitir</button>
                <button id="btnExamNext" ${this.current === this.pool.length - 1 ? "disabled" : ""}>Sonraki →</button>
            </div>

        `;

        document.querySelectorAll(".examOptionBtn").forEach(btn => {

            btn.addEventListener("click", () => {

                this.answers[key] = btn.dataset.letter;
                this.renderQuestion();

            });

        });

        const prevBtn = document.getElementById("btnExamPrev");
        const nextBtn = document.getElementById("btnExamNext");
        const finishBtn = document.getElementById("btnExamFinish");

        if (prevBtn) prevBtn.addEventListener("click", () => this.prev());
        if (nextBtn) nextBtn.addEventListener("click", () => this.next());
        if (finishBtn) finishBtn.addEventListener("click", () => this.finish());

    },

    next() {

        if (this.current < this.pool.length - 1) {
            this.current++;
            this.renderQuestion();
        }

    },

    prev() {

        if (this.current > 0) {
            this.current--;
            this.renderQuestion();
        }

    },

    /* ================= BİTİRME / SONUÇ ================= */

    finish() {

        const unanswered = this.pool.length - Object.keys(this.answers).length;

        if (unanswered > 0) {

            const proceed = confirm(
                `${unanswered} soruyu henüz cevaplamadınız. Yine de sınavı bitirmek istiyor musunuz?`
            );

            if (!proceed) return;

        }

        const wrongList = [];
        const correctList = [];

        this.pool.forEach(ref => {

            const data = this._resolveQuestionData(ref);

            if (!data) return;

            const key = this._key(ref.exam, ref.period, ref.questionNumber);
            const selected = this.answers[key] ?? null;
            const isCorrect = selected && selected === data.answer;

            const record = {
                exam: ref.exam,
                period: ref.period,
                questionNumber: ref.questionNumber,
                question: data.displayText,
                selected: selected,
                correct: data.answer,
                topics: data.topics,
                traps: data.traps
            };

            if (isCorrect) {
                correctList.push(record);
            } else {
                wrongList.push(record);
            }

        });

        this.stopTimer();

        const durationSeconds = this.getElapsedSeconds();

        const result = {
            id: `exam_${Date.now()}`,
            name: this.examName,
            date: new Date().toISOString(),
            durationSeconds,
            examsIncluded: [...new Set(this.pool.map(p => `${p.exam}|${p.period}`))]
                .map(s => { const [exam, period] = s.split("|"); return { exam, period }; }),
            totalQuestions: this.pool.length,
            correctCount: correctList.length,
            wrongCount: wrongList.length,
            wrongList,
            correctList
        };

        if (window.Loader) {
            Loader.saveExamResult(result);
        }

        this.renderResults(result);

    },

    renderResults(result, fromHistory) {

        const container = document.getElementById("examContent");

        if (!container) return;

        const percent = result.totalQuestions
            ? Math.round((result.correctCount / result.totalQuestions) * 100)
            : 0;

        const cats = window.TRAP_CATEGORIES ?? {};

        const wrongHtml = result.wrongList.length
            ? result.wrongList.map((w, i) => `
                <div class="examWrongItem" data-index="${i}">
                    <div class="examWrongHeader">
                        <span class="examWrongSource">${this._esc(w.exam)} ${this._esc(w.period)} #${w.questionNumber}</span>
                        <span class="examWrongAnswer">
                            Sizin: <b class="wrongMark">${w.selected ?? "—"}</b> —
                            Doğru: <b class="correctMark">${w.correct}</b>
                        </span>
                    </div>
                    <div class="examWrongQuestion">${this._esc(w.question)}</div>
                    ${
                        (w.topics ?? []).length
                            ? `<div class="examWrongTopics">${w.topics.map(t => `<span class="topicChip">${this._esc(t)}</span>`).join("")}</div>`
                            : ""
                    }
                    ${
                        (w.traps ?? []).length
                            ? `<div class="examWrongTraps">${w.traps.map(t => {
                                const c = cats[t.category] ?? { label: t.category, icon: "⚠️", color: "#bdbdbd" };
                                return `<span class="trapChip" style="--trap-color:${c.color};">${c.icon} ${this._esc(c.label)}</span>`;
                              }).join("")}</div>`
                            : ""
                    }
                    <button class="examReviewBtn" data-index="${i}">Bu soruyu incele →</button>
                </div>
            `).join("")
            : `<p style="color:#8fbf8f;">Tebrikler, hiç yanlışınız yok! 🎉</p>`;

        container.innerHTML = `

            <h2>${fromHistory ? "📄 Sınav Sonucu" : "🏁 Sınav Bitti"}</h2>

            <div class="examScoreBox">
                <div class="examScoreName">${this._esc(result.name)}</div>
                <div class="examScoreBig">${result.correctCount} / ${result.totalQuestions}</div>
                <div class="examScorePercent">%${percent} doğru</div>
                ${
                    typeof result.durationSeconds === "number"
                        ? `<div class="examScoreDuration">⏱ Süre: ${this.formatDuration(result.durationSeconds)}</div>`
                        : ""
                }
            </div>

            <h3>Yanlışlarınız (${result.wrongList.length})</h3>

            <div class="examWrongList">
                ${wrongHtml}
            </div>

            <button id="btnBackToSetup" class="examStartBtn">← Sınav Menüsüne Dön</button>

        `;

        document.querySelectorAll(".examReviewBtn").forEach(btn => {

            btn.addEventListener("click", () => {

                const idx = parseInt(btn.dataset.index, 10);

                this.reviewWrong(result.wrongList, idx);

            });

        });

        const backBtn = document.getElementById("btnBackToSetup");

        if (backBtn) {

            backBtn.addEventListener("click", () => this.renderSetup());

        }

    },

    /**
     * Yanlış listesindeki bir soruya tıklandığında, sadece o
     * soruya değil, TÜM yanlış listesine (ve tıklanan sorunun
     * listedeki sırasına) göre bir "inceleme oturumu" başlatır.
     * Böylece kullanıcı Viewer'daki "Sonraki Yanlış / Önceki
     * Yanlış" çubuğuyla listedeki diğer yanlışları da tek tek
     * gezebilir.
     */
    reviewWrong(wrongList, index) {

        this.close();

        if (window.Viewer) {
            Viewer.startWrongReview(wrongList, index);
        }

    }

};

window.Exam = Exam;
