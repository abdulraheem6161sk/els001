

// ELS FRONTEND JAVASCRIPT

console.log("ELS Application Loaded Successfully!");

// Check whether the browser supports file selection.
function checkBrowserSupport() {

    if (window.File && window.FileReader) {
        console.log("File API supported.");
    } else {
        console.log("File API not supported.");
    }

}

checkBrowserSupport();
