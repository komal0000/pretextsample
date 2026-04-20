const rawText = "I was the third candle the abbess had confiscated, and Sable had nodded gravely each time and stolen another from the chapel stores. She kept reading by its unsteady light, hunched beneath her wool blanket in the scriptorium where the novices slept on straw pallets between the copying desks. It was the bestiary that held her. Not the psalter, not the gospels, not the lives of the saints with their wooden sufferings. The bestiary. Some brother at afarne had painted it two centuries ago, and his creatures had a weight to them, as if they had been observed from life rather than copied from pattern books. His lions looked hungry. His basilisks looked bored. And his dragon, coiled in the lower margin of the forty-seventh leaf, looked like it had watched it for six nights before she was certain. The movement was slight, a swelling of the ribs, a settling, barely more than the flicker the candle light threw across the page. On the seventh night she held her breath and placed a finger beside its painted flank, and the parchment was warm. 'You could simply ask,' the dragon said. Sable jerked her hand back. The dragon opened one eye, yellow as egg tempera, and regarded her with an expression she recognized from the abbey cats: mild contempt for a creature too slow to be interesting but too close to ignore. 'I am called Ussa,' it said. 'Though the brother who painted me called me several other things, mostly under his breath, mostly because I would not hold still.' 'You are paint,' Sable said. It came out less firmly than she intended. 'I am gall ink and oak soot and gum arabic,' Ussa replied. 'Also rabbit skin glue, which I find offensive.' And the world turned black.";

const words = rawText.split(/\s+/);
const container = document.getElementById('body-text-container');
const defaultContainerW = 520;
const defaultContainerH = 650;
const lineHeight = 19.5; // Density

// Create an offscreen canvas to measure text
const measureCanvas = document.createElement('canvas');
const ctx = measureCanvas.getContext('2d');
ctx.font = "14px 'Playfair Display', serif"; // Must match CSS

const editorialExclusions = [
  { type: 'box', x1: -20, y1: -20, x2: 120, y2: 180 },
];

function getLayoutBounds() {
  return {
    width: container.clientWidth || defaultContainerW,
    height: container.clientHeight || defaultContainerH
  };
}

function getActiveExclusions() {
  return isBroken ? [] : editorialExclusions;
}

// Returns arrays of valid horizontal spans [{start, end, w}] for a given Y
function getSpansForY(y, h, layoutWidth) {
  let spans = [{start: 0, end: layoutWidth}];
  const lineCY = y + h / 2;

  getActiveExclusions().forEach((exc) => {
    let x1, x2;
    if (exc.type === 'box') {
      if (lineCY >= exc.y1 && lineCY <= exc.y2) {
        x1 = exc.x1; x2 = exc.x2;
      } else {
        return;
      }
    } else if (exc.type === 'circle') {
      // Find intersection of line y=lineCY with circle
      const dy = lineCY - exc.cy;
      if (Math.abs(dy) > exc.r) return; // missed
      const dx = Math.sqrt(exc.r * exc.r - dy * dy);
      x1 = exc.cx - dx;
      x2 = exc.cx + dx;
    }
    
    // Expand the cut by line-height roughly to give buffer
    x1 -= 10;
    x2 += 10;

    // Subtract this segment [x1, x2] from all existing spans
    let newSpans = [];
    spans.forEach(span => {
      if (x2 <= span.start || x1 >= span.end) {
        // No overlap
        newSpans.push(span);
      } else {
        // Overlap, split
        if (x1 > span.start) {
          newSpans.push({ start: span.start, end: x1 });
        }
        if (x2 < span.end) {
          newSpans.push({ start: x2, end: span.end });
        }
      }
    });
    spans = newSpans;
  });

  // Filter out tiny spans
  return spans.map(s => { s.w = s.end - s.start; return s; }).filter(s => s.w > 40);
}

