// ===============================
// TEACHABLE MACHINE MODEL
// ===============================
const URL = "https://teachablemachine.withgoogle.com/models/-1nKlx9VG/";

let model, webcam, ctx, maxPredictions, letterContainer;
let retryCount = 0;

// ===============================
// INTERACTIE DATA
// ===============================
const interactie = ["I", "N", "T", "E"];

// Koppeling: letter -> afbeelding
const letterToImage = {
  I: "images/wakker.png",
  N: "images/uitbed.png",
  T: "images/huilmelding.png",
  E: "images/slapens.png",
};

// ===============================
// AUDIO UNLOCK (NODIG OP MOBIEL)
// ===============================
let audioUnlocked = false;

function unlockAudioOnce() {
  if (audioUnlocked) return;
  const sound = document.getElementById("crySound");
  if (!sound) return;

  sound
    .play()
    .then(() => {
      sound.pause();
      sound.currentTime = 0;
      audioUnlocked = true;
      console.log("✅ Audio unlocked");
    })
    .catch(() => {
      console.log("⚠️ Audio unlock failed");
    });
}

window.addEventListener("touchstart", unlockAudioOnce, { passive: true });
window.addEventListener("click", unlockAudioOnce);

// ===============================
// INIT
// ===============================
const init = async () => {
  try {
    const modelURL = URL + "model.json";
    const metadataURL = URL + "metadata.json";

    model = await tmPose.load(modelURL, metadataURL);
    maxPredictions = model.getTotalClasses();

    const size = 400;
    const flip = true;
    webcam = new tmPose.Webcam(size, size, flip);
    await webcam.setup();
    await webcam.play();
    window.requestAnimationFrame(loop);

    const canvas = document.querySelector("canvas");
    canvas.width = size;
    canvas.height = size;
    ctx = canvas.getContext("2d");

    letterContainer = document.getElementById("letterbox");

    setInterval(predict, 5000);
  } catch (error) {
    retryCount++;
    if (retryCount < 3) {
      setTimeout(init, 2000);
    }
  }
};

// ===============================
// MAIN LOOP
// ===============================
const loop = async () => {
  webcam.update();
  await drawPose();
  window.requestAnimationFrame(loop);
};

// ===============================
// PREDICT
// ===============================
let previousLetter = "";

const predict = async () => {
  if (!model || !webcam) return;

  const { posenetOutput } = await model.estimatePose(webcam.canvas);
  const prediction = await model.predict(posenetOutput);

  const best = prediction.reduce((a, b) =>
    a.probability > b.probability ? a : b
  );

  const predictedLetter = best.className;

  // 🔔 HUIL EFFECT ALLEEN BIJ NIEUWE E
  if (predictedLetter === "T" && previousLetter !== "T") {
    triggerCryingEffect();
  }

  spellIt(predictedLetter);
  InteractieSpeller(predictedLetter);

  previousLetter = predictedLetter;
};

// ===============================
// LETTER / AFBEELDING BOVEN
// ===============================
const spellIt = (letter) => {
  const imgSrc = letterToImage[letter];
  if (!imgSrc) return;

  letterContainer.innerHTML = `
    <img src="${imgSrc}" alt="${letter}" class="state-img" />
  `;
};

// ===============================
// POSE DRAW
// ===============================
const drawPose = async () => {
  const { pose } = await model.estimatePose(webcam.canvas);
  if (!pose) return;

  ctx.drawImage(webcam.canvas, 0, 0);
  tmPose.drawKeypoints(pose.keypoints, 0.5, ctx);
  tmPose.drawSkeleton(pose.keypoints, 0.5, ctx);
};

// ===============================
// INTERACTIE AFBEELDING ONDER
// ===============================
const interactieBox = document.querySelector(".interactie");

const InteractieSpeller = (letter) => {
  const imgSrc = letterToImage[letter];
  if (!imgSrc) return;

  interactieBox.innerHTML = "";

  const img = document.createElement("img");
  img.src = imgSrc;
  img.classList.add("letter-img");
  interactieBox.appendChild(img);
};

// ===============================
// OGEN ANIMATIE (CRASH SAFE)
// ===============================
const eyeImages = [
  "images/ogenlinks.png",
  "images/ogenonder.png",
  "images/ogenrechts.png",
];

let eyeIndex = 0;
const eyeImg = document.getElementById("ogenImg");

if (eyeImg) {
  setInterval(() => {
    eyeImg.style.opacity = 0;

    setTimeout(() => {
      eyeIndex = (eyeIndex + 1) % eyeImages.length;
      eyeImg.src = eyeImages[eyeIndex];
      eyeImg.style.opacity = 1;
    }, 50);
  }, 5000);
}

// ===============================
// HUIL EFFECT (LICHT + MELDING + GELUID)
// ===============================
let cryingActive = false;

function triggerCryingEffect() {
  if (cryingActive) return;
  cryingActive = true;

  const scaler = document.getElementById("scaler");
  const alertBox = document.getElementById("cryAlert");
  const sound = document.getElementById("crySound");

  if (scaler) scaler.setAttribute("data-animated", "true");
  if (alertBox) alertBox.classList.remove("hidden");

  if (sound && audioUnlocked) {
    sound.currentTime = 0;
    sound.play();
  }

  setTimeout(() => {
    if (scaler) scaler.removeAttribute("data-animated");
    if (alertBox) alertBox.classList.add("hidden");
    if (sound) {
      sound.pause();
      sound.currentTime = 0;
    }
    cryingActive = false;
  }, 10000);
}

// ===============================
init();
