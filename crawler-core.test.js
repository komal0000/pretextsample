const assert = require('node:assert/strict');

let crawlerCore;
try {
  crawlerCore = require('./crawler-core.js');
} catch {
  crawlerCore = {};
}

const tests = [
  {
    name: 'integrateCrawlerStep moves toward the target without teleporting',
    run() {
      assert.equal(typeof crawlerCore.integrateCrawlerStep, 'function');

      const result = crawlerCore.integrateCrawlerStep(
        {
          head: { x: 0, y: 0 },
          velocity: { x: 0, y: 0 }
        },
        { x: 220, y: 0 },
        1 / 60,
        {
          followGain: 4.5,
          response: 12,
          drag: 4,
          maxSpeed: 160,
          maxAccel: 900
        }
      );

      assert.ok(result.head.x > 0, 'head should move toward the target');
      assert.ok(result.head.x < 220, 'head should not jump directly to the target');

      const speed = Math.hypot(result.velocity.x, result.velocity.y);
      assert.ok(speed <= 160.0001, 'velocity should respect maxSpeed');
    }
  },
  {
    name: 'resampleTrail returns evenly spaced points from head to tail',
    run() {
      assert.equal(typeof crawlerCore.resampleTrail, 'function');

      const points = crawlerCore.resampleTrail(
        [
          { x: 20, y: 0 },
          { x: 0, y: 0 }
        ],
        5,
        5
      );

      assert.deepEqual(
        points.map((point) => ({ x: Number(point.x.toFixed(3)), y: Number(point.y.toFixed(3)) })),
        [
          { x: 20, y: 0 },
          { x: 15, y: 0 },
          { x: 10, y: 0 },
          { x: 5, y: 0 },
          { x: 0, y: 0 }
        ]
      );
    }
  },
  {
    name: 'projectPointOutOfObstacles pushes a point outside padded text bounds',
    run() {
      assert.equal(typeof crawlerCore.projectPointOutOfObstacles, 'function');

      const projected = crawlerCore.projectPointOutOfObstacles(
        { x: 55, y: 60 },
        [{ x1: 40, y1: 40, x2: 80, y2: 80 }],
        10
      );

      assert.equal(projected.y, 60);
      assert.ok(
        projected.x <= 30.0001 || projected.x >= 89.9999,
        'point should be projected outside the padded obstacle'
      );
    }
  },
  {
    name: 'computeSpreadOffset pushes nearby words away from crawler segments and ignores far words',
    run() {
      assert.equal(typeof crawlerCore.computeSpreadOffset, 'function');

      const near = crawlerCore.computeSpreadOffset(
        { x: 18, y: 0, width: 12, height: 8 },
        [{ point: { x: 0, y: 0 }, normal: { x: 0, y: 1 }, progress: 0 }],
        {
          influenceRadius: 64,
          strength: 20,
          maxOffset: 26
        }
      );

      assert.ok(near.x > 0, 'nearby word should be pushed away from the crawler');
      assert.ok(Math.abs(near.y) < near.x, 'offset should primarily move away from the nearest segment');

      const far = crawlerCore.computeSpreadOffset(
        { x: 200, y: 0, width: 12, height: 8 },
        [{ point: { x: 0, y: 0 }, normal: { x: 0, y: 1 }, progress: 0 }],
        {
          influenceRadius: 64,
          strength: 20,
          maxOffset: 26
        }
      );

      assert.deepEqual(far, { x: 0, y: 0 });
    }
  },
  {
    name: 'computeSpreadOffset favors the head, bounds vertical drift, and caps total offset',
    run() {
      const word = { x: 24, y: 16, width: 12, height: 8 };
      const options = {
        influenceRadius: 72,
        strength: 22,
        maxOffset: 18
      };

      const head = crawlerCore.computeSpreadOffset(
        word,
        [{ point: { x: 0, y: 0 }, normal: { x: 0, y: 1 }, progress: 0 }],
        options
      );
      const tail = crawlerCore.computeSpreadOffset(
        word,
        [{ point: { x: 0, y: 0 }, normal: { x: 0, y: 1 }, progress: 1 }],
        options
      );

      assert.ok(
        Math.hypot(head.x, head.y) > Math.hypot(tail.x, tail.y) * 1.5,
        'head influence should dominate tail influence'
      );
      assert.ok(
        Math.abs(head.y) <= Math.abs(head.x) * 0.45,
        'vertical drift should stay bounded relative to lateral spread'
      );

      const crowded = crawlerCore.computeSpreadOffset(
        { x: 10, y: 8, width: 14, height: 10 },
        [
          { point: { x: 0, y: 0 }, normal: { x: 0, y: 1 }, progress: 0 },
          { point: { x: 3, y: 1 }, normal: { x: 0, y: 1 }, progress: 0.08 },
          { point: { x: 7, y: 2 }, normal: { x: 0, y: 1 }, progress: 0.2 }
        ],
        options
      );

      assert.ok(
        Math.hypot(crowded.x, crowded.y) <= 18.0001,
        'multi-segment influence should still respect maxOffset'
      );
    }
  }
];

let failures = 0;

for (const testCase of tests) {
  try {
    testCase.run();
    console.log(`PASS ${testCase.name}`);
  } catch (error) {
    failures += 1;
    console.error(`FAIL ${testCase.name}`);
    console.error(error.stack);
  }
}

if (failures > 0) {
  process.exitCode = 1;
}
