"use strict";

const Panels = {

    show(content) {

        const panel = document.getElementById("panelContent");

        if (!panel) return;

        panel.innerHTML = content;

    },

    clear() {

        this.show("");

    },

    // NOT: Çeviri / gramer / kelime listesi / çözüm içerikleri
    // Viewer.showTranslation() vb. tarafından doğrudan Panels.show(html)
    // ile basılıyor. Önceki sürümde burada aynı isimde metodlar kendi
    // kendini çağırıp sonsuz döngüye giriyordu (Maximum call stack size
    // exceeded) — bu yüzden kaldırıldı.

    showAudio() {

        this.show(`

<div class="audioPanel">

    <div class="audioToolbar">

        <button class="audioBtn" id="btnBack" title="Önceki kelime">⏮</button>

        <button class="audioBtn" id="btnPlay" title="Oynat / Duraklat">▶</button>

        <button class="audioBtn" id="btnStop" title="Durdur">⏹</button>

        <button class="audioBtn" id="btnNext" title="Sonraki kelime">⏭</button>

    </div>

    <div class="audioProgress">

        <div class="audioBar" id="audioBar"></div>

    </div>

    <div class="audioInfo">

        <span id="audioCurrent">00:00</span>

        <span id="audioTotal">00:00</span>

    </div>

    <div class="audioSpeed">

        <button class="audioBtn" data-rate="0.50">0.50x</button>

<button class="audioBtn" data-rate="0.75">0.75x</button>

<button class="audioBtn" data-rate="1.00">1.00x</button>

<button class="audioBtn" data-rate="1.25">1.25x</button>

<button class="audioBtn" data-rate="1.50">1.50x</button>

<button class="audioBtn" data-rate="2.00">2.00x</button>

    </div>

</div>

`);

        const btnBack = document.getElementById("btnBack");
        const btnPlay = document.getElementById("btnPlay");
        const btnStop = document.getElementById("btnStop");
        const btnNext = document.getElementById("btnNext");
        const audioBar = document.getElementById("audioBar");
        const rateButtons = document.querySelectorAll(".audioBtn[data-rate]");

        // AudioEngine'in dahili süre/ilerleme güncelleme
        // fonksiyonlarının (updateCurrent/updateDuration) çalışması
        // için gerçek DOM elementlerini bağla.
        AudioEngine.ui.current = document.getElementById("audioCurrent");
        AudioEngine.ui.duration = document.getElementById("audioTotal");

        const markActiveRate = () => {

            rateButtons.forEach(btn => {

                btn.classList.toggle(
                    "active",
                    parseFloat(btn.dataset.rate) === AudioEngine.rate
                );

            });

        };

        const updatePlayIcon = () => {

            if (!btnPlay) return;

            btnPlay.textContent = AudioEngine.isPlaying() ? "⏸" : "▶";
            btnPlay.title = AudioEngine.isPlaying() ? "Duraklat" : "Oynat";

        };

        // Panel her açıldığında güncel soruyu yükle ki
        // toplam süre baştan görünsün (Play'e basmadan önce bile).
        AudioEngine.load(Viewer.getQuestion());
        markActiveRate();
        updatePlayIcon();

        if (btnPlay) {

            btnPlay.addEventListener("click", () => {

                if (AudioEngine.isPlaying()) {

                    AudioEngine.pause();

                } else if (AudioEngine.isPaused()) {

                    AudioEngine.resume();

                } else {

                    // Yeni soru gösterilmiş olabilir, güncel kelime
                    // listesiyle tazele.
                    AudioEngine.load(Viewer.getQuestion());
                    AudioEngine.play();

                }

                updatePlayIcon();

            });

        }

        if (btnStop) {

            btnStop.addEventListener("click", () => {

                AudioEngine.stop();
                updatePlayIcon();

            });

        }

        if (btnBack) {

            btnBack.addEventListener("click", () => {

                AudioEngine.previous();

            });

        }

        if (btnNext) {

            btnNext.addEventListener("click", () => {

                AudioEngine.next();

            });

        }

        rateButtons.forEach(btn => {

            btn.addEventListener("click", () => {

                AudioEngine.setRate(parseFloat(btn.dataset.rate));
                markActiveRate();

            });

        });

        // İlerleme çubuğu ve oynat/duraklat ikonu, AudioEngine'in
        // kendi olay sistemi (on/emit) üzerinden canlı güncellenir.
        AudioEngine.clearEvents();

        AudioEngine.on("progress", (value) => {

            if (audioBar) audioBar.style.width = value + "%";

        });

        AudioEngine.on("state", () => {

            updatePlayIcon();

        });

        AudioEngine.on("finish", () => {

            updatePlayIcon();

        });

        AudioEngine.on("rate", () => {

            markActiveRate();

        });

    }

};

window.Panels = Panels;

Object.freeze(Panels);