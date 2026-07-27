"use strict";

const Tooltip = {};

/* ==========================================
   CORE UI V01
   TOOLTIP ENGINE
========================================== */

Tooltip.el = null;

Tooltip.visible = false;

Tooltip.init = function () {

    this.el = document.querySelector(".tooltip");

    if (!this.el) {

        console.warn("Tooltip : element not found");

        return;

    }

};

Tooltip.show = function () {

    if (!this.el) return;

    this.visible = true;

    this.el.style.display = "block";

    requestAnimationFrame(() => {

        this.el.classList.add("show");

    });

};

Tooltip.hide = function () {

    if (!this.el) return;

    this.visible = false;

    this.el.classList.remove("show");

    setTimeout(() => {

        if (!this.visible) {

            this.el.style.display = "none";

        }

    },150);

};

/* ==========================================
   POSITION
========================================== */

Tooltip.move = function (x, y) {

    if (!this.el) return;

    const margin = 18;

    const width = this.el.offsetWidth;

    const height = this.el.offsetHeight;

    let left = x + margin;

    let top = y + margin;

    if (left + width > window.innerWidth - 10) {

        left = x - width - margin;

    }

    if (top + height > window.innerHeight - 10) {

        top = y - height - margin;

    }

    if (left < 10) left = 10;

    if (top < 10) top = 10;

    this.el.style.left = left + "px";

    this.el.style.top = top + "px";

};

/* ==========================================
   CONTENT
========================================== */

Tooltip.setData = function (data) {

    if (!this.el) return;

    this.currentWord = data.word || "";

    this.el.querySelector(".tooltip-word-text").textContent =
        data.word || "";

    this.el.querySelector(".tooltip-type").textContent =
        data.type || "";

    this.el.querySelector(".tooltip-meaning").textContent =
        data.meaning || "";

    this.el.querySelector(".tooltip-phonetic").textContent =
        data.phonetic || "";

    this.el.querySelector(".tooltip-synonym").textContent =
        data.synonym || "";

    this.el.querySelector(".tooltip-antonym").textContent =
        data.antonym || "";

    this.el.querySelector(".tooltip-example").textContent =
        data.example || "";

    this.el.querySelector(".tooltip-example-tr").textContent =
        data.exampleTranslation || "";

    // Veri yoksa ilgili satırı tamamen gizle — boş "Eş anlamlı:"
    // gibi anlamsız satırlar kalmasın.
    this._toggleRow(".tooltip-synonym-row", !!data.synonym);
    this._toggleRow(".tooltip-antonym-row", !!data.antonym);
    this._toggleRow(".tooltip-example-block", !!data.example);

};

Tooltip._toggleRow = function (selector, visible) {

    const el = this.el.querySelector(selector);

    if (!el) return;

    el.style.display = visible ? "" : "none";

};

/* ==========================================
   EVENTS
========================================== */

Tooltip.bind = function () {

    document.addEventListener("mousemove",(e)=>{

        if(!this.visible) return;

        this.move(e.clientX,e.clientY);

    });

    document.addEventListener("scroll",()=>{

        if(this.visible){

            this.hide();

        }

    },true);

    window.addEventListener("resize",()=>{

        if(this.visible){

            this.hide();

        }

    });

    const speakBtn = this.el ? this.el.querySelector("#tooltipSpeak") : null;

    if (speakBtn) {

        // tooltip pointer-events:none olduğu için (ki fare tooltip'in
        // üzerine gelince kelime mouseleave tetiklenip tooltip kapanmasın),
        // butonun kendisi ayrıca tıklanabilir hale getiriliyor.
        speakBtn.style.pointerEvents = "auto";

        speakBtn.addEventListener("click", (e) => {

            e.stopPropagation();

            this.speakCurrentWord();

        });

    }

};

Tooltip.speakCurrentWord = function () {

    if (!this.currentWord) return;

    try {

        speechSynthesis.cancel();

        const u = new SpeechSynthesisUtterance(this.currentWord);

        if (window.AudioEngine && AudioEngine.voice) {
            u.voice = AudioEngine.voice;
            u.lang = AudioEngine.voice.lang;
        } else {
            u.lang = "en-US";
        }

        speechSynthesis.speak(u);

    } catch (e) {

        console.warn("Tooltip.speakCurrentWord hata:", e);

    }

};

/* ==========================================
   START
========================================== */

document.addEventListener("DOMContentLoaded", () => {

    Tooltip.init();

    Tooltip.bind();

});


/* ==========================================
   EXPORT
========================================== */

window.Tooltip = Tooltip;

