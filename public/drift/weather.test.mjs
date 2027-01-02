// The weather (weather.js): rolled per race, the look only
import assert from 'node:assert/strict';
import { WEATHERS, WEATHER_IDS, rollWeather, weatherSky } from './weather.js';

const sky = { top: '#4f93dc', low: '#cfe3ef', sun: [0, 0, 1], fog: [90, 320] };
assert.equal(weatherSky(sky, 'clear'), sky, 'clear leaves the sky as it is');
for (const id of WEATHER_IDS.filter(i => i !== 'clear')) {
  const s = weatherSky(sky, id);
  assert.ok(s.fog[1] < sky.fog[1] && s.fog[0] < s.fog[1], `${id}: the fog closes in`);
  assert.match(s.top, /^#[0-9a-f]{6}$/); assert.match(s.low, /^#[0-9a-f]{6}$/);
  assert.deepEqual(s.sun, sky.sun, `${id}: same sun`);
}
assert.equal(rollWeather('rain'), 'rain', 'the panel forces one');
const seen = new Set(Array.from({ length: 50 }, (_, i) => rollWeather('random', () => i / 50)));
assert.deepEqual([...seen].sort(), [...WEATHER_IDS].sort(), 'the dice reach every weather');
assert.ok(WEATHERS.rain.drops > 0 && WEATHERS.mist.drops === 0);
console.log('✓ weather: rolled per race, forced from the panel, a sky for each');
