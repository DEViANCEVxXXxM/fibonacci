import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import {defaults} from '../src/math.js';
const read = name => readFileSync(new URL('../'+name,import.meta.url),'utf8');
test('silent release removes synthesis and leaves both inspector panes wired',()=>{
 const html=read('index.html'),main=read('src/main.js');
 assert.deepEqual([...html.matchAll(/data-pane="([^"]+)"/g)].map(m=>m[1]),['form','visual']);
 for(const pane of ['form','visual']) assert.match(html,new RegExp('id="'+pane+'"'));
 assert.doesNotMatch(html,/sound-toggle|audio-sliders|audio-note|<kbd>M<\/kbd>|data-pane="sound"/i);
 assert.doesNotMatch(main,/Sonification|audio\.js|audio\.|AudioContext|toggleAudio|audio-sliders|sound-toggle|audio-note|k==='m'/);
 assert.equal(existsSync(new URL('../src/audio.js',import.meta.url)),false);
 assert.ok(!('volume' in defaults)&&!('tempo' in defaults));
});
