const initialInput = document.getElementById("initial");
const contribInput = document.getElementById("contrib");
const muInput = document.getElementById("mu");
const sigmaInput = document.getElementById("sigma");
const yearsInput = document.getElementById("years");
const simsInput = document.getElementById("sims");
const runButton = document.getElementById("run");

const p10El = document.getElementById("p10");
const p50El = document.getElementById("p50");
const p90El = document.getElementById("p90");
const lossEl = document.getElementById("lossProb");

const canvas = document.getElementById("paths");
const ctx = canvas.getContext("2d");

function randomNormal() {
  let u = 0;
  let v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function percentile(sorted, q) {
  if (sorted.length === 0) {
    return 0;
  }
  const idx = q * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) {
    return sorted[lo];
  }
  const t = idx - lo;
  return sorted[lo] * (1 - t) + sorted[hi] * t;
}

function dollars(value) {
  return `$${Math.round(value).toLocaleString()}`;
}

function simulate() {
  const initial = Number(initialInput.value);
  const annualContribution = Number(contribInput.value);
  const mu = Number(muInput.value) / 100;
  const sigma = Number(sigmaInput.value) / 100;
  const years = Math.max(1, Number(yearsInput.value));
  const sims = Math.max(100, Number(simsInput.value));

  const monthlyContribution = annualContribution / 12;
  const steps = years * 12;
  const dt = 1 / 12;

  const finals = [];
  const samplePaths = [];
  const maxPathsToDraw = 160;

  for (let s = 0; s < sims; s += 1) {
    let value = initial;
    const path = [value];

    for (let step = 0; step < steps; step += 1) {
      const z = randomNormal();
      const growth = Math.exp((mu - 0.5 * sigma * sigma) * dt + sigma * Math.sqrt(dt) * z);
      value = value * growth + monthlyContribution;
      value = Math.max(0, value);
      if (s < maxPathsToDraw) {
        path.push(value);
      }
    }

    finals.push(value);
    if (s < maxPathsToDraw) {
      samplePaths.push(path);
    }
  }

  finals.sort((a, b) => a - b);

  const p10 = percentile(finals, 0.1);
  const p50 = percentile(finals, 0.5);
  const p90 = percentile(finals, 0.9);
  const invested = initial + annualContribution * years;
  const lossProbability = finals.filter((v) => v < invested).length / finals.length;

  p10El.textContent = dollars(p10);
  p50El.textContent = dollars(p50);
  p90El.textContent = dollars(p90);
  lossEl.textContent = `${(lossProbability * 100).toFixed(1)}%`;

  drawPaths(samplePaths, steps, invested, p90);
}

function drawPaths(paths, steps, invested, p90) {
  const width = canvas.width;
  const height = canvas.height;
  const pad = { left: 64, right: 16, top: 18, bottom: 46 };

  ctx.clearRect(0, 0, width, height);

  const bg = ctx.createLinearGradient(0, 0, 0, height);
  bg.addColorStop(0, "#fffefb");
  bg.addColorStop(1, "#f8f2e9");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  const maxValue = Math.max(p90 * 1.2, invested * 1.2, 1000);

  ctx.strokeStyle = "#eadfce";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 5; i += 1) {
    const y = pad.top + ((height - pad.top - pad.bottom) * i) / 5;
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(width - pad.right, y);
    ctx.stroke();

    const value = maxValue * (1 - i / 5);
    ctx.fillStyle = "#7f6a4f";
    ctx.font = "12px sans-serif";
    ctx.fillText(dollars(value), 8, y + 4);
  }

  ctx.strokeStyle = "#ba6f38";
  ctx.setLineDash([6, 4]);
  const investedY =
    height -
    pad.bottom -
    (invested / maxValue) * (height - pad.top - pad.bottom);
  ctx.beginPath();
  ctx.moveTo(pad.left, investedY);
  ctx.lineTo(width - pad.right, investedY);
  ctx.stroke();
  ctx.setLineDash([]);

  for (const path of paths) {
    ctx.strokeStyle = "rgba(184, 90, 36, 0.10)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    path.forEach((value, i) => {
      const x = pad.left + (i / steps) * (width - pad.left - pad.right);
      const y =
        height -
        pad.bottom -
        (value / maxValue) * (height - pad.top - pad.bottom);
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });
    ctx.stroke();
  }

  ctx.fillStyle = "#6f5c45";
  ctx.fillText("0y", pad.left - 4, height - 18);
  ctx.fillText(`${Math.floor(steps / 12 / 2)}y`, width / 2 - 8, height - 18);
  ctx.fillText(`${Math.floor(steps / 12)}y`, width - pad.right - 20, height - 18);
}

runButton.addEventListener("click", simulate);

[initialInput, contribInput, muInput, sigmaInput, yearsInput, simsInput].forEach((input) => {
  input.addEventListener("change", simulate);
});

simulate();
