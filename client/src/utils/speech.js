export const languageOptions = [
  { label: 'English', value: 'en', code: 'en-IN' },
  { label: 'ಕನ್ನಡ', value: 'kn', code: 'kn-IN' },
];

export function createSpeechRecognition(languageCode) {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) return null;
  const recognition = new SpeechRecognition();
  recognition.lang = languageCode;
  recognition.continuous = false;
  recognition.interimResults = true;
  return recognition;
}

export function speak(text, languageCode = 'en-IN') {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = languageCode;
  const voices = window.speechSynthesis.getVoices();
  utterance.voice = voices.find(voice => voice.lang.toLowerCase().startsWith(languageCode.slice(0, 2))) || null;
  utterance.rate = 0.92;
  window.speechSynthesis.speak(utterance);
}
