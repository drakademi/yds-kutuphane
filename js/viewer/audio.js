"use strict";

(function (window) {

const AudioEngine = {

VERSION: "3.0.0",

STATE: Object.freeze({
    IDLE: 0,
    PLAYING: 1,
    PAUSED: 2,
    STOPPED: 3,
    FINISHED: 4
}),

state: 0,

words: [],
voice: null,
utterance: null,

startWord: 0,
currentWord: 0,

startChar: 0,
currentChar: 0,

totalChars: 0,

rate: 1.00,
pitch: 1.00,
volume: 1.00,

startedAt: 0,
pausedAt: 0,
elapsed: 0,

raf: 0,

progress: 0,

boundarySupported: false,

ui: {

    play: null,
    pause: null,
    resume: null,
    stop: null,

    speed: null,

    progress: null,

    current: null,
    duration: null

},

events: {},

on(name, fn){

    if(!this.events[name])
        this.events[name]=[];

    this.events[name].push(fn);

},

emit(name,data){

    if(!this.events[name])
        return;

    this.events[name].forEach(fn=>{

        try{
            fn(data);
        }
        catch(e){}

    });

},

isPlaying(){

    return this.state===this.STATE.PLAYING;

},

isPaused(){

    return this.state===this.STATE.PAUSED;

},

isStopped(){

    return this.state===this.STATE.STOPPED;

},

isIdle(){

    return this.state===this.STATE.IDLE;

},

isFinished(){

    return this.state===this.STATE.FINISHED;

},

setState(state){

    this.state=state;

    this.emit("state",state);

},

init(options={}){

    this.ui.play=document.querySelector(options.play||"#audioPlay");
    this.ui.pause=document.querySelector(options.pause||"#audioPause");
    this.ui.resume=document.querySelector(options.resume||"#audioResume");
    this.ui.stop=document.querySelector(options.stop||"#audioStop");

    this.ui.speed=document.querySelector(options.speed||"#audioRate");

    this.ui.progress=document.querySelector(options.progress||"#audioProgress");

    this.ui.current=document.querySelector(options.current||"#audioCurrent");
    this.ui.duration=document.querySelector(options.duration||"#audioDuration");

    if(this.ui.play)
        this.ui.play.onclick=()=>this.play();

    if(this.ui.pause)
        this.ui.pause.onclick=()=>this.pause();

    if(this.ui.resume)
        this.ui.resume.onclick=()=>this.resume();

    if(this.ui.stop)
        this.ui.stop.onclick=()=>this.stop();

    if(this.ui.speed){

        this.ui.speed.value=this.rate;

        this.ui.speed.oninput=(e)=>{

            this.setRate(parseFloat(e.target.value));

        };

    }

    this.detectBoundarySupport();

    this.loadVoices();

    speechSynthesis.onvoiceschanged=()=>{

        this.loadVoices();

    };

}

};
AudioEngine.loadVoices=function(){

    const voices=speechSynthesis.getVoices();

    if(!voices.length)
        return;

    const english=voices.find(v=>
        /^en/i.test(v.lang)
    );

    this.voice=english||voices[0];

    this.emit("voices",voices);

};

AudioEngine.detectBoundarySupport=function(){

    try{

        const u=new SpeechSynthesisUtterance("test");

        this.boundarySupported=
            ("onboundary" in u);

    }
    catch(e){

        this.boundarySupported=false;

    }

};

AudioEngine.load=function(words){

    this.stop();

    this.words=Array.isArray(words)?words:[];

    this.startWord=0;
    this.currentWord=0;

    this.startChar=0;
    this.currentChar=0;

    this.progress=0;

    this.totalChars=0;

    this.words.forEach(w=>{

        this.totalChars+=(w.text||"").length+1;

    });

    this.updateDuration();

    this.updateCurrent();

    this.clearHighlight();

    this.setProgress(0);

    this.setState(this.STATE.IDLE);

};

AudioEngine.setRate=function(rate){

    rate=Math.max(.5,Math.min(2.0,rate));

    if(rate===this.rate)
        return;

    this.rate=rate;

    this.updateDuration();

    this.emit("rate",rate);

    if(this.isPlaying()){

        this.restartFromCurrent();

    }

};

AudioEngine.play=function(){

    if(!this.words.length)
        return;

    if(this.isPlaying())
        return;

    this.stopSpeech();

    this.elapsed=0;

    this.startWord=0;
    this.currentWord=0;

    this.startChar=0;
    this.currentChar=0;

    this.startSpeak();

};

AudioEngine.pause=function(){

    if(!this.isPlaying())
        return;

    speechSynthesis.pause();

    this.pausedAt=performance.now();

    this.setState(this.STATE.PAUSED);

    cancelAnimationFrame(this.raf);

    this.emit("pause");

};

AudioEngine.resume=function(){

    if(!this.isPaused())
        return;

    speechSynthesis.resume();

    this.startedAt+=performance.now()-this.pausedAt;

    this.setState(this.STATE.PLAYING);

    this.progressLoop();

    this.emit("resume");

};

AudioEngine.stop=function(){

    this.stopSpeech();

    cancelAnimationFrame(this.raf);

    this.elapsed=0;

    this.startWord=0;
    this.currentWord=0;

    this.startChar=0;
    this.currentChar=0;

    this.progress=0;

    this.clearHighlight();

    this.setProgress(0);

    this.updateCurrent();

    this.setState(this.STATE.STOPPED);

    this.emit("stop");

};

AudioEngine.stopSpeech=function(){

    try{

        speechSynthesis.cancel();

    }
    catch(e){}

    this.utterance=null;

};

AudioEngine.restartFromCurrent=function(){

    if(!this.words.length)
        return;

    const wasPaused=this.isPaused();

    this.stopSpeech();

    this.startWord=this.currentWord;
    this.startChar=this.currentChar;

    // ÖNEMLİ DÜZELTME: Chrome'da speechSynthesis.cancel() hemen
    // ardından aynı "tick" içinde speak() çağrılırsa okuma çoğu
    // zaman sessizce başlamıyor (bilinen tarayıcı davranışı).
    // Bu yüzden hız (rate) değiştirildiğinde okuma kesiliyordu.
    // Küçük bir gecikme ile yeniden başlatma güvenilir hale geldi.
    setTimeout(()=>{

        this.startSpeak();

        if(wasPaused){

            speechSynthesis.pause();

            this.setState(this.STATE.PAUSED);

        }

    },60);

};

AudioEngine.startSpeak=function(){

    if(this.startWord>=this.words.length){

        this.finish();

        return;

    }

    const text=this.words
        .slice(this.startWord)
        .map(w=>w.text||"")
        .join(" ");

    const u=new SpeechSynthesisUtterance(text);

    u.lang=(this.voice&&this.voice.lang)||"en-US";
    u.voice=this.voice;

    u.rate=this.rate;
    u.pitch=this.pitch;
    u.volume=this.volume;

    this.utterance=u;

    u.onstart=()=>{

        this.startedAt=performance.now();

        this.currentWord=this.startWord;

this.highlight(this.currentWord);

        this.setState(this.STATE.PLAYING);

        this.progressLoop();

        this.emit("play");

    };

    u.onboundary=(e)=>{

        this.handleBoundary(e);

    };

    u.onend=()=>{

        if(this.state===this.STATE.STOPPED)
            return;

        this.finish();

    };

    u.onerror=(e)=>{

        this.emit("error",e);

        this.stop();

    };

    speechSynthesis.speak(u);

};

AudioEngine.handleBoundary=function(e){

    if(!this.boundarySupported)
        return;

    this.currentChar=this.startChar+e.charIndex;

    let chars=0;
    let index=this.startWord;

    for(let i=this.startWord;i<this.words.length;i++){

        const len=(this.words[i].text||"").length+1;

        if(chars+len>e.charIndex){

            index=i;
            break;

        }

        chars+=len;

    }

   this.currentWord=index;

this.highlight(index);

this.emit("word",index);

    this.progress=this.totalChars
        ?(this.currentChar/this.totalChars)*100
        :0;

    this.setProgress(this.progress);

};

AudioEngine.finish=function(){

    cancelAnimationFrame(this.raf);

    this.clearHighlight();

    this.currentWord=this.words.length;

    this.currentChar=this.totalChars;

    this.setProgress(100);

    this.updateCurrent(this.getDuration());

    this.setState(this.STATE.FINISHED);

    this.emit("finish");

};

AudioEngine.progressLoop=function(){

    cancelAnimationFrame(this.raf);

    const tick=()=>{

        if(!this.isPlaying())
            return;

        const sec=(performance.now()-this.startedAt)/1000;

        this.updateCurrent(sec+this.elapsed);

        this.raf=requestAnimationFrame(tick);

    };

    tick();

};

AudioEngine.highlight=function(index){

    this.clearHighlight();

    // ÖNEMLİ DÜZELTME: Önceki sürümde burada DOM'da
    // [data-word-index="index"] aranıyordu; ama bu index
    // AudioEngine'in KENDİ words dizisindeki sıra numarasıydı,
    // DOM'daki data-word-index değeri ise (boşluk/noktalama
    // tokenları da sayıldığı için) farklı bir numaralandırmaydı.
    // Bu uyuşmazlık yüzden okunan kelime çoğu zaman hiç
    // vurgulanmıyordu. Artık her kelimenin yükleme sırasında
    // saklanan gerçek DOM elementi (word.element) doğrudan
    // kullanılıyor.
    const w=this.words[index];

    const el=(w&&(w.element||w.el))||
        document.querySelector('[data-word-index="'+index+'"]');

    if(!el)
        return;

    el.classList.add("audio-reading");

    el.scrollIntoView({
        block:"nearest",
        inline:"nearest",
        behavior:"smooth"
    });

};

AudioEngine.clearHighlight=function(){

    document
        .querySelectorAll(".audio-reading")
        .forEach(e=>e.classList.remove("audio-reading"));

};

AudioEngine.setProgress=function(value){

    value=Math.max(0,Math.min(100,value));

    this.progress=value;

    if(this.ui.progress){

        if("value" in this.ui.progress)
            this.ui.progress.value=value;

        this.ui.progress.style.setProperty(
            "--progress",
            value+"%"
        );

    }

    this.emit("progress",value);

};

AudioEngine.updateCurrent=function(sec=0){

    if(this.ui.current){

        this.ui.current.textContent=
            this.format(sec);

    }

};

AudioEngine.updateDuration=function(){

    if(this.ui.duration){

        this.ui.duration.textContent=
            this.format(this.getDuration());

    }

};

AudioEngine.getDuration=function(){

    if(!this.totalChars)
        return 0;

    const cps=14*this.rate;

    return this.totalChars/cps;

};

AudioEngine.format=function(sec){

    sec=Math.max(0,Math.floor(sec));

    const m=Math.floor(sec/60);
    const s=sec%60;

    return String(m).padStart(2,"0")+
           ":"+
           String(s).padStart(2,"0");

};







AudioEngine.seekWord=function(index){

    if(!this.words.length)
        return;

    index=Math.max(
        0,
        Math.min(index,this.words.length-1)
    );

    this.startWord=index;
    this.currentWord=index;

    this.startChar=0;
    this.currentChar=0;

    if(this.isPlaying()||this.isPaused()){

        this.restartFromCurrent();

    }else{

        this.highlight(index);

        this.setProgress(
            (index/Math.max(1,this.words.length-1))*100
        );

    }

    this.emit("seek",index);

};

AudioEngine.next=function(){

    if(this.currentWord>=this.words.length-1)
        return;

    this.seekWord(this.currentWord+1);

};

AudioEngine.previous=function(){

    if(this.currentWord<=0)
        return;

    this.seekWord(this.currentWord-1);

};

AudioEngine.toggle=function(){

    if(this.isPlaying()){

        this.pause();
        return;

    }

    if(this.isPaused()){

        this.resume();
        return;

    }

    this.play();

};

AudioEngine.getCurrentWord=function(){

    return this.currentWord;

};

AudioEngine.getProgress=function(){

    return this.progress;

};

AudioEngine.getRate=function(){

    return this.rate;

};

AudioEngine.getState=function(){

    return this.state;

};

AudioEngine.getVoice=function(){

    return this.voice;

};

AudioEngine.setVoice=function(id){

    const voices=speechSynthesis.getVoices();

    if(typeof id==="number"){

        this.voice=voices[id]||this.voice;

    }else{

        const v=voices.find(x=>
            x.name===id ||
            x.voiceURI===id
        );

        if(v)
            this.voice=v;

    }

    this.emit("voice",this.voice);

    if(this.isPlaying()){

        this.restartFromCurrent();

    }

};

AudioEngine.getVoices=function(){

    return speechSynthesis.getVoices();

};

AudioEngine.hasBoundary=function(){

    return this.boundarySupported;

};

AudioEngine.reset=function(){

    this.stop();

    this.words=[];

    this.voice=null;

    this.utterance=null;

    this.startWord=0;
    this.currentWord=0;

    this.startChar=0;
    this.currentChar=0;

    this.totalChars=0;

    this.progress=0;

    this.elapsed=0;

    this.events={};

    this.clearHighlight();

};

AudioEngine.destroy=function(){

    this.reset();

    this.ui={

        play:null,
        pause:null,
        resume:null,
        stop:null,

        speed:null,

        progress:null,

        current:null,
        duration:null

    };

};

AudioEngine.version=function(){

    return this.VERSION;

};

AudioEngine.setPitch=function(value){

    value=Math.max(0,Math.min(2,value));

    this.pitch=value;

    if(this.isPlaying())
        this.restartFromCurrent();

};

AudioEngine.setVolume=function(value){

    value=Math.max(0,Math.min(1,value));

    this.volume=value;

    if(this.isPlaying())
        this.restartFromCurrent();

};

AudioEngine.getCurrentText=function(){

    const w=this.words[this.currentWord];

    return w ? (w.text||"") : "";

};

AudioEngine.getCurrentElement=function(){

    const w=this.words[this.currentWord];

    if(!w)
        return null;

    return w.element ||
           w.el ||
           document.querySelector(
                `[data-word-index="${this.currentWord}"]`
           );

};

AudioEngine.forEachWord=function(callback){

    this.words.forEach((w,i)=>{

        callback(w,i);

    });

};

AudioEngine.clearEvents=function(){

    this.events={};

};

AudioEngine.off=function(name,fn){

    if(!this.events[name])
        return;

    this.events[name]=this.events[name]
        .filter(f=>f!==fn);

};

AudioEngine.ready=function(){

    return this.words.length>0;

};

AudioEngine.count=function(){

    return this.words.length;

};

AudioEngine.last=function(){

    return this.words.length
        ?this.words.length-1
        :0;

};

AudioEngine.first=function(){

    return 0;

};

AudioEngine.debug=function(){

    return{

        version:this.VERSION,

        state:this.state,

        playing:this.isPlaying(),

        paused:this.isPaused(),

        stopped:this.isStopped(),

        finished:this.isFinished(),

        currentWord:this.currentWord,

        currentChar:this.currentChar,

        totalWords:this.words.length,

        totalChars:this.totalChars,

        progress:this.progress,

        rate:this.rate,

        pitch:this.pitch,

        volume:this.volume,

        boundary:this.boundarySupported,

        voice:this.voice

    };

};

AudioEngine.dump=function(){

    console.table(this.debug());

};

AudioEngine.test=function(){

    console.log(
        "AudioEngine",
        this.VERSION,
        "READY"
    );

    return true;

};

AudioEngine.dispose=function(){

    cancelAnimationFrame(this.raf);

    this.stopSpeech();

    this.clearHighlight();

    this.events={};

    this.words=[];

    this.voice=null;

    this.utterance=null;

    this.currentWord=0;
    this.currentChar=0;

    this.startWord=0;
    this.startChar=0;

    this.totalChars=0;

    this.elapsed=0;

    this.progress=0;

    this.ui.play=null;
    this.ui.pause=null;
    this.ui.resume=null;
    this.ui.stop=null;

    this.ui.speed=null;
    this.ui.progress=null;
    this.ui.current=null;
    this.ui.duration=null;

    this.setState(this.STATE.IDLE);

};

AudioEngine.info=function(){

    return{

        engine:"AudioEngine",

        version:this.VERSION,

        api:[
            "init",
            "load",
            "play",
            "pause",
            "resume",
            "stop",
            "toggle",
            "seekWord",
            "next",
            "previous",
            "setRate",
            "setVoice",
            "setPitch",
            "setVolume",
            "debug",
            "dispose"
        ]

    };

};

window.AudioEngine=AudioEngine;


if(typeof window.APP==="object"){

    window.APP.audio=AudioEngine;

}

if(typeof window.ISCA==="object"){

    window.ISCA.Audio=AudioEngine;

}


if(window.ENGINE &&
   typeof window.ENGINE.register==="function"){

    window.ENGINE.register(
        "audio",
        AudioEngine
    );

}

console.log(
    "%cAudioEngine V3 READY",
    "color:#00c853;font-weight:bold;"
);

})(window);