// Layout logic
function layoutText() {
  container.innerHTML = '';
  let wordIdx = 0;
  let currentY = 0;
  let lineIndex = 0;
  const { width: layoutWidth, height: layoutHeight } = getLayoutBounds();
  const spaceWidth = ctx.measureText(' ').width;

  while (wordIdx < words.length && currentY < layoutHeight) {
    const spans = getSpansForY(currentY, lineHeight, layoutWidth);

    for (let span of spans) {
      if (wordIdx >= words.length) break;

      let lineWords = [];
      let currentLineWidth = 0;
      
      // Try to fit words into this span
      while (wordIdx < words.length) {
        let wText = words[wordIdx];
        let wWidth = ctx.measureText(wText).width;
        let testWidth = currentLineWidth + (lineWords.length > 0 ? spaceWidth : 0) + wWidth;
        
        if (testWidth <= span.w) {
          lineWords.push({text: wText, width: wWidth});
          currentLineWidth = testWidth;
          wordIdx++;
        } else {
          // Word doesn't fit, break span
          if (lineWords.length === 0) {
            // Edge case: word is larger than span alone! Just push it and overlap, to prevent infinite loop
            lineWords.push({text: wText, width: wWidth});
            currentLineWidth = wWidth;
            wordIdx++;
          }
          break;
        }
      }
      
      if (lineWords.length > 0) {
        // Render the line
        const lineEl = document.createElement('div');
        lineEl.className = 'text-line';
        lineEl.dataset.lineIndex = String(lineIndex);
        lineEl.style.top = currentY + 'px';
        lineEl.style.left = span.start + 'px';
        lineEl.style.width = span.w + 'px';
        
        // Justify text by giving space-between to flexbox (already in CSS!)
        // Just wrap each word in a span
        lineWords.forEach((lw, wordIndex) => {
          let spanEl = document.createElement('span');
          spanEl.className = 'text-word';
          spanEl.dataset.lineIndex = String(lineIndex);
          spanEl.dataset.wordIndex = String(wordIndex);
          spanEl.textContent = lw.text;
          lineEl.appendChild(spanEl);
        });
        
        // If it's the very last word of the paragraph, maybe don't justify?
        // But for this dense look, full justify is fine, or we use standard flex mechanics
        if (wordIdx === words.length) {
          lineEl.style.justifyContent = 'flex-start';
          lineEl.style.gap = '4px';
        }

        container.appendChild(lineEl);
        lineIndex += 1;
      }
    }
    
    currentY += lineHeight;
  }

  captureWordBaselines();
}

// Ensure fonts are loaded before computing metrics!
document.fonts.ready.then(() => {
  layoutText();
  
  // Transition trigger
  setTimeout(() => {
    triggerCorruption();
  }, 4000); // 4 seconds read time then break
});


// ======== CANVAS CREATURE =========
const poster = document.getElementById('poster');
const canvas = document.getElementById('creature-canvas');
const drawCtx = canvas.getContext('2d');
const {
  appendTrailPoint,
  clamp,
  computeSpreadOffset,
  computeSegmentFrames,
  integrateCrawlerStep,
  resampleTrail
} = window.CrawlerCore;
const TAU = Math.PI * 2;

let cw = 0;
let ch = 0;
let renderHandle = 0;
let lastFrameTime = 0;
let isBroken = false;
let wordRecords = [];

const pointerState = {
  activePointerId: null,
  insidePoster: false,
  hasTarget: false,
  targetNormalized: { x: 0.74, y: 0.22 },
  lastKnownNormalized: { x: 0.74, y: 0.22 }
};

const crawlerConfig = {
  maxTrailPoints: 160,
  segmentCount: 48,
  segmentSpacing: 9.25,
  minTrailStep: 1.15,
  textSpread: {
    influenceRadius: 70,
    strength: 22,
    maxOffset: 24,
    attackResponse: 16,
    releaseResponse: 7.2,
    maxLineDrift: 5.2,
    neighborGap: 2.5,
    headSegments: 12,
    headFalloff: 6,
    tailFloor: 0.1,
    verticalRatio: 0.34,
    verticalBase: 0.6,
    maxActiveSegments: 5,
    bodyStride: 3
  },
  physics: {
    followGain: 4.1,
    response: 12,
    drag: 4.8,
    maxSpeed: 255,
    maxAccel: 1600,
    settleRadius: 0.75
  }
};

