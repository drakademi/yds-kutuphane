"use strict";

/**
 * PRACTICE (ALIŞTIRMA OYUNU) — V18
 *
 * Her sorunun kendi words + phraseGroups verisinden OTOMATİK olarak
 * 3 farklı oyun modu üretir: çoktan seçmeli yarış, eşleştirme,
 * sürükle-bırak. Hiçbir soru için ELLE içerik yazılmasına gerek
 * yok — mevcut kelime/grup verisi motor tarafından kullanılır.
 */
const Practice = {

    mode: "menu",
    score: 0,
    currentIndex: 0,
    items: [],
    matchState: { pool: [], selectedTerm: null, matched: [] },

    show() {

        this.mode = "menu";
        this.render();

    },

    buildItemPool() {

        const q = Viewer.question;

        if (!q) return [];

        const items = [];

        (q.words ?? []).forEach(w => {

            if (w.word && w.meaning) items.push({ term: w.word, meaning: w.meaning });

        });

        (q.phraseGroups ?? []).forEach(g => {

            if (g.text && g.meaning) items.push({ term: g.text, meaning: g.meaning });

        });

        return items;

    },

    shuffle(arr) {

        const a = [...arr];

        for (let i = a.length - 1; i > 0; i--) {

            const j = Math.floor(Math.random() * (i + 1));

            [a[i], a[j]] = [a[j], a[i]];

        }

        return a;

    },

    _esc(s) {

        return (s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

    },

    render() {

        if (this.mode === "menu") this.renderMenu();
        else if (this.mode === "quiz") this.renderQuiz();
        else if (this.mode === "matching") this.renderMatching();
        else if (this.mode === "dragdrop") this.renderDragDrop();

    },

    renderMenu() {

        const items = this.buildItemPool();

        Panels.show(`
            <h3 class="panelHeading">🎮 ALIŞTIRMA OYUNU</h3>
            <p class="practiceIntro">Bu sorudaki ${items.length} kelime/kelime grubuyla pratik yap.</p>
            <div class="practiceMenu">
                <button class="practiceModeBtn" data-mode="quiz">📝 Çoktan Seçmeli Yarış</button>
                <button class="practiceModeBtn" data-mode="matching">🔗 Eşleştirme</button>
                <button class="practiceModeBtn" data-mode="dragdrop">✋ Sürükle-Bırak</button>
            </div>
        `);

        document.querySelectorAll(".practiceModeBtn").forEach(btn => {

            btn.addEventListener("click", () => {

                this.mode = btn.dataset.mode;
                this.score = 0;
                this.currentIndex = 0;
                this.items = this.shuffle(this.buildItemPool());
                this.render();

            });

        });

    },

    // ============================================================
    // MOD 1: ÇOKTAN SEÇMELİ YARIŞ
    // ============================================================
    renderQuiz() {

        if (this.items.length < 4) {

            Panels.show(`<p class="practiceIntro">Bu soru için yeterli kelime/grup verisi yok (en az 4 gerekli).</p>
                <button id="btnPracticeBack" class="practiceBackBtn">← Menüye Dön</button>`);

            document.getElementById("btnPracticeBack")?.addEventListener("click", () => { this.mode = "menu"; this.render(); });

            return;

        }

        if (this.currentIndex >= this.items.length) {

            this.renderResult();

            return;

        }

        const current = this.items[this.currentIndex];

        const distractors = this.shuffle(this.items.filter(i => i.term !== current.term)).slice(0, 3);

        const options = this.shuffle([current, ...distractors]);

        Panels.show(`
            <h3 class="panelHeading">📝 ÇOKTAN SEÇMELİ YARIŞ (${this.currentIndex + 1}/${this.items.length})</h3>
            <div class="practiceScore">Skor: ${this.score}/${this.currentIndex}</div>
            <div class="practiceQuestion">"${this._esc(current.term)}" ne anlama gelir?</div>
            <div class="practiceOptions">
                ${options.map(o => `<button class="practiceOptionBtn" data-correct="${o.term === current.term}">${this._esc(o.meaning)}</button>`).join("")}
            </div>
            <button id="btnPracticeBack" class="practiceBackBtn">← Menüye Dön</button>
        `);

        document.querySelectorAll(".practiceOptionBtn").forEach(btn => {

            btn.addEventListener("click", () => {

                const correct = btn.dataset.correct === "true";

                if (correct) {

                    btn.classList.add("correct");
                    this.score++;

                } else {

                    btn.classList.add("wrong");

                    document.querySelectorAll(".practiceOptionBtn").forEach(b => {

                        if (b.dataset.correct === "true") b.classList.add("correct");

                    });

                }

                document.querySelectorAll(".practiceOptionBtn").forEach(b => b.disabled = true);

                setTimeout(() => { this.currentIndex++; this.render(); }, 900);

            });

        });

        document.getElementById("btnPracticeBack")?.addEventListener("click", () => { this.mode = "menu"; this.render(); });

    },

    renderResult() {

        Panels.show(`
            <h3 class="panelHeading">🏆 SONUÇ</h3>
            <div class="practiceResult">${this.score} / ${this.items.length} doğru</div>
            <button id="btnPracticeRetry" class="practiceBackBtn">🔁 Tekrar Dene</button>
            <button id="btnPracticeBack" class="practiceBackBtn">← Menüye Dön</button>
        `);

        document.getElementById("btnPracticeRetry")?.addEventListener("click", () => {

            this.score = 0; this.currentIndex = 0; this.items = this.shuffle(this.buildItemPool()); this.render();

        });

        document.getElementById("btnPracticeBack")?.addEventListener("click", () => { this.mode = "menu"; this.render(); });

    },

    // ============================================================
    // MOD 2: EŞLEŞTİRME (tüm kelime/grupları parti parti kapsar,
    // her parti bitince otomatik bir sonrakine geçer — tıpkı
    // çoktan seçmeli yarışın tek tek ilerlemesi gibi)
    // ============================================================
    BATCH_SIZE: 6,

    renderMatching() {

        if (this.items.length < 2) {

            Panels.show(`<p class="practiceIntro">Bu soru için yeterli veri yok.</p>
                <button id="btnPracticeBack" class="practiceBackBtn">← Menüye Dön</button>`);

            document.getElementById("btnPracticeBack")?.addEventListener("click", () => { this.mode = "menu"; this.render(); });

            return;

        }

        if (this.currentIndex >= this.items.length) {

            this.renderMatchingResult();

            return;

        }

        const pool = this.items.slice(this.currentIndex, this.currentIndex + this.BATCH_SIZE);
        const totalBatches = Math.ceil(this.items.length / this.BATCH_SIZE);
        const batchNumber = Math.floor(this.currentIndex / this.BATCH_SIZE) + 1;

        const terms = this.shuffle(pool.map(p => p.term));
        const meanings = this.shuffle(pool.map(p => p.meaning));

        this.matchState = { pool, selectedTerm: null, matched: [] };

        Panels.show(`
            <h3 class="panelHeading">🔗 EŞLEŞTİRME (Grup ${batchNumber}/${totalBatches})</h3>
            <div class="practiceScore">Toplam: ${this.currentIndex} / ${this.items.length} kelime tamamlandı</div>
            <div class="matchingGrid">
                <div class="matchingCol" id="matchTerms">
                    ${terms.map(t => `<div class="matchItem" data-term="${this._esc(t)}">${this._esc(t)}</div>`).join("")}
                </div>
                <div class="matchingCol" id="matchMeanings">
                    ${meanings.map(m => `<div class="matchItem" data-meaning="${this._esc(m)}">${this._esc(m)}</div>`).join("")}
                </div>
            </div>
            <div class="matchingProgress" id="matchProgress">0 / ${pool.length} eşleşti (bu grup)</div>
            <button id="btnPracticeBack" class="practiceBackBtn">← Menüye Dön</button>
        `);

        document.querySelectorAll("#matchTerms .matchItem").forEach(el => {

            el.addEventListener("click", () => this._selectTerm(el));

        });

        document.querySelectorAll("#matchMeanings .matchItem").forEach(el => {

            el.addEventListener("click", () => this._selectMeaning(el));

        });

        document.getElementById("btnPracticeBack")?.addEventListener("click", () => { this.mode = "menu"; this.render(); });

    },

    renderMatchingResult() {

        Panels.show(`
            <h3 class="panelHeading">🎉 Tebrikler!</h3>
            <div class="practiceResult">${this.items.length} / ${this.items.length} kelime tamamlandı</div>
            <button id="btnPracticeRetry" class="practiceBackBtn">🔁 Tekrar Dene</button>
            <button id="btnPracticeBack" class="practiceBackBtn">← Menüye Dön</button>
        `);

        document.getElementById("btnPracticeRetry")?.addEventListener("click", () => {

            this.currentIndex = 0; this.items = this.shuffle(this.buildItemPool()); this.renderMatching();

        });

        document.getElementById("btnPracticeBack")?.addEventListener("click", () => { this.mode = "menu"; this.render(); });

    },

    _selectTerm(el) {

        if (el.classList.contains("matched")) return;

        document.querySelectorAll("#matchTerms .matchItem").forEach(e => e.classList.remove("selected"));

        el.classList.add("selected");

        this.matchState.selectedTerm = el;

    },

    _selectMeaning(el) {

        if (el.classList.contains("matched") || !this.matchState.selectedTerm) return;

        const term = this.matchState.selectedTerm.dataset.term;
        const meaning = el.dataset.meaning;
        const pair = this.matchState.pool.find(p => p.term === term);

        if (pair && pair.meaning === meaning) {

            this.matchState.selectedTerm.classList.add("matched");
            el.classList.add("matched");
            this.matchState.selectedTerm.classList.remove("selected");
            this.matchState.matched.push(term);
            this.matchState.selectedTerm = null;

            const progress = document.getElementById("matchProgress");

            if (progress) progress.textContent = `${this.matchState.matched.length} / ${this.matchState.pool.length} eşleşti`;

            if (this.matchState.matched.length === this.matchState.pool.length) {

                setTimeout(() => {

                    this.currentIndex += this.matchState.pool.length;
                    this.renderMatching();

                }, 600);

            }

        } else {

            el.classList.add("wrongFlash");
            this.matchState.selectedTerm.classList.add("wrongFlash");

            const termEl = this.matchState.selectedTerm;

            setTimeout(() => {

                el.classList.remove("wrongFlash");
                termEl.classList.remove("wrongFlash", "selected");

            }, 500);

            this.matchState.selectedTerm = null;

        }

    },

    // ============================================================
    // MOD 3: SÜRÜKLE-BIRAK (tüm kelime/grupları parti parti kapsar,
    // her parti bitince otomatik bir sonrakine geçer)
    // ============================================================
    renderDragDrop() {

        if (this.items.length < 2) {

            Panels.show(`<p class="practiceIntro">Bu soru için yeterli veri yok.</p>
                <button id="btnPracticeBack" class="practiceBackBtn">← Menüye Dön</button>`);

            document.getElementById("btnPracticeBack")?.addEventListener("click", () => { this.mode = "menu"; this.render(); });

            return;

        }

        if (this.currentIndex >= this.items.length) {

            this.renderDragDropResult();

            return;

        }

        const pool = this.items.slice(this.currentIndex, this.currentIndex + this.BATCH_SIZE);
        const totalBatches = Math.ceil(this.items.length / this.BATCH_SIZE);
        const batchNumber = Math.floor(this.currentIndex / this.BATCH_SIZE) + 1;

        const meaningsShuffled = this.shuffle(pool.map(p => p.meaning));

        Panels.show(`
            <h3 class="panelHeading">✋ SÜRÜKLE-BIRAK (Grup ${batchNumber}/${totalBatches})</h3>
            <div class="practiceScore">Toplam: ${this.currentIndex} / ${this.items.length} kelime tamamlandı</div>
            <p class="practiceIntro">Kelimeyi doğru anlamının üzerine sürükle.</p>
            <div class="dragTerms" id="dragTerms">
                ${this.shuffle(pool).map(p => `<div class="dragItem" draggable="true" data-term="${this._esc(p.term)}">${this._esc(p.term)}</div>`).join("")}
            </div>
            <div class="dropTargets" id="dropTargets">
                ${meaningsShuffled.map(m => `<div class="dropTarget" data-meaning="${this._esc(m)}">${this._esc(m)}</div>`).join("")}
            </div>
            <div class="matchingProgress" id="dragProgress">0 / ${pool.length} doğru (bu grup)</div>
            <button id="btnPracticeBack" class="practiceBackBtn">← Menüye Dön</button>
        `);

        let correctCount = 0;
        const totalCount = pool.length;

        document.querySelectorAll(".dragItem").forEach(el => {

            el.addEventListener("dragstart", (e) => {

                e.dataTransfer.setData("text/plain", el.dataset.term);

            });

        });

        document.querySelectorAll(".dropTarget").forEach(target => {

            target.addEventListener("dragover", (e) => e.preventDefault());

            target.addEventListener("drop", (e) => {

                e.preventDefault();

                if (target.classList.contains("filled")) return;

                const term = e.dataTransfer.getData("text/plain");
                const pair = pool.find(p => p.term === term);

                if (pair && pair.meaning === target.dataset.meaning) {

                    target.classList.add("filled", "correct");
                    target.textContent = `${pair.term} = ${pair.meaning}`;

                    const draggedEl = document.querySelector(`.dragItem[data-term="${CSS.escape(term)}"]`);

                    draggedEl?.remove();

                    correctCount++;

                    const progress = document.getElementById("dragProgress");

                    if (progress) progress.textContent = `${correctCount} / ${totalCount} doğru (bu grup)`;

                    if (correctCount === totalCount) {

                        setTimeout(() => {

                            this.currentIndex += pool.length;
                            this.renderDragDrop();

                        }, 500);

                    }

                } else {

                    target.classList.add("wrongFlash");

                    setTimeout(() => target.classList.remove("wrongFlash"), 500);

                }

            });

        });

        document.getElementById("btnPracticeBack")?.addEventListener("click", () => { this.mode = "menu"; this.render(); });

    },

    renderDragDropResult() {

        Panels.show(`
            <h3 class="panelHeading">🎉 Tebrikler!</h3>
            <div class="practiceResult">${this.items.length} / ${this.items.length} kelime tamamlandı</div>
            <button id="btnPracticeRetry" class="practiceBackBtn">🔁 Tekrar Dene</button>
            <button id="btnPracticeBack" class="practiceBackBtn">← Menüye Dön</button>
        `);

        document.getElementById("btnPracticeRetry")?.addEventListener("click", () => {

            this.currentIndex = 0; this.items = this.shuffle(this.buildItemPool()); this.renderDragDrop();

        });

        document.getElementById("btnPracticeBack")?.addEventListener("click", () => { this.mode = "menu"; this.render(); });

    }

};

window.Practice = Practice;
