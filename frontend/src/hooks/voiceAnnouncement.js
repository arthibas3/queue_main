/**
 * voiceAnnouncement.js
 * Uses the browser's SpeechSynthesis API to announce queue numbers.
 * Works in Chrome, Firefox, Safari, Edge.
 */

/**
 * Announce a queue being called to a counter.
 * @param {number} queueNumber
 * @param {number} counterNumber
 */
export function announceQueue(queueNumber, counterNumber = 1) {
  if (!window.speechSynthesis) {
    console.warn("SpeechSynthesis not supported in this browser.");
    return;
  }

  // Cancel any ongoing speech
  window.speechSynthesis.cancel();

  const text = `Queue Number ${queueNumber}, please proceed to Counter ${counterNumber}. Thank you.`;

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 0.85;      // Slightly slower for clarity
  utterance.pitch = 1.0;
  utterance.volume = 1.0;
  utterance.lang = "en-IN";   // Indian English accent

  // Try to pick a clear voice if available
  const voices = window.speechSynthesis.getVoices();
  const preferred = voices.find(
    (v) =>
      v.lang.includes("en") &&
      (v.name.includes("Google") || v.name.includes("Female") || v.name.includes("Samantha"))
  );
  if (preferred) utterance.voice = preferred;

  window.speechSynthesis.speak(utterance);
}

/**
 * Announce a custom message.
 * @param {string} message
 */
export function announceMessage(message) {
  if (!window.speechSynthesis) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(message);
  utterance.rate = 0.85;
  utterance.lang = "en-IN";
  window.speechSynthesis.speak(utterance);
}