const crawlerState = {
  head: { x: 0, y: 0 },
  velocity: { x: 0, y: 0 },
  trail: [],
  frames: [],
  initialized: false,
  time: 0
};

function scaleCrawlerState(prevW, prevH, nextW, nextH) {
  if (!crawlerState.initialized || !prevW || !prevH) {
    return;
  }

  const scaleX = nextW / prevW;
  const scaleY = nextH / prevH;

  crawlerState.head = {
    x: crawlerState.head.x * scaleX,
    y: crawlerState.head.y * scaleY
  };
  crawlerState.velocity = {
    x: crawlerState.velocity.x * scaleX,
    y: crawlerState.velocity.y * scaleY
  };
  crawlerState.trail = crawlerState.trail.map((point) => ({
    x: point.x * scaleX,
    y: point.y * scaleY
  }));
}

function resizeCanvas() {
  const rect = poster.getBoundingClientRect();
  const nextWidth = rect.width;
  const nextHeight = rect.height;
  const prevWidth = cw;
  const prevHeight = ch;
  const dpr = window.devicePixelRatio || 1;

  canvas.width = Math.round(nextWidth * dpr);
  canvas.height = Math.round(nextHeight * dpr);
  drawCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

  cw = nextWidth;
  ch = nextHeight;
  scaleCrawlerState(prevWidth, prevHeight, nextWidth, nextHeight);

  if (container.childElementCount > 0) {
    layoutText();
  }
}

function toCanvasPoint(normalizedPoint) {
  return {
    x: normalizedPoint.x * cw,
    y: normalizedPoint.y * ch
  };
}

function getActiveTargetPoint() {
  const normalizedPoint = pointerState.hasTarget
    ? pointerState.targetNormalized
    : pointerState.lastKnownNormalized;

  return toCanvasPoint(normalizedPoint);
}

function rebuildCrawlerFrames() {
  const sampledPoints = resampleTrail(
    crawlerState.trail,
    crawlerConfig.segmentCount,
    crawlerConfig.segmentSpacing
  );
  crawlerState.frames = computeSegmentFrames(sampledPoints);
}

function captureWordBaselines() {
  const posterRect = poster.getBoundingClientRect();
  const wordNodes = Array.from(container.querySelectorAll('.text-word'));

  wordNodes.forEach((node) => {
    node.style.transform = 'translate3d(0px, 0px, 0px)';
  });

  wordRecords = wordNodes
    .map((node) => ({ node, rect: node.getBoundingClientRect() }))
    .filter(({ rect }) => rect.width > 0 && rect.height > 0)
    .map(({ node, rect }) => ({
      node,
      lineIndex: Number(node.dataset.lineIndex || 0),
      wordIndex: Number(node.dataset.wordIndex || 0),
      baseX: rect.left - posterRect.left + rect.width / 2,
      baseY: rect.top - posterRect.top + rect.height / 2,
      x: rect.left - posterRect.left + rect.width / 2,
      y: rect.top - posterRect.top + rect.height / 2,
      width: rect.width,
      height: rect.height,
      offsetX: 0,
      offsetY: 0
    }));
}

function seedCrawler(point) {
  const seedPoint = point || getActiveTargetPoint();

  crawlerState.head = { x: seedPoint.x, y: seedPoint.y };
  crawlerState.velocity = { x: 0, y: 0 };
  crawlerState.trail = Array.from({ length: crawlerConfig.maxTrailPoints }, () => ({
    x: seedPoint.x,
    y: seedPoint.y
  }));
  crawlerState.initialized = true;
  rebuildCrawlerFrames();
}

function readPointerPosition(event) {
  const rect = poster.getBoundingClientRect();

  return {
    x: clamp((event.clientX - rect.left) / rect.width, 0, 1),
    y: clamp((event.clientY - rect.top) / rect.height, 0, 1)
  };
}

