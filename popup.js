document.getElementById("compute").addEventListener("click", async () => {
    const resultEl = document.getElementById("result");
  
    // Show processing immediately
    resultEl.textContent = "Processing…";
  
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  
    chrome.tabs.sendMessage(tab.id, { type: "compute_best_move" }, (response) => {
      if (response && response.move) {
        resultEl.textContent = `Best move: ${response.move}, Value: ${response.value}`;
      } else {
        resultEl.textContent = "No response from page.";
      }
    });
  });