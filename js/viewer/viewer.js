"use strict";

const Viewer = {

    exam: "",

    period: "",

    number: 1,

    question: null,

    

    bindEvents() {

        const prev = document.getElementById("btnPrevQuestion");

        if (prev) {

            prev.addEventListener("click", () => {

                this.previousQuestion();

            });

        }

        const next = document.getElementById("btnNextQuestion");

        if (next) {

            next.addEventListener("click", () => {

                this.nextQuestion();

            });

        }

        // SORUYA DİREKT GEÇİŞ KUTUSU (V18): kullanıcı bir soru
        // numarası yazıp "Git" düğmesine basınca veya Enter'a
        // basınca, o soruya (birleşik sorularda alt numaraysa
        // otomatik olarak ana sayfaya) geçer.
        const jumpBtn = document.getElementById("btnQuestionJump");
        const jumpInput = document.getElementById("questionJumpInput");

        const doJump = () => {

            const val = parseInt(jumpInput?.value, 10);

            if (!val || !this.exam || !this.period) return;

            this.jumpTo(this.exam, this.period, val, false);

            if (jumpInput) jumpInput.value = "";

        };

        if (jumpBtn) {

            jumpBtn.addEventListener("click", doJump);

        }

        if (jumpInput) {

            jumpInput.addEventListener("keydown", (e) => {

                if (e.key === "Enter") doJump();

            });

        }

        const exam = document.getElementById("examSelect");

        if (exam) {

            exam.addEventListener("change", () => {

                this.exam = exam.value;

                this.loadPeriodList();

                this.period = Search.getPeriod();

                this.number = 1;

                this.loadQuestion();

            });

        }

        const period = document.getElementById("periodSelect");

        if (period) {

            period.addEventListener("change", () => {

                this.period = period.value;

                this.number = 1;

                this.loadQuestion();

            });

        }

        /* ---------- Favori ---------- */

        const favBtn = document.getElementById("btnFavorite");

        if (favBtn) {

            favBtn.addEventListener("click", () => {

                if (!this.question || !window.Loader) return;

                const isFav = Loader.toggleFavorite(this.exam, this.period, this.number);

                this.updateFavoriteButton(isFav);

            });

        }

        /* ---------- Soruyu Bildir ---------- */

        const reportBtn = document.getElementById("btnReport");

        if (reportBtn) {

            reportBtn.addEventListener("click", () => {

                if (!this.question) return;

                const reason = prompt(
                    "Bu soruda ne tür bir sorun var? (örn: yanlış cevap, eksik açıklama, hatalı OCR)\n\nKısaca yazabilirsiniz:"
                );

                if (reason === null) return; // vazgeçildi

                if (window.Loader) {
                    Loader.addReport(this.exam, this.period, this.number, reason);
                }

                alert("Bildiriminiz için teşekkürler, kaydedildi ✔");

            });

        }

        /* ---------- Yakınlaştır / Uzaklaştır ---------- */

        const zoomIn = document.getElementById("btnZoomIn");
        const zoomOut = document.getElementById("btnZoomOut");

        if (zoomIn) {

            zoomIn.addEventListener("click", () => {
                this.changeZoom(10);
            });

        }

        if (zoomOut) {

            zoomOut.addEventListener("click", () => {
                this.changeZoom(-10);
            });

        }

        /* ---------- Üst menü Kaydet ---------- */

        const saveBtn = document.getElementById("btnSave");

        if (saveBtn) {

            saveBtn.addEventListener("click", () => {

                if (!this.question) return;

                // Notlarım paneli açıksa, textarea'daki metni de kaydet.
                const noteArea = document.getElementById("noteTextarea");

                if (noteArea && window.Loader) {
                    Loader.saveNote(this.exam, this.period, this.number, noteArea.value);
                }

                saveBtn.textContent = "✔ Kaydedildi";

                setTimeout(() => {
                    saveBtn.textContent = "💾 Kaydet";
                }, 1200);

            });

        }

        /* ---------- Ayarlar (Admin panelini AYARLAR sekmesinde açar) ---------- */

        const settingsBtn = document.getElementById("btnSettings");

        if (settingsBtn) {

            settingsBtn.addEventListener("click", () => {

                const panel = document.getElementById("adminPanel");

                if (panel) panel.classList.add("open");

                if (window.Admin) Admin.showTab("settings");

            });

        }

    },

    loadExamList() {

        const select = document.getElementById("examSelect");

        if (!select) return;

        select.innerHTML = "";

        QuestionModel.getExamList().forEach(exam => {

            const option = document.createElement("option");

            option.value = exam;

            option.textContent = exam;

            select.appendChild(option);

        });

    },

    loadPeriodList() {

        const select = document.getElementById("periodSelect");

        if (!select) return;

        select.innerHTML = "";

        const periods = QuestionModel.getPeriodList(this.exam);

        periods.forEach(period => {

            const option = document.createElement("option");

            option.value = period;

            option.textContent = period;

            select.appendChild(option);

        });

    },

    loadQuestion() {

       this.question =
    QUESTIONS?.[this.exam]?.[this.period]?.[this.number] ?? null;

this.render();
this.updateInfo();

    },

    render() {

        const viewer = document.getElementById("questionViewer");

        if (!viewer) return;

        if (!this.question) {

            viewer.innerHTML = "<h2>Soru bulunamadı.</h2>";

            return;

        }

        const useGrammarLeft = ["grammar", "vocabulary", "solution"]
            .includes(this.activePanel);

        // BİRLEŞİK (COMPOUND) PARAGRAF SORULARI: paragraf + tüm alt
        // soruların seçenekleri TEK kayan pencerede gösterilir.
        // Gramer İskeleti/Kelime Listesi/Çözüm modlarında, normal
        // sorularla AYNI kuralla, solda renkli ayıraçlı görünüme
        // geçilir — tek fark, TÜM boşlukların (17,18,19...) cümleleri
        // birlikte, tek kayan pencerede gösterilir.
        if (this.question.isCompound) {

            if (useGrammarLeft && this.question.grammar) {

                this.renderCompoundLeftGrammar(viewer);

            } else {

                this.renderCompoundLeft(viewer);

            }

            this.bindDictWords(viewer);

            return;

        }

        // GRAMER İSKELETİ / KELİME LİSTESİ / ÇÖZÜM modlarında solda
        // (soru kartında) renkli gramer iskeleti gösterilir — sizin
        // istediğiniz gibi, referans görsellerdeki tasarıma uygun.
        // Diğer modlarda (Türkçesi, Sesli Oku, Notlarım, Kalıplar)
        // sol taraf normal düz soru metnini gösterir.
        if (useGrammarLeft && this.question.grammar) {

            this.renderLeftGrammar(viewer);

        } else {

            this.renderLeftPlain(viewer);

        }

        this.bindDictWords(viewer);

    },

    buildTypeBadgeHTML() {

        const type = this.question?.questionType;

        if (!type) return "";

        const def = (window.QUESTION_TYPES ?? {})[type];

        if (!def) return "";

        return `<div class="questionTypeBadge" style="--badge-color:${def.color};">${def.label}</div>`;

    },

    /**
     * BİRLEŞİK (COMPOUND) paragraf sorusu render'ı: paragrafı,
     * içindeki her boşluğu ({{17}} gibi işaretlerle belirtilmiş)
     * numaralı bir rozetle göstererek yazar, ardından her alt
     * sorunun (17,18,19...) kendi A-E seçeneklerini ayrı ayrı
     * gösterir. Hepsi TEK kayan pencerede (#questionViewer zaten
     * kendi içinde overflow-y:auto ile kayıyor).
     */
    /**
     * Birleşik (compound) sorularda Gramer İskeleti / Kelime Listesi /
     * Çözüm modu aktifken solda gösterilir: question.grammar içindeki
     * .grammarSentence kısmı (TÜM alt boşlukların cümleleri, "Soru 17:",
     * "Soru 18:" etiketleriyle art arda, hepsi renkli ayıraçlı) + altında
     * yine tüm alt soruların A-E seçenekleri. Hepsi TEK kayan pencerede.
     */
    renderCompoundLeftGrammar(viewer) {

        const q = this.question;

        const sentenceHtml = this.extractSentenceFromGrammarHTML(q.grammar);

        const subHtml = (q.subQuestions ?? []).map(sq => {

            const optionsHtml = this.buildOptionsGrammarHTML(
                sq.options,
                q.subOptionGrammar?.[sq.number],
                q.subOptionTranslations?.[sq.number]
            );

            return `
            <div class="subQuestionBlock">
                <div class="subQuestionNumber">${sq.number}.</div>
                <div class="subQuestionOptions questionOptionsGrammar">
                    ${optionsHtml}
                </div>
            </div>
        `;

        }).join("");

        viewer.innerHTML = `<div class="questionBlock questionBlockCompound questionBlockCompoundGrammar">

${this.buildTypeBadgeHTML()}

<div class="compoundRangeBadge">Soru ${q.questionNumber}${q.questionNumberEnd ? "-" + q.questionNumberEnd : ""} — Gramer İskeleti</div>

<div class="questionGrammarSentence compoundGrammarSentence">

${sentenceHtml}

</div>

<div class="compoundSubQuestions">

${subHtml}

</div>

</div>`;

    },

    renderCompoundLeft(viewer) {

        const q = this.question;

        const passageHtml = this.formatCompoundPassage(q.question);

        const subHtml = (q.subQuestions ?? []).map(sq => `
            <div class="subQuestionBlock">
                <div class="subQuestionNumber">${sq.number}.</div>
                <div class="subQuestionOptions">
                    <div>A) ${this.formatQuestion(sq.options.A)}</div>
                    <div>B) ${this.formatQuestion(sq.options.B)}</div>
                    <div>C) ${this.formatQuestion(sq.options.C)}</div>
                    <div>D) ${this.formatQuestion(sq.options.D)}</div>
                    <div>E) ${this.formatQuestion(sq.options.E)}</div>
                </div>
            </div>
        `).join("");

        viewer.innerHTML = `<div class="questionBlock questionBlockCompound">

${this.buildTypeBadgeHTML()}

<div class="compoundRangeBadge">Soru ${q.questionNumber}${q.questionNumberEnd ? "-" + q.questionNumberEnd : ""}</div>

<div class="compoundPassage">

${passageHtml}

</div>

<div class="compoundSubQuestions">

${subHtml}

</div>

</div>`;

    },

    /**
     * Paragraf metnindeki {{17}} gibi işaretleri, tıklanamaz/
     * tooltip'siz numaralı bir "boşluk rozeti" ile değiştirir;
     * aradaki düz metni normal formatQuestion() ile işler (yani
     * o kelimeler de tooltip alır).
     */
    formatCompoundPassage(text) {

        if (!text) return "";

        const parts = text.split(/(\{\{\d+\}\})/g);

        return parts.map(part => {

            const match = part.match(/^\{\{(\d+)\}\}$/);

            if (match) {

                return `<span class="blankNumBadge">${match[1]}</span><span class="blankMark">----</span>`;

            }

            return this.formatQuestion(part);

        }).join("");

    },

    renderLeftPlain(viewer) {

        viewer.innerHTML = `<div class="questionBlock">

${this.buildTypeBadgeHTML()}

<div class="questionText">

${this.formatQuestion(this.question.question)}

</div>

<div class="questionOptions">

<div>A) ${this.formatQuestion(this.question.options.A)}</div>

<div>B) ${this.formatQuestion(this.question.options.B)}</div>

<div>C) ${this.formatQuestion(this.question.options.C)}</div>

<div>D) ${this.formatQuestion(this.question.options.D)}</div>

<div>E) ${this.formatQuestion(this.question.options.E)}</div>

</div>

</div>

`;

    },

    /**
     * question.grammar alanı (ChatGPT çıktısı) tek bir HTML bloğu:
     * <div class="grammarBlock"><div class="grammarSentence">...
     * </div><div class="grammarAnalysis">...</div></div>
     * Burada sadece .grammarSentence kısmını çekip sol tarafta
     * (soru kartında) gösteriyoruz; .grammarAnalysis kısmı ise
     * showGrammar() tarafından sağ panelde ayrıca gösteriliyor.
     */
    extractGrammarSentenceHTML() {

        return this.extractSentenceFromGrammarHTML(this.question?.grammar);

    },

    /**
     * Herhangi bir grammarBlock HTML'inden .grammarSentence kısmını
     * çıkarır — hem ana soru hem de şık bazlı gramer verisi
     * (optionGrammar) için ortak kullanılan yardımcı fonksiyon.
     */
    extractSentenceFromGrammarHTML(html) {

        if (!html) return "";

        const temp = document.createElement("div");

        temp.innerHTML = html;

        const sentenceEl = temp.querySelector(".grammarSentence");

        return sentenceEl ? sentenceEl.outerHTML : html;

    },

    /**
     * Şıkların (A-E) gramer iskeletini VE Türkçe çevirisini,
     * soru cümlesiyle AYNI YERDE (sol panelde, Gramer İskeleti
     * modunda) gösteren ortak HTML üretici. Hem tekil sorularda
     * (optionGrammar/optionTranslations) hem birleşik sorularda
     * (subOptionGrammar/subOptionTranslations) kullanılır.
     */
    buildOptionsGrammarHTML(options, optionGrammar, optionTranslations) {

        const letters = ["A", "B", "C", "D", "E"];

        return letters.map(letter => {

            const grammarHtml = optionGrammar?.[letter];

            const bracketedSentence = grammarHtml
                ? this.extractSentenceFromGrammarHTML(grammarHtml)
                : `<span class="optionPlainText">${this.formatQuestion(options?.[letter] ?? "")}</span>`;

            const tr = optionTranslations?.[letter];

            const trHtml = tr
                ? `<div class="optionTranslation noAudio" data-lang="tr">${tr}</div>`
                : "";

            return `<div class="optionGrammarBlock">
                <div class="optionGrammarLetter">${letter})</div>
                <div class="optionGrammarContent">${bracketedSentence}${trHtml}</div>
            </div>`;

        }).join("");

    },

    renderLeftGrammar(viewer) {

        const sentenceHtml = this.extractGrammarSentenceHTML();

        const optionsHtml = this.buildOptionsGrammarHTML(
            this.question.options,
            this.question.optionGrammar,
            this.question.optionTranslations
        );

        viewer.innerHTML = `<div class="questionBlock questionBlockGrammar">

${this.buildTypeBadgeHTML()}

<div class="questionGrammarSentence">

${sentenceHtml}

</div>

<div class="questionOptions questionOptionsGrammar">

${optionsHtml}

</div>

</div>

`;

    },

    bindDictWords(viewer) {

const words = viewer.querySelectorAll(".dictWord");

words.forEach(word => {

    word.addEventListener("mouseenter", (e) => {
const ctrl = e.ctrlKey || (window.event && window.event.ctrlKey);

const key = (word.dataset.key ??
    word.textContent)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}'-]/gu, "")
    .trim();
let tip =
    (this.question.words ?? []).find(w =>
        (w.word ?? "").toLowerCase() === key ||
        (w.text ?? "").toLowerCase() === key
    );



tip ??= {};

if (ctrl) {

    // Aynı kelime birden fazla grubun içinde geçebilir
    // (ör. "cure" hem "no cure for" hem başka bir grupta olabilir).
    // Bu durumda en uzun (en spesifik) grup tercih edilir.
    const matchingGroups = (this.question.phraseGroups ?? []).filter(g =>
        (g.words ?? []).map(x => x.toLowerCase()).includes(key)
    );

    const group = matchingGroups.length
        ? matchingGroups.reduce((longest, g) =>
            (g.words ?? []).length > (longest.words ?? []).length ? g : longest
          )
        : null;

    if (group) {

    Tooltip.setData({

        word: group.text,

        type: "PHRASE",

        meaning: group.meaning ?? "",

        phonetic: "",

        example: ""

    });

} else {

    return;

}

} else {

    Tooltip.setData({

    word: tip.word ?? word.textContent,

    type: tip.type ?? "",

    meaning: tip.meaning ?? "",

    phonetic: tip.phonetic ?? "",

    synonym: tip.synonym ?? "",

    antonym: tip.antonym ?? "",

    example: tip.example ?? "",

    exampleTranslation: tip.exampleTranslation ?? ""

});

// Kelime üzerine gelince (ikona basmadan) otomatik seslendir.
if (window.Tooltip) {
    Tooltip.speakCurrentWord();
}

}

        Tooltip.show();

        Tooltip.move(e.pageX, e.pageY);

    });

  word.addEventListener("mousemove", (e) => {

    Tooltip.move(e.pageX, e.pageY);

});

    word.addEventListener("mouseleave", () => {

        Tooltip.hide();

    });

});

    },