function handlePointerUpdate(event) {
  if (
    pointerState.activePointerId !== null &&
    event.pointerId !== pointerState.activePointerId &&
    event.pointerType !== 'mouse'
  ) {
    return;
  }

  const normalizedPoint = readPointerPosition(event);

  pointerState.activePointerId = event.pointerId;
  pointerState.insidePoster = true;
  pointerState.hasTarget = true;
  pointerState.targetNormalized = normalizedPoint;
  pointerState.lastKnownNormalized = normalizedPoint;

  if (event.pointerType === 'touch') {
    event.preventDefault();
  }

  if (isBroken && !crawlerState.initialized) {
    seedCrawler(toCanvasPoint(normalizedPoint));
  }
}

function handlePointerLeave(event) {
  if (event.pointerType !== 'mouse' && event.pointerId !== pointerState.activePointerId) {
    return;
  }

  pointerState.insidePoster = false;
  pointerState.hasTarget = false;

  if (event.pointerType !== 'mouse') {
    pointerState.activePointerId = null;
  }
}

function handlePointerRelease(event) {
  if (event.pointerType === 'mouse' || event.pointerId !== pointerState.activePointerId) {
    return;
  }

  pointerState.insidePoster = false;
  pointerState.hasTarget = false;
  pointerState.activePointerId = null;
}

poster.addEventListener('pointerenter', handlePointerUpdate);
poster.addEventListener('pointermove', handlePointerUpdate);
poster.addEventListener('pointerdown', handlePointerUpdate);
poster.addEventListener('pointerleave', handlePointerLeave);
poster.addEventListener('pointerup', handlePointerRelease);
poster.addEventListener('pointercancel', handlePointerRelease);

window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function updateCrawler(dt) {
  if (!crawlerState.initialized) {
    seedCrawler();
  }

  crawlerState.time += dt;

  const nextState = integrateCrawlerStep(
    {
      head: crawlerState.head,
      velocity: crawlerState.velocity
    },
    getActiveTargetPoint(),
    dt,
    crawlerConfig.physics
  );

  crawlerState.head = nextState.head;
  crawlerState.velocity = nextState.velocity;
  crawlerState.trail = appendTrailPoint(
    crawlerState.trail,
    crawlerState.head,
    crawlerConfig.maxTrailPoints,
    crawlerConfig.minTrailStep
  );
  rebuildCrawlerFrames();
}

function getTextSpreadSegments() {
  return crawlerState.frames.filter((_, index) => {
    if (index >= crawlerConfig.textSpread.headSegments) {
      return false;
    }

    if (index < 4) {
      return true;
    }

    return index % crawlerConfig.textSpread.bodyStride === 0;
  });
}

function applyLineSafety() {
  const groupedLines = new Map();

  for (const word of wordRecords) {
    if (!groupedLines.has(word.lineIndex)) {
      groupedLines.set(word.lineIndex, []);
    }
    groupedLines.get(word.lineIndex).push(word);
  }

  groupedLines.forEach((lineWords) => {
    lineWords.sort((left, right) => left.wordIndex - right.wordIndex);

    for (let pass = 0; pass < 2; pass += 1) {
      for (let index = 0; index < lineWords.length - 1; index += 1) {
        const left = lineWords[index];
        const right = lineWords[index + 1];
        const leftCenter = left.baseX + left.offsetX;
        const rightCenter = right.baseX + right.offsetX;
        const minDistance = left.width / 2 + right.width / 2 + crawlerConfig.textSpread.neighborGap;
        const overlap = minDistance - (rightCenter - leftCenter);

        if (overlap <= 0) {
          continue;
        }

        const shift = overlap / 2;
        left.offsetX -= shift;
        right.offsetX += shift;
      }
    }
  });
}

