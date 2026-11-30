import test from 'node:test';
import assert from 'node:assert/strict';
import { prepareMarbleScreen } from '../public/marble-preview/screen.js';

function surface(t, {agent = 'AFTKA Silk/120', width = 960, touch = 0, search = ''} = {}) {
  const storage = new Map();
  const store = {getItem:key => storage.get(key) ?? null, setItem:(key,value) => storage.set(key,String(value)), removeItem:key => storage.delete(key)};
  for (const [key,value] of Object.entries({localStorage:store, sessionStorage:store, getComputedStyle:() => ({visibility:'visible',display:'block'})})) {
    const old = Object.getOwnPropertyDescriptor(globalThis,key);
    Object.defineProperty(globalThis,key,{configurable:true,writable:true,value});
    t.after(() => old ? Object.defineProperty(globalThis,key,old) : delete globalThis[key]);
  }
  const classes = new Set(), listeners = new Map();
  const viewport = {content:'width=device-width,initial-scale=1', setAttribute(name,value) {this[name] = value;}};
  const buttons = [0,120].map(left => ({
    getBoundingClientRect:() => ({left,top:0,width:100,height:44}),
    closest:() => null,
    focus() {doc.activeElement = this;},
    scrollIntoView() {},
  }));
  const doc = {
    documentElement:{classList:{toggle:(name,on) => on ? classes.add(name) : classes.delete(name)}},
    querySelector:selector => selector === 'meta[name="viewport"]' ? viewport : null,
    querySelectorAll:selector => selector === 'dialog[open]' ? [] : buttons,
    activeElement:buttons[0],
  };
  const env = {
    document:doc, navigator:{userAgent:agent,maxTouchPoints:touch}, innerWidth:width,
    screen:{width,height:touch ? 844 : 540}, location:{search},
    matchMedia:() => ({matches:false}), addEventListener:(type,listener) => listeners.set(type,listener),
  };
  const right = () => {
    const event = {key:'ArrowRight',target:doc.activeElement,defaultPrevented:false,preventDefault() {this.defaultPrevented = true;}};
    listeners.get('keydown')?.(event);
    return event;
  };
  return {env,doc,viewport,classes,buttons,right,storage};
}

test('Marble pages give a Fire TV the wide layout and working directional focus', t => {
  const tv = surface(t);
  prepareMarbleScreen({},tv.env);
  assert.equal(tv.viewport.content,'width=1280');
  assert.ok(tv.classes.has('tv-screen'));
  assert.equal(tv.right().defaultPrevented,true);
  assert.equal(tv.doc.activeElement,tv.buttons[1]);
});

test('a touchscreen joining Marble Race stays a phone after it previously hosted as a TV', t => {
  const phone = surface(t,{agent:'Android Chrome',width:390,touch:5,search:'?room=543210'});
  phone.storage.set('jambaloop-screen','tv');
  prepareMarbleScreen({roomCode:'543210'},phone.env);
  assert.equal(phone.viewport.content,'width=device-width,initial-scale=1');
  assert.equal(phone.classes.has('tv-screen'),false);
  assert.equal(phone.right().defaultPrevented,false);
  assert.equal(phone.doc.activeElement,phone.buttons[0]);
});

test('a desktop room begins handling arrows when it becomes the TV host', t => {
  const desktop = surface(t,{agent:'Chrome desktop',width:1280});
  let hosting = false;
  prepareMarbleScreen({isHost:() => hosting},desktop.env);
  assert.equal(desktop.right().defaultPrevented,false);
  hosting = true;
  assert.equal(desktop.right().defaultPrevented,true);
  assert.equal(desktop.doc.activeElement,desktop.buttons[1]);
});

test('an explicit TV choice applies before standalone Marble Race starts', t => {
  const chosen = surface(t,{agent:'Unknown browser',search:'?tv'});
  prepareMarbleScreen({},chosen.env);
  assert.equal(chosen.storage.get('jambaloop-screen'),'tv');
  assert.equal(chosen.viewport.content,'width=1280');
  assert.equal(chosen.right().defaultPrevented,true);
});
