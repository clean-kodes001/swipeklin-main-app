// AudioEngine.js
let webViewRef = null;

export const registerAudioBridge = (ref) => {
  webViewRef = ref;
};

export const playSound = (base64) => {
  if (webViewRef && base64) {
    const jsCode = `
      (function() {
        var audio = new Audio("data:audio/mp3;base64,${base64}");
        audio.play().catch(e => console.log(e));
      })();
      true;
    `;
    webViewRef.injectJavaScript(jsCode);
  }
};

export const stopAllSounds = () => {
  if (webViewRef) {
    const jsCode = `
      (function() {
        var audios = document.getElementsByTagName('audio');
        for (var i = 0; i < audios.length; i++) {
          audios[i].pause();
          audios[i].currentTime = 0;
        }
      })();
      true;
    `;
    webViewRef.injectJavaScript(jsCode);
  }
};