function updateTextDisturbance(dt) {
  if (!wordRecords.length) {
    return;
  }

  const segments = getTextSpreadSegments();

  wordRecords.forEach((word) => {
    const targetOffset = isBroken
      ? computeSpreadOffset(word, segments, crawlerConfig.textSpread)
      : { x: 0, y: 0 };

    const maxVerticalDrift = Math.min(
      crawlerConfig.textSpread.maxLineDrift,
      Math.abs(targetOffset.x) * 0.24 + 1.4
    );
    const boundedTarget = {
      x: targetOffset.x,
      y: clamp(targetOffset.y, -maxVerticalDrift, maxVerticalDrift)
    };
    const currentMagnitude = Math.hypot(word.offsetX, word.offsetY);
    const targetMagnitude = Math.hypot(boundedTarget.x, boundedTarget.y);
    const response =
      targetMagnitude > currentMagnitude
        ? crawlerConfig.textSpread.attackResponse
        : crawlerConfig.textSpread.releaseResponse;
    const blend = 1 - Math.exp(-response * dt);

    word.offsetX += (boundedTarget.x - word.offsetX) * blend;
    word.offsetY += (boundedTarget.y - word.offsetY) * blend;

    if (Math.abs(word.offsetX) < 0.01) {
      word.offsetX = 0;
    }
    if (Math.abs(word.offsetY) < 0.01) {
      word.offsetY = 0;
    }
  });

  applyLineSafety();

  wordRecords.forEach((word) => {
    const maxVerticalDrift = crawlerConfig.textSpread.maxLineDrift;
    const magnitude = Math.hypot(word.offsetX, word.offsetY);

    if (magnitude > crawlerConfig.textSpread.maxOffset) {
      const scale = crawlerConfig.textSpread.maxOffset / magnitude;
      word.offsetX *= scale;
      word.offsetY *= scale;
    }

    word.offsetY = clamp(word.offsetY, -maxVerticalDrift, maxVerticalDrift);
    word.y = word.baseY + word.offsetY;
  });

  applyLineSafety();

  wordRecords.forEach((word) => {
    word.offsetY = clamp(word.offsetY, -crawlerConfig.textSpread.maxLineDrift, crawlerConfig.textSpread.maxLineDrift);
    word.y = word.baseY + word.offsetY;
    word.node.style.transform = `translate3d(${word.offsetX.toFixed(2)}px, ${word.offsetY.toFixed(2)}px, 0)`;
  });
}

function drawRib(frame, time) {
  const headWeight = 1 - frame.progress;
  const breath = 0.95 + Math.sin(time * 2.4 - frame.progress * 5.5) * 0.05;
  const flicker = 0.985 + Math.sin(time * 8.5 + frame.progress * 16) * 0.015;
  const ribExtent = (1.4 + headWeight * 6.3) * breath;
  const coreExtent = ribExtent * (0.55 + headWeight * 0.16);
  const glowWidth = 0.9 + headWeight * 3.6;
  const coreWidth = 0.55 + headWeight * 1.45;
  const glowAlpha = (0.025 + headWeight * 0.085) * flicker;
  const coreAlpha = (0.09 + headWeight * 0.48) * flicker;
  const startGlow = {
    x: frame.point.x - frame.normal.x * ribExtent,
    y: frame.point.y - frame.normal.y * ribExtent
  };
  const endGlow = {
    x: frame.point.x + frame.normal.x * ribExtent,
    y: frame.point.y + frame.normal.y * ribExtent
  };
  const startCore = {
    x: frame.point.x - frame.normal.x * coreExtent,
    y: frame.point.y - frame.normal.y * coreExtent
  };
  const endCore = {
    x: frame.point.x + frame.normal.x * coreExtent,
    y: frame.point.y + frame.normal.y * coreExtent
  };

  drawCtx.beginPath();
  drawCtx.lineWidth = glowWidth;
  drawCtx.strokeStyle = `rgba(96, 146, 255, ${glowAlpha})`;
  drawCtx.moveTo(startGlow.x, startGlow.y);
  drawCtx.lineTo(endGlow.x, endGlow.y);
  drawCtx.stroke();

  drawCtx.beginPath();
  drawCtx.lineWidth = coreWidth;
  drawCtx.strokeStyle = `rgba(246, 249, 255, ${coreAlpha})`;
  drawCtx.moveTo(startCore.x, startCore.y);
  drawCtx.lineTo(endCore.x, endCore.y);
  drawCtx.stroke();
}

