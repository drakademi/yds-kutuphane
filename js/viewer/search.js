"use strict";

const Search = {

    getExam() {

    const element = document.getElementById("examSelect");

    return element ? element.value : "";

},
    getPeriod(){

        const element = document.getElementById("periodSelect");

return element ? element.value : "";
    }

};