formatQuestion(text) {

    if (!text) return "";

    return text
        .split(/(\s+)/)
        .map((token,index) => {

            if (token.trim() === "") {
                return token;
            }

            const clean = token
    .toLowerCase()
    .replace(/[.,;:!?()"']/g, "")
.trim();

// Boşluk işareti (----, —, ___ vb.) veya sadece noktalama
// içeren tokenlar anlam taşımaz; tıklanabilir/tooltip'li
// dictWord olarak sarmalanmaz, düz metin olarak kalır.
const isBlankOrPunctOnly = /^[-_.,;:!?()"'…/]+$/.test(clean) || clean === "";

if (isBlankOrPunctOnly) {
    return token;
}

const hasGroup =
    (this.question.phraseGroups ?? []).some(group =>
        (group.words ?? []).some(w =>
            w.toLowerCase() === clean
        )
    );

return `<span
class="${hasGroup ? "dictWord groupWord" : "dictWord"}"
data-word="${clean}"
data-group="${hasGroup}"
data-key="${clean}"
data-word-index="${index}"
>${token}</span>`;

        })
        .join("");

},
    updateInfo() {

        const info = document.getElementById("questionInfo");

        if (info) {

            // ÖNEMLİ: "total" burada QUESTIONS içinde o dönem için
            // YÜKLENMİŞ soru SAYISINI ifade eder (sıralı 1..N değil,
            // sadece kaç tane soru eklendiğini). Bu yüzden eskiden
            // "SORU : 7 / 2" gibi kafa karıştırıcı bir kesir
            // görünüyordu (7. soru eklenmiş ama toplam sadece 2 soru
            // varsa). Artık sadece gerçek soru numarası gösteriliyor.
            const rangeSuffix = (this.question?.isCompound && this.question?.questionNumberEnd)
                ? `-${this.question.questionNumberEnd}`
                : "";

            info.textContent = `SORU: ${this.number}${rangeSuffix}`;

        }

        this.updateFavoriteButton();

        this.refreshActivePanel();

    },

    updateFavoriteButton(forcedState) {

        const favBtn = document.getElementById("btnFavorite");

        if (!favBtn || !this.question || !window.Loader) return;

        const isFav = forcedState ?? Loader.isFavorite(this.exam, this.period, this.number);

        favBtn.classList.toggle("active", isFav);

        favBtn.textContent = isFav ? "★ Favorilerde" : "★ Favori";

    },

    changeZoom(delta) {

        const current = (window.Loader ? Loader.getZoom() : 100);

        let next = current + delta;

        next = Math.max(80, Math.min(160, next));

        if (window.Loader) Loader.setZoom(next);

        this.applyZoom(next);

    },

    applyZoom(level) {

        const viewer = document.getElementById("questionViewer");

        if (!viewer) return;

        const value = level ?? (window.Loader ? Loader.getZoom() : 100);

        viewer.style.fontSize = `${value}%`;

    },

    /**
     * Sağdaki panelde bir sekme açıkken soru değiştirilirse
     * (Önceki/Sonraki, ADMIN'den yeni soru vb.) panel eski
     * sorunun içeriğiyle bayat kalmasın diye aktif sekmeyi
     * yeni soru için tekrar render eder.
     */
    activePanel: null,

    refreshActivePanel() {

        if (!this.activePanel) return;

        const map = {
            translation: () => this.showTranslation(),
            grammar: () => this.showGrammar(),
            vocabulary: () => this.showVocabulary(),
            solution: () => this.showSolution(),
            notes: () => this.showNotes(),
            audio: () => Panels.showAudio(),
            patterns: () => this.showPatterns()
        };

        const fn = map[this.activePanel];

        if (fn) fn();

    },

    nextQuestion() {

        const question = QuestionModel.next(

            this.exam,

            this.period,

            this.number

        );

        if (!question) return;

        this.question = question;

        this.number = question.questionNumber;

        this.render();

        this.updateInfo();

    },

    previousQuestion() {

        const question = QuestionModel.previous(

            this.exam,

            this.period,

            this.number

        );

        if (!question) return;

        this.question = question;

        this.number = question.questionNumber;

        this.render();

        this.updateInfo();

    },

    firstQuestion() {

        const question = QuestionModel.first(

            this.exam,

            this.period

        );

        if (!question) return;

        this.question = question;

        this.number = question.questionNumber;

        this.render();

        this.updateInfo();

    },

    lastQuestion() {

        const question = QuestionModel.last(

            this.exam,

            this.period

        );

        if (!question) return;

        this.question = question;

        this.number = question.questionNumber;

        this.render();

        this.updateInfo();

    },

    goToQuestion(number) {

        const question = QuestionModel.get(

            this.exam,

            this.period,

            number

        );

        if (!question) return;

        this.question = question;

        this.number = question.questionNumber;

        this.render();

        this.updateInfo();

    },

    reload() {

    this.loadQuestion();

},

    clear() {

        this.question = null;

        const viewer = document.getElementById("questionViewer");

        if (!viewer) return;

        viewer.innerHTML = "";

        this.updateInfo();

    },

    hasQuestion() {

        return this.question !== null;

    },

   getQuestion() {

    if (!this.question) return [];

    const words = [];

    document
        .querySelectorAll("#questionViewer .dictWord")
        .forEach((el, index) => {

            // TÜRKÇE METİN SESLİ OKUMADAN HARİÇ TUTULUR: Türkçe
            // çeviri/örnek metinleri her zaman .noAudio class'ı
            // veya data-lang="tr" özniteliğiyle işaretlenir — bu
            // öğeler burada filtrelenip AudioEngine'e hiç
            // gönderilmez.
            if (el.closest(".noAudio, [data-lang='tr']")) {

                return;

            }

            words.push({

                text: el.textContent.trim(),

                element: el

            });

        });

    return words;

},

    getQuestionNumber() {

        return this.number;

    },

    getExam() {

        return this.exam;

    },

    getPeriod() {

        return this.period;

    },

    getTotal() {

        return QuestionModel.getTotal(

            this.exam,

            this.period

        );

    },

    isFirst() {

        return this.number <= 1;

    },

    isLast() {

        return this.number >= this.getTotal();

    },

   destroy() {

    this.question = null;

    this.exam = "";

    this.period = "";

    this.number = 1;

    this.clearPanel();

},

    reset() {

    this.destroy();

    this.start();

},

    refresh() {

        this.loadQuestion();

    },

    setExam(exam) {

        this.exam = exam;

    },

    setPeriod(period) {

        this.period = period;

    },

    setNumber(number) {

        this.number = number;

    },

    getState() {

        return {

            exam: this.exam,

            period: this.period,

            number: this.number

        };

    },

    restore(state) {

        if (!state) return;

        this.exam = state.exam;

        this.period = state.period;

        this.number = state.number;

        this.loadQuestion();

    },

    version() {

    return QuestionModel.version ?? "CORE UI V01";

},

    ready() {

        return true;

    },

    alive() {

        return true;

    },

  fillRightPanel(content) {

    Panels.show(content);

},

   showTranslation() {

    if (!this.question) return;

    this.activePanel = "translation";

    const q = this.question;

    let optionsHtml = "";

    if (q.isCompound) {

        // Birleşik sorularda her alt sorunun kendi şık çevirileri
        optionsHtml = (q.subQuestions ?? []).map(sq => {

            const trs = q.subOptionTranslations?.[sq.number];

            if (!trs || !Object.keys(trs).length) return "";

            const rows = ["A", "B", "C", "D", "E"]
                .filter(l => trs[l])
                .map(l => `<div class="optionTranslationRow"><b>${l})</b> ${trs[l]}</div>`)
                .join("");

            return `<div class="subQuestionTranslationBlock">
                <h4 class="compoundSolutionHeading">Soru ${sq.number} — Şıkların Türkçesi</h4>
                ${rows}
            </div>`;

        }).join("");

    } else if (q.optionTranslations && Object.keys(q.optionTranslations).length) {

        const rows = ["A", "B", "C", "D", "E"]
            .filter(l => q.optionTranslations[l])
            .map(l => `<div class="optionTranslationRow"><b>${l})</b> ${q.optionTranslations[l]}</div>`)
            .join("");

        optionsHtml = `<h4 class="panelHeading" style="margin-top:20px;">Şıkların Türkçesi</h4>${rows}`;

    }

    Panels.show((q.translation ?? "") + optionsHtml);

},

   showGrammar() {

    if (!this.question) return;

    this.activePanel = "grammar";

    const q = this.question;

    // Sol tarafta (soru kartında) zaten renkli cümle iskeleti
    // gösteriliyor (bkz. renderLeftGrammar). Sağ panelde
    // numaralandırılmış analiz listesini gösteriyoruz.
    const temp = document.createElement("div");

    temp.innerHTML = q.grammar ?? "";

    const analysisEl = temp.querySelector(".grammarAnalysis");

    let analysisHtml = analysisEl
        ? analysisEl.outerHTML
        : `<p>Bu soru için gramer analizi girilmemiş.</p>`;

    // Şıkların (A-E) kendi analiz kartları varsa, aynı listeye
    // "A) ...", "B) ..." başlıklarıyla ekle.
    const extractCards = (html, label) => {

        if (!html) return "";

        const t = document.createElement("div");

        t.innerHTML = html;

        const el = t.querySelector(".grammarAnalysis");

        if (!el || !el.innerHTML.trim()) return "";

        return `<div class="compoundGrammarLabel">${label}</div>${el.innerHTML}`;

    };

    if (q.isCompound) {

        (q.subQuestions ?? []).forEach(sq => {

            ["A", "B", "C", "D", "E"].forEach(letter => {

                analysisHtml += extractCards(
                    q.subOptionGrammar?.[sq.number]?.[letter],
                    `Soru ${sq.number} — Şık ${letter}`
                );

            });

        });

    } else if (q.optionGrammar) {

        ["A", "B", "C", "D", "E"].forEach(letter => {

            analysisHtml += extractCards(q.optionGrammar[letter], `Şık ${letter}`);

        });

    }

    Panels.show(`
        <h3 class="panelHeading">🧩 GRAMER İSKELETİ — ANLAMLAR</h3>
        ${analysisHtml}
    `);

},

    showVocabulary() {

    if (!this.question) return;

    this.activePanel = "vocabulary";

    const words = [...(this.question.words ?? [])]
        .sort((a, b) => (a.word ?? "").localeCompare(b.word ?? ""));

    const groups = this.question.phraseGroups ?? [];

    const esc = (s) => (s ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    const typeLabel = (t) => (t ?? "").toUpperCase().slice(0, 12);

    let html = `
        <div class="vocabList">

            <div class="vocabSearchRow">
                <input type="text" id="vocabSearchInput" class="vocabSearchInput"
                    placeholder="🔍 Kelime ara...">
            </div>

            <table class="vocabTable">
                <thead>
                    <tr>
                        <th>#</th>
                        <th>KELİME</th>
                        <th>TÜRKÇE ANLAMI</th>
                        <th>TÜR</th>
                        <th>SES</th>
                    </tr>
                </thead>
                <tbody id="vocabTableBody">
    `;

    words.forEach((w, i) => {

        html += `<tr class="vocabRow" data-search="${esc((w.word ?? "").toLowerCase())} ${esc((w.meaning ?? "").toLowerCase())}">
            <td>${i + 1}</td>
            <td class="vocabWord">${esc(w.word)}</td>
            <td class="vocabMeaning">${esc(w.meaning)}</td>
            <td class="vocabType">${esc(typeLabel(w.type))}</td>
            <td><button class="vocabSpeakBtn" data-word="${esc(w.word)}" title="Seslendir">🔊</button></td>
        </tr>`;

    });

    groups.forEach((g, i) => {

        html += `<tr class="vocabRow groupRow" data-search="${esc((g.text ?? "").toLowerCase())} ${esc((g.meaning ?? "").toLowerCase())}">
            <td>${words.length + i + 1}</td>
            <td class="vocabWord groupWord">${esc(g.text)}</td>
            <td class="vocabMeaning">${esc(g.meaning)}</td>
            <td class="vocabType">GRUP</td>
            <td><button class="vocabSpeakBtn" data-word="${esc(g.text)}" title="Seslendir">🔊</button></td>
        </tr>`;

    });

    html += `</tbody></table>`;

    if (!words.length && !groups.length) {

        html += `<p>Bu soru için kelime verisi girilmemiş.</p>`;

    }

    html += `</div>`;

    Panels.show(html);

    // Arama kutusu: kelime veya anlam içinde canlı filtreleme.
    const searchInput = document.getElementById("vocabSearchInput");

    if (searchInput) {

        searchInput.addEventListener("input", () => {

            const q = searchInput.value.trim().toLowerCase();

            document.querySelectorAll(".vocabRow").forEach(row => {

                const match = !q || (row.dataset.search ?? "").includes(q);
                row.style.display = match ? "" : "none";

            });

        });

    }

    // Her satırdaki 🔊 butonuna basınca kelimeyi/grubu seslendir.
    document.querySelectorAll(".vocabSpeakBtn").forEach(btn => {

        btn.addEventListener("click", () => {

            if (window.Tooltip) {

                Tooltip.currentWord = btn.dataset.word;
                Tooltip.speakCurrentWord();

            }

        });

    });

},
showSolution() {

    if (!this.question) return;

    this.activePanel = "solution";

    if (this.question.isCompound) {

        const combined = (this.question.solutions ?? []).map(s => `
            <div class="compoundSolutionBlock">
                <h4 class="compoundSolutionHeading">📌 Soru ${s.number} Çözümü</h4>
                ${s.html}
            </div>
        `).join("");

        Panels.show(`
            <h3 class="panelHeading">💡 ÇÖZÜM VE AÇIKLAMA</h3>
            ${combined}
        `);

    } else {

        Panels.show(`
            <h3 class="panelHeading">💡 ÇÖZÜM VE AÇIKLAMA</h3>
            ${this.question.solution ?? ""}
        `);

    }

    this.renderTrapChips();

},

    /**
     * Çözüm HTML'i içindeki #trapCardSlot (tekil sorular) veya
     * #trapCardSlot-17, #trapCardSlot-18... (birleşik/compound
     * sorular, her alt soru için ayrı) placeholder'larına,
     * traps verisinden renkli/ikonlu kategori rozetleri üretip
     * basar.
     */
    renderTrapChips() {

        const cats = window.TRAP_CATEGORIES ?? {};

        const esc = (s) => (s ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");

        const buildHtml = (traps) => {

            if (!traps.length) {
                return `<p style="color:#888;font-size:13px;">Bu soru için kategorize tuzak verisi girilmemiş.</p>`;
            }

            return traps.map(t => {

                const cat = cats[t.category] ?? { label: t.category || "Diğer", icon: "⚠️", color: "#bdbdbd" };

                return `<div class="trapChipRow">
                    <span class="trapChip" style="--trap-color:${cat.color};">${cat.icon} ${esc(cat.label)}</span>
                    <span class="trapText">${esc(t.text)}</span>
                </div>`;

            }).join("");

        };

        if (this.question?.isCompound) {

            // Her alt soru kendi trapCardSlot-N'ine sahiptir;
            // traps dizisindeki her tuzak subNumber alanıyla
            // hangi alt soruya ait olduğunu belirtir.
            document.querySelectorAll('[id^="trapCardSlot-"]').forEach(slot => {

                const subNum = parseInt(slot.id.replace("trapCardSlot-", ""), 10);

                const traps = (this.question.traps ?? [])
                    .filter(t => t.subNumber === subNum);

                slot.innerHTML = buildHtml(traps);

            });

        } else {

            const slot = document.getElementById("trapCardSlot");

            if (!slot) return;

            slot.innerHTML = buildHtml(this.question?.traps ?? []);

        }

    },

    /**
     * KALIPLAR paneli: geçerli soruya özel değil, YÜKLÜ TÜM
     * sorulardan (bütün sınav/dönemler) toplanan kalıp/yapı
     * kütüphanesini gösterir. Aynı yapı birden fazla soruda
     * geçiyorsa tekilleştirilir.
     */
    showPatterns() {

        this.activePanel = "patterns";

        const esc = (s) => (s ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;");

        const all = [];

        Object.keys(QUESTIONS ?? {}).forEach(exam => {

            Object.keys(QUESTIONS[exam] ?? {}).forEach(period => {

                Object.values(QUESTIONS[exam][period] ?? {}).forEach(q => {

                    (q.patterns ?? []).forEach(p => {

                        all.push({
                            ...p,
                            source: `${exam} ${period} #${q.questionNumber}`,
                            exam, period, questionNumber: q.questionNumber
                        });

                    });

                });

            });

        });

        const seen = new Map();

        all.forEach(p => {

            const key = (p.structure ?? "").toLowerCase().trim();

            if (key && !seen.has(key)) seen.set(key, p);

        });

        const list = [...seen.values()]
            .sort((a, b) => (a.structure ?? "").localeCompare(b.structure ?? ""));

        if (!list.length) {

            Panels.show(`<p>Henüz hiçbir soruda kalıp/yapı verisi (patterns) girilmemiş. Sorular eklendikçe burada otomatik birikecek.</p>`);

            return;

        }

        const html = `<div class="patternList">` +
            list.map(p => `
                <div class="patternCard">
                    <div class="patternStructure">${esc(p.structure)}</div>
                    <div class="patternMeaning">${esc(p.meaning)}</div>
                    ${p.example ? `<div class="patternExample">${esc(p.example)}</div>` : ""}
                    ${p.exampleTranslation ? `<div class="patternExampleTranslation noAudio" data-lang="tr">${esc(p.exampleTranslation)}</div>` : ""}
                    <div class="patternSource">Kaynak: ${esc(p.source)}</div>
                </div>
            `).join("") +
            `</div>`;

        Panels.show(html);

    },

    showNotes() {

    if (!this.question) return;

    this.activePanel = "notes";

    const existing = window.Loader
        ? Loader.getNote(this.exam, this.period, this.number)
        : "";

    const safe = (existing ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;");

    Panels.show(`
        <div class="notesPanel">
            <p>Bu soruya özel notunuzu buraya yazabilirsiniz. Otomatik kaydedilir.</p>
            <textarea id="noteTextarea" placeholder="Notunuzu yazın...">${safe}</textarea>
            <div id="noteStatus" style="font-size:12px;color:#8fbf8f;margin-top:6px;"></div>
        </div>
    `);

    const textarea = document.getElementById("noteTextarea");
    const status = document.getElementById("noteStatus");

    if (textarea) {

        let saveTimeout = null;

        textarea.addEventListener("input", () => {

            if (saveTimeout) clearTimeout(saveTimeout);

            saveTimeout = setTimeout(() => {

                if (window.Loader) {
                    Loader.saveNote(this.exam, this.period, this.number, textarea.value);
                }

                if (status) {
                    status.textContent = "Kaydedildi ✔";
                    setTimeout(() => { status.textContent = ""; }, 1500);
                }

            }, 500);

        });

    }

},

    clearPanel() {

    this.activePanel = null;

    Panels.clear();

},


    markActiveToolbarButton(id) {

        document.querySelectorAll("#toolbarButtons button").forEach(btn => {

            btn.classList.toggle("active", btn.id === id);

        });

    },

    bindRightPanelButtons() {

        const tr = document.getElementById("btnTranslate");

        if (tr) {

            tr.addEventListener("click", () => {

                this.markActiveToolbarButton("btnTranslate");

                this.showTranslation();

                this.render();

            });

        }

        const grammar = document.getElementById("btnGrammar");

        if (grammar) {

            grammar.addEventListener("click", () => {

                this.markActiveToolbarButton("btnGrammar");

                this.showGrammar();

                this.render();

            });

        }

        const vocabulary = document.getElementById("btnVocabulary");

        if (vocabulary) {

            vocabulary.addEventListener("click", () => {

                this.markActiveToolbarButton("btnVocabulary");

                this.showVocabulary();

                this.render();

            });

        }

        const solution = document.getElementById("btnSolution");

        if (solution) {

            solution.addEventListener("click", () => {

                this.markActiveToolbarButton("btnSolution");

                this.showSolution();

                this.render();

            });

        }

        const practiceBtn = document.getElementById("btnPractice");

        if (practiceBtn) {

            practiceBtn.addEventListener("click", () => {

                this.markActiveToolbarButton("btnPractice");

                this.activePanel = "practice";

                Practice.show();

                this.render();

            });

        }

       const audio = document.getElementById("btnAudio");

if (audio) {

    audio.addEventListener("click", () => {

        this.markActiveToolbarButton("btnAudio");

        this.activePanel = "audio";

        // ÖNEMLİ SIRA: Önce render() ile sol taraf (soru metni)
        // KESİN halini alsın, ANCAK ONDAN SONRA Panels.showAudio()
        // çağrılsın. Çünkü showAudio() -> AudioEngine.load() DOM'daki
        // .dictWord elementlerini o anki haliyle okuyup saklıyor.
        // Sıra ters olursa (eskiden olduğu gibi), önce eski/yanlış
        // moddaki (ör. Gramer İskeleti) elementler yükleniyor, sonra
        // render() DOM'u değiştirip o elementleri sayfadan siliyordu
        // — sonuç: kelime "okunuyor" ama ekranda hiç vurgulanmıyordu.
        this.render();

        Panels.showAudio();

    });

}

        const notes = document.getElementById("btnNotes");

        if (notes) {

            notes.addEventListener("click", () => {

                this.markActiveToolbarButton("btnNotes");

                this.showNotes();

                this.render();

            });

        }

        const patterns = document.getElementById("btnPatterns");

        if (patterns) {

            patterns.addEventListener("click", () => {

                this.markActiveToolbarButton("btnPatterns");

                this.showPatterns();

                this.render();

            });

        }

    },

    initializePanels() {

        this.clearPanel();

        this.bindRightPanelButtons();

    },

    populateSelectors() {

        const examSelect = document.getElementById("examSelect");

        const periodSelect = document.getElementById("periodSelect");

        if (examSelect) {

            examSelect.value = this.exam;

        }

        if (periodSelect) {

            periodSelect.value = this.period;

        }

    },

    jumpTo(exam, period, number, openSolution) {

        this.exam = exam;

        this.loadPeriodList();

        this.period = period;

        this.populateSelectors();

        // Hedef numara doğrudan bulunamazsa (ör. birleşik/compound
        // bir sorunun alt numarasıysa, 17-21 aralığında 18 gibi),
        // o numarayı subQuestions içinde barındıran ANA soruya
        // (parent) yönlendir.
        const direct = QUESTIONS?.[exam]?.[period]?.[number];

        if (direct) {

            this.number = number;

        } else {

            const parentEntry = Object.values(QUESTIONS?.[exam]?.[period] ?? {})
                .find(q => q.isCompound &&
                    (q.subQuestions ?? []).some(sq => sq.number === Number(number)));

            this.number = parentEntry ? parentEntry.questionNumber : number;

        }

        this.loadQuestion();

        if (openSolution) {

            this.showSolution();

        }

    },

    /* ================= YANLIŞ SORU İNCELEME OTURUMU =================
       Sınav sonucundaki yanlış listesinden bir soruya tıklandığında
       başlar. Kullanıcı "Sonraki Yanlış / Önceki Yanlış" ile
       listedeki TÜM yanlışları tek tek gezebilir. */

    wrongReviewList: null,
    wrongReviewIndex: 0,

    startWrongReview(list, index) {

        this.wrongReviewList = list;
        this.wrongReviewIndex = index ?? 0;

        this.goToWrongReviewItem();

    },

    goToWrongReviewItem() {

        const item = this.wrongReviewList?.[this.wrongReviewIndex];

        if (!item) return;

        this.jumpTo(item.exam, item.period, item.questionNumber, true);

        this.renderWrongReviewBar();

    },

    nextWrongReview() {

        if (!this.wrongReviewList) return;

        if (this.wrongReviewIndex < this.wrongReviewList.length - 1) {

            this.wrongReviewIndex++;
            this.goToWrongReviewItem();

        }

    },

    prevWrongReview() {

        if (!this.wrongReviewList) return;

        if (this.wrongReviewIndex > 0) {

            this.wrongReviewIndex--;
            this.goToWrongReviewItem();

        }

    },

    exitWrongReview() {

        this.wrongReviewList = null;
        this.wrongReviewIndex = 0;

        const bar = document.getElementById("wrongReviewBar");

        if (bar) bar.style.display = "none";

    },

    renderWrongReviewBar() {

        const bar = document.getElementById("wrongReviewBar");

        if (!bar || !this.wrongReviewList) return;

        const total = this.wrongReviewList.length;
        const idx = this.wrongReviewIndex;

        bar.style.display = "flex";

        bar.innerHTML = `
            <button id="btnPrevWrongReview" ${idx === 0 ? "disabled" : ""}>← Önceki Yanlış</button>
            <span class="wrongReviewLabel">📌 Yanlış Soru İnceleme: ${idx + 1} / ${total}</span>
            <button id="btnNextWrongReview" ${idx === total - 1 ? "disabled" : ""}>Sonraki Yanlış →</button>
            <button id="btnExitWrongReview" title="İncelemeden çık">✕</button>
        `;

        document.getElementById("btnPrevWrongReview")
            ?.addEventListener("click", () => this.prevWrongReview());

        document.getElementById("btnNextWrongReview")
            ?.addEventListener("click", () => this.nextWrongReview());

        document.getElementById("btnExitWrongReview")
            ?.addEventListener("click", () => this.exitWrongReview());

    },

    /**
     * İçinde en az bir soru bulunan ilk [exam, period] çiftini bulur.
     * Böylece uygulama açılışta boş bir dönem yerine gerçekten
     * sorusu olan bir sınav/döneme düşer.
     */
    findFirstAvailableExamPeriod() {

        const exams = QuestionModel.getExamList();

        for (const exam of exams) {

            const periods = QuestionModel.getPeriodList(exam);

            for (const period of periods) {

                if (QuestionModel.getTotal(exam, period) > 0) {
                    return { exam, period };
                }

            }

        }

        return { exam: exams[0] ?? "", period: "" };

    },

    start() {

        this.loadExamList();

        // Önce URL/seçim durumuna bak, o boşsa veride dolu olan
        // ilk sınav/dönemi otomatik seç (hardcoded "YDS/2025-1"
        // yerine — yeni veri eklendikçe kod bozulmasın diye).
        let exam = Search.getExam();
        let period = Search.getPeriod();

        if (!exam || QuestionModel.getTotal(exam, period) === 0) {

            const fallback = this.findFirstAvailableExamPeriod();
            exam = fallback.exam;
            period = fallback.period;

        }

        this.exam = exam;

        this.loadPeriodList();

        this.period = period;

        if (!this.exam) {

            this.exam = QuestionModel.getExamList()[0] ?? "";

        }

        if (!this.period) {

            this.period = QuestionModel.getPeriodList(this.exam)[0] ?? "";

        }

        this.populateSelectors();

        this.bindEvents();

        this.initializePanels();

        this.number = 1;

        this.loadQuestion();

    },

          stop() {

        this.destroy();

    }

};

window.Viewer = Viewer;

// NOT: Uygulamanın tek başlangıç noktası js/app.js dosyasıdır.
// (Admin.init() + Loader.loadStoredQuestions() + Viewer.start()
// oradan tek seferde çağrılır.) Burada ikinci bir DOMContentLoaded
// dinleyicisi tanımlanmıyor — önceki sürümde bu ikinci dinleyici
// Viewer.start()'ın (ve dolayısıyla tüm event binding'lerin)
// sayfa her açıldığında iki kez çalışmasına sebep oluyordu.