function drawHead(frame, time) {
  const pulse = 0.95 + Math.sin(time * 3.1) * 0.05;
  const shimmer = 0.985 + Math.sin(time * 11.8) * 0.015;
  const angle = Math.atan2(frame.tangent.y, frame.tangent.x);
  const headX = frame.point.x;
  const headY = frame.point.y;

  drawCtx.save();
  drawCtx.translate(headX, headY);
  drawCtx.rotate(angle);

  drawCtx.fillStyle = `rgba(72, 122, 255, ${0.13 * shimmer})`;
  drawCtx.beginPath();
  drawCtx.ellipse(0, 0, 17 * pulse, 10 * pulse, 0, 0, TAU);
  drawCtx.fill();

  drawCtx.fillStyle = `rgba(165, 208, 255, ${0.16 * shimmer})`;
  drawCtx.beginPath();
  drawCtx.ellipse(0, 0, 10.5 * pulse, 5.8 * pulse, 0, 0, TAU);
  drawCtx.fill();

  drawCtx.fillStyle = `rgba(248, 252, 255, ${0.94 * shimmer})`;
  drawCtx.beginPath();
  drawCtx.ellipse(0, 0, 4.2 * pulse, 2.9 * pulse, 0, 0, TAU);
  drawCtx.fill();

  drawCtx.fillStyle = `rgba(255, 255, 255, ${0.95 * shimmer})`;
  drawCtx.beginPath();
  drawCtx.arc(-1.4, -0.3, 1.1 * pulse, 0, TAU);
  drawCtx.fill();

  drawCtx.restore();
}

function renderCrawler() {
  drawCtx.clearRect(0, 0, cw, ch);

  if (!crawlerState.frames.length) {
    return;
  }

  drawCtx.save();
  drawCtx.globalCompositeOperation = 'lighter';
  drawCtx.lineCap = 'round';
  drawCtx.lineJoin = 'round';

  drawCtx.beginPath();
  drawCtx.lineWidth = 8;
  drawCtx.strokeStyle = 'rgba(80, 118, 212, 0.04)';
  drawCtx.moveTo(crawlerState.frames[0].point.x, crawlerState.frames[0].point.y);
  for (let i = 1; i < crawlerState.frames.length; i += 1) {
    drawCtx.lineTo(crawlerState.frames[i].point.x, crawlerState.frames[i].point.y);
  }
  drawCtx.stroke();

  drawCtx.beginPath();
  drawCtx.lineWidth = 2.1;
  drawCtx.strokeStyle = 'rgba(188, 218, 255, 0.11)';
  drawCtx.moveTo(crawlerState.frames[0].point.x, crawlerState.frames[0].point.y);
  for (let i = 1; i < crawlerState.frames.length; i += 1) {
    drawCtx.lineTo(crawlerState.frames[i].point.x, crawlerState.frames[i].point.y);
  }
  drawCtx.stroke();

  for (let i = crawlerState.frames.length - 1; i >= 1; i -= 1) {
    drawRib(crawlerState.frames[i], crawlerState.time);
  }

  drawHead(crawlerState.frames[0], crawlerState.time);
  drawCtx.restore();
}

function tickCanvas(timestamp) {
  const currentTime = timestamp * 0.001;
  const dt = lastFrameTime === 0 ? 1 / 60 : clamp(currentTime - lastFrameTime, 1 / 120, 1 / 24);

  lastFrameTime = currentTime;
  updateCrawler(dt);
  updateTextDisturbance(dt);
  renderCrawler();

  renderHandle = requestAnimationFrame(tickCanvas);
}

function startCrawlerLoop() {
  if (renderHandle) {
    return;
  }

  renderHandle = requestAnimationFrame(tickCanvas);
}

function triggerCorruption() {
  if (isBroken) {
    return;
  }

  isBroken = true;
  document.body.classList.add('broken');
  
  const headline = document.getElementById('headline');
  headline.innerHTML = "has been<br>broken";
  layoutText();

  seedCrawler(getActiveTargetPoint());
  startCrawlerLoop();
}
