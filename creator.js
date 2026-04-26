async function generate() {
  const topic = document.getElementById("topic").value;
  const output = document.getElementById("output");

  if (!topic) {
    output.innerText = "Enter a topic first";
    return;
  }

  output.innerText = "Generating script...";

  try {
    const res = await fetch("http://localhost:3000/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ topic })
    });

    const data = await res.json();

    if (!res.ok) {
      output.innerText = "🔥 ERROR: " + JSON.stringify(data.error);
      return;
    }

    output.innerText = data.result;

  } catch (err) {
    console.error(err);
    output.innerText = "ERROR: Server not reachable";
  }
}

async function generateAudio() {
  const text = document.getElementById("output").innerText;
  const output = document.getElementById("output");

  if (!text || text.includes("Generating") || text.includes("Enter")) {
    alert("Generate script first");
    return;
  }

  output.innerText += "\n\nGenerating audio...";

  try {
    const res = await fetch("http://localhost:3000/generate-audio", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text })
    });

    const data = await res.json();

    if (!res.ok) {
      alert("Audio error: " + JSON.stringify(data.error));
      return;
    }

    const player = document.getElementById("player");
    player.src = data.audioUrl;
    player.style.display = "block";
    player.play();

    const link = document.getElementById("downloadLink");
    link.href = data.audioUrl;
    link.style.display = "inline-block";

  } catch (err) {
    console.error(err);
    alert("Audio request failed");
  }
}