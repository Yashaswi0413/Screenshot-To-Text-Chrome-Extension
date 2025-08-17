document.getElementById("captureBtn").addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
  // Inject content.js to start selection mode
  chrome.scripting.executeScript({
    target: { tabId: tab.id },
    files: ["content.js"]
  });
});

// Listen for OCR results
chrome.runtime.onMessage.addListener((message) => {
  if (message.action === "ocr_result") {
    const outputEle = document.getElementById("output");
    outputEle.textContent = message.text || "No text found";
    console.log("OCR Result:", message.text);
    navigator.clipboard.writeText(message.text || "");
  } else if (message.error) {
    console.error("Error:", message.error);
    document.getElementById("output").textContent = "Error: " + message.error;
  }
});