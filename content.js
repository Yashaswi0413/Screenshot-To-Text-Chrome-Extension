console.log("CONTENT SCRIPT INJECTED AND RUNNING");

function injectScript(file) {
  const script = document.createElement("script");
  script.src = chrome.runtime.getURL(file);
  script.type = "text/javascript";
  document.documentElement.appendChild(script);
}

injectScript("libs/tesseract.min.js");

(async function () {
  const overlay = document.createElement("div");
  overlay.style.position = "fixed";
  overlay.style.top = 0;
  overlay.style.left = 0;
  overlay.style.width = "100%";
  overlay.style.height = "100%";
  overlay.style.backgroundColor = "rgba(0,0,0,0.2)";
  overlay.style.cursor = "crosshair";
  overlay.style.zIndex = 999999;
  document.body.appendChild(overlay);

  let startX = null, startY = null, rectBox = null;

  overlay.addEventListener("mousedown", (e) => {
    startX = e.clientX;
    startY = e.clientY;

    rectBox = document.createElement("div");
    rectBox.style.position = "fixed";
    rectBox.style.border = "2px dashed red";
    rectBox.style.zIndex = 1000000;
    overlay.appendChild(rectBox);
  });

  overlay.addEventListener("mousemove", (e) => {
    if (!rectBox) return;

    const x = Math.min(e.clientX, startX);
    const y = Math.min(e.clientY, startY);
    const w = Math.abs(e.clientX - startX);
    const h = Math.abs(e.clientY - startY);

    rectBox.style.left = x + "px";
    rectBox.style.top = y + "px";
    rectBox.style.width = w + "px";
    rectBox.style.height = h + "px";
  });

  document.addEventListener("mouseup", async (e) => {
    if (startX == null || startY == null) return;

    const rect = {
      x: Math.min(e.clientX, startX),
      y: Math.min(e.clientY, startY),
      width: Math.abs(e.clientX - startX),
      height: Math.abs(e.clientY - startY),
    };

    overlay.remove();

    console.log("Rectangle selected:", rect);

    try {
      // Capture visible tab
      const dataUrl = await new Promise((resolve, reject) => {
        chrome.runtime.sendMessage(
          { action: "capture_visible_tab" },
          (response) => {
            if (chrome.runtime.lastError) {
              reject(chrome.runtime.lastError);
            } else {
              resolve(response.dataUrl);
            }
          }
        );
      });

      // Crop the image
      const cropped = await cropImage(dataUrl, {
        x: rect.x * window.devicePixelRatio,
        y: rect.y * window.devicePixelRatio,
        width: rect.width * window.devicePixelRatio,
        height: rect.height * window.devicePixelRatio,
      });

      // Run OCR
      const { data: { text } } = await Tesseract.recognize(cropped, "eng");
      console.log("OCR result:", text);
      
      // Display the result or send it somewhere
      displayOCRResult(text);
      
    } catch (error) {
      console.error("Error:", error);
    }

    startX = startY = null;
    rectBox = null;
  });

function displayOCRResult(text) {
  // Create main container
  const resultDiv = document.createElement("div");
  resultDiv.style.position = "fixed";
  resultDiv.style.bottom = "20px";
  resultDiv.style.right = "20px";
  resultDiv.style.width = "400px";
  resultDiv.style.maxHeight = "60vh"; // 60% of viewport height
  resultDiv.style.backgroundColor = "#ffffff";
  resultDiv.style.padding = "15px";
  resultDiv.style.borderRadius = "8px";
  resultDiv.style.boxShadow = "0 4px 12px rgba(0,0,0,0.15)";
  resultDiv.style.zIndex = "1000000";
  resultDiv.style.display = "flex";
  resultDiv.style.flexDirection = "column";
  resultDiv.style.fontFamily = "'Segoe UI', Arial, sans-serif";
  resultDiv.style.overflow = "hidden"; // Hide overflow for smooth animation

  // Create header
  const header = document.createElement("div");
  header.style.display = "flex";
  header.style.justifyContent = "space-between";
  header.style.alignItems = "center";
  header.style.marginBottom = "12px";
  header.style.paddingBottom = "8px";
  header.style.borderBottom = "1px solid #eee";

  const title = document.createElement("h3");
  title.textContent = "OCR Results";
  title.style.margin = "0";
  title.style.fontSize = "16px";
  title.style.color = "#333";

  const buttonContainer = document.createElement("div");
  buttonContainer.style.display = "flex";
  buttonContainer.style.gap = "8px";

  // Create copy button
  const copyBtn = document.createElement("button");
  copyBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M8 4V16C8 17.1046 8.89543 18 10 18H18C19.1046 18 20 17.1046 20 16V7C20 6.44772 19.5523 6 19 6H10C8.89543 6 8 5.10457 8 4Z" fill="#4B5563"/><path d="M4 8V20C4 21.1046 4.89543 22 6 22H14C15.1046 22 16 21.1046 16 20V8C16 6.89543 15.1046 6 14 6H6C4.89543 6 4 6.89543 4 8Z" fill="#4B5563"/></svg> Copy';
  copyBtn.style.display = "flex";
  copyBtn.style.alignItems = "center";
  copyBtn.style.gap = "4px";
  copyBtn.style.padding = "6px 10px";
  copyBtn.style.border = "none";
  copyBtn.style.borderRadius = "4px";
  copyBtn.style.backgroundColor = "#f3f4f6";
  copyBtn.style.color = "#4B5563";
  copyBtn.style.cursor = "pointer";
  copyBtn.style.fontSize = "13px";
  copyBtn.style.transition = "all 0.2s";

  // Create close button
  const closeBtn = document.createElement("button");
  closeBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M18 6L6 18" stroke="#4B5563" stroke-width="2" stroke-linecap="round"/><path d="M6 6L18 18" stroke="#4B5563" stroke-width="2" stroke-linecap="round"/></svg>';
  closeBtn.style.padding = "6px";
  closeBtn.style.border = "none";
  closeBtn.style.borderRadius = "4px";
  closeBtn.style.backgroundColor = "#f3f4f6";
  closeBtn.style.cursor = "pointer";
  closeBtn.style.transition = "all 0.2s";

  // Button hover effects
  const buttonHover = (btn) => {
    btn.onmouseover = () => {
      btn.style.backgroundColor = "#e5e7eb";
      btn.style.transform = "translateY(-1px)";
    };
    btn.onmouseout = () => {
      btn.style.backgroundColor = "#f3f4f6";
      btn.style.transform = "translateY(0)";
    };
  };

  buttonHover(copyBtn);
  buttonHover(closeBtn);

  // Create content area
  const content = document.createElement("div");
  content.textContent = text;
  content.style.whiteSpace = "pre-wrap";
  content.style.overflowY = "auto";
  content.style.flexGrow = "1";
  content.style.padding = "8px";
  content.style.borderRadius = "4px";
  content.style.backgroundColor = "#f9fafb";
  content.style.color = "#111827";
  content.style.fontSize = "14px";
  content.style.lineHeight = "1.5";

  // Copy functionality
  copyBtn.onclick = async () => {
    try {
      await navigator.clipboard.writeText(text);
      const originalText = copyBtn.innerHTML;
      copyBtn.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M20 6L9 17L4 12" stroke="#059669" stroke-width="2" stroke-linecap="round"/></svg> Copied!';
      copyBtn.style.color = "#059669";
      setTimeout(() => {
        copyBtn.innerHTML = originalText;
        copyBtn.style.color = "#4B5563";
      }, 2000);
    } catch (err) {
      console.error("Failed to copy: ", err);
    }
  };

  // Close functionality
  closeBtn.onclick = () => {
    resultDiv.style.transform = "translateY(20px)";
    resultDiv.style.opacity = "0";
    setTimeout(() => resultDiv.remove(), 300);
  };

  // Assemble components
  buttonContainer.appendChild(copyBtn);
  buttonContainer.appendChild(closeBtn);
  header.appendChild(title);
  header.appendChild(buttonContainer);
  resultDiv.appendChild(header);
  resultDiv.appendChild(content);
  document.body.appendChild(resultDiv);

  // Animation
  resultDiv.style.transform = "translateY(20px)";
  resultDiv.style.opacity = "0";
  resultDiv.style.transition = "all 0.3s ease";
  setTimeout(() => {
    resultDiv.style.transform = "translateY(0)";
    resultDiv.style.opacity = "1";
  }, 10);

  // Escape key to close
  const handleKeyDown = (e) => {
    if (e.key === "Escape") {
      closeBtn.click();
      document.removeEventListener("keydown", handleKeyDown);
    }
  };
  document.addEventListener("keydown", handleKeyDown);
}
})();

// Helper: crop the screenshot to rectangle
function cropImage(dataUrl, rect) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = rect.width;
      canvas.height = rect.height;
      const ctx = canvas.getContext("2d");
      ctx.drawImage(
        img,
        rect.x, rect.y, rect.width, rect.height,
        0, 0, rect.width, rect.height
      );
      resolve(canvas.toDataURL("image/png"));
    };
    img.onerror = () => reject(new Error("Image load failed"));
    img.src = dataUrl;
  });
}