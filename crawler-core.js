(function (root, factory) {
  const api = factory();

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }

  root.CrawlerCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function copyPoint(point) {
    return { x: point.x, y: point.y };
  }

  function lengthOf(vector) {
    return Math.hypot(vector.x, vector.y);
  }

  function limitVector(vector, maxLength) {
    const length = lengthOf(vector);

    if (length <= maxLength || length === 0) {
      return { x: vector.x, y: vector.y };
    }

    const scale = maxLength / length;
    return {
      x: vector.x * scale,
      y: vector.y * scale
    };
  }

  function normalize(vector, fallback) {
    const length = lengthOf(vector);
    if (length === 0) {
      return fallback ? copyPoint(fallback) : { x: 0, y: 1 };
    }

    return {
      x: vector.x / length,
      y: vector.y / length
    };
  }

  function projectPointOutOfObstacles(point, obstacles, padding) {
    const inset = padding || 0;
    let projectedPoint = copyPoint(point);

    for (let i = 0; i < obstacles.length; i += 1) {
      const obstacle = obstacles[i];
      const left = obstacle.x1 - inset;
      const top = obstacle.y1 - inset;
      const right = obstacle.x2 + inset;
      const bottom = obstacle.y2 + inset;

      if (
        projectedPoint.x < left ||
        projectedPoint.x > right ||
        projectedPoint.y < top ||
        projectedPoint.y > bottom
      ) {
        continue;
      }

      const distances = [
        { axis: 'x', edge: left, distance: Math.abs(projectedPoint.x - left) },
        { axis: 'x', edge: right, distance: Math.abs(right - projectedPoint.x) },
        { axis: 'y', edge: top, distance: Math.abs(projectedPoint.y - top) },
        { axis: 'y', edge: bottom, distance: Math.abs(bottom - projectedPoint.y) }
      ];

      distances.sort((a, b) => a.distance - b.distance);
      const nearestEdge = distances[0];

      if (nearestEdge.axis === 'x') {
        projectedPoint.x = nearestEdge.edge;
      } else {
        projectedPoint.y = nearestEdge.edge;
      }
    }

    return projectedPoint;
  }

  function computeSpreadOffset(word, segments, options) {
    const config = Object.assign(
      {
        influenceRadius: 60,
        strength: 18,
        maxOffset: 24,
        headFalloff: 5.5,
        tailFloor: 0.12,
        verticalRatio: 0.34,
        verticalBase: 0.6,
        falloffPower: 2.2,
        maxActiveSegments: 7
      },
      options
    );

    if (!segments.length) {
      return { x: 0, y: 0 };
    }

    const wordRadius = Math.max(word.width, word.height) * 0.5;
    const contributions = [];

    for (let i = 0; i < segments.length; i += 1) {
      const segment = segments[i];
      const toWord = {
        x: word.x - segment.point.x,
        y: word.y - segment.point.y
      };
      const length = lengthOf(toWord);
      const paddedDistance = Math.max(0, length - wordRadius);

      if (paddedDistance >= config.influenceRadius) {
        continue;
      }

      const direction = normalize(toWord, segment.normal || { x: 0, y: 1 });
      const falloff = Math.pow(1 - paddedDistance / config.influenceRadius, config.falloffPower);
      const segmentWeight =
        config.tailFloor + (1 - config.tailFloor) * Math.exp(-(segment.progress || 0) * config.headFalloff);
      const amplitude = config.strength * segmentWeight * falloff;

      contributions.push({
        amplitude,
        x: direction.x * amplitude,
        y: direction.y * amplitude
      });
    }

    if (!contributions.length) {
      return { x: 0, y: 0 };
    }

    contributions.sort((a, b) => b.amplitude - a.amplitude);

    let offset = { x: 0, y: 0 };
    const activeContributions = contributions.slice(0, config.maxActiveSegments);

    for (let i = 0; i < activeContributions.length; i += 1) {
      const contribution = activeContributions[i];
      const blend = 1 / (1 + i * 0.28);
      offset.x += contribution.x * blend;
      offset.y += contribution.y * blend;
    }

    const maxVertical = Math.abs(offset.x) * config.verticalRatio + config.verticalBase;
    if (Math.abs(offset.y) > maxVertical) {
      offset.y = Math.sign(offset.y) * maxVertical;
    }

    return limitVector(offset, config.maxOffset);
  }

  function integrateCrawlerStep(state, target, dt, options) {
    const config = Object.assign(
      {
        followGain: 4.2,
        response: 11,
        drag: 4.6,
        maxSpeed: 240,
        maxAccel: 1400,
        settleRadius: 0.75
      },
      options
    );

    const stepDt = Math.max(dt || 0, 1 / 240);
    const toTarget = {
      x: target.x - state.head.x,
      y: target.y - state.head.y
    };
    const distance = lengthOf(toTarget);
    const direction = normalize(toTarget, { x: 0, y: 1 });
    const desiredSpeed = Math.min(config.maxSpeed, distance * config.followGain);
    const desiredVelocity = {
      x: direction.x * desiredSpeed,
      y: direction.y * desiredSpeed
    };

    const rawAcceleration = {
      x: (desiredVelocity.x - state.velocity.x) * config.response,
      y: (desiredVelocity.y - state.velocity.y) * config.response
    };
    const cappedAcceleration = limitVector(rawAcceleration, config.maxAccel);

    let velocity = {
      x: state.velocity.x + cappedAcceleration.x * stepDt,
      y: state.velocity.y + cappedAcceleration.y * stepDt
    };

    const dragFactor = Math.exp(-config.drag * stepDt);
    velocity = {
      x: velocity.x * dragFactor,
      y: velocity.y * dragFactor
    };
    velocity = limitVector(velocity, config.maxSpeed);

    let head = {
      x: state.head.x + velocity.x * stepDt,
      y: state.head.y + velocity.y * stepDt
    };

    if (distance < config.settleRadius && lengthOf(velocity) < config.settleRadius) {
      head = copyPoint(target);
      velocity = { x: 0, y: 0 };
    }

    return { head, velocity };
  }

  function appendTrailPoint(trail, point, maxPoints, minDistance) {
    const maxTrailPoints = maxPoints || 120;
    const minimumDistance = minDistance == null ? 1.25 : minDistance;

    if (trail.length === 0) {
      return [copyPoint(point)];
    }

    const head = trail[0];
    const dx = point.x - head.x;
    const dy = point.y - head.y;

    if (Math.hypot(dx, dy) < minimumDistance) {
      const nextTrail = trail.slice();
      nextTrail[0] = copyPoint(point);
      return nextTrail;
    }

    return [copyPoint(point), ...trail].slice(0, maxTrailPoints);
  }

  function resampleTrail(trail, count, spacing) {
    if (!trail.length || count <= 0) {
      return [];
    }

    const samples = [copyPoint(trail[0])];

    if (trail.length === 1) {
      while (samples.length < count) {
        samples.push(copyPoint(trail[0]));
      }
      return samples;
    }

    let cursor = copyPoint(trail[0]);
    let trailIndex = 1;
    let carriedDistance = 0;

    while (samples.length < count) {
      if (trailIndex >= trail.length) {
        samples.push(copyPoint(samples[samples.length - 1]));
        continue;
      }

      const nextPoint = trail[trailIndex];
      const stepVector = {
        x: nextPoint.x - cursor.x,
        y: nextPoint.y - cursor.y
      };
      const stepLength = lengthOf(stepVector);

      if (stepLength === 0) {
        cursor = copyPoint(nextPoint);
        trailIndex += 1;
        continue;
      }

      if (carriedDistance + stepLength >= spacing) {
        const remaining = spacing - carriedDistance;
        const t = remaining / stepLength;
        const sample = {
          x: cursor.x + stepVector.x * t,
          y: cursor.y + stepVector.y * t
        };
        samples.push(sample);
        cursor = sample;
        carriedDistance = 0;
      } else {
        carriedDistance += stepLength;
        cursor = copyPoint(nextPoint);
        trailIndex += 1;
      }
    }

    return samples;
  }

  function computeSegmentFrames(points) {
    if (!points.length) {
      return [];
    }

    return points.map((point, index) => {
      const prev = points[Math.max(index - 1, 0)];
      const next = points[Math.min(index + 1, points.length - 1)];
      const tangent = normalize(
        {
          x: next.x - prev.x,
          y: next.y - prev.y
        },
        { x: 0, y: 1 }
      );

      return {
        point: copyPoint(point),
        tangent,
        normal: {
          x: -tangent.y,
          y: tangent.x
        },
        progress: points.length === 1 ? 0 : index / (points.length - 1)
      };
    });
  }

  return {
    appendTrailPoint,
    clamp,
    computeSpreadOffset,
    computeSegmentFrames,
    integrateCrawlerStep,
    normalize,
    projectPointOutOfObstacles,
    resampleTrail
  };
});
