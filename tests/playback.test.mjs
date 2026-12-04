import {test} from 'node:test';
import assert from 'node:assert/strict';
import {watchedThrough,seekPosition} from '../lib/playback.ts';
import {coverage} from '../lib/lessons.ts';
test('rewind/review allowed but unwatched forward jump clamped',()=>{assert.equal(seekPosition(20,60),20);assert.equal(seekPosition(90,60),60);assert.equal(seekPosition(0,60),0);});
test('disconnected future playback never unlocks a skipped section',()=>{assert.equal(watchedThrough([[0,20],[40,80]]),20);assert.equal(watchedThrough([[0,60],[10,30],[60,70]]),70);});
test('replaying watched footage does not increase unique completion',()=>{assert.equal(coverage([[0,60],[0,30],[10,60]],120),50);assert.equal(coverage([[0,60],[60,120]],120),100);});
test('completed footage can be freely reviewed without resetting progress',()=>{assert.equal(watchedThrough([[0,120],[0,10]]),120);assert.equal(seekPosition(110,120),110);assert.equal(coverage([[0,120],[0,10]],120),100);});
