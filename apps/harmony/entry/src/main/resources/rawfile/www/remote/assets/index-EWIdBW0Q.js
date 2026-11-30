var Gd=t=>{throw TypeError(t)};var ul=(t,e,o)=>e.has(t)||Gd("Cannot "+o);var q=(t,e,o)=>(ul(t,e,"read from private field"),o?o.call(t):e.get(t)),Bt=(t,e,o)=>e.has(t)?Gd("Cannot add the same private member more than once"):e instanceof WeakSet?e.add(t):e.set(t,o),Ze=(t,e,o,n)=>(ul(t,e,"write to private field"),n?n.call(t,o):e.set(t,o),o),rt=(t,e,o)=>(ul(t,e,"access private method"),o);(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const r of document.querySelectorAll('link[rel="modulepreload"]'))n(r);new MutationObserver(r=>{for(const s of r)if(s.type==="childList")for(const i of s.addedNodes)i.tagName==="LINK"&&i.rel==="modulepreload"&&n(i)}).observe(document,{childList:!0,subtree:!0});function o(r){const s={};return r.integrity&&(s.integrity=r.integrity),r.referrerPolicy&&(s.referrerPolicy=r.referrerPolicy),r.crossOrigin==="use-credentials"?s.credentials="include":r.crossOrigin==="anonymous"?s.credentials="omit":s.credentials="same-origin",s}function n(r){if(r.ep)return;r.ep=!0;const s=o(r);fetch(r.href,s)}})();/**
* @vue/shared v3.5.46
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/function Ic(t){const e=Object.create(null);for(const o of t.split(","))e[o]=1;return o=>o in e}const Me={},hr=[],Do=()=>{},Nh=()=>!1,Oa=t=>t.charCodeAt(0)===111&&t.charCodeAt(1)===110&&(t.charCodeAt(2)>122||t.charCodeAt(2)<97),za=t=>t.startsWith("onUpdate:"),ot=Object.assign,Tc=(t,e)=>{const o=t.indexOf(e);o>-1&&t.splice(o,1)},gg=Object.prototype.hasOwnProperty,_e=(t,e)=>gg.call(t,e),se=Array.isArray,Ln=t=>ls(t)==="[object Map]",Qr=t=>ls(t)==="[object Set]",Kd=t=>ls(t)==="[object Date]",pe=t=>typeof t=="function",Ke=t=>typeof t=="string",ko=t=>typeof t=="symbol",Ne=t=>t!==null&&typeof t=="object",Fh=t=>(Ne(t)||pe(t))&&pe(t.then)&&pe(t.catch),Eh=Object.prototype.toString,ls=t=>Eh.call(t),bg=t=>ls(t).slice(8,-1),Oh=t=>ls(t)==="[object Object]",Nc=t=>Ke(t)&&t!=="NaN"&&t[0]!=="-"&&""+parseInt(t,10)===t,Ns=Ic(",key,ref,ref_for,ref_key,onVnodeBeforeMount,onVnodeMounted,onVnodeBeforeUpdate,onVnodeUpdated,onVnodeBeforeUnmount,onVnodeUnmounted"),vg=1e4,Ma=t=>{let e=Object.create(null),o=0;return(n=>{const r=e[n];return r!==void 0?r:(++o>vg&&(e=Object.create(null),o=1),e[n]=t(n))})},mg=/-\w/g,bo=Ma(t=>t.replace(mg,e=>e.slice(1).toUpperCase())),yg=/\B([A-Z])/g,Jn=Ma(t=>t.replace(yg,"-$1").toLowerCase()),zh=Ma(t=>t.charAt(0).toUpperCase()+t.slice(1)),hl=Ma(t=>t?`on${zh(t)}`:""),Mo=(t,e)=>!Object.is(t,e),ji=(t,...e)=>{for(let o=0;o<t.length;o++)t[o](...e)},Mh=(t,e,o,n=!1)=>{Object.defineProperty(t,e,{configurable:!0,enumerable:!1,writable:n,value:o})},Fc=t=>{const e=parseFloat(t);return isNaN(e)?t:e},kg=t=>{const e=Ke(t)?Number(t):NaN;return isNaN(e)?t:e};let Xd;const La=()=>Xd||(Xd=typeof globalThis<"u"?globalThis:typeof self<"u"?self:typeof window<"u"?window:typeof global<"u"?global:{});function Ro(t){if(se(t)){const e={};for(let o=0;o<t.length;o++){const n=t[o],r=Ke(n)?xg(n):Ro(n);if(r)for(const s in r)e[s]=r[s]}return e}else if(Ke(t)||Ne(t))return t}const wg=/;(?![^(]*\))/g,$g=/:([^]+)/,Sg=/"(?:[^"\\]|\\[^])*"|'(?:[^'\\]|\\[^])*'|\\[^]|\/\*[^]*?\*\//g;function xg(t){const e={};return t.replace(Sg,o=>o.startsWith("/*")?"":o).split(wg).forEach(o=>{if(o){const n=o.split($g);n.length>1&&(e[n[0].trim()]=n[1].trim())}}),e}function Qe(t){let e="";if(Ke(t))e=t;else if(se(t))for(let o=0;o<t.length;o++){const n=Qe(t[o]);n&&(e+=n+" ")}else if(Ne(t))for(const o in t)t[o]&&(e+=o+" ");return e.trim()}const _g="itemscope,allowfullscreen,disablepictureinpicture,disableremoteplayback,formnovalidate,ismap,nomodule,novalidate,playsinline,readonly",Cg=Ic(_g);function Lh(t){return!!t||t===""}function Bg(t,e,o){if(t.length!==e.length)return!1;let n=!0;for(let r=0;n&&r<t.length;r++)n=cs(t[r],e[r],o);return n}function Jd(t,e,o){if(t.size!==e.size)return!1;const n=Array.from(e),r=new Uint8Array(n.length);for(const s of t){let i=-1;for(let a=0;a<n.length;a++)if(!r[a]&&cs(s,n[a],o)){i=a;break}if(i<0)return!1;r[i]=1}return!0}function Ag(t,e,o){let n=Ln(t),r=Ln(e);if(n||r||(n=Qr(t),r=Qr(e),n||r))return n&&r?Jd(t,e,o):!1;const s=Object.keys(t).length,i=Object.keys(e).length;if(s!==i)return!1;for(const a in t){const l=_e(t,a),d=_e(e,a);if(l&&!d||!l&&d||!cs(t[a],e[a],o))return!1}return Qd(t)===Qd(e)}function Yd(t,e,o,n){o||(o=[new Map,new Map]);const[r,s]=o;if(r.has(t)||s.has(e))return r.get(t)===e&&s.get(e)===t;r.set(t,e),s.set(e,t);const i=n(t,e,o);return r.delete(t),s.delete(e),i}function cs(t,e,o){if(t===e)return!0;let n=Kd(t),r=Kd(e);return n||r?n&&r?t.getTime()===e.getTime():!1:(n=ko(t),r=ko(e),n||r?t===e:(n=se(t),r=se(e),n||r?n&&r?Yd(t,e,o,Bg):!1:(n=Ne(t),r=Ne(e),n||r?!n||!r?!1:Yd(t,e,o,Ag):String(t)===String(e))))}function Hh(t,e){return t.findIndex(o=>cs(o,e))}function Qd(t){return Object.getPrototypeOf(t)===null&&t[Symbol.toPrimitive]==null&&typeof t.toString!="function"&&typeof t.valueOf!="function"?ls(t):String(t)}const Dh=t=>!!(t&&t.__v_isRef===!0),z=t=>Ke(t)?t:t==null?"":se(t)||Ne(t)&&(t.toString===Eh||!pe(t.toString))?Dh(t)?z(t.value):JSON.stringify(t,Rh,2):String(t),Rh=(t,e)=>Dh(e)?Rh(t,e.value):Ln(e)?{[`Map(${e.size})`]:[...e.entries()].reduce((o,[n,r],s)=>(o[fl(n,s)+" =>"]=r,o),{})}:Qr(e)?{[`Set(${e.size})`]:[...e.values()].map(o=>fl(o))}:ko(e)?fl(e):Ne(e)&&!se(e)&&!Oh(e)?String(e):e,fl=(t,e="")=>{var o;return ko(t)?`Symbol(${(o=t.description)!=null?o:e})`:t};/**
* @vue/reactivity v3.5.46
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/let ht;class Pg{constructor(e=!1){this.detached=e,this._active=!0,this._on=0,this.effects=[],this.cleanups=[],this._isPaused=!1,this._warnOnRun=!0,this.__v_skip=!0,!e&&ht&&(ht.active?(this.parent=ht,this.index=(ht.scopes||(ht.scopes=[])).push(this)-1):(this._active=!1,this._warnOnRun=!1))}get active(){return this._active}pause(){if(this._active){this._isPaused=!0;let e,o;if(this.scopes){const n=this.scopes.slice();for(e=0,o=n.length;e<o;e++)n[e].pause()}for(e=0,o=this.effects.length;e<o;e++)this.effects[e].pause()}}resume(){if(this._active&&this._isPaused){this._isPaused=!1;let e,o;if(this.scopes){const r=this.scopes.slice();for(e=0,o=r.length;e<o;e++)r[e].resume()}const n=this.effects.slice();for(e=0,o=n.length;e<o;e++)n[e].resume()}}run(e){if(this._active){const o=ht;try{return ht=this,e()}finally{ht=o}}}on(){++this._on===1&&(this.prevScope=ht,ht=this)}off(){if(this._on>0&&--this._on===0){if(ht===this)ht=this.prevScope;else{let e=ht;for(;e;){if(e.prevScope===this){e.prevScope=this.prevScope;break}e=e.prevScope}}this.prevScope=void 0}}stop(e){if(this._active){this._active=!1;let o,n;for(o=0,n=this.effects.length;o<n;o++)this.effects[o].stop();for(this.effects.length=0,o=0,n=this.cleanups.length;o<n;o++)this.cleanups[o]();if(this.cleanups.length=0,this.scopes){const r=this.scopes.slice();for(o=0,n=r.length;o<n;o++)r[o].stop(!0);this.scopes.length=0}if(!this.detached&&this.parent&&!e){const r=this.parent.scopes.pop();r&&r!==this&&(this.parent.scopes[this.index]=r,r.index=this.index)}this.parent=void 0}}}function Ig(){return ht}let De;const pl=new WeakSet;class Vh{constructor(e){this.fn=e,this.deps=void 0,this.depsTail=void 0,this.flags=5,this.next=void 0,this.cleanup=void 0,this.scheduler=void 0,ht&&(ht.active?ht.effects.push(this):this.flags&=-2)}pause(){this.flags|=64}resume(){this.flags&64&&(this.flags&=-65,pl.has(this)&&(pl.delete(this),this.trigger()))}notify(){this.flags&2&&!(this.flags&32)||this.flags&8||jh(this)}run(){if(!(this.flags&1))return this.fn();this.flags|=2,Zd(this),Wh(this);const e=De,o=vo;De=this,vo=!0;try{return this.fn()}finally{qh(this),De=e,vo=o,this.flags&=-3}}stop(){if(this.flags&1){for(let e=this.deps;e;e=e.nextDep)zc(e);this.deps=this.depsTail=void 0,Zd(this),this.onStop&&this.onStop(),this.flags&=-2}}trigger(){this.flags&64?pl.add(this):this.scheduler?this.scheduler():this.runIfDirty()}runIfDirty(){Xl(this)&&this.run()}get dirty(){return Xl(this)}}let Uh=0,Fs,Es;function jh(t,e=!1){if(t.flags|=8,e){t.next=Es,Es=t;return}t.next=Fs,Fs=t}function Ec(){Uh++}function Oc(){if(--Uh>0)return;if(Es){let e=Es;for(Es=void 0;e;){const o=e.next;e.next=void 0,e.flags&=-9,e=o}}let t;for(;Fs;){let e=Fs;for(Fs=void 0;e;){const o=e.next;if(e.next=void 0,e.flags&=-9,e.flags&1)try{e.trigger()}catch(n){t||(t=n)}e=o}}if(t)throw t}function Wh(t){for(let e=t.deps;e;e=e.nextDep)e.version=-1,e.prevActiveLink=e.dep.activeLink,e.dep.activeLink=e}function qh(t){let e,o=t.depsTail,n=o;for(;n;){const r=n.prevDep;n.version===-1?(n===o&&(o=r),zc(n),Tg(n)):e=n,n.dep.activeLink=n.prevActiveLink,n.prevActiveLink=void 0,n=r}t.deps=e,t.depsTail=o}function Xl(t){for(let e=t.deps;e;e=e.nextDep)if(e.dep.version!==e.version||e.dep.computed&&(Gh(e.dep.computed)||e.dep.version!==e.version))return!0;return!!t._dirty}function Gh(t){if(t.flags&4&&!(t.flags&16)||(t.flags&=-17,t.globalVersion===Gs)||(t.globalVersion=Gs,!t.isSSR&&t.flags&128&&(!t.deps&&!t._dirty||!Xl(t))))return;t.flags|=2;const e=t.dep,o=De,n=vo;De=t,vo=!0;try{Wh(t);const r=t.fn(t._value);(e.version===0||Mo(r,t._value))&&(t.flags|=128,t._value=r,e.version++)}catch(r){throw e.version++,r}finally{De=o,vo=n,qh(t),t.flags&=-3}}function zc(t,e=!1){const{dep:o,prevSub:n,nextSub:r}=t;if(n&&(n.nextSub=r,t.prevSub=void 0),r&&(r.prevSub=n,t.nextSub=void 0),o.subs===t&&(o.subs=n,!n&&o.computed)){o.computed.flags&=-5;for(let s=o.computed.deps;s;s=s.nextDep)zc(s,!0)}!e&&!--o.sc&&o.map&&o.map.delete(o.key)}function Tg(t){const{prevDep:e,nextDep:o}=t;e&&(e.nextDep=o,t.prevDep=void 0),o&&(o.prevDep=e,t.nextDep=void 0)}let vo=!0;const Kh=[];function jo(){Kh.push(vo),vo=!1}function Wo(){const t=Kh.pop();vo=t===void 0?!0:t}function Zd(t){const{cleanup:e}=t;if(t.cleanup=void 0,e){const o=De;De=void 0;try{e()}finally{De=o}}}let Gs=0,Ng=class{constructor(e,o){this.sub=e,this.dep=o,this.version=o.version,this.nextDep=this.prevDep=this.nextSub=this.prevSub=this.prevActiveLink=void 0}};class Mc{constructor(e){this.computed=e,this.version=0,this.activeLink=void 0,this.subs=void 0,this.map=void 0,this.key=void 0,this.sc=0,this.__v_skip=!0}track(e){if(!De||!vo||De===this.computed)return;let o=this.activeLink;if(o===void 0||o.sub!==De)o=this.activeLink=new Ng(De,this),De.deps?(o.prevDep=De.depsTail,De.depsTail.nextDep=o,De.depsTail=o):De.deps=De.depsTail=o,Xh(o);else if(o.version===-1&&(o.version=this.version,o.nextDep)){const n=o.nextDep;n.prevDep=o.prevDep,o.prevDep&&(o.prevDep.nextDep=n),o.prevDep=De.depsTail,o.nextDep=void 0,De.depsTail.nextDep=o,De.depsTail=o,De.deps===o&&(De.deps=n)}return o}trigger(e){this.version++,Gs++,this.notify(e)}notify(e){Ec();try{for(let o=this.subs;o;o=o.prevSub)o.sub.notify()&&o.sub.dep.notify()}finally{Oc()}}}function Xh(t){if(t.dep.sc++,t.sub.flags&4){const e=t.dep.computed;if(e&&!t.dep.subs){e.flags|=20;for(let n=e.deps;n;n=n.nextDep)Xh(n)}const o=t.dep.subs;o!==t&&(t.prevSub=o,o&&(o.nextSub=t)),t.dep.subs=t}}const Jl=new WeakMap,mr=Symbol(""),Yl=Symbol(""),Ks=Symbol("");function kt(t,e,o){if(vo&&De){let n=Jl.get(t);n||Jl.set(t,n=new Map);let r=n.get(o);r||(n.set(o,r=new Mc),r.map=n,r.key=o),r.track()}}function hn(t,e,o,n,r,s){const i=Jl.get(t);if(!i){Gs++;return}const a=l=>{l&&l.trigger()};if(Ec(),e==="clear")i.forEach(a);else{const l=se(t),d=l&&Nc(o);if(l&&o==="length"){const c=Number(n);i.forEach((p,v)=>{(v==="length"||v===Ks||!ko(v)&&v>=c)&&a(p)})}else switch((o!==void 0||i.has(void 0))&&a(i.get(o)),d&&a(i.get(Ks)),e){case"add":l?d&&a(i.get("length")):(a(i.get(mr)),Ln(t)&&a(i.get(Yl)));break;case"delete":l||(a(i.get(mr)),Ln(t)&&a(i.get(Yl)));break;case"set":Ln(t)&&a(i.get(mr));break}}Oc()}function zr(t){const e=Ae(t);return e===t||(kt(e,"iterate",Ks),to(t))?e:qo(t)?Hn(t)?e.map(o=>jn(ro(o))):e.map(jn):e.map(ro)}function Ha(t){return kt(t=Ae(t),"iterate",Ks),t}function Fo(t,e){return qo(t)?jn(Hn(t)?ro(e):e):ro(e)}const Fg={__proto__:null,[Symbol.iterator](){return gl(this,Symbol.iterator,t=>Fo(this,t))},concat(...t){return zr(this).concat(...t.map(e=>se(e)?zr(e):e))},entries(){return gl(this,"entries",t=>(t[1]=Fo(this,t[1]),t))},every(t,e){return rn(this,"every",t,e,void 0,arguments)},filter(t,e){return rn(this,"filter",t,e,o=>o.map(n=>Fo(this,n)),arguments)},find(t,e){return rn(this,"find",t,e,o=>Fo(this,o),arguments)},findIndex(t,e){return rn(this,"findIndex",t,e,void 0,arguments)},findLast(t,e){return rn(this,"findLast",t,e,o=>Fo(this,o),arguments)},findLastIndex(t,e){return rn(this,"findLastIndex",t,e,void 0,arguments)},forEach(t,e){return rn(this,"forEach",t,e,void 0,arguments)},includes(...t){return bl(this,"includes",t)},indexOf(...t){return bl(this,"indexOf",t)},join(t){return zr(this).join(t)},lastIndexOf(...t){return bl(this,"lastIndexOf",t)},map(t,e){return rn(this,"map",t,e,void 0,arguments)},pop(){return ks(this,"pop")},push(...t){return ks(this,"push",t)},reduce(t,...e){return tu(this,"reduce",t,e)},reduceRight(t,...e){return tu(this,"reduceRight",t,e)},shift(){return ks(this,"shift")},some(t,e){return rn(this,"some",t,e,void 0,arguments)},splice(...t){return ks(this,"splice",t)},toReversed(){return zr(this).toReversed()},toSorted(t){return zr(this).toSorted(t)},toSpliced(...t){return zr(this).toSpliced(...t)},unshift(...t){return ks(this,"unshift",t)},values(){return gl(this,"values",t=>Fo(this,t))}};function gl(t,e,o){const n=Ha(t),r=n[e],s=r.call(n);if(n!==t&&!to(t)){if(s[Symbol.toStringTag]==="Array Iterator"){const i=Object.create(Object.getPrototypeOf(s));return i.next=()=>eu(s.next(),o),r!==Jh[e]&&Object.defineProperties(i,{return:{get(){const a=s.return;return typeof a=="function"?a.bind(s):a}},throw:{get(){const a=s.throw;return typeof a=="function"?a.bind(s):a}}}),i}s._next=s.next,s.next=()=>eu(s._next(),o)}return s}function eu(t,e){return t.done||(t.value=e(t.value)),t}const Jh=Array.prototype;function rn(t,e,o,n,r,s){const i=Ha(t),a=i!==t&&!to(t),l=i[e];if(l!==Jh[e]){const p=l.apply(t,s);return a?ro(p):p}let d=o;i!==t&&(a?d=function(p,v){return o.call(this,Fo(t,p),v,t)}:o.length>2&&(d=function(p,v){return o.call(this,p,v,t)}));const c=l.call(i,d,n);return a&&r?r(c):c}function tu(t,e,o,n){const r=Ha(t),s=r!==t&&!to(t);let i=o,a=!1;r!==t&&(s?(a=n.length===0,i=function(d,c,p){return a&&(a=!1,d=Fo(t,d)),o.call(this,d,Fo(t,c),p,t)}):o.length>3&&(i=function(d,c,p){return o.call(this,d,c,p,t)}));const l=r[e](i,...n);return a?Fo(t,l):l}function bl(t,e,o){const n=Ae(t);kt(n,"iterate",Ks);const r=n[e](...o);return(r===-1||r===!1)&&Rc(o[0])?(o[0]=Ae(o[0]),n[e](...o)):r}function ks(t,e,o=[]){jo(),Ec();const n=Ae(t)[e].apply(t,o);return Oc(),Wo(),n}const Eg=Ic("__proto__,__v_isRef,__isVue"),Yh=new Set(Object.getOwnPropertyNames(Symbol).filter(t=>t!=="arguments"&&t!=="caller").map(t=>Symbol[t]).filter(ko));function Og(t){ko(t)||(t=String(t));const e=Ae(this);return kt(e,"has",t),e.hasOwnProperty(t)}class Qh{constructor(e=!1,o=!1){this._isReadonly=e,this._isShallow=o}get(e,o,n){if(o==="__v_skip")return e.__v_skip;const r=this._isReadonly,s=this._isShallow;if(o==="__v_isReactive")return!r;if(o==="__v_isReadonly")return r;if(o==="__v_isShallow")return s;if(o==="__v_raw")return n===(r?s?Wg:of:s?tf:ef).get(e)||Object.getPrototypeOf(e)===Object.getPrototypeOf(n)?e:void 0;const i=se(e);if(!r){let l;if(i&&(l=Fg[o]))return l;if(o==="hasOwnProperty")return Og}const a=Reflect.get(e,o,Ce(e)?e:n);if((ko(o)?Yh.has(o):Eg(o))||(r||kt(e,"get",o),s))return a;if(Ce(a)){const l=i&&Nc(o)?a:a.value;return r&&Ne(l)?Zl(l):l}return Ne(a)?r?Zl(a):Hc(a):a}}class Zh extends Qh{constructor(e=!1){super(!1,e)}set(e,o,n,r){let s=e[o];const i=se(e)&&Nc(o);if(!this._isShallow){const d=qo(s);if(!to(n)&&!qo(n)&&(s=Ae(s),n=Ae(n)),!i&&Ce(s)&&!Ce(n))return d||(s.value=n),!0}const a=i?Number(o)<e.length:_e(e,o),l=Reflect.set(e,o,n,Ce(e)?e:r);return e===Ae(r)&&l&&(a?Mo(n,s)&&hn(e,"set",o,n):hn(e,"add",o,n)),l}deleteProperty(e,o){const n=_e(e,o);e[o];const r=Reflect.deleteProperty(e,o);return r&&n&&hn(e,"delete",o,void 0),r}has(e,o){const n=Reflect.has(e,o);return(!ko(o)||!Yh.has(o))&&kt(e,"has",o),n}ownKeys(e){return kt(e,"iterate",se(e)?"length":mr),Reflect.ownKeys(e)}}class zg extends Qh{constructor(e=!1){super(!0,e)}set(e,o){return!0}deleteProperty(e,o){return!0}}const Mg=new Zh,Lg=new zg,Hg=new Zh(!0);const Ql=t=>t,Ii=t=>Reflect.getPrototypeOf(t);function Dg(t,e,o){return function(...n){const r=this.__v_raw,s=Ae(r),i=Ln(s),a=t==="entries"||t===Symbol.iterator&&i,l=t==="keys"&&i,d=r[t](...n),c=o?Ql:e?jn:ro;return!e&&kt(s,"iterate",l?Yl:mr),ot(Object.create(d),{next(){const{value:p,done:v}=d.next();return v?{value:p,done:v}:{value:a?[c(p[0]),c(p[1])]:c(p),done:v}}})}}function Ti(t){return function(...e){return t==="delete"?!1:t==="clear"?void 0:this}}function Rg(t,e){const o={get(r){const s=this.__v_raw,i=Ae(s),a=Ae(r);t||(Mo(r,a)&&kt(i,"get",r),kt(i,"get",a));const{has:l}=Ii(i),d=e?Ql:t?jn:ro;if(l.call(i,r))return d(s.get(r));if(l.call(i,a))return d(s.get(a));s!==i&&s.get(r)},get size(){const r=this.__v_raw;return!t&&kt(Ae(r),"iterate",mr),r.size},has(r){const s=this.__v_raw,i=Ae(s),a=Ae(r);return t||(Mo(r,a)&&kt(i,"has",r),kt(i,"has",a)),r===a?s.has(r):s.has(r)||s.has(a)},forEach(r,s){const i=this,a=i.__v_raw,l=Ae(a),d=e?Ql:t?jn:ro;return!t&&kt(l,"iterate",mr),a.forEach((c,p)=>r.call(s,d(c),d(p),i))}};return ot(o,t?{add:Ti("add"),set:Ti("set"),delete:Ti("delete"),clear:Ti("clear")}:{add(r){const s=Ae(this),i=Ii(s),a=Ae(r),l=!e&&!to(r)&&!qo(r)?a:r;return i.has.call(s,l)||Mo(r,l)&&i.has.call(s,r)||Mo(a,l)&&i.has.call(s,a)||(s.add(l),hn(s,"add",l,l)),this},set(r,s){!e&&!to(s)&&!qo(s)&&(s=Ae(s));const i=Ae(this),{has:a,get:l}=Ii(i);let d=a.call(i,r);d||(r=Ae(r),d=a.call(i,r));const c=l.call(i,r);return i.set(r,s),d?Mo(s,c)&&hn(i,"set",r,s):hn(i,"add",r,s),this},delete(r){const s=Ae(this),{has:i,get:a}=Ii(s);let l=i.call(s,r);l||(r=Ae(r),l=i.call(s,r)),a&&a.call(s,r);const d=s.delete(r);return l&&hn(s,"delete",r,void 0),d},clear(){const r=Ae(this),s=r.size!==0,i=r.clear();return s&&hn(r,"clear",void 0,void 0),i}}),["keys","values","entries",Symbol.iterator].forEach(r=>{o[r]=Dg(r,t,e)}),o}function Lc(t,e){const o=Rg(t,e);return(n,r,s)=>r==="__v_isReactive"?!t:r==="__v_isReadonly"?t:r==="__v_isShallow"?e:r==="__v_raw"?n:Reflect.get(_e(o,r)&&r in n?o:n,r,s)}const Vg={get:Lc(!1,!1)},Ug={get:Lc(!1,!0)},jg={get:Lc(!0,!1)};const ef=new WeakMap,tf=new WeakMap,of=new WeakMap,Wg=new WeakMap;function qg(t){switch(t){case"Object":case"Array":return 1;case"Map":case"Set":case"WeakMap":case"WeakSet":return 2;default:return 0}}function Hc(t){return qo(t)?t:Dc(t,!1,Mg,Vg,ef)}function Gg(t){return Dc(t,!1,Hg,Ug,tf)}function Zl(t){return Dc(t,!0,Lg,jg,of)}function Dc(t,e,o,n,r){if(!Ne(t)||t.__v_raw&&!(e&&t.__v_isReactive)||t.__v_skip||!Object.isExtensible(t))return t;const s=r.get(t);if(s)return s;const i=qg(bg(t));if(i===0)return t;const a=new Proxy(t,i===2?n:o);return r.set(t,a),a}function Hn(t){return qo(t)?Hn(t.__v_raw):!!(t&&t.__v_isReactive)}function qo(t){return!!(t&&t.__v_isReadonly)}function to(t){return!!(t&&t.__v_isShallow)}function Rc(t){return t?!!t.__v_raw:!1}function Ae(t){const e=t&&t.__v_raw;return e?Ae(e):t}function Kg(t){return!_e(t,"__v_skip")&&Object.isExtensible(t)&&Mh(t,"__v_skip",!0),t}const ro=t=>Ne(t)?Hc(t):t,jn=t=>Ne(t)?Zl(t):t;function Ce(t){return t?t.__v_isRef===!0:!1}function H(t){return Xg(t,!1)}function Xg(t,e){return Ce(t)?t:new Jg(t,e)}class Jg{constructor(e,o){this.dep=new Mc,this.__v_isRef=!0,this.__v_isShallow=!1,this._rawValue=o?e:Ae(e),this._value=o?e:ro(e),this.__v_isShallow=o}get value(){return this.dep.track(),this._value}set value(e){const o=this._rawValue,n=this.__v_isShallow||to(e)||qo(e);e=n?e:Ae(e),Mo(e,o)&&(this._rawValue=e,this._value=n?e:ro(e),this.dep.trigger())}}function f(t){return Ce(t)?t.value:t}const Yg={get:(t,e,o)=>e==="__v_raw"?t:f(Reflect.get(t,e,o)),set:(t,e,o,n)=>{const r=t[e];return Ce(r)&&!Ce(o)?(r.value=o,!0):Reflect.set(t,e,o,n)}};function nf(t){return Hn(t)?t:new Proxy(t,Yg)}class Qg{constructor(e,o,n){this.fn=e,this.setter=o,this._value=void 0,this.dep=new Mc(this),this.__v_isRef=!0,this.deps=void 0,this.depsTail=void 0,this.flags=16,this.globalVersion=Gs-1,this.next=void 0,this.effect=this,this.__v_isReadonly=!o,this.isSSR=n}notify(){if(this.flags|=16,!(this.flags&8)&&De!==this)return jh(this,!0),!0}get value(){const e=this.dep.track();return Gh(this),e&&(e.version=this.dep.version),this._value}set value(e){this.setter&&this.setter(e)}}function Zg(t,e,o=!1){let n,r;return pe(t)?n=t:(n=t.get,r=t.set),new Qg(n,r,o)}const Ni={},ea=new WeakMap;let ar;function eb(t,e=!1,o=ar){if(o){let n=ea.get(o);n||ea.set(o,n=[]),n.push(t)}}function tb(t,e,o=Me){const{immediate:n,deep:r,once:s,scheduler:i,augmentJob:a,call:l}=o,d=P=>r?P:to(P)||r===!1||r===0?fn(P,1):fn(P);let c,p,v,w,A=!1,N=!1;if(Ce(t)?(p=()=>t.value,A=to(t)):Hn(t)?(p=()=>d(t),A=!0):se(t)?(N=!0,A=t.some(P=>Hn(P)||to(P)),p=()=>t.map(P=>{if(Ce(P))return P.value;if(Hn(P))return d(P);if(pe(P))return l?l(P,2):P()})):pe(t)?e?p=l?()=>l(t,2):t:p=()=>{if(v){jo();try{v()}finally{Wo()}}const P=ar;ar=c;try{return l?l(t,3,[w]):t(w)}finally{ar=P}}:p=Do,e&&r){const P=p,J=r===!0?1/0:r;p=()=>fn(P(),J)}const M=Ig(),ee=()=>{c.stop(),M&&M.active&&Tc(M.effects,c)};if(s&&e){const P=e;e=(...J)=>{try{return P(...J)}finally{ee()}}}let Z=N?new Array(t.length).fill(Ni):Ni;const Y=P=>{if(!(!(c.flags&1)||!c.dirty&&!P))if(e){const J=c.run();if(P||r||A||(N?J.some((ae,X)=>Mo(ae,Z[X])):Mo(J,Z))){const ae=ar;jo();try{v&&v(),ar=c;const X=[J,Z===Ni?void 0:N&&Z[0]===Ni?[]:Z,w];Z=J,l?l(e,3,X):e(...X)}finally{ar=ae,Wo()}}}else c.run()};return a&&a(Y),c=new Vh(p),c.scheduler=i?()=>i(Y,!1):Y,w=P=>eb(P,!1,c),v=c.onStop=()=>{const P=ea.get(c);if(P){if(l)l(P,4);else for(const J of P)J();ea.delete(c)}},e?n?Y(!0):Z=c.run():i?i(Y.bind(null,!0),!0):c.run(),ee.pause=c.pause.bind(c),ee.resume=c.resume.bind(c),ee.stop=ee,ee}function fn(t,e=1/0,o){if(e<=0||!Ne(t)||t.__v_skip||(o=o||new Map,(o.get(t)||0)>=e))return t;if(o.set(t,e),e--,Ce(t))fn(t.value,e,o);else if(se(t))for(let n=0;n<t.length;n++)fn(t[n],e,o);else if(Qr(t)||Ln(t))t.forEach(n=>{fn(n,e,o)});else if(Oh(t)){for(const n in t)fn(t[n],e,o);for(const n of Object.getOwnPropertySymbols(t))Object.prototype.propertyIsEnumerable.call(t,n)&&fn(t[n],e,o)}return t}/**
* @vue/runtime-core v3.5.46
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/function gi(t,e,o,n){try{return n?t(...n):t()}catch(r){Da(r,e,o)}}function so(t,e,o,n){if(pe(t)){const r=gi(t,e,o,n);return r&&Fh(r)&&r.catch(s=>{Da(s,e,o,void 0,!0)}),r}if(se(t)){const r=[];for(let s=0;s<t.length;s++)r.push(so(t[s],e,o,n));return r}}function Da(t,e,o,n=!0,r=!1){const s=e?e.vnode:null,{errorHandler:i,throwUnhandledErrorInProduction:a}=e&&e.appContext.config||Me;if(e){let l=e.parent;const d=e.proxy,c=`https://vuejs.org/error-reference/#runtime-${o}`;for(;l;){const p=l.ec;if(p&&!l.isUnmounted&&(!r||l.scope.active)){for(let v=0;v<p.length;v++)if(p[v](t,d,c)===!1)return}l=l.parent}if(i){jo(),gi(i,null,10,[t,d,c]),Wo();return}}ob(t,o,s,n,a)}function ob(t,e,o,n=!0,r=!1){if(r)throw t;console.error(t)}const It=[];let fo=-1;const Eo=[];let En=null,Hr=0;const rf=Promise.resolve();let ta=null;function Vc(t){const e=ta||rf;return t?e.then(this?t.bind(this):t):e}function nb(t){let e=fo+1,o=It.length;for(;e<o;){const n=e+o>>>1,r=It[n],s=Xs(r);s<t||s===t&&r.flags&2?e=n+1:o=n}return e}function Ra(t){if(!(t.flags&1)){const e=Xs(t),o=It[It.length-1];!o||!(t.flags&2)&&e>=Xs(o)?It.push(t):It.splice(nb(e),0,t),t.flags|=1,sf()}}function sf(){ta||(ta=rf.then(cf))}function rb(t){if(!se(t))En&&t.id===-1?En.splice(Hr+1,0,t):t.flags&1||(Eo.push(t),t.flags|=1);else for(let e=0;e<t.length;e++)Eo.push(t[e]);sf()}function af(t,e,o,n=fo+1){for(;n<It.length;n++){const r=It[n];if(r&&r.flags&2){if(t&&r.id!==t.uid||e!==void 0&&!(r.id>=e))continue;It.splice(n,1),n=t?n-1:fo,r.flags&4&&(r.flags&=-2),r(),r.flags&4||(r.flags&=-2)}}}function lf(t,e,o=0){if(Eo.length){let n=Eo,r=0;if(e){n=[];for(let i=0;i<Eo.length;i++){const a=Eo[i];(a.i!==void 0?!a.i||a.i.uid<o:e.has(a))?Eo[r++]=a:n.push(a)}}const s=[...new Set(n)].sort((i,a)=>Xs(i)-Xs(a));if(Eo.length=r,En){for(let i=0;i<s.length;i++)En.push(s[i]);return}for(En=s,Hr=0;Hr<En.length;Hr++){const i=En[Hr];i.flags&4&&(i.flags&=-2),i.flags&8||i(),i.flags&=-2}En=null,Hr=0}}let vl=!1;function sb(t,e){if(vl){t();return}const o=e===void 0?void 0:new Set(Eo);t(),vl=!0;try{af(void 0,e),lf(void 0,o,e)}finally{vl=!1}}const Xs=t=>t.id==null?t.flags&2?-1:1/0:t.id;function cf(t){try{for(fo=0;fo<It.length;fo++){const e=It[fo];e&&!(e.flags&8)&&(e.flags&4&&(e.flags&=-2),gi(e,e.i,e.i?15:14),e.flags&4||(e.flags&=-2))}}finally{for(;fo<It.length;fo++){const e=It[fo];e&&(e.flags&=-2)}fo=-1,It.length=0,lf(),ta=null,(It.length||Eo.length)&&cf()}}let wt=null,df=null;function oa(t){const e=wt;return wt=t,df=t&&t.type.__scopeId||null,e}function Vo(t,e=wt,o){if(!e||t._n)return t;const n=(...r)=>{n._d&&ia(-1);const s=oa(e),i=yn.length;let a;try{a=t(...r)}finally{for(let l=yn.length;l>i;l--)Wc();oa(s),n._d&&ia(1)}return a};return n._n=!0,n._c=!0,n._d=!0,n}function Os(t,e){if(wt===null)return t;const o=qa(wt),n=t.dirs||(t.dirs=[]);for(let r=0;r<e.length;r++){let[s,i,a,l=Me]=e[r];s&&(pe(s)&&(s={mounted:s,updated:s}),s.deep&&fn(i),n.push({dir:s,instance:o,value:i,oldValue:void 0,arg:a,modifiers:l}))}return t}function or(t,e,o,n){let r=t;if(n==="beforeMount")t._mount=t;else if(n==="beforeUpdate"){const a=e&&e._mount;a&&(a._latest=t,t._mount=a)}else if(n==="mounted"){const a=t._latest;t._mount=t._latest=void 0,a&&(r=a,a._mount=void 0)}const s=r.dirs,i=e&&e.dirs;for(let a=0;a<s.length;a++){let l=s[a];i?l.oldValue=i[a].value:n==="mounted"&&l.oldValue!==void 0&&(l=ot({},l,{oldValue:void 0}));let d=l.dir[n];d&&(jo(),so(d,o,8,[t.el,l,r,e]),Wo())}}function ib(t,e){if(Tt){let o=Tt.provides;const n=Tt.parent&&Tt.parent.provides;n===o&&(o=Tt.provides=Object.create(n)),o[t]=e}}function Wi(t,e,o=!1){const n=Df();if(n||Wr){let r=Wr?Wr._context.provides:n?n.parent==null||n.ce?n.vnode.appContext&&n.vnode.appContext.provides:n.parent.provides:void 0;if(r&&t in r)return r[t];if(arguments.length>1)return o&&pe(e)?e.call(n&&n.proxy):e}}const ab=Symbol.for("v-scx"),lb=()=>Wi(ab);function mn(t,e,o){return uf(t,e,o)}function uf(t,e,o=Me){const{immediate:n,deep:r,flush:s,once:i}=o,a=ot({},o),l=e&&n||!e&&s!=="post";let d;if(ei){if(s==="sync"){const w=lb();d=w.__watcherHandles||(w.__watcherHandles=[])}else if(!l){const w=()=>{};return w.stop=Do,w.resume=Do,w.pause=Do,w}}const c=Tt;a.call=(w,A,N)=>so(w,c,A,N);let p=!1;s==="post"?a.scheduler=w=>{w.i=c,Pt(w,c&&c.suspense)}:s!=="sync"&&(p=!0,a.scheduler=(w,A)=>{A?w():Ra(w)}),a.augmentJob=w=>{e&&(w.flags|=4),p&&(w.flags|=2,c&&(w.id=c.uid,w.i=c))};const v=tb(t,e,a);return ei&&(d?d.push(v):l&&v()),v}function cb(t,e,o){const n=this.proxy,r=Ke(t)?t.includes(".")?hf(n,t):()=>n[t]:t.bind(n,n);let s;pe(e)?s=e:(s=e.handler,o=e);const i=vi(this),a=uf(r,s.bind(n),o);return i(),a}function hf(t,e){const o=e.split(".");return()=>{let n=t;for(let r=0;r<o.length&&n;r++)n=n[o[r]];return n}}const db=Symbol("_vte"),Va=t=>t.__isTeleport,Ut=Symbol("_leaveCb"),ws=Symbol("_enterCb");function ub(){const t={isMounted:!1,isLeaving:!1,isUnmounting:!1,leavingVNodes:new Map};return ds(()=>{t.isMounted=!0}),bi(()=>{t.isUnmounting=!0}),t}const Yt=[Function,Array],ff={mode:String,appear:Boolean,persisted:Boolean,onBeforeEnter:Yt,onEnter:Yt,onAfterEnter:Yt,onEnterCancelled:Yt,onBeforeLeave:Yt,onLeave:Yt,onAfterLeave:Yt,onLeaveCancelled:Yt,onBeforeAppear:Yt,onAppear:Yt,onAfterAppear:Yt,onAppearCancelled:Yt},hb={name:"BaseTransition",props:ff,setup(t,{slots:e}){const o=Df(),n=ub();return()=>{const r=e.default&&bf(e.default(),!0),s=r&&r.length?pf(r):o.subTree?ie():void 0;if(!s)return;const i=Ae(t),{mode:a}=i;if(n.isLeaving)return ml(s);const l=na(s);if(!l)return ml(s);const d=ec(l,i,n,o);l.type!==pt&&yr(l,d);let c=o.subTree&&na(o.subTree);if(c&&c.type!==pt&&!dr(c,l)&&Js(o.subTree)){let p=ec(c,i,n,o);if(yr(c,p),a==="out-in"&&l.type!==pt)return n.isLeaving=!0,p.afterLeave=()=>{if(n.isLeaving=!1,!(o.job.flags&8))if(o.effect.flags&2){const v=()=>{o.job.flags&8||o.update()};v.i=o,Ra(v)}else o.update();delete p.afterLeave,c=void 0},ml(s);a==="in-out"&&l.type!==pt?p.delayLeave=(v,w,A)=>{const N=gf(n,c);N[String(c.key)]=c,v[Ut]=()=>{w(),v[Ut]=void 0,delete d.delayedLeave,c=void 0},d.delayedLeave=()=>{A(),delete d.delayedLeave,c=void 0}}:c=void 0}else c&&(c=void 0);return s}}};function pf(t){let e=t[0];if(t.length>1){for(const o of t)if(o.type!==pt){e=o;break}}return e}const fb=hb;function gf(t,e){const{leavingVNodes:o}=t;let n=o.get(e.type);return n||(n=Object.create(null),o.set(e.type,n)),n}function ec(t,e,o,n){const{appear:r,mode:s,persisted:i=!1,onBeforeEnter:a,onEnter:l,onAfterEnter:d,onEnterCancelled:c,onBeforeLeave:p,onLeave:v,onAfterLeave:w,onLeaveCancelled:A,onBeforeAppear:N,onAppear:M,onAfterAppear:ee,onAppearCancelled:Z}=e,Y=String(t.key),P=gf(o,t),J=(G,oe)=>{G&&so(G,n,9,oe)},ae=(G,oe)=>{const le=oe[1];J(G,oe),se(G)?G.every(we=>we.length<=1)&&le():G.length<=1&&le()},X={mode:s,persisted:i,beforeEnter(G){let oe=a;if(!o.isMounted)if(r)oe=N||a;else return;G[Ut]&&G[Ut](!0);const le=P[Y];if(le&&dr(t,le)){let we=le.el[Ut];if(!we){const F=Js(le);we=F&&F.el[Ut]}we&&we()}J(oe,[G])},enter(G){if(G[Ut]){X.delayedLeave&&X.delayedLeave();return}let oe=l,le=d,we=c;if(!o.isMounted)if(r)oe=M||l,le=ee||d,we=Z||c;else return;let F=!1;G[ws]=be=>{F||(F=!0,be?J(we,[G]):J(le,[G]),X.delayedLeave&&X.delayedLeave(),G[ws]=void 0)};const re=G[ws].bind(null,!1);oe?ae(oe,[G,re]):re()},leave(G,oe){const le=String(t.key);if(G[ws]&&G[ws](!0),o.isUnmounting)return oe();J(p,[G]);let we=!1;G[Ut]=re=>{we||(we=!0,oe(),re?J(A,[G]):J(w,[G]),G[Ut]=void 0,P[le]===t&&delete P[le])};const F=G[Ut].bind(null,!1);P[le]=t,v?ae(v,[G,F]):F()},clone(G){const oe=ec(G,e,o,n);return oe.afterLeave=()=>{X.afterLeave&&X.afterLeave()},oe.delayLeave=(le,we,F)=>{X.delayLeave?X.delayLeave(le,we,F):F()},oe.delayedLeave=()=>{X.delayedLeave&&X.delayedLeave()},oe}};return X}function ml(t){if(Ua(t))return t=Wn(t),t.children=null,t}function na(t){if(!Ua(t))return Va(t.type)&&t.children?pf(t.children):t;if(t.component)return t.component.subTree;const{shapeFlag:e,children:o}=t;if(o){if(e&16)return o[0];if(e&32&&pe(o.default))return o.default()}}function yr(t,e){if(t.shapeFlag&6&&t.component){t.transition=e;const o=t.component.subTree;yr(Va(o.type)&&na(o)||o,e)}else if(t.shapeFlag&128){const o=t.suspense;if(o){const n=o.isHydrating?o.pendingBranch:o.activeBranch;n&&yr(n,e.clone(n))}else t.ssContent.transition=e.clone(t.ssContent),t.ssFallback.transition=e.clone(t.ssFallback)}else if(t.transition=e,t.type===$e&&se(t.children)){const o=xf(t.children,!1);o&&yr(o,e)}}function bf(t,e=!1,o){let n=[],r=0;for(let s=0;s<t.length;s++){let i=t[s];const a=o==null?i.key:String(o)+String(i.key!=null?i.key:s);i.type===$e?(i.patchFlag&128&&r++,n=n.concat(bf(i.children,e,a))):(e||i.type!==pt)&&n.push(a!=null?Wn(i,{key:a}):i)}if(r>1)for(let s=0;s<n.length;s++)n[s].patchFlag=-2;return n}function Js(t){if(t.component)return Js(t.component.subTree);if(t.type===$e){const e=se(t.children)&&xf(t.children,!1);return e?Js(e):void 0}if(t.type!==pt)return t}function We(t,e){return pe(t)?ot({name:t.name},e,{setup:t}):t}function vf(t){t.ids=[t.ids[0]+t.ids[2]+++"-",0,0]}function ou(t,e){let o;return!!((o=Object.getOwnPropertyDescriptor(t,e))&&!o.configurable)}const ra=new WeakMap;function zs(t,e,o,n,r=!1){if(se(t)){t.forEach((N,M)=>zs(N,e&&(se(e)?e[M]:e),o,n,r));return}if(jr(n)&&!r){n.shapeFlag&512&&n.type.__asyncResolved&&n.component.subTree.component&&zs(t,e,o,n.component.subTree);return}const s=n.shapeFlag&4?qa(n.component):n.el,i=r?null:s,{i:a,r:l}=t,d=e&&e.r,c=a.refs===Me?a.refs={}:a.refs,p=a.setupState,v=Ae(p),w=p===Me?Nh:N=>ou(c,N)?!1:_e(v,N),A=(N,M)=>!(M&&ou(c,M));if(d!=null&&d!==l){if(nu(e),Ke(d))c[d]=null,w(d)&&(p[d]=null);else if(Ce(d)){const N=e;A(d,N.k)&&(d.value=null),N.k&&(c[N.k]=null)}}if(pe(l))gi(l,a,12,[i,c]);else{const N=Ke(l),M=Ce(l);if(N||M){const ee=()=>{if(t.f){const Z=N?w(l)?p[l]:c[l]:A()||!t.k?l.value:c[t.k];if(r)se(Z)&&Tc(Z,s);else if(se(Z))Z.includes(s)||Z.push(s);else if(N)c[l]=[s],w(l)&&(p[l]=c[l]);else{const Y=[s];A(l,t.k)&&(l.value=Y),t.k&&(c[t.k]=Y)}}else N?(c[l]=i,w(l)&&(p[l]=i)):M&&(A(l,t.k)&&(l.value=i),t.k&&(c[t.k]=i))};if(i){const Z=()=>{ee(),ra.delete(t)};Z.id=-1,ra.set(t,Z),Pt(Z,o)}else nu(t),ee()}}}function nu(t){const e=ra.get(t);e&&(e.flags|=8,ra.delete(t))}La().requestIdleCallback;La().cancelIdleCallback;const jr=t=>!!t.type.__asyncLoader,Ua=t=>t.type.__isKeepAlive;function pb(t,e){mf(t,"a",e)}function gb(t,e){mf(t,"da",e)}function mf(t,e,o=Tt){const n=t.__wdc||(t.__wdc=()=>{let r=o;for(;r;){if(r.isDeactivated)return;r=r.parent}return t()});if(Ys(e,n,o),o){let r=o.parent;for(;r&&r.parent;)Ua(r.parent.vnode)&&bb(n,e,o,r),r=r.parent}}function bb(t,e,o,n){const r=Ys(e,t,n,!0),s=Ys("um",()=>Tc(n[e],r),o);s.flags=16}function Ys(t,e,o=Tt,n=!1){if(o){const r=o[t]||(o[t]=[]),s=e.__weh||(e.__weh=(...i)=>{jo();const a=vi(o),l=so(e,o,t,i);return a(),Wo(),l});return n?r.unshift(s):r.push(s),s}}const Pn=t=>(e,o=Tt)=>{(!ei||t==="sp")&&Ys(t,(...n)=>e(...n),o)},vb=Pn("bm"),ds=Pn("m"),mb=Pn("bu"),yb=Pn("u"),bi=Pn("bum"),kb=Pn("um"),wb=Pn("sp"),$b=Pn("rtg"),Sb=Pn("rtc");function xb(t,e=Tt){Ys("ec",t,e)}const _b=Symbol.for("v-ndc");function mo(t,e,o,n){let r;const s=o,i=se(t);if(i||Ke(t)){const a=i&&Hn(t);let l=!1,d=!1;a&&(l=!to(t),d=qo(t),t=Ha(t)),r=new Array(t.length);for(let c=0,p=t.length;c<p;c++)r[c]=e(l?d?jn(ro(t[c])):ro(t[c]):t[c],c,void 0,s)}else if(typeof t=="number")if(!Number.isInteger(t)||t<0)r=[];else{r=new Array(t);for(let a=0;a<t;a++)r[a]=e(a+1,a,void 0,s)}else if(Ne(t))if(t[Symbol.iterator])r=Array.from(t,(a,l)=>e(a,l,void 0,s));else{const a=Object.keys(t);r=new Array(a.length);for(let l=0,d=a.length;l<d;l++){const c=a[l];r[l]=e(t[c],c,l,s)}}else r=[];return r}function Cb(t,e,o,n,r,s){if(o==null&&(o={}),wt.ce||wt.parent&&jr(wt.parent)&&wt.parent.ce){const d=o,c=Object.keys(d).length>0;return y(),Ue($e,null,[T("slot",d,n)],c?-2:64)}let i=t[e];i&&i._c&&(i._d=!1);const a=yn.length;y();let l;try{const d=i&&yf(i(o)),c=o.key||s||d&&d.key;l=Ue($e,{key:(c&&!ko(c)?c:`_${e}`)+(!d&&n?"_fb":"")},d||(n?n():[]),d&&t._===1?64:-2)}catch(d){for(let c=yn.length;c>a;c--)Wc();throw d}finally{i&&i._c&&(i._d=!0)}return l}function yf(t){return t.some(e=>Zr(e)?!(e.type===pt||e.type===$e&&!yf(e.children)):!0)?t:null}const tc=t=>t?Rf(t)?qa(t):tc(t.parent):null,Ms=ot(Object.create(null),{$:t=>t,$el:t=>t.vnode.el,$data:t=>t.data,$props:t=>t.props,$attrs:t=>t.attrs,$slots:t=>t.slots,$refs:t=>t.refs,$parent:t=>tc(t.parent),$root:t=>tc(t.root),$host:t=>t.ce,$emit:t=>t.emit,$options:t=>wf(t),$forceUpdate:t=>t.f||(t.f=()=>{Ra(t.update)}),$nextTick:t=>t.n||(t.n=Vc.bind(t.proxy)),$watch:t=>cb.bind(t)}),yl=(t,e)=>t!==Me&&!t.__isScriptSetup&&_e(t,e),Bb={get({_:t},e){if(e==="__v_skip")return!0;const{ctx:o,setupState:n,data:r,props:s,accessCache:i,type:a,appContext:l}=t;if(e[0]!=="$"){const v=i[e];if(v!==void 0)switch(v){case 1:return n[e];case 2:return r[e];case 4:return o[e];case 3:return s[e]}else{if(yl(n,e))return i[e]=1,n[e];if(r!==Me&&_e(r,e))return i[e]=2,r[e];if(_e(s,e))return i[e]=3,s[e];if(o!==Me&&_e(o,e))return i[e]=4,o[e];oc&&(i[e]=0)}}const d=Ms[e];let c,p;if(d)return e==="$attrs"&&kt(t.attrs,"get",""),d(t);if((c=a.__cssModules)&&(c=c[e]))return c;if(o!==Me&&_e(o,e))return i[e]=4,o[e];if(p=l.config.globalProperties,_e(p,e))return p[e]},set({_:t},e,o){const{data:n,setupState:r,ctx:s}=t;return yl(r,e)?(r[e]=o,!0):n!==Me&&_e(n,e)?(n[e]=o,!0):_e(t.props,e)||e[0]==="$"&&e.slice(1)in t?!1:(s[e]=o,!0)},has({_:{data:t,setupState:e,accessCache:o,ctx:n,appContext:r,props:s,type:i}},a){let l;return!!(o[a]||t!==Me&&a[0]!=="$"&&_e(t,a)||yl(e,a)||_e(s,a)||_e(n,a)||_e(Ms,a)||_e(r.config.globalProperties,a)||(l=i.__cssModules)&&l[a])},defineProperty(t,e,o){return o.get!=null?t._.accessCache[e]=0:_e(o,"value")&&this.set(t,e,o.value,null),Reflect.defineProperty(t,e,o)}};function ru(t){return se(t)?t.reduce((e,o)=>(e[o]=null,e),{}):t}let oc=!0;function Ab(t){const e=wf(t),o=t.proxy,n=t.ctx;oc=!1,e.beforeCreate&&su(e.beforeCreate,t,"bc");const{data:r,computed:s,methods:i,watch:a,provide:l,inject:d,created:c,beforeMount:p,mounted:v,beforeUpdate:w,updated:A,activated:N,deactivated:M,beforeDestroy:ee,beforeUnmount:Z,destroyed:Y,unmounted:P,render:J,renderTracked:ae,renderTriggered:X,errorCaptured:G,serverPrefetch:oe,expose:le,inheritAttrs:we,components:F,directives:re,filters:be}=e;if(d&&Pb(d,n,null),i)for(const U in i){const Se=i[U];pe(Se)&&(n[U]=Se.bind(o))}if(r){const U=r.call(o,o);Ne(U)&&(t.data=Hc(U))}if(oc=!0,s)for(const U in s){const Se=s[U],lt=pe(Se)?Se.bind(o,o):pe(Se.get)?Se.get.bind(o,o):Do,Co=!pe(Se)&&pe(Se.set)?Se.set.bind(o):Do,tn=ue({get:lt,set:Co});Object.defineProperty(n,U,{enumerable:!0,configurable:!0,get:()=>tn.value,set:Dt=>tn.value=Dt})}if(a)for(const U in a)kf(a[U],n,o,U);if(l){const U=pe(l)?l.call(o):l;Reflect.ownKeys(U).forEach(Se=>{ib(Se,U[Se])})}c&&su(c,t,"c");function Q(U,Se){se(Se)?Se.forEach(lt=>U(lt.bind(o))):Se&&U(Se.bind(o))}if(Q(vb,p),Q(ds,v),Q(mb,w),Q(yb,A),Q(pb,N),Q(gb,M),Q(xb,G),Q(Sb,ae),Q($b,X),Q(bi,Z),Q(kb,P),Q(wb,oe),se(le))if(le.length){const U=t.exposed||(t.exposed={});le.forEach(Se=>{Object.defineProperty(U,Se,{get:()=>o[Se],set:lt=>o[Se]=lt,enumerable:!0})})}else t.exposed||(t.exposed={});J&&t.render===Do&&(t.render=J),we!=null&&(t.inheritAttrs=we),F&&(t.components=F),re&&(t.directives=re),oe&&vf(t)}function Pb(t,e,o=Do){se(t)&&(t=nc(t));for(const n in t){const r=t[n];let s;Ne(r)?"default"in r?s=Wi(r.from||n,r.default,!0):s=Wi(r.from||n):s=Wi(r),Ce(s)?Object.defineProperty(e,n,{enumerable:!0,configurable:!0,get:()=>s.value,set:i=>s.value=i}):e[n]=s}}function su(t,e,o){so(se(t)?t.map(n=>n.bind(e.proxy)):t.bind(e.proxy),e,o)}function kf(t,e,o,n){let r=n.includes(".")?hf(o,n):()=>o[n];if(Ke(t)){const s=e[t];pe(s)&&mn(r,s)}else if(pe(t))mn(r,t.bind(o));else if(Ne(t))if(se(t))t.forEach(s=>kf(s,e,o,n));else{const s=pe(t.handler)?t.handler.bind(o):e[t.handler];pe(s)&&mn(r,s,t)}}function wf(t){const e=t.type,{mixins:o,extends:n}=e,{mixins:r,optionsCache:s,config:{optionMergeStrategies:i}}=t.appContext,a=s.get(e);let l;return a?l=a:!r.length&&!o&&!n?l=e:(l={},r.length&&r.forEach(d=>sa(l,d,i,!0)),sa(l,e,i)),Ne(e)&&s.set(e,l),l}function sa(t,e,o,n=!1){const{mixins:r,extends:s}=e;s&&sa(t,s,o,!0),r&&r.forEach(i=>sa(t,i,o,!0));for(const i in e)if(!(n&&i==="expose")){const a=Ib[i]||o&&o[i];t[i]=a?a(t[i],e[i]):e[i]}return t}const Ib={data:iu,props:au,emits:au,methods:As,computed:As,beforeCreate:At,created:At,beforeMount:At,mounted:At,beforeUpdate:At,updated:At,beforeDestroy:At,beforeUnmount:At,destroyed:At,unmounted:At,activated:At,deactivated:At,errorCaptured:At,serverPrefetch:At,components:As,directives:As,watch:Nb,provide:iu,inject:Tb};function iu(t,e){return e?t?function(){return ot(pe(t)?t.call(this,this):t,pe(e)?e.call(this,this):e)}:e:t}function Tb(t,e){return As(nc(t),nc(e))}function nc(t){if(se(t)){const e={};for(let o=0;o<t.length;o++)e[t[o]]=t[o];return e}return t}function At(t,e){return t?[...new Set([].concat(t,e))]:e}function As(t,e){return t?ot(Object.create(null),t,e):e}function au(t,e){return t?se(t)&&se(e)?[...new Set([...t,...e])]:ot(Object.create(null),ru(t),ru(e??{})):e}function Nb(t,e){if(!t)return e;if(!e)return t;const o=ot(Object.create(null),t);for(const n in e)o[n]=At(t[n],e[n]);return o}function $f(){return{app:null,config:{isNativeTag:Nh,performance:!1,globalProperties:{},optionMergeStrategies:{},errorHandler:void 0,warnHandler:void 0,compilerOptions:{}},mixins:[],components:{},directives:{},provides:Object.create(null),optionsCache:new WeakMap,propsCache:new WeakMap,emitsCache:new WeakMap}}let Fb=0;function Eb(t,e){return function(n,r=null){pe(n)||(n=ot({},n)),r!=null&&!Ne(r)&&(r=null);const s=$f(),i=new WeakSet,a=[];let l=!1;const d=s.app={_uid:Fb++,_component:n,_props:r,_container:null,_context:s,_instance:null,version:hv,get config(){return s.config},set config(c){},use(c,...p){return i.has(c)||(c&&pe(c.install)?(i.add(c),c.install(d,...p)):pe(c)&&(i.add(c),c(d,...p))),d},mixin(c){return s.mixins.includes(c)||s.mixins.push(c),d},component(c,p){return p?(s.components[c]=p,d):s.components[c]},directive(c,p){return p?(s.directives[c]=p,d):s.directives[c]},mount(c,p,v){if(!l){const w=d._ceVNode||T(n,r);return w.appContext=s,v===!0?v="svg":v===!1&&(v=void 0),t(w,c,v),l=!0,d._container=c,c.__vue_app__=d,qa(w.component)}},onUnmount(c){a.push(c)},unmount(){l&&(so(a,d._instance,16),t(null,d._container),delete d._container.__vue_app__)},provide(c,p){return s.provides[c]=p,d},runWithContext(c){const p=Wr;Wr=d;try{return c()}finally{Wr=p}}};return d}}let Wr=null;const Ob=(t,e)=>e==="modelValue"||e==="model-value"?t.modelModifiers:t[`${e}Modifiers`]||t[`${bo(e)}Modifiers`]||t[`${Jn(e)}Modifiers`];function zb(t,e,...o){if(t.isUnmounted)return;const n=t.vnode.props||Me;let r=o;const s=e.startsWith("update:"),i=s&&Ob(n,e.slice(7));i&&(i.trim&&(r=o.map(c=>Ke(c)?c.trim():c)),i.number&&(r=r.map(Fc)));let a,l=n[a=hl(e)]||n[a=hl(bo(e))];!l&&s&&(l=n[a=hl(Jn(e))]),l&&so(l,t,6,r);const d=n[a+"Once"];if(d){if(!t.emitted)t.emitted={};else if(t.emitted[a])return;t.emitted[a]=!0,so(d,t,6,r)}}const Mb=new WeakMap;function Sf(t,e,o=!1){const n=o?Mb:e.emitsCache,r=n.get(t);if(r!==void 0)return r;const s=t.emits;let i={},a=!1;if(!pe(t)){const l=d=>{const c=Sf(d,e,!0);c&&(a=!0,ot(i,c))};!o&&e.mixins.length&&e.mixins.forEach(l),t.extends&&l(t.extends),t.mixins&&t.mixins.forEach(l)}return!s&&!a?(Ne(t)&&n.set(t,null),null):(se(s)?s.forEach(l=>i[l]=null):ot(i,s),Ne(t)&&n.set(t,i),i)}function ja(t,e){return!t||!Oa(e)?!1:(e=e.slice(2),e=e==="Once"?e:e.replace(/Once$/,""),_e(t,e[0].toLowerCase()+e.slice(1))||_e(t,Jn(e))||_e(t,e))}function lu(t){const{type:e,vnode:o,proxy:n,withProxy:r,propsOptions:[s],slots:i,attrs:a,emit:l,render:d,renderCache:c,props:p,data:v,setupState:w,ctx:A,inheritAttrs:N}=t,M=oa(t);let ee,Z;try{if(o.shapeFlag&4){const P=r||n,J=P;ee=Oo(d.call(J,P,c,p,w,v,A)),Z=a}else{const P=e;ee=Oo(P.length>1?P(p,{attrs:a,slots:i,emit:l}):P(p,null)),Z=e.props?a:Lb(a)}}catch(P){yn.length=0,Da(P,t,1),ee=T(pt)}let Y=ee;if(Z&&N!==!1){const P=Object.keys(Z),{shapeFlag:J}=Y;P.length&&J&7&&(s&&P.some(za)&&(Z=Hb(Z,s)),Y=Wn(Y,Z,!1,!0))}if(o.dirs&&(Y=Wn(Y,null,!1,!0),Y.dirs=Y.dirs?Y.dirs.concat(o.dirs):o.dirs),o.transition){const P=Va(Y.type)&&na(Y)||Y;yr(P,o.transition)}return ee=Y,oa(M),ee}function xf(t,e=!0){let o;for(let n=0;n<t.length;n++){const r=t[n];if(Zr(r)){if(r.type!==pt||r.children==="v-if"){if(o)return;o=r}}else return}return o}const Lb=t=>{let e;for(const o in t)(o==="class"||o==="style"||Oa(o))&&((e||(e={}))[o]=t[o]);return e},Hb=(t,e)=>{const o={};for(const n in t)(!za(n)||!(n.slice(9)in e))&&(o[n]=t[n]);return o};function Db(t,e,o){const{props:n,children:r,component:s}=t,{props:i,children:a,patchFlag:l}=e,d=s.emitsOptions;if(e.dirs||e.transition)return!0;if(o&&l>=0){if(l&1024)return!0;if(l&16)return n?cu(n,i,d):!!i;if(l&8){const c=e.dynamicProps;for(let p=0;p<c.length;p++){const v=c[p];if(_f(i,n,v)&&!ja(d,v))return!0}}}else return(r||a)&&(!a||!a.$stable)?!0:n===i?!1:n?i?cu(n,i,d):!0:!!i;return!1}function cu(t,e,o){const n=Object.keys(e);if(n.length!==Object.keys(t).length)return!0;for(let r=0;r<n.length;r++){const s=n[r];if(!_e(t,s)||_f(e,t,s)&&!ja(o,s))return!0}return!1}function _f(t,e,o){const n=t[o],r=e[o];return o==="style"&&Ne(n)&&Ne(r)?!cs(n,r):n!==r}function Rb({vnode:t,parent:e,suspense:o},n){for(;e;){const r=e.subTree;if(r.suspense&&r.suspense.activeBranch===t&&(r.suspense.vnode.el=r.el=n,t=r),r===t)(t=e.vnode).el=n,e=e.parent;else break}o&&o.activeBranch===t&&(o.vnode.el=n)}const Cf={},Bf=()=>Object.create(Cf),Af=t=>Object.getPrototypeOf(t)===Cf;function Vb(t,e,o,n=!1){const r={},s=Bf();t.propsDefaults=Object.create(null),Pf(t,e,r,s);for(const i in t.propsOptions[0])i in r||(r[i]=void 0);o?t.props=n?r:Gg(r):t.type.props?t.props=r:t.props=s,t.attrs=s}function Ub(t,e,o,n){const{props:r,attrs:s,vnode:{patchFlag:i}}=t,a=Ae(r),[l]=t.propsOptions;let d=!1;if((n||i>0)&&!(i&16)){if(i&8){const c=t.vnode.dynamicProps;for(let p=0;p<c.length;p++){let v=c[p];if(ja(t.emitsOptions,v))continue;const w=e[v];if(l)if(_e(s,v))w!==s[v]&&(s[v]=w,d=!0);else{const A=bo(v);r[A]=rc(l,a,A,w,t,!1)}else w!==s[v]&&(s[v]=w,d=!0)}}}else{Pf(t,e,r,s)&&(d=!0);let c;for(const p in a)(!e||!_e(e,p)&&((c=Jn(p))===p||!_e(e,c)))&&(l?o&&(o[p]!==void 0||o[c]!==void 0)&&(r[p]=rc(l,a,p,void 0,t,!0)):delete r[p]);if(s!==a)for(const p in s)(!e||!_e(e,p))&&(delete s[p],d=!0)}d&&hn(t.attrs,"set","")}function Pf(t,e,o,n){const[r,s]=t.propsOptions;let i=!1,a;if(e)for(let l in e){if(Ns(l))continue;const d=e[l];let c;r&&_e(r,c=bo(l))?!s||!s.includes(c)?o[c]=d:(a||(a={}))[c]=d:ja(t.emitsOptions,l)||(!(l in n)||d!==n[l])&&(n[l]=d,i=!0)}if(s){const l=Ae(o),d=a||Me;for(let c=0;c<s.length;c++){const p=s[c];o[p]=rc(r,l,p,d[p],t,!_e(d,p))}}return i}function rc(t,e,o,n,r,s){const i=t[o];if(i!=null){const a=_e(i,"default");if(a&&n===void 0){const l=i.default;if(i.type!==Function&&!i.skipFactory&&pe(l)){const{propsDefaults:d}=r;if(o in d)n=d[o];else{const c=vi(r);n=d[o]=l.call(null,e),c()}}else n=l;r.ce&&r.ce._setProp(o,n)}i[0]&&(s&&!a?n=!1:i[1]&&(n===""||n===Jn(o))&&(n=!0))}return n}const jb=new WeakMap;function If(t,e,o=!1){const n=o?jb:e.propsCache,r=n.get(t);if(r)return r;const s=t.props,i={},a=[];let l=!1;if(!pe(t)){const c=p=>{l=!0;const[v,w]=If(p,e,!0);ot(i,v),w&&a.push(...w)};!o&&e.mixins.length&&e.mixins.forEach(c),t.extends&&c(t.extends),t.mixins&&t.mixins.forEach(c)}if(!s&&!l)return Ne(t)&&n.set(t,hr),hr;if(se(s))for(let c=0;c<s.length;c++){const p=bo(s[c]);du(p)&&(i[p]=Me)}else if(s)for(const c in s){const p=bo(c);if(du(p)){const v=s[c],w=i[p]=se(v)||pe(v)?{type:v}:ot({},v),A=w.type;let N=!1,M=!0;if(se(A))for(let ee=0;ee<A.length;++ee){const Z=A[ee],Y=pe(Z)&&Z.name;if(Y==="Boolean"){N=!0;break}else Y==="String"&&(M=!1)}else N=pe(A)&&A.name==="Boolean";w[0]=N,w[1]=M,(N||_e(w,"default"))&&a.push(p)}}const d=[i,a];return Ne(t)&&n.set(t,d),d}function du(t){return t[0]!=="$"&&!Ns(t)}const Uc=t=>t==="_"||t==="_ctx"||t==="$stable",jc=t=>se(t)?t.map(Oo):[Oo(t)],Wb=(t,e,o)=>{if(e._n)return e;const n=Vo((...r)=>jc(e(...r)),o);return n._c=!1,n},Tf=(t,e,o)=>{const n=t._ctx;for(const r in t){if(Uc(r))continue;const s=t[r];if(pe(s))e[r]=Wb(r,s,n);else if(s!=null){const i=jc(s);e[r]=()=>i}}},Nf=(t,e)=>{const o=jc(e);t.slots.default=()=>o},Ff=(t,e,o)=>{for(const n in e)(o||!Uc(n))&&(t[n]=e[n])},qb=(t,e,o)=>{const n=t.slots=Bf();if(t.vnode.shapeFlag&32){const r=e._;r?(Ff(n,e,o),o&&Mh(n,"_",r,!0)):Tf(e,n)}else e&&Nf(t,e)},Gb=(t,e,o)=>{const{vnode:n,slots:r}=t;let s=!0,i=Me;if(n.shapeFlag&32){const a=e._;a?o&&a===1?s=!1:Ff(r,e,o):(s=!e.$stable,Tf(e,r)),i=e}else e&&(Nf(t,e),i={default:1});if(s)for(const a in r)!Uc(a)&&i[a]==null&&delete r[a]},Pt=Zb;function Kb(t){return Xb(t)}function Xb(t,e){const o=La();o.__VUE__=!0;const{insert:n,remove:r,patchProp:s,createElement:i,createText:a,createComment:l,setText:d,setElementText:c,parentNode:p,nextSibling:v,setScopeId:w=Do,insertStaticContent:A}=t,N=(h,g,k,I=null,S=null,B=null,W=void 0,j=null,D=!!g.dynamicChildren)=>{if(h===g)return;h&&!dr(h,g)&&(I=tr(h),Dt(h,S,B,!0),h=null),g.patchFlag===-2&&(D=!1,g.dynamicChildren=null),g.dynamicChildren&&h&&h.dynamicChildren&&h.dynamicChildren.hasOnce&&(g.dynamicChildren===hr&&(g.dynamicChildren=[]),g.dynamicChildren.hasOnce=!0);const{type:x,ref:te,shapeFlag:K}=g;switch(x){case Wa:M(h,g,k,I);break;case pt:ee(h,g,k,I);break;case wl:h==null&&Z(g,k,I,W);break;case $e:F(h,g,k,I,S,B,W,j,D);break;default:K&1?J(h,g,k,I,S,B,W,j,D):K&6?re(h,g,k,I,S,B,W,j,D):(K&64||K&128)&&x.process(h,g,k,I,S,B,W,j,D,Jt)}te!=null&&S?zs(te,h&&h.ref,B,g||h,!g):te==null&&h&&h.ref!=null&&zs(h.ref,null,B,h,!0)},M=(h,g,k,I)=>{if(h==null)n(g.el=a(g.children),k,I);else{const S=g.el=h.el;g.children!==h.children&&d(S,g.children)}},ee=(h,g,k,I)=>{h==null?n(g.el=l(g.children||""),k,I):g.el=h.el},Z=(h,g,k,I)=>{[h.el,h.anchor]=A(h.children,g,k,I,h.el,h.anchor)},Y=({el:h,anchor:g},k,I)=>{let S;for(;h&&h!==g;)S=v(h),n(h,k,I),h=S;n(g,k,I)},P=({el:h,anchor:g})=>{let k;for(;h&&h!==g;)k=v(h),r(h),h=k;r(g)},J=(h,g,k,I,S,B,W,j,D)=>{if(g.type==="svg"?W="svg":g.type==="math"&&(W="mathml"),h==null)ae(g,k,I,S,B,W,j,D);else{const x=h.el&&h.el._isVueCE?h.el:null;try{x&&x._beginPatch(),oe(h,g,S,B,W,j,D)}finally{x&&x._endPatch()}}},ae=(h,g,k,I,S,B,W,j)=>{let D,x;const{props:te,shapeFlag:K,transition:O,dirs:b}=h;if(D=h.el=i(h.type,B,te&&te.is,te),K&8?c(D,h.children):K&16&&G(h.children,D,null,I,S,kl(h,B),W,j),b&&or(h,null,I,"created"),X(D,h,h.scopeId,W,I),te){for(const xe in te)xe!=="value"&&!Ns(xe)&&s(D,xe,null,te[xe],B,I);"value"in te&&s(D,"value",null,te.value,B),(x=te.onVnodeBeforeMount)&&Io(x,I,h)}b&&or(h,null,I,"beforeMount");const _=Jb(S,O);_?O.beforeEnter(D):O&&!O.persisted&&(D[Qb]=!0),n(D,g,k),((x=te&&te.onVnodeMounted)||_||b)&&Pt(()=>{try{x&&Io(x,I,h),_&&O.enter(D),b&&or(h,null,I,"mounted")}finally{}},S)},X=(h,g,k,I,S)=>{if(k&&w(h,k),I)for(let B=0;B<I.length;B++)w(h,I[B]);if(S){let B=S.subTree;if(g===B||zf(B.type)&&(B.ssContent===g||B.ssFallback===g)){const W=S.vnode;X(h,W,W.scopeId,W.slotScopeIds,S.parent)}}},G=(h,g,k,I,S,B,W,j,D=0)=>{for(let x=D;x<h.length;x++){const te=h[x]=j?cn(h[x]):Oo(h[x]);N(null,te,g,k,I,S,B,W,j)}},oe=(h,g,k,I,S,B,W)=>{const j=g.el=h.el;let{patchFlag:D,dynamicChildren:x,dirs:te}=g;D|=h.patchFlag&16;const K=h.props||Me,O=g.props||Me;let b;if(k&&nr(k,!1),(b=O.onVnodeBeforeUpdate)&&Io(b,k,g,h),te&&or(g,h,k,"beforeUpdate"),k&&nr(k,!0),x&&(!h.dynamicChildren||h.dynamicChildren.length!==x.length)&&(D=0,W=!1,x=null),(K.innerHTML&&O.innerHTML==null||K.textContent&&O.textContent==null)&&c(j,""),x?le(h.dynamicChildren,x,j,k,I,kl(g,S),B):W||Se(h,g,j,null,k,I,kl(g,S),B,!1),D>0){if(D&16)we(j,K,O,k,S);else if(D&2&&K.class!==O.class&&s(j,"class",null,O.class,S),D&4&&s(j,"style",K.style,O.style,S),D&8){const _=g.dynamicProps;for(let xe=0;xe<_.length;xe++){const Oe=_[xe],nt=K[Oe],ut=O[Oe];(ut!==nt||Oe==="value")&&s(j,Oe,nt,ut,S,k)}}D&1&&h.children!==g.children&&c(j,g.children)}else!W&&x==null&&we(j,K,O,k,S);((b=O.onVnodeUpdated)||te)&&Pt(()=>{b&&Io(b,k,g,h),te&&or(g,h,k,"updated")},I)},le=(h,g,k,I,S,B,W)=>{for(let j=0;j<g.length;j++){const D=h[j],x=g[j],te=D.el||Ls(D),K=te&&(D.type===$e||!dr(D,x)||D.shapeFlag&198)?p(te):k;N(D,x,K,null,I,S,B,W,!0)}},we=(h,g,k,I,S)=>{if(g!==k){if(g!==Me)for(const B in g)!Ns(B)&&!(B in k)&&s(h,B,g[B],null,S,I);for(const B in k){if(Ns(B))continue;const W=k[B],j=g[B];W!==j&&B!=="value"&&s(h,B,j,W,S,I)}"value"in k&&s(h,"value",g.value,k.value,S)}},F=(h,g,k,I,S,B,W,j,D)=>{const x=g.el=h?h.el:a(""),te=g.anchor=h?h.anchor:a("");let{patchFlag:K,dynamicChildren:O,slotScopeIds:b}=g;b&&(j=j?j.concat(b):b),h==null?(n(x,k,I),n(te,k,I),G(g.children||[],k,te,S,B,W,j,D)):K>0&&K&64&&O&&h.dynamicChildren&&h.dynamicChildren.length===O.length?(le(h.dynamicChildren,O,k,S,B,W,j),(g.key!=null||S&&g===S.subTree)&&Ef(h,g,!0)):Se(h,g,k,te,S,B,W,j,D)},re=(h,g,k,I,S,B,W,j,D)=>{g.slotScopeIds=j,h==null?g.shapeFlag&512?S.ctx.activate(g,k,I,W,D):be(g,k,I,S,B,W,D):V(h,g,D)},be=(h,g,k,I,S,B,W)=>{const j=h.component=sv(h,I,S);if(Ua(h)&&(j.ctx.renderer=Jt),iv(j,!1,W),j.asyncDep){if(S&&S.registerDep(j,Q,W,B),!h.el){const D=j.subTree=T(pt);ee(null,D,g,k),h.placeholder=D.el}}else Q(j,h,g,k,S,B,W)},V=(h,g,k)=>{const I=g.component=h.component;if(Db(h,g,k))if(I.asyncDep&&!I.asyncResolved){g.el=h.el,g.placeholder=h.placeholder,U(I,g,k);return}else I.next=g,I.update();else g.el=h.el,g.placeholder=h.placeholder,I.vnode=g},Q=(h,g,k,I,S,B,W)=>{const j=()=>{if(h.isMounted){let{next:K,bu:O,u:b,parent:_,vnode:xe}=h;{const Ao=Of(h);if(Ao){K&&(K.el=xe.el,U(h,K,W)),Ao.asyncDep.then(()=>{const nn=()=>{h.job.flags&8||(S&&S.pendingBranch?Pt(nn,S):x())};nn.flags=48,Pt(nn,S)});return}}let Oe=K,nt;nr(h,!1),K?(K.el=xe.el,U(h,K,W)):K=xe,O&&ji(O),(nt=K.props&&K.props.onVnodeBeforeUpdate)&&Io(nt,_,K,xe),nr(h,!0);const ut=lu(h),uo=h.subTree;h.subTree=ut,N(uo,ut,p(uo.el||Ls(uo)),tr(uo),h,S,B),K.el=ut.el,Oe===null&&Rb(h,ut.el),b&&Pt(b,S),(nt=K.props&&K.props.onVnodeUpdated)&&Pt(()=>Io(nt,_,K,xe),S)}else{let K;const{el:O,props:b}=g,{bm:_,m:xe,parent:Oe,root:nt,type:ut}=h,uo=jr(g);nr(h,!1),_&&ji(_),!uo&&(K=b&&b.onVnodeBeforeMount)&&Io(K,Oe,g),nr(h,!0);{nt.ce&&nt.ce._hasShadowRoot()&&nt.ce._injectChildStyle(ut,h.parent?h.parent.type:void 0);const Ao=h.subTree=lu(h);N(null,Ao,k,I,h,S,B),g.el=Ao.el}if(xe&&Pt(xe,S),!uo&&(K=b&&b.onVnodeMounted)){const Ao=g;Pt(()=>Io(K,Oe,Ao),S)}(g.shapeFlag&256||Oe&&jr(Oe.vnode)&&Oe.vnode.shapeFlag&256)&&h.a&&Pt(h.a,S),h.isMounted=!0,g=k=I=null}};h.scope.on();const D=h.effect=new Vh(j);h.scope.off();const x=h.update=D.run.bind(D),te=h.job=D.runIfDirty.bind(D);te.i=h,te.id=h.uid,D.scheduler=()=>Ra(te),nr(h,!0),x()},U=(h,g,k)=>{g.component=h;const I=h.vnode.props;h.vnode=g,h.next=null,Ub(h,g.props,I,k),Gb(h,g.children,k),jo(),af(h),Wo()},Se=(h,g,k,I,S,B,W,j,D=!1)=>{const x=h&&h.children,te=h?h.shapeFlag:0,K=g.children,{patchFlag:O,shapeFlag:b}=g;if(O>0){if(O&128){Co(x,K,k,I,S,B,W,j,D);return}else if(O&256){lt(x,K,k,I,S,B,W,j,D);return}}b&8?(te&16&&on(x,S,B),K!==x&&c(k,K)):te&16?b&16?Co(x,K,k,I,S,B,W,j,D):on(x,S,B,!0):(te&8&&c(k,""),b&16&&G(K,k,I,S,B,W,j,D))},lt=(h,g,k,I,S,B,W,j,D)=>{h=h||hr,g=g||hr;const x=h.length,te=g.length,K=Math.min(x,te);let O;for(O=0;O<K;O++){const b=g[O]=D?cn(g[O]):Oo(g[O]);N(h[O],b,k,null,S,B,W,j,D)}x>te?on(h,S,B,!0,!1,K):G(g,k,I,S,B,W,j,D,K)},Co=(h,g,k,I,S,B,W,j,D)=>{let x=0;const te=g.length;let K=h.length-1,O=te-1;for(;x<=K&&x<=O;){const b=h[x],_=g[x]=D?cn(g[x]):Oo(g[x]);if(dr(b,_))N(b,_,k,null,S,B,W,j,D);else break;x++}for(;x<=K&&x<=O;){const b=h[K],_=g[O]=D?cn(g[O]):Oo(g[O]);if(dr(b,_))N(b,_,k,null,S,B,W,j,D);else break;K--,O--}if(x>K){if(x<=O){const b=O+1,_=b<te?g[b].el:I;for(;x<=O;)N(null,g[x]=D?cn(g[x]):Oo(g[x]),k,_,S,B,W,j,D),x++}}else if(x>O)for(;x<=K;)Dt(h[x],S,B,!0),x++;else{const b=x,_=x,xe=new Map;for(x=_;x<=O;x++){const Rt=g[x]=D?cn(g[x]):Oo(g[x]);Rt.key!=null&&xe.set(Rt.key,x)}let Oe,nt=0;const ut=O-_+1;let uo=!1,Ao=0;const nn=new Array(ut);for(x=0;x<ut;x++)nn[x]=0;for(x=b;x<=K;x++){const Rt=h[x];if(nt>=ut){Dt(Rt,S,B,!0);continue}let Po;if(Rt.key!=null)Po=xe.get(Rt.key);else for(Oe=_;Oe<=O;Oe++)if(nn[Oe-_]===0&&dr(Rt,g[Oe])){Po=Oe;break}Po===void 0?Dt(Rt,S,B,!0):(nn[Po-_]=x+1,Po>=Ao?Ao=Po:uo=!0,N(Rt,g[Po],k,null,S,B,W,j,D),nt++)}const jd=uo?Yb(nn):hr;for(Oe=jd.length-1,x=ut-1;x>=0;x--){const Rt=_+x,Po=g[Rt],Wd=g[Rt+1],qd=Rt+1<te?Wd.el||Ls(Wd):I;nn[x]===0?N(null,Po,k,qd,S,B,W,j,D):uo&&(Oe<0||x!==jd[Oe]?tn(Po,k,qd,2):Oe--)}}},tn=(h,g,k,I,S=null)=>{const{el:B,type:W,transition:j,children:D,shapeFlag:x}=h;if(x&6){tn(h.component.subTree,g,k,I);return}if(x&128){h.suspense.move(g,k,I);return}if(x&64){W.move(h,g,k,Jt);return}if(W===$e){n(B,g,k);for(let K=0;K<D.length;K++)tn(D[K],g,k,I);n(h.anchor,g,k);return}if(W===wl){Y(h,g,k);return}if(I!==2&&x&1&&j)if(I===0)j.persisted&&!B[Ut]?n(B,g,k):(j.beforeEnter(B),n(B,g,k),Pt(()=>j.enter(B),S));else{const{leave:K,delayLeave:O,afterLeave:b}=j,_=()=>{h.ctx.isUnmounted?r(B):n(B,g,k)},xe=()=>{const Oe=B._isLeaving||!!B[Ut];B._isLeaving&&B[Ut](!0),j.persisted&&!Oe?_():K(B,()=>{_(),b&&b()})};O?O(B,_,xe):xe()}else n(B,g,k)},Dt=(h,g,k,I=!1,S=!1)=>{const{type:B,props:W,ref:j,children:D,dynamicChildren:x,shapeFlag:te,patchFlag:K,dirs:O,cacheIndex:b,memo:_}=h;if((K===-2||x&&x.hasOnce)&&(S=!1),j!=null&&(jo(),zs(j,null,k,h,!0),Wo()),b!=null&&(!h.ctx||h.ctx===g)&&(g.renderCache[b]=void 0),te&256&&g.ctx.deactivate(h))return;const xe=te&1&&O,Oe=!jr(h);let nt;if(Oe&&(nt=W&&W.onVnodeBeforeUnmount)&&Io(nt,g,h),te&6)co(h.component,k,I);else{if(te&128){h.suspense.unmount(k,I);return}xe&&or(h,null,g,"beforeUnmount"),te&64?h.type.remove(h,g,k,Jt,I):x&&!x.hasOnce&&(B!==$e||K>0&&K&64)?on(x,g,k,!1,!0):(B===$e&&K&384||!S&&te&16)&&on(D,g,k),I&&Pi(h)}const ut=_!=null&&b==null;(Oe&&(nt=W&&W.onVnodeUnmounted)||xe||ut)&&Pt(()=>{nt&&Io(nt,g,h),xe&&or(h,null,g,"unmounted"),ut&&(h.el=null)},k)},Pi=h=>{const{type:g,el:k,anchor:I,transition:S}=h,B=g===$e;if(B&&!S){er(k,I);return}if(g===wl){P(h),S&&!S.persisted&&S.afterLeave&&S.afterLeave();return}const W=B?Js(h):h,j=()=>{B?p(k)&&er(k,I):r(k),S&&!S.persisted&&S.afterLeave&&S.afterLeave()};if(W&&W.shapeFlag&1&&S&&!S.persisted){const{leave:D,delayLeave:x}=S,te=W.el,K=()=>D(te,j);x?x(te,j,K):K()}else j()},er=(h,g)=>{let k;for(;h!==g;)k=v(h),r(h),h=k;r(g)},co=(h,g,k)=>{const{bum:I,scope:S,job:B,subTree:W,um:j,m:D,a:x}=h;uu(D),uu(x),I&&ji(I),S.stop(),B?(B.flags|=8,Dt(W,h,g,k)):W&&(W.transition=h.vnode.transition,Dt(W,h,g,k)),j&&Pt(j,g);const te=()=>{h.isUnmounted=!0};te.flags=16,Pt(te,g)},on=(h,g,k,I=!1,S=!1,B=0)=>{for(let W=B;W<h.length;W++)Dt(h[W],g,k,I,S)},tr=h=>{if(h.shapeFlag&6)return tr(h.component.subTree);if(h.shapeFlag&128)return h.suspense.next();const g=v(h.anchor||h.el),k=g&&g[db];return k?v(k):g},Bo=(h,g,k)=>{const I=h&&g._vnode?void 0:h&&h.component?h.component.uid:rv();sb(()=>{h==null?g._vnode&&Dt(g._vnode,null,null,!0):N(g._vnode||null,h,g,null,null,null,k),g._vnode=h},I)},Jt={p:N,um:Dt,m:tn,r:Pi,mt:be,mc:G,pc:Se,pbc:le,n:tr,o:t};return{render:Bo,hydrate:void 0,createApp:Eb(Bo)}}function kl({type:t,props:e},o){return o==="svg"&&t==="foreignObject"||o==="mathml"&&t==="annotation-xml"&&e&&e.encoding&&e.encoding.includes("html")?void 0:o}function nr({effect:t,job:e},o){o?(t.flags|=32,e.flags|=4):(t.flags&=-33,e.flags&=-5)}function Jb(t,e){return(!t||t&&!t.pendingBranch)&&e&&!e.persisted}function Ef(t,e,o=!1){const n=t.children,r=e.children;if(se(n)&&se(r))for(let s=0;s<n.length;s++){const i=n[s];let a=r[s];a.shapeFlag&1&&!a.dynamicChildren&&((a.patchFlag<=0||a.patchFlag===32)&&(a=r[s]=cn(r[s]),a.el=i.el),!o&&a.patchFlag!==-2&&Ef(i,a)),a.type===Wa&&(a.patchFlag===-1&&(a=r[s]=cn(a)),a.el=i.el),a.type===pt&&!a.el&&(a.el=i.el)}}function Yb(t){const e=t.slice(),o=[0];let n,r,s,i,a;const l=t.length;for(n=0;n<l;n++){const d=t[n];if(d!==0){if(r=o[o.length-1],t[r]<d){e[n]=r,o.push(n);continue}for(s=0,i=o.length-1;s<i;)a=s+i>>1,t[o[a]]<d?s=a+1:i=a;d<t[o[s]]&&(s>0&&(e[n]=o[s-1]),o[s]=n)}}for(s=o.length,i=o[s-1];s-- >0;)o[s]=i,i=e[i];return o}function Of(t){const e=t.subTree.component;if(e)return e.asyncDep&&!e.asyncResolved?e:Of(e)}function uu(t){if(t)for(let e=0;e<t.length;e++)t[e].flags|=8}function Ls(t){if(t.placeholder)return t.placeholder;const e=t.component;if(e)return Ls(e.subTree);const o=t.suspense;return o&&o.activeBranch?Ls(o.activeBranch):null}const zf=t=>t.__isSuspense,Qb=Symbol("_deferredEnter");function Zb(t,e){e&&e.pendingBranch?se(t)?e.effects.push(...t):e.effects.push(t):rb(t)}const $e=Symbol.for("v-fgt"),Wa=Symbol.for("v-txt"),pt=Symbol.for("v-cmt"),wl=Symbol.for("v-stc"),yn=[];let Wt=null;function y(t=!1){yn.push(Wt=t?null:[])}function Wc(){yn.pop(),Wt=yn[yn.length-1]||null}let Qs=1;function ia(t,e=!1){Qs+=t,t<0&&Wt&&e&&(Wt.hasOnce=!0)}function Mf(t){return t.dynamicChildren=Qs>0?Wt||hr:null,Wc(),Qs>0&&Wt&&Wt.push(t),t}function C(t,e,o,n,r,s){return Mf(u(t,e,o,n,r,s,!0))}function Ue(t,e,o,n,r){return Mf(T(t,e,o,n,r,!0))}function Zr(t){return t?t.__v_isVNode===!0:!1}function dr(t,e){return t.type===e.type&&t.key===e.key}const Lf=({key:t})=>t??null,qi=({ref:t,ref_key:e,ref_for:o})=>(typeof t=="number"&&(t=""+t),t!=null?Ke(t)||Ce(t)||pe(t)?{i:wt,r:t,k:e,f:!!o}:t:null);function u(t,e=null,o=null,n=0,r=null,s=t===$e?0:1,i=!1,a=!1){const l={__v_isVNode:!0,__v_skip:!0,type:t,props:e,key:e&&Lf(e),ref:e&&qi(e),scopeId:df,slotScopeIds:null,children:o,component:null,suspense:null,ssContent:null,ssFallback:null,dirs:null,transition:null,el:null,anchor:null,target:null,targetStart:null,targetAnchor:null,staticCount:0,shapeFlag:s,patchFlag:n,dynamicProps:r,dynamicChildren:null,appContext:null,ctx:wt};return a?(aa(l,o),s&128&&t.normalize(l)):o&&(l.shapeFlag|=Ke(o)?8:16),Qs>0&&!i&&Wt&&(l.patchFlag>0||s&6)&&l.patchFlag!==32&&Wt.push(l),l}const T=ev;function ev(t,e=null,o=null,n=0,r=null,s=!1){if((!t||t===_b)&&(t=pt),Zr(t)){const a=Wn(t,e,!0);return o&&aa(a,o),Qs>0&&!s&&Wt&&(a.shapeFlag&6?Wt[Wt.indexOf(t)]=a:Wt.push(a)),a.patchFlag=-2,a}if(dv(t)&&(t=t.__vccOpts),e){e=tv(e);let{class:a,style:l}=e;a&&!Ke(a)&&(e.class=Qe(a)),Ne(l)&&(Rc(l)&&!se(l)&&(l=ot({},l)),e.style=Ro(l))}const i=Ke(t)?1:zf(t)?128:Va(t)?64:Ne(t)?4:pe(t)?2:0;return u(t,e,o,n,r,i,s,!0)}function tv(t){return t?Rc(t)?ot({},t):Af(t)?ot({},t[Uf]||t):t:null}function Wn(t,e,o=!1,n=!1){const{props:r,ref:s,patchFlag:i,children:a,transition:l}=t,d=e?ov(r||{},e):r,c={__v_isVNode:!0,__v_skip:!0,type:t.type,props:d,key:d&&Lf(d),ref:e&&e.ref?o&&s?se(s)?s.concat(qi(e)):[s,qi(e)]:qi(e):s,scopeId:t.scopeId,slotScopeIds:t.slotScopeIds,children:a,target:t.target,targetStart:t.targetStart,targetAnchor:t.targetAnchor,staticCount:t.staticCount,shapeFlag:t.shapeFlag,patchFlag:e&&t.type!==$e?i===-1?16:i|16:i,dynamicProps:t.dynamicProps,dynamicChildren:t.dynamicChildren,appContext:t.appContext,dirs:t.dirs,transition:l,component:t.component,suspense:t.suspense,ssContent:t.ssContent&&Wn(t.ssContent),ssFallback:t.ssFallback&&Wn(t.ssFallback),placeholder:t.placeholder,el:t.el,anchor:t.anchor,ctx:t.ctx,ce:t.ce,cacheIndex:t.cacheIndex};return l&&n&&yr(c,l.clone(c)),c}function Ve(t=" ",e=0){return T(Wa,null,t,e)}function ie(t="",e=!1){return e?(y(),Ue(pt,null,t)):T(pt,null,t)}function Oo(t){return t==null||typeof t=="boolean"?T(pt):se(t)?T($e,null,t.slice()):Zr(t)?cn(t):T(Wa,null,String(t))}function cn(t){return t.el===null&&t.patchFlag!==-1||t.memo?t:Wn(t)}function aa(t,e){let o=0;const{shapeFlag:n}=t;if(e==null)e=null;else if(se(e))o=16;else if(typeof e=="object")if(n&65){const r=e.default;r&&(r._c&&(r._d=!1),aa(t,r()),r._c&&(r._d=!0));return}else{o=32;const r=e._;!r&&!Af(e)?e._ctx=wt:r===3&&wt&&(wt.slots._===1?e._=1:(e._=2,t.patchFlag|=1024))}else if(pe(e)){if(n&65){aa(t,{default:e});return}e={default:e,_ctx:wt},o=32}else e=String(e),n&64?(o=16,e=[Ve(e)]):o=8;t.children=e,t.shapeFlag|=o}function ov(...t){const e={};for(let o=0;o<t.length;o++){const n=t[o];for(const r in n)if(r==="class")e.class!==n.class&&(e.class=Qe([e.class,n.class]));else if(r==="style")e.style=Ro([e.style,n.style]);else if(Oa(r)){const s=e[r],i=n[r];i&&s!==i&&!(se(s)&&s.includes(i))?e[r]=s?[].concat(s,i):i:i==null&&s==null&&!za(r)&&(e[r]=i)}else r!==""&&(e[r]=n[r])}return e}function Io(t,e,o,n=null){so(t,e,7,[o,n])}const nv=$f();let Hf=0;function rv(){return Hf}function sv(t,e,o){const n=t.type,r=(e?e.appContext:t.appContext)||nv,s={uid:Hf++,vnode:t,type:n,parent:e,appContext:r,root:null,next:null,subTree:null,effect:null,update:null,job:null,scope:new Pg(!0),render:null,proxy:null,exposed:null,exposeProxy:null,withProxy:null,provides:e?e.provides:Object.create(r.provides),ids:e?e.ids:["",0,0],accessCache:null,renderCache:[],components:null,directives:null,propsOptions:If(n,r),emitsOptions:Sf(n,r),emit:null,emitted:null,propsDefaults:Me,inheritAttrs:n.inheritAttrs,ctx:Me,data:Me,props:Me,attrs:Me,slots:Me,refs:Me,setupState:Me,setupContext:null,suspense:o,suspenseId:o?o.pendingId:0,asyncDep:null,asyncResolved:!1,isMounted:!1,isUnmounted:!1,isDeactivated:!1,bc:null,c:null,bm:null,m:null,bu:null,u:null,um:null,bum:null,da:null,a:null,rtg:null,rtc:null,ec:null,sp:null};return s.ctx={_:s},s.root=e?e.root:s,s.emit=zb.bind(null,s),t.ce&&t.ce(s),s}let Tt=null;const Df=()=>Tt||wt;let la,Zs;{const t=La(),e=(o,n)=>{let r;return(r=t[o])||(r=t[o]=[]),r.push(n),s=>{r.length>1?r.forEach(i=>i(s)):r[0](s)}};la=e("__VUE_INSTANCE_SETTERS__",o=>Tt=o),Zs=e("__VUE_SSR_SETTERS__",o=>ei=o)}const vi=t=>{const e=Tt;return la(t),t.scope.on(),()=>{t.scope.off(),la(e)}},hu=()=>{Tt&&Tt.scope.off(),la(null)};function Rf(t){return t.vnode.shapeFlag&4}let ei=!1;function iv(t,e=!1,o=!1){e&&Zs(e);const{props:n,children:r}=t.vnode,s=Rf(t);Vb(t,n,s,e),qb(t,r,o||e);const i=s?av(t,e):void 0;return e&&Zs(!1),i}function av(t,e){const o=t.type;t.accessCache=Object.create(null),t.proxy=new Proxy(t.ctx,Bb);const{setup:n}=o;if(n){jo();const r=t.setupContext=n.length>1?cv(t):null,s=vi(t),i=gi(n,t,0,[t.props,r]),a=Fh(i);if(Wo(),s(),(a||t.sp)&&!jr(t)&&vf(t),a){if(i.then(hu,hu),e)return i.then(l=>{Zs(!0);try{fu(t,l,e)}finally{Zs(!1)}}).catch(l=>{Da(l,t,0,void 0,!0),t.ssrRender=(d,c)=>c("<!---->")});t.asyncDep=i}else fu(t,i)}else Vf(t)}function fu(t,e,o){pe(e)?t.type.__ssrInlineRender?t.ssrRender=e:t.render=e:Ne(e)&&(t.setupState=nf(e)),Vf(t)}function Vf(t,e,o){const n=t.type;t.render||(t.render=n.render||Do);{const r=vi(t);jo();try{Ab(t)}finally{Wo(),r()}}}const Uf=Symbol(),lv={get(t,e){return kt(t,"get",""),e===Uf?t:t[e]}};function cv(t){const e=o=>{t.exposed=o||{}};return{attrs:new Proxy(t.attrs,lv),slots:t.slots,emit:t.emit,expose:e}}function qa(t){return t.exposed?t.exposeProxy||(t.exposeProxy=new Proxy(nf(Kg(t.exposed)),{get(e,o){if(o in e)return e[o];if(o in Ms)return Ms[o](t)},has(e,o){return o in e||o in Ms}})):t.proxy}function dv(t){return pe(t)&&"__vccOpts"in t}const ue=(t,e)=>Zg(t,e,ei);function uv(t,e,o){try{ia(-1);const n=arguments.length;return n===2?Ne(e)&&!se(e)?Zr(e)?T(t,null,[e]):T(t,e):T(t,null,e):(n>3?o=Array.prototype.slice.call(arguments,2):n===3&&Zr(o)&&(o=[o]),T(t,e,o))}finally{ia(1)}}const hv="3.5.46";/**
* @vue/runtime-dom v3.5.46
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/let sc;const pu=typeof window<"u"&&window.trustedTypes;if(pu)try{sc=pu.createPolicy("vue",{createHTML:t=>t})}catch{}const jf=sc?t=>sc.createHTML(t):t=>t,fv="http://www.w3.org/2000/svg",pv="http://www.w3.org/1998/Math/MathML",an=typeof document<"u"?document:null,gu=an&&an.createElement("template"),gv={insert:(t,e,o)=>{e.insertBefore(t,o||null)},remove:t=>{const e=t.parentNode;e&&e.removeChild(t)},createElement:(t,e,o,n)=>{const r=e==="svg"?an.createElementNS(fv,t):e==="mathml"?an.createElementNS(pv,t):o?an.createElement(t,{is:o}):an.createElement(t);return t==="select"&&n&&n.multiple!=null&&r.setAttribute("multiple",n.multiple),r},createText:t=>an.createTextNode(t),createComment:t=>an.createComment(t),setText:(t,e)=>{t.nodeValue=e},setElementText:(t,e)=>{t.textContent=e},parentNode:t=>t.parentNode,nextSibling:t=>t.nextSibling,querySelector:t=>an.querySelector(t),setScopeId(t,e){t.setAttribute(e,"")},insertStaticContent(t,e,o,n,r,s){const i=o?o.previousSibling:e.lastChild;if(r&&(r===s||r.nextSibling))for(;e.insertBefore(r.cloneNode(!0),o),!(r===s||!(r=r.nextSibling)););else{gu.innerHTML=jf(n==="svg"?`<svg>${t}</svg>`:n==="mathml"?`<math>${t}</math>`:t);const a=gu.content;if(n==="svg"||n==="mathml"){const l=a.firstChild;for(;l.firstChild;)a.appendChild(l.firstChild);a.removeChild(l)}e.insertBefore(a,o)}return[i?i.nextSibling:e.firstChild,o?o.previousSibling:e.lastChild]}},Nn="transition",$s="animation",ti=Symbol("_vtc"),Wf={name:String,type:String,css:{type:Boolean,default:!0},duration:[String,Number,Object],enterFromClass:String,enterActiveClass:String,enterToClass:String,appearFromClass:String,appearActiveClass:String,appearToClass:String,leaveFromClass:String,leaveActiveClass:String,leaveToClass:String},bv=ot({},ff,Wf),vv=t=>(t.displayName="Transition",t.props=bv,t),Dn=vv((t,{slots:e})=>uv(fb,mv(t),e)),rr=(t,e=[])=>{se(t)?t.forEach(o=>o(...e)):t&&t(...e)},bu=t=>t?se(t)?t.some(e=>e.length>1):t.length>1:!1;function mv(t){const e={};for(const F in t)F in Wf||(e[F]=t[F]);if(t.css===!1)return e;const{name:o="v",type:n,duration:r,enterFromClass:s=`${o}-enter-from`,enterActiveClass:i=`${o}-enter-active`,enterToClass:a=`${o}-enter-to`,appearFromClass:l=s,appearActiveClass:d=i,appearToClass:c=a,leaveFromClass:p=`${o}-leave-from`,leaveActiveClass:v=`${o}-leave-active`,leaveToClass:w=`${o}-leave-to`}=t,A=yv(r),N=A&&A[0],M=A&&A[1],{onBeforeEnter:ee,onEnter:Z,onEnterCancelled:Y,onLeave:P,onLeaveCancelled:J,onBeforeAppear:ae=ee,onAppear:X=Z,onAppearCancelled:G=Y}=e,oe=(F,re,be,V)=>{F._enterResolve=void 0,F._enterCancelled=V,sr(F,re?c:a),sr(F,re?d:i),be&&be()},le=(F,re)=>{F._leaveResolve=void 0,F._isLeaving=!1,sr(F,p),sr(F,w),sr(F,v),re&&re()},we=F=>(re,be)=>{const V=F?X:Z,Q=()=>{re._enterResolve===Q&&oe(re,F,be)};re._enterResolve=Q,rr(V,[re,Q]),vu(()=>{sr(re,F?l:s),re._enterResolve===Q&&(sn(re,F?c:a),bu(V)||mu(re,n,N,Q))})};return ot(e,{onBeforeEnter(F){rr(ee,[F]),sn(F,s),sn(F,i)},onBeforeAppear(F){rr(ae,[F]),sn(F,l),sn(F,d)},onEnter:we(!1),onAppear:we(!0),onLeave(F,re){F._isLeaving=!0;const be=()=>{F._leaveResolve===be&&le(F,re)};F._leaveResolve=be,sn(F,p),F._enterCancelled?(sn(F,v),wu(F)):(wu(F),sn(F,v)),vu(()=>{F._leaveResolve===be&&(sr(F,p),sn(F,w),bu(P)||mu(F,n,M,be))}),rr(P,[F,be])},onEnterCancelled(F){oe(F,!1,void 0,!0),rr(Y,[F])},onAppearCancelled(F){oe(F,!0,void 0,!0),rr(G,[F])},onLeaveCancelled(F){le(F),rr(J,[F])}})}function yv(t){if(t==null)return null;if(Ne(t))return[$l(t.enter),$l(t.leave)];{const e=$l(t);return[e,e]}}function $l(t){return kg(t)}function sn(t,e){e.split(/\s+/).forEach(o=>o&&t.classList.add(o)),(t[ti]||(t[ti]=new Set)).add(e)}function sr(t,e){e.split(/\s+/).forEach(n=>n&&t.classList.remove(n));const o=t[ti];o&&(o.delete(e),o.size||(t[ti]=void 0))}function vu(t){requestAnimationFrame(()=>{requestAnimationFrame(t)})}let kv=0;function mu(t,e,o,n){const r=t._endId=++kv,s=()=>{r===t._endId&&n()};if(o!=null)return setTimeout(s,o);const{type:i,timeout:a,propCount:l}=wv(t,e);if(!i)return n();const d=i+"end";let c=0;const p=()=>{t.removeEventListener(d,v),s()},v=w=>{w.target===t&&++c>=l&&p()};setTimeout(()=>{c<l&&p()},a+1),t.addEventListener(d,v)}function wv(t,e){const o=window.getComputedStyle(t),n=A=>(o[A]||"").split(", "),r=n(`${Nn}Delay`),s=n(`${Nn}Duration`),i=yu(r,s),a=n(`${$s}Delay`),l=n(`${$s}Duration`),d=yu(a,l);let c=null,p=0,v=0;e===Nn?i>0&&(c=Nn,p=i,v=s.length):e===$s?d>0&&(c=$s,p=d,v=l.length):(p=Math.max(i,d),c=p>0?i>d?Nn:$s:null,v=c?c===Nn?s.length:l.length:0);const w=c===Nn&&/\b(?:transform|all)(?:,|$)/.test(n(`${Nn}Property`).toString());return{type:c,timeout:p,propCount:v,hasTransform:w}}function yu(t,e){for(;t.length<e.length;)t=t.concat(t);return Math.max(...e.map((o,n)=>ku(o)+ku(t[n])))}function ku(t){return t==="auto"?0:Number(t.slice(0,-1).replace(",","."))*1e3}function wu(t){return(t?t.ownerDocument:document).body.offsetHeight}function $v(t,e,o){const n=t[ti];n&&(e=(e?[e,...n]:[...n]).join(" ")),e==null?t.removeAttribute("class"):o?t.setAttribute("class",e):t.className=e}const $u=Symbol("_vod"),Sv=Symbol("_vsh"),xv=Symbol(""),_v=/(?:^|;)\s*display\s*:/;function Cv(t,e,o){const n=t.style,r=Ke(o);let s=!1;if(o&&!r){if(e)if(Ke(e))for(const i of e.split(";")){const a=i.slice(0,i.indexOf(":")).trim();o[a]==null&&Ps(n,a,"")}else for(const i in e)o[i]==null&&Ps(n,i,"");for(const i in o){i==="display"&&(s=!0);const a=o[i];a!=null?Av(t,i,!Ke(e)&&e?e[i]:void 0,a)||Ps(n,i,a):Ps(n,i,"")}}else if(r){if(e!==o){const i=n[xv];i&&(o+=";"+i),n.cssText=o,s=_v.test(o)}}else e&&t.removeAttribute("style");$u in t&&((!r||e!==o)&&(t[$u]=s?n.display:""),t[Sv]&&(n.display="none"))}const Fi=/\s*!important$/;function Ps(t,e,o){if(se(o))o.forEach(n=>Ps(t,e,n));else if(o==null&&(o=""),e.startsWith("--"))Fi.test(o)?t.setProperty(e,o.replace(Fi,""),"important"):t.setProperty(e,o);else{const n=Bv(t,e);Fi.test(o)?t.setProperty(Jn(n),o.replace(Fi,""),"important"):t[n]=o}}const Su=["Webkit","Moz","ms"],Sl={};function Bv(t,e){const o=Sl[e];if(o)return o;let n=bo(e);if(n!=="filter"&&n in t)return Sl[e]=n;n=zh(n);for(let r=0;r<Su.length;r++){const s=Su[r]+n;if(s in t)return Sl[e]=s}return e}function Av(t,e,o,n){return t.tagName==="TEXTAREA"&&(e==="width"||e==="height")&&Ke(n)&&o===n}const xu="http://www.w3.org/1999/xlink";function _u(t,e,o,n,r,s=Cg(e)){n&&e.startsWith("xlink:")?o==null?t.removeAttributeNS(xu,e.slice(6,e.length)):t.setAttributeNS(xu,e,o):o==null||s&&!Lh(o)?t.removeAttribute(e):t.setAttribute(e,s?"":ko(o)?String(o):o)}function Cu(t,e,o,n,r){if(e==="innerHTML"||e==="textContent"){o!=null&&(t[e]=e==="innerHTML"?jf(o):o);return}const s=t.tagName;if(e==="value"&&s!=="PROGRESS"&&!s.includes("-")){const a=s==="OPTION"?t.getAttribute("value")||"":t.value,l=o==null?t.type==="checkbox"?"on":"":String(o);(a!==l||!("_value"in t))&&(t.value=l),o==null&&t.removeAttribute(e),t._value=o;return}let i=!1;if(o===""||o==null){const a=typeof t[e];a==="boolean"?o=Lh(o):o==null&&a==="string"?(o="",i=!0):a==="number"&&(o=0,i=!0)}try{t[e]=o}catch{}i&&t.removeAttribute(r||e)}function ur(t,e,o,n){t.addEventListener(e,o,n)}function Pv(t,e,o,n){t.removeEventListener(e,o,n)}const Bu=Symbol("_vei");function Iv(t,e,o,n,r=null){const s=t[Bu]||(t[Bu]={}),i=s[e];if(n&&i)i.value=n;else{const[a,l]=Fv(e);if(n){const d=s[e]=zv(n,r);ur(t,a,d,l)}else i&&(Pv(t,a,i,l),s[e]=void 0)}}const Tv=/(Once|Passive|Capture)$/,Nv=/^on:?(?:Once|Passive|Capture)$/;function Fv(t){let e,o;for(;(o=t.match(Tv))&&!Nv.test(t);)e||(e={}),t=t.slice(0,t.length-o[1].length),e[o[1].toLowerCase()]=!0;return[t[2]===":"?t.slice(3):Jn(t.slice(2)),e]}let xl=0;const Ev=Promise.resolve(),Ov=()=>xl||(Ev.then(()=>xl=0),xl=Date.now());function zv(t,e){const o=n=>{if(!n._vts)n._vts=Date.now();else if(n._vts<=o.attached)return;const r=o.value;if(se(r)){const s=n.stopImmediatePropagation;n.stopImmediatePropagation=()=>{s.call(n),n._stopped=!0};const i=r.slice(),a=[n];for(let l=0;l<i.length&&!n._stopped;l++){const d=i[l];d&&so(d,e,5,a)}}else so(r,e,5,[n])};return o.value=t,o.attached=Ov(),o}const Au=t=>t.charCodeAt(0)===111&&t.charCodeAt(1)===110&&t.charCodeAt(2)>96&&t.charCodeAt(2)<123,Mv=(t,e,o,n,r,s)=>{const i=r==="svg";e==="class"?$v(t,n,i):e==="style"?Cv(t,o,n):Oa(e)?za(e)||Iv(t,e,o,n,s):(e[0]==="."?(e=e.slice(1),!0):e[0]==="^"?(e=e.slice(1),!1):Lv(t,e,n,i))?(Cu(t,e,n),!t.tagName.includes("-")&&(e==="value"||e==="checked"||e==="selected")&&_u(t,e,n,i,s,e!=="value")):t._isVueCE&&(Hv(t,e)||t._def.__asyncLoader&&(/[A-Z]/.test(e)||!Ke(n)))?Cu(t,bo(e),n,s,e):(e==="true-value"?t._trueValue=n:e==="false-value"&&(t._falseValue=n),_u(t,e,n,i))};function Lv(t,e,o,n){if(n)return!!(e==="innerHTML"||e==="textContent"||e in t&&Au(e)&&pe(o));if(e==="spellcheck"||e==="draggable"||e==="translate"||e==="autocorrect"||e==="sandbox"&&t.tagName==="IFRAME"||e==="form"||e==="list"&&t.tagName==="INPUT"||e==="type"&&t.tagName==="TEXTAREA")return!1;if(e==="width"||e==="height"){const r=t.tagName;if(r==="IMG"||r==="VIDEO"||r==="CANVAS"||r==="SOURCE")return!1}return Au(e)&&Ke(o)?!1:e in t}function Hv(t,e){const o=t._def.props;if(!o)return!1;const n=bo(e);return Array.isArray(o)?o.some(r=>bo(r)===n):Object.keys(o).some(r=>bo(r)===n)}const ca=t=>{const e=t.props["onUpdate:modelValue"]||!1;return se(e)?o=>ji(e,o):e};function Dv(t){t.target.composing=!0}function Pu(t){const e=t.target;e.composing&&(e.composing=!1,e.dispatchEvent(new Event("input")))}const fr=Symbol("_assign"),Ei=Symbol("_initialValue");function _l(t,e,o){return e&&(t=t.trim()),o&&(t=Fc(t)),t}const Cl={created(t,{modifiers:{lazy:e,trim:o,number:n}},r){t.parentNode&&(t.type==="text"?t[Ei]=t.defaultValue.replace(/[\r\n]/g,""):t.type==="textarea"&&(t[Ei]=t.defaultValue.replace(/\r\n?/g,`
`))),t[fr]=ca(r);const s=n||r.props&&r.props.type==="number";ur(t,e?"change":"input",i=>{i.target.composing||t[fr](_l(t.value,o,s))}),(o||s)&&ur(t,"change",()=>{t.value=_l(t.value,o,s)}),e||(ur(t,"compositionstart",Dv),ur(t,"compositionend",Pu),ur(t,"change",Pu))},mounted(t,{value:e,modifiers:{trim:o,number:n}}){const r=e??"",s=t[Ei];delete t[Ei],s!==void 0&&(t.type==="text"||t.type==="textarea")&&t.value!==s?t[fr](_l(t.value,o,n)):t.value=r},beforeUpdate(t,{value:e,oldValue:o,modifiers:{lazy:n,trim:r,number:s}},i){if(t[fr]=ca(i),t.composing)return;const a=(s||t.type==="number")&&!/^0\d/.test(t.value)?Fc(t.value):t.value,l=e??"";if(a===l)return;const d=t.getRootNode();(d instanceof Document||d instanceof ShadowRoot)&&d.activeElement===t&&t.type!=="range"&&(n&&e===o||r&&t.value.trim()===l)||(t.value=l)}},qf={deep:!0,created(t,e,o){t[fr]=ca(o),ur(t,"change",()=>{const n=t._modelValue,r=Rv(t),s=t.checked,i=t[fr];if(se(n)){const a=Hh(n,r),l=a!==-1;if(s&&!l)i(n.concat(r));else if(!s&&l){const d=[...n];d.splice(a,1),i(d)}}else if(Qr(n)){const a=new Set(n);s?a.add(r):a.delete(r),i(a)}else i(Gf(t,s))})},mounted:Iu,beforeUpdate(t,e,o){t[fr]=ca(o),Iu(t,e,o)}};function Iu(t,{value:e,oldValue:o},n){t._modelValue=e;let r;if(se(e))r=Hh(e,n.props.value)>-1;else if(Qr(e))r=e.has(n.props.value);else{if(e===o)return;r=cs(e,Gf(t,!0))}t.checked!==r&&(t.checked=r)}function Rv(t){return"_value"in t?t._value:t.value}function Gf(t,e){const o=e?"_trueValue":"_falseValue";return o in t?t[o]:e}const Vv=["ctrl","shift","alt","meta"],Uv={stop:t=>t.stopPropagation(),prevent:t=>t.preventDefault(),self:t=>t.target!==t.currentTarget,ctrl:t=>!t.ctrlKey,shift:t=>!t.shiftKey,alt:t=>!t.altKey,meta:t=>!t.metaKey,left:t=>"button"in t&&t.button!==0,middle:t=>"button"in t&&t.button!==1,right:t=>"button"in t&&t.button!==2,exact:(t,e)=>Vv.some(o=>t[`${o}Key`]&&!e.includes(o))},kn=(t,e)=>{if(!t)return t;const o=t._withMods||(t._withMods={}),n=e.join(".");return o[n]||(o[n]=((r,...s)=>{for(let i=0;i<e.length;i++){const a=Uv[e[i]];if(a&&a(r,e))return}return t(r,...s)}))},jv={esc:"escape",space:" ",up:"arrow-up",left:"arrow-left",right:"arrow-right",down:"arrow-down",delete:"backspace"},oi=(t,e)=>{const o=t._withKeys||(t._withKeys={}),n=e.join(".");return o[n]||(o[n]=(r=>{if(!("key"in r))return;const s=Jn(r.key);if(e.some(i=>i===s||jv[i]===s))return t(r)}))},Wv=ot({patchProp:Mv},gv);let Tu;function qv(){return Tu||(Tu=Kb(Wv))}const Gv=((...t)=>{const e=qv().createApp(...t),{mount:o}=e;return e.mount=n=>{const r=Xv(n);if(!r)return;const s=e._component;!pe(s)&&!s.render&&!s.template&&(s.template=r.innerHTML),r.nodeType===1&&(r.textContent="");const i=o(r,!1,Kv(r));return r instanceof Element&&(r.removeAttribute("v-cloak"),r.setAttribute("data-v-app","")),i},e});function Kv(t){if(t instanceof SVGElement)return"svg";if(typeof MathMLElement=="function"&&t instanceof MathMLElement)return"mathml"}function Xv(t){return Ke(t)?document.querySelector(t):t}function Jv(t,e,o,n){if(typeof e=="function"?t!==e||!n:!e.has(t))throw new TypeError("Cannot read private member from an object whose class did not declare it");return o==="m"?n:o==="a"?n.call(t):n?n.value:e.get(t)}function Yv(t,e,o,n,r){if(typeof e=="function"?t!==e||!0:!e.has(t))throw new TypeError("Cannot write private member to an object whose class did not declare it");return e.set(t,o),o}var Oi;const io="__TAURI_TO_IPC_KEY__";function Qv(t,e=!1){return window.__TAURI_INTERNALS__.transformCallback(t,e)}async function R(t,e={},o){return window.__TAURI_INTERNALS__.invoke(t,e,o)}class Zv{get rid(){return Jv(this,Oi,"f")}constructor(e){Oi.set(this,void 0),Yv(this,Oi,e)}async close(){return R("plugin:resources|close",{rid:this.rid})}async[(Oi=new WeakMap,Symbol.asyncDispose)](){await this.close()}}var Vt;(function(t){t.WINDOW_RESIZED="tauri://resize",t.WINDOW_MOVED="tauri://move",t.WINDOW_CLOSE_REQUESTED="tauri://close-requested",t.WINDOW_DESTROYED="tauri://destroyed",t.WINDOW_FOCUS="tauri://focus",t.WINDOW_BLUR="tauri://blur",t.WINDOW_SCALE_FACTOR_CHANGED="tauri://scale-change",t.WINDOW_THEME_CHANGED="tauri://theme-changed",t.WINDOW_CREATED="tauri://window-created",t.WINDOW_SUSPENDED="tauri://suspended",t.WINDOW_RESUMED="tauri://resumed",t.WEBVIEW_CREATED="tauri://webview-created",t.DRAG_ENTER="tauri://drag-enter",t.DRAG_OVER="tauri://drag-over",t.DRAG_DROP="tauri://drag-drop",t.DRAG_LEAVE="tauri://drag-leave"})(Vt||(Vt={}));async function Kf(t,e){window.__TAURI_EVENT_PLUGIN_INTERNALS__.unregisterListener(t,e),await R("plugin:event|unlisten",{event:t,eventId:e})}async function qc(t,e,o){var n;const r=typeof(o==null?void 0:o.target)=="string"?{kind:"AnyLabel",label:o.target}:(n=o==null?void 0:o.target)!==null&&n!==void 0?n:{kind:"Any"};return R("plugin:event|listen",{event:t,target:r,handler:Qv(e)}).then(s=>async()=>Kf(t,s))}async function em(t,e,o){return qc(t,n=>{Kf(t,n.id),e(n)},o)}async function tm(t,e){await R("plugin:event|emit",{event:t,payload:e})}async function om(t,e,o){await R("plugin:event|emit_to",{target:typeof t=="string"?{kind:"AnyLabel",label:t}:t,event:e,payload:o})}class Xf{constructor(...e){this.type="Logical",e.length===1?"Logical"in e[0]?(this.width=e[0].Logical.width,this.height=e[0].Logical.height):(this.width=e[0].width,this.height=e[0].height):(this.width=e[0],this.height=e[1])}toPhysical(e){return new Dr(this.width*e,this.height*e)}[io](){return{width:this.width,height:this.height}}toJSON(){return this[io]()}}class Dr{constructor(...e){this.type="Physical",e.length===1?"Physical"in e[0]?(this.width=e[0].Physical.width,this.height=e[0].Physical.height):(this.width=e[0].width,this.height=e[0].height):(this.width=e[0],this.height=e[1])}toLogical(e){return new Xf(this.width/e,this.height/e)}[io](){return{width:this.width,height:this.height}}toJSON(){return this[io]()}}class Mr{constructor(e){this.size=e}toLogical(e){return this.size instanceof Xf?this.size:this.size.toLogical(e)}toPhysical(e){return this.size instanceof Dr?this.size:this.size.toPhysical(e)}[io](){return{[`${this.size.type}`]:{width:this.size.width,height:this.size.height}}}toJSON(){return this[io]()}}class Jf{constructor(...e){this.type="Logical",e.length===1?"Logical"in e[0]?(this.x=e[0].Logical.x,this.y=e[0].Logical.y):(this.x=e[0].x,this.y=e[0].y):(this.x=e[0],this.y=e[1])}toPhysical(e){return new On(this.x*e,this.y*e)}[io](){return{x:this.x,y:this.y}}toJSON(){return this[io]()}}class On{constructor(...e){this.type="Physical",e.length===1?"Physical"in e[0]?(this.x=e[0].Physical.x,this.y=e[0].Physical.y):(this.x=e[0].x,this.y=e[0].y):(this.x=e[0],this.y=e[1])}toLogical(e){return new Jf(this.x/e,this.y/e)}[io](){return{x:this.x,y:this.y}}toJSON(){return this[io]()}}class zi{constructor(e){this.position=e}toLogical(e){return this.position instanceof Jf?this.position:this.position.toLogical(e)}toPhysical(e){return this.position instanceof On?this.position:this.position.toPhysical(e)}[io](){return{[`${this.position.type}`]:{x:this.position.x,y:this.position.y}}}toJSON(){return this[io]()}}class Hs extends Zv{constructor(e){super(e)}static async new(e,o,n){return R("plugin:image|new",{rgba:e,width:o,height:n}).then(r=>new Hs(r))}static async fromBytes(e){return R("plugin:image|from_bytes",{bytes:e}).then(o=>new Hs(o))}static async fromPath(e){return R("plugin:image|from_path",{path:e}).then(o=>new Hs(o))}async rgba(){return R("plugin:image|rgba",{rid:this.rid}).then(e=>new Uint8Array(e))}async size(){return R("plugin:image|size",{rid:this.rid})}}function Nu(t){return t==null?null:typeof t=="string"?t:t instanceof Hs?t.rid:t}var ic;(function(t){t[t.Critical=1]="Critical",t[t.Informational=2]="Informational"})(ic||(ic={}));class nm{constructor(e){this._preventDefault=!1,this.event=e.event,this.id=e.id}preventDefault(){this._preventDefault=!0}isPreventDefault(){return this._preventDefault}}var Fu;(function(t){t.None="none",t.Normal="normal",t.Indeterminate="indeterminate",t.Paused="paused",t.Error="error"})(Fu||(Fu={}));function Yf(){return new Qf(window.__TAURI_INTERNALS__.metadata.currentWindow.label,{skip:!0})}async function Bl(){return R("plugin:window|get_all_windows").then(t=>t.map(e=>new Qf(e,{skip:!0})))}const Al=["tauri://created","tauri://error"];class Qf{constructor(e,o={}){var n;this.label=e,this.listeners=Object.create(null),o!=null&&o.skip||R("plugin:window|create",{options:{...o,parent:typeof o.parent=="string"?o.parent:(n=o.parent)===null||n===void 0?void 0:n.label,label:e}}).then(async()=>this.emit("tauri://created")).catch(async r=>this.emit("tauri://error",r))}static async getByLabel(e){var o;return(o=(await Bl()).find(n=>n.label===e))!==null&&o!==void 0?o:null}static getCurrent(){return Yf()}static async getAll(){return Bl()}static async getFocusedWindow(){for(const e of await Bl())if(await e.isFocused())return e;return null}async listen(e,o){return this._handleTauriEvent(e,o)?()=>{const n=this.listeners[e];n.splice(n.indexOf(o),1)}:qc(e,o,{target:{kind:"Window",label:this.label}})}async once(e,o){return this._handleTauriEvent(e,o)?()=>{const n=this.listeners[e];n.splice(n.indexOf(o),1)}:em(e,o,{target:{kind:"Window",label:this.label}})}async emit(e,o){if(Al.includes(e)){for(const n of this.listeners[e]||[])n({event:e,id:-1,payload:o});return}return tm(e,o)}async emitTo(e,o,n){if(Al.includes(o)){for(const r of this.listeners[o]||[])r({event:o,id:-1,payload:n});return}return om(e,o,n)}_handleTauriEvent(e,o){return Al.includes(e)?(e in this.listeners?this.listeners[e].push(o):this.listeners[e]=[o],!0):!1}async scaleFactor(){return R("plugin:window|scale_factor",{label:this.label})}async innerPosition(){return R("plugin:window|inner_position",{label:this.label}).then(e=>new On(e))}async outerPosition(){return R("plugin:window|outer_position",{label:this.label}).then(e=>new On(e))}async innerSize(){return R("plugin:window|inner_size",{label:this.label}).then(e=>new Dr(e))}async outerSize(){return R("plugin:window|outer_size",{label:this.label}).then(e=>new Dr(e))}async isFullscreen(){return R("plugin:window|is_fullscreen",{label:this.label})}async isMinimized(){return R("plugin:window|is_minimized",{label:this.label})}async isMaximized(){return R("plugin:window|is_maximized",{label:this.label})}async isFocused(){return R("plugin:window|is_focused",{label:this.label})}async isDecorated(){return R("plugin:window|is_decorated",{label:this.label})}async isResizable(){return R("plugin:window|is_resizable",{label:this.label})}async isMaximizable(){return R("plugin:window|is_maximizable",{label:this.label})}async isMinimizable(){return R("plugin:window|is_minimizable",{label:this.label})}async isClosable(){return R("plugin:window|is_closable",{label:this.label})}async isVisible(){return R("plugin:window|is_visible",{label:this.label})}async title(){return R("plugin:window|title",{label:this.label})}async theme(){return R("plugin:window|theme",{label:this.label})}async isAlwaysOnTop(){return R("plugin:window|is_always_on_top",{label:this.label})}async activityName(){return R("plugin:window|activity_name",{label:this.label})}async sceneIdentifier(){return R("plugin:window|scene_identifier",{label:this.label})}async center(){return R("plugin:window|center",{label:this.label})}async requestUserAttention(e){let o=null;return e&&(e===ic.Critical?o={type:"Critical"}:o={type:"Informational"}),R("plugin:window|request_user_attention",{label:this.label,value:o})}async setResizable(e){return R("plugin:window|set_resizable",{label:this.label,value:e})}async setEnabled(e){return R("plugin:window|set_enabled",{label:this.label,value:e})}async isEnabled(){return R("plugin:window|is_enabled",{label:this.label})}async setMaximizable(e){return R("plugin:window|set_maximizable",{label:this.label,value:e})}async setMinimizable(e){return R("plugin:window|set_minimizable",{label:this.label,value:e})}async setClosable(e){return R("plugin:window|set_closable",{label:this.label,value:e})}async setTitle(e){return R("plugin:window|set_title",{label:this.label,value:e})}async maximize(){return R("plugin:window|maximize",{label:this.label})}async unmaximize(){return R("plugin:window|unmaximize",{label:this.label})}async toggleMaximize(){return R("plugin:window|toggle_maximize",{label:this.label})}async minimize(){return R("plugin:window|minimize",{label:this.label})}async unminimize(){return R("plugin:window|unminimize",{label:this.label})}async show(){return R("plugin:window|show",{label:this.label})}async hide(){return R("plugin:window|hide",{label:this.label})}async close(){return R("plugin:window|close",{label:this.label})}async destroy(){return R("plugin:window|destroy",{label:this.label})}async setDecorations(e){return R("plugin:window|set_decorations",{label:this.label,value:e})}async setShadow(e){return R("plugin:window|set_shadow",{label:this.label,value:e})}async setEffects(e){return R("plugin:window|set_effects",{label:this.label,value:e})}async clearEffects(){return R("plugin:window|set_effects",{label:this.label,value:null})}async setAlwaysOnTop(e){return R("plugin:window|set_always_on_top",{label:this.label,value:e})}async setAlwaysOnBottom(e){return R("plugin:window|set_always_on_bottom",{label:this.label,value:e})}async setContentProtected(e){return R("plugin:window|set_content_protected",{label:this.label,value:e})}async setSize(e){return R("plugin:window|set_size",{label:this.label,value:e instanceof Mr?e:new Mr(e)})}async setMinSize(e){return R("plugin:window|set_min_size",{label:this.label,value:e instanceof Mr?e:e?new Mr(e):null})}async setMaxSize(e){return R("plugin:window|set_max_size",{label:this.label,value:e instanceof Mr?e:e?new Mr(e):null})}async setSizeConstraints(e){function o(n){return n?{Logical:n}:null}return R("plugin:window|set_size_constraints",{label:this.label,value:{minWidth:o(e==null?void 0:e.minWidth),minHeight:o(e==null?void 0:e.minHeight),maxWidth:o(e==null?void 0:e.maxWidth),maxHeight:o(e==null?void 0:e.maxHeight)}})}async setPosition(e){return R("plugin:window|set_position",{label:this.label,value:e instanceof zi?e:new zi(e)})}async setFullscreen(e){return R("plugin:window|set_fullscreen",{label:this.label,value:e})}async setFullscreenOnMonitor(e){return R("plugin:window|set_fullscreen_on_monitor",{label:this.label,value:e})}async setSimpleFullscreen(e){return R("plugin:window|set_simple_fullscreen",{label:this.label,value:e})}async setFocus(){return R("plugin:window|set_focus",{label:this.label})}async setFocusable(e){return R("plugin:window|set_focusable",{label:this.label,value:e})}async setIcon(e){return R("plugin:window|set_icon",{label:this.label,value:Nu(e)})}async setSkipTaskbar(e){return R("plugin:window|set_skip_taskbar",{label:this.label,value:e})}async setCursorGrab(e){return R("plugin:window|set_cursor_grab",{label:this.label,value:e})}async setCursorVisible(e){return R("plugin:window|set_cursor_visible",{label:this.label,value:e})}async setCursorIcon(e){return R("plugin:window|set_cursor_icon",{label:this.label,value:e})}async setBackgroundColor(e){return R("plugin:window|set_background_color",{label:this.label,value:e})}async setCursorPosition(e){return R("plugin:window|set_cursor_position",{label:this.label,value:e instanceof zi?e:new zi(e)})}async setIgnoreCursorEvents(e){return R("plugin:window|set_ignore_cursor_events",{label:this.label,value:e})}async startDragging(){return R("plugin:window|start_dragging",{label:this.label})}async startResizeDragging(e){return R("plugin:window|start_resize_dragging",{label:this.label,value:e})}async setBadgeCount(e){return R("plugin:window|set_badge_count",{label:this.label,value:e})}async setBadgeLabel(e){return R("plugin:window|set_badge_label",{label:this.label,value:e})}async setOverlayIcon(e){return R("plugin:window|set_overlay_icon",{label:this.label,value:e?Nu(e):void 0})}async setProgressBar(e){return R("plugin:window|set_progress_bar",{label:this.label,value:e})}async setVisibleOnAllWorkspaces(e){return R("plugin:window|set_visible_on_all_workspaces",{label:this.label,value:e})}async setTitleBarStyle(e){return R("plugin:window|set_title_bar_style",{label:this.label,value:e})}async setTheme(e){return R("plugin:window|set_theme",{label:this.label,value:e})}async onResized(e){return this.listen(Vt.WINDOW_RESIZED,o=>{o.payload=new Dr(o.payload),e(o)})}async onMoved(e){return this.listen(Vt.WINDOW_MOVED,o=>{o.payload=new On(o.payload),e(o)})}async onCloseRequested(e){return this.listen(Vt.WINDOW_CLOSE_REQUESTED,async o=>{const n=new nm(o);await e(n),n.isPreventDefault()||await this.destroy()})}async onDragDropEvent(e){const o=await this.listen(Vt.DRAG_ENTER,i=>{e({...i,payload:{type:"enter",paths:i.payload.paths,position:new On(i.payload.position)}})}),n=await this.listen(Vt.DRAG_OVER,i=>{e({...i,payload:{type:"over",position:new On(i.payload.position)}})}),r=await this.listen(Vt.DRAG_DROP,i=>{e({...i,payload:{type:"drop",paths:i.payload.paths,position:new On(i.payload.position)}})}),s=await this.listen(Vt.DRAG_LEAVE,i=>{e({...i,payload:{type:"leave"}})});return async()=>{await Promise.all([o(),r(),n(),s()])}}async onFocusChanged(e){const o=await this.listen(Vt.WINDOW_FOCUS,r=>{e({...r,payload:!0})}),n=await this.listen(Vt.WINDOW_BLUR,r=>{e({...r,payload:!1})});return async()=>{await Promise.all([o(),n()])}}async onScaleChanged(e){return this.listen(Vt.WINDOW_SCALE_FACTOR_CHANGED,o=>{o.payload.size=new Dr(o.payload.size),e(o)})}async onThemeChanged(e){return this.listen(Vt.WINDOW_THEME_CHANGED,e)}}var Eu;(function(t){t.Disabled="disabled",t.Throttle="throttle",t.Suspend="suspend"})(Eu||(Eu={}));var Ou;(function(t){t.Default="default",t.FluentOverlay="fluentOverlay"})(Ou||(Ou={}));var zu;(function(t){t.AppearanceBased="appearanceBased",t.Light="light",t.Dark="dark",t.MediumLight="mediumLight",t.UltraDark="ultraDark",t.Titlebar="titlebar",t.Selection="selection",t.Menu="menu",t.Popover="popover",t.Sidebar="sidebar",t.HeaderView="headerView",t.Sheet="sheet",t.WindowBackground="windowBackground",t.HudWindow="hudWindow",t.FullScreenUI="fullScreenUI",t.Tooltip="tooltip",t.ContentBackground="contentBackground",t.UnderWindowBackground="underWindowBackground",t.UnderPageBackground="underPageBackground",t.LiquidGlassRegular="liquidGlassRegular",t.LiquidGlassClear="liquidGlassClear",t.Mica="mica",t.Blur="blur",t.Acrylic="acrylic",t.Tabbed="tabbed",t.TabbedDark="tabbedDark",t.TabbedLight="tabbedLight"})(zu||(zu={}));var Mu;(function(t){t.FollowsWindowActiveState="followsWindowActiveState",t.Active="active",t.Inactive="inactive"})(Mu||(Mu={}));const de=!("__TAURI_INTERNALS__"in window)&&!("__TAURI__"in window);async function Zf(){const t=await fetch("/api/webauthn/capability");return Go(t)}function Ds(t){const e=t.replace(/-/g,"+").replace(/_/g,"/"),o=e+"=".repeat((4-e.length%4)%4),n=atob(o),r=new Uint8Array(n.length);for(let s=0;s<n.length;s++)r[s]=n.charCodeAt(s);return r}function Mn(t){const e=new Uint8Array(t);let o="";for(let n=0;n<e.length;n++)o+=String.fromCharCode(e[n]);return btoa(o).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function rm(t){const e=t==null?void 0:t.publicKey;if(!e)throw new Error("注册挑战缺少 publicKey");return e.challenge=Ds(e.challenge),e.user.id=Ds(e.user.id),Array.isArray(e.excludeCredentials)&&(e.excludeCredentials=e.excludeCredentials.map(o=>({...o,id:Ds(o.id)}))),e}function sm(t){const e=t==null?void 0:t.publicKey;if(!e)throw new Error("认证挑战缺少 publicKey");return e.challenge=Ds(e.challenge),Array.isArray(e.allowCredentials)&&(e.allowCredentials=e.allowCredentials.map(o=>({...o,id:Ds(o.id)}))),e}function im(t){const e=t.response,o=typeof e.getTransports=="function"?e.getTransports():void 0;return{id:t.id,rawId:Mn(t.rawId),type:t.type,response:{attestationObject:Mn(e.attestationObject),clientDataJSON:Mn(e.clientDataJSON),...o!=null&&o.length?{transports:o}:{}}}}function am(t){const e=t.response;return{id:t.id,rawId:Mn(t.rawId),type:t.type,response:{authenticatorData:Mn(e.authenticatorData),clientDataJSON:Mn(e.clientDataJSON),signature:Mn(e.signature),userHandle:e.userHandle?Mn(e.userHandle):null}}}async function lm(){const t=await Go(await fetch("/api/webauthn/register/begin",{method:"POST"})),e=await navigator.credentials.create({publicKey:rm(t.challenge)});if(!e)throw new Error("未生成通行密钥");const o=await Go(await fetch("/api/webauthn/register/finish",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({state:t.state,credential:im(e)})}));return{id:o.id,label:o.label,createdAt:Math.floor(Date.now()/1e3)}}async function cm(){const t=await Go(await fetch("/api/webauthn/login/begin",{method:"POST"})),e=await navigator.credentials.get({publicKey:sm(t.challenge)});if(!e)throw new Error("未读取到通行密钥");await Go(await fetch("/api/webauthn/login/finish",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({state:t.state,credential:am(e)})}))}async function Go(t){const e=await t.json().catch(()=>({}));if(!t.ok||e.error)throw new Error(String(e.error||`HTTP ${t.status}`));return e}async function ye(t,e={}){if(!de)return R(t,e);const o=await fetch("/api/invoke",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({cmd:t,args:e})});return(await Go(o)).result}async function Pl(t,e){if(!de)return qc(t,e);if(t!=="cli-line"&&t!=="cli-done")return()=>{};const o=new EventSource("/api/events"),n=r=>{try{const s=JSON.parse(r.data);s.event===t&&e({payload:s.payload})}catch{}};return o.addEventListener("message",n),()=>{o.removeEventListener("message",n),o.close()}}const dm={setTheme:async()=>{},minimize:async()=>{},toggleMaximize:async()=>{},close:async()=>{},isMaximized:async()=>!1},um=de?dm:Yf();async function Mi(){return de?Go(await fetch("/api/session")):{firstRun:!1,authenticated:!0}}async function hm(t,e){await Go(await fetch("/api/setup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:t,password:e})}))}async function fm(t,e){await Go(await fetch("/api/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:t,password:e})}))}async function pm(){await Go(await fetch("/api/logout",{method:"POST"}))}function $(t,e,o,n){var r=arguments.length,s=r<3?e:n===null?n=Object.getOwnPropertyDescriptor(e,o):n,i;if(typeof Reflect=="object"&&typeof Reflect.decorate=="function")s=Reflect.decorate(t,e,o,n);else for(var a=t.length-1;a>=0;a--)(i=t[a])&&(s=(r<3?i(s):r>3?i(e,o,s):i(e,o))||s);return r>3&&s&&Object.defineProperty(e,o,s),s}class Gc{constructor(e,o,n=!1){this.evaluate=e,this.policy=o,this.isVolatile=n}}var Xt;(function(t){t[t.needsArrayObservation=1101]="needsArrayObservation",t[t.onlySetDOMPolicyOnce=1201]="onlySetDOMPolicyOnce",t[t.bindingInnerHTMLRequiresTrustedTypes=1202]="bindingInnerHTMLRequiresTrustedTypes",t[t.twoWayBindingRequiresObservables=1203]="twoWayBindingRequiresObservables",t[t.hostBindingWithoutHost=1204]="hostBindingWithoutHost",t[t.unsupportedBindingBehavior=1205]="unsupportedBindingBehavior",t[t.directCallToHTMLTagNotAllowed=1206]="directCallToHTMLTagNotAllowed",t[t.onlySetTemplatePolicyOnce=1207]="onlySetTemplatePolicyOnce",t[t.cannotSetTemplatePolicyAfterCompilation=1208]="cannotSetTemplatePolicyAfterCompilation",t[t.blockedByDOMPolicy=1209]="blockedByDOMPolicy",t[t.invalidHydrationAttributeMarker=1210]="invalidHydrationAttributeMarker",t[t.duplicateRenderInstruction=1211]="duplicateRenderInstruction",t[t.missingElementDefinition=1401]="missingElementDefinition",t[t.noRegistrationForContext=1501]="noRegistrationForContext",t[t.noFactoryForResolver=1502]="noFactoryForResolver",t[t.invalidResolverStrategy=1503]="invalidResolverStrategy",t[t.cannotAutoregisterDependency=1504]="cannotAutoregisterDependency",t[t.cannotResolveKey=1505]="cannotResolveKey",t[t.cannotConstructNativeFunction=1506]="cannotConstructNativeFunction",t[t.cannotJITRegisterNonConstructor=1507]="cannotJITRegisterNonConstructor",t[t.cannotJITRegisterIntrinsic=1508]="cannotJITRegisterIntrinsic",t[t.cannotJITRegisterInterface=1509]="cannotJITRegisterInterface",t[t.invalidResolver=1510]="invalidResolver",t[t.invalidKey=1511]="invalidKey",t[t.noDefaultResolver=1512]="noDefaultResolver",t[t.cyclicDependency=1513]="cyclicDependency",t[t.connectUpdateRequiresController=1514]="connectUpdateRequiresController"})(Xt||(Xt={}));const mi=t=>typeof t=="function",_n=t=>typeof t=="string",gm=()=>{},bm=Object.create(null),wo={warn(t,e){},error(t,e){return new Error(`Error ${t}`)},addMessages(t){Object.assign(bm,t)}},vm=Object.freeze([]);function Kc(){const t=new Map;return Object.freeze({register(e){return t.has(e.type)?!1:(t.set(e.type,e),!0)},getByType(e){return t.get(e)},getForInstance(e){if(e!=null)return t.get(e.constructor)}})}function e0(){const t=new WeakMap;return function(e){let o=t.get(e);if(o===void 0){let n=Reflect.getPrototypeOf(e);for(;o===void 0&&n!==null;)o=t.get(n),n=Reflect.getPrototypeOf(n);o=o===void 0?[]:o.slice(0),t.set(e,o)}return o}}function Fr(t){t.prototype.toJSON=gm}class t0 extends Gc{createObserver(){return this}bind(e){return this.evaluate(e.source,e.context)}}Fr(t0);function o0(t,e){return new t0(t,e)}class ac{constructor(e,o){this.sub1=void 0,this.sub2=void 0,this.spillover=void 0,this.subject=e,this.sub1=o}has(e){return this.spillover===void 0?this.sub1===e||this.sub2===e:this.spillover.indexOf(e)!==-1}subscribe(e){const o=this.spillover;if(o===void 0){if(this.has(e))return;if(this.sub1===void 0){this.sub1=e;return}if(this.sub2===void 0){this.sub2=e;return}this.spillover=[this.sub1,this.sub2,e],this.sub1=void 0,this.sub2=void 0}else o.indexOf(e)===-1&&o.push(e)}unsubscribe(e){const o=this.spillover;if(o===void 0)this.sub1===e?this.sub1=void 0:this.sub2===e&&(this.sub2=void 0);else{const n=o.indexOf(e);n!==-1&&o.splice(n,1)}}notify(e){const o=this.spillover,n=this.subject;if(o===void 0){const r=this.sub1,s=this.sub2;r!==void 0&&r.handleChange(n,e),s!==void 0&&s.handleChange(n,e)}else for(let r=0,s=o.length;r<s;++r)o[r].handleChange(n,e)}}class n0{constructor(e){this.subscribers={},this.subjectSubscribers=null,this.subject=e}notify(e){var o,n;(o=this.subscribers[e])===null||o===void 0||o.notify(e),(n=this.subjectSubscribers)===null||n===void 0||n.notify(e)}subscribe(e,o){var n,r;let s;o?s=(n=this.subscribers[o])!==null&&n!==void 0?n:this.subscribers[o]=new ac(this.subject):s=(r=this.subjectSubscribers)!==null&&r!==void 0?r:this.subjectSubscribers=new ac(this.subject),s.subscribe(e)}unsubscribe(e,o){var n,r;o?(n=this.subscribers[o])===null||n===void 0||n.unsubscribe(e):(r=this.subjectSubscribers)===null||r===void 0||r.unsubscribe(e)}}const To=[],lc=[],mm=globalThis.requestAnimationFrame;let Xc=!0;function ym(){if(lc.length)throw lc.shift()}function km(t){try{t.call()}catch(e){if(Xc)lc.push(e),setTimeout(ym,0);else throw To.length=0,e}}function cc(){let e=0;for(;e<To.length;)if(km(To[e]),e++,e>1024){for(let o=0,n=To.length-e;o<n;o++)To[o]=To[o+e];To.length-=e,e=0}To.length=0}function Lu(t){To.push(t),To.length<2&&(Xc?mm(cc):cc())}const $t=Object.freeze({enqueue:Lu,next:()=>new Promise(Lu),process:cc,setMode:t=>Xc=t}),Ga=Object.freeze({unknown:void 0,coupled:1}),ve=(()=>{const t=$t.enqueue,e=/(:|&&|\|\||if|\?\.)/,o=new WeakMap;let n,r=d=>{throw wo.error(Xt.needsArrayObservation)};function s(d){var c;let p=(c=d.$fastController)!==null&&c!==void 0?c:o.get(d);return p===void 0&&(Array.isArray(d)?p=r(d):o.set(d,p=new n0(d))),p}const i=e0();class a{constructor(c){this.name=c,this.field=`_${c}`,this.callback=`${c}Changed`}getValue(c){return n!==void 0&&n.watch(c,this.name),c[this.field]}setValue(c,p){const v=this.field,w=c[v];if(w!==p){c[v]=p;const A=c[this.callback];mi(A)&&A.call(c,w,p),s(c).notify(this.name)}}}class l extends ac{constructor(c,p,v=!1){super(c,p),this.expression=c,this.isVolatileBinding=v,this.needsRefresh=!0,this.needsQueue=!0,this.isAsync=!0,this.first=this,this.last=null,this.propertySource=void 0,this.propertyName=void 0,this.notifier=void 0,this.next=void 0}setMode(c){this.isAsync=this.needsQueue=c}bind(c){const p=this.observe(c.source,c.context);return!c.isBound&&this.requiresUnbind(c)&&c.onUnbind(this),p}requiresUnbind(c){return c.sourceLifetime!==Ga.coupled||this.first!==this.last||this.first.propertySource!==c.source}unbind(c){this.dispose()}observe(c,p){this.needsRefresh&&this.last!==null&&this.dispose();const v=n;n=this.needsRefresh?this:void 0,this.needsRefresh=this.isVolatileBinding;let w;try{w=this.expression(c,p)}finally{n=v}return w}disconnect(){this.dispose()}dispose(){if(this.last!==null){let c=this.first;for(;c!==void 0;)c.notifier.unsubscribe(this,c.propertyName),c=c.next;this.last=null,this.needsRefresh=this.needsQueue=this.isAsync}}watch(c,p){const v=this.last,w=s(c),A=v===null?this.first:{};if(A.propertySource=c,A.propertyName=p,A.notifier=w,w.subscribe(this,p),v!==null){if(!this.needsRefresh){let N;n=void 0,N=v.propertySource[v.propertyName],n=this,c===N&&(this.needsRefresh=!0)}v.next=A}this.last=A}handleChange(){this.needsQueue?(this.needsQueue=!1,t(this)):this.isAsync||this.call()}call(){this.last!==null&&(this.needsQueue=this.isAsync,this.notify(this))}*records(){let c=this.first;for(;c!==void 0;)yield c,c=c.next}}return Fr(l),Object.freeze({setArrayObserverFactory(d){r=d},getNotifier:s,track(d,c){n&&n.watch(d,c)},trackVolatile(){n&&(n.needsRefresh=!0)},notify(d,c){s(d).notify(c)},defineProperty(d,c){_n(c)&&(c=new a(c)),i(d).push(c),Reflect.defineProperty(d,c.name,{enumerable:!0,get(){return c.getValue(this)},set(p){c.setValue(this,p)}})},getAccessors:i,binding(d,c,p=this.isVolatileBinding(d)){return new l(d,c,p)},isVolatileBinding(d){return e.test(d.toString())}})})();function Fe(t,e){ve.defineProperty(t,e)}const Hu=(()=>{let t=null;return{get(){return t},set(e){t=e}}})(),ni=Object.freeze({default:{index:0,length:0,get event(){return ni.getEvent()},eventDetail(){return this.event.detail},eventTarget(){return this.event.target}},getEvent(){return Hu.get()},setEvent(t){Hu.set(t)}});class wm extends Gc{createObserver(e){return ve.binding(this.evaluate,e,this.isVolatile)}}function r0(t,e,o=ve.isVolatileBinding(t)){return new wm(t,e,o)}const Ge=Object.freeze({none:0,attribute:1,booleanAttribute:2,property:3,content:4,tokenList:5,event:6}),$m=/^[\u0000-\u0020\u007F]+|[\u0000-\u0020\u007F]+$/g,Sm=/[\u0000-\u0020\u007F]+/g,xm=/^(?:javascript|vbscript|data):/;function dc(t){return t.replace($m,"")}function _m(t){try{return decodeURIComponent(t)}catch{return t}}function Cm(t){let e=dc(t);for(let o=0;o<3;++o){const n=_m(e);if(n===e)break;e=dc(n)}return e=e.replace(Sm,"").toLowerCase(),xm.test(e)}function Bm(t){const e=dc(t);return Cm(e)?"":e}function pn(t,e,o,n){return(r,s,i,...a)=>{i!=null&&(i=Bm(`${i}`)),n(r,s,i,...a)}}function L(t,e,o,n){throw wo.error(Xt.blockedByDOMPolicy)}const Am={"a.href":pn,"area.href":pn,"embed.src":L,"form.action":pn,"frame.src":pn,"iframe.src":pn,"iframe.srcdoc":L,"link.href":L,"object.data":L,"script.src":L,"script.text":L},Pm={"button.formaction":pn,"input.formaction":pn,"object.codebase":L},Im={"button.formAction":pn,"input.formAction":pn,"object.codeBase":L,"script.innerText":L,"script.textContent":L,"style.innerText":L,"style.textContent":L};function Tm(t,e,o){var n;const r=e===Ge.attribute?Pm:e===Ge.property?Im:void 0;if(r){const s=`${t}.${o}`;return(n=r[s])!==null&&n!==void 0?n:Am[s]}}const Nm={onabort:L,onauxclick:L,onbeforeinput:L,onbeforematch:L,onblur:L,oncancel:L,oncanplay:L,oncanplaythrough:L,onchange:L,onclick:L,onclose:L,oncontextlost:L,oncontextmenu:L,oncontextrestored:L,oncopy:L,oncuechange:L,oncut:L,ondblclick:L,ondrag:L,ondragend:L,ondragenter:L,ondragleave:L,ondragover:L,ondragstart:L,ondrop:L,ondurationchange:L,onemptied:L,onended:L,onerror:L,onfocus:L,onformdata:L,oninput:L,oninvalid:L,onkeydown:L,onkeypress:L,onkeyup:L,onload:L,onloadeddata:L,onloadedmetadata:L,onloadstart:L,onmousedown:L,onmouseenter:L,onmouseleave:L,onmousemove:L,onmouseout:L,onmouseover:L,onmouseup:L,onpaste:L,onpause:L,onplay:L,onplaying:L,onprogress:L,onratechange:L,onreset:L,onresize:L,onscroll:L,onsecuritypolicyviolation:L,onseeked:L,onseeking:L,onselect:L,onslotchange:L,onstalled:L,onsubmit:L,onsuspend:L,ontimeupdate:L,ontoggle:L,onvolumechange:L,onwaiting:L,onwebkitanimationend:L,onwebkitanimationiteration:L,onwebkitanimationstart:L,onwebkittransitionend:L,onwheel:L};function Fm(t,e){if(t===Ge.property&&e==="innerHTML")return L;if(t===Ge.attribute||t===Ge.property||t===Ge.event)return Nm[e]}function Em(t,e,o,n){var r;const s=(r=Tm((t??"").toLowerCase(),e,o))!==null&&r!==void 0?r:Fm(e,o);return s?s(t,e,o,n):n}const Du=t=>t,Om=globalThis.trustedTypes?globalThis.trustedTypes.createPolicy("fast-html",{createHTML:Du}):{createHTML:Du},s0=Object.freeze({createHTML(t){return Om.createHTML(t)},protect:Em});let Il=s0;const es=Object.freeze({get policy(){return Il},setPolicy(t){if(Il!==s0)throw wo.error(Xt.onlySetDOMPolicyOnce);Il=t},setAttribute(t,e,o){o==null?t.removeAttribute(e):t.setAttribute(e,o)},setBooleanAttribute(t,e,o){o?t.setAttribute(e,""):t.removeAttribute(e)}}),Tl="boolean",Ru="reflect",da=Object.freeze({locate:e0()}),zm={toView(t){return t?"":null},fromView(t){return!!t}};function Vu(t){if(t==null)return null;const e=t*1;return isNaN(e)?null:e}const Zo={toView(t){const e=Vu(t);return e&&e.toString()},fromView:Vu};class ua{constructor(e,o,n=o.toLowerCase(),r=Ru,s){this.guards=new Set,this.Owner=e,this.name=o,this.attribute=n,this.mode=r,this.converter=s,this.fieldName=`_${o}`,this.callbackName=`${o}Changed`,this.hasCallback=this.callbackName in e.prototype,r===Tl&&s===void 0&&(this.converter=zm)}setValue(e,o){const n=e[this.fieldName],r=this.converter;r!==void 0&&(o=r.fromView(o)),n!==o&&(e[this.fieldName]=o,this.tryReflectToAttribute(e),this.hasCallback&&e[this.callbackName](n,o),e.$fastController.notify(this.name))}getValue(e){return ve.track(e,this.name),e[this.fieldName]}onAttributeChangedCallback(e,o){this.guards.has(e)||(this.guards.add(e),this.mode===Tl?this.setValue(e,o!==null):this.setValue(e,o),this.guards.delete(e))}tryReflectToAttribute(e){const o=this.mode,n=this.guards;n.has(e)||o==="fromView"||$t.enqueue(()=>{n.add(e);const r=e[this.fieldName];switch(o){case Ru:{const s=this.converter;es.setAttribute(e,this.attribute,s!==void 0?s.toView(r):r);break}case Tl:es.setBooleanAttribute(e,this.attribute,r);break}n.delete(e)})}static collect(e,...o){const n=[];o.push(da.locate(e));for(let r=0,s=o.length;r<s;++r){const i=o[r];if(i!==void 0)for(let a=0,l=i.length;a<l;++a){const d=i[a];_n(d)?n.push(new ua(e,d)):n.push(new ua(e,d.property,d.attribute,d.mode,d.converter))}}return n}}function E(t,e){let o;function n(r,s){arguments.length>1&&(o.property=s),da.locate(r.constructor).push(o)}if(arguments.length>1){o={},n(t,e);return}return o=t===void 0?{}:t,n}let Nl;function i0(t){return t.reduce((e,o)=>(o instanceof Nt?e.push(...i0(o.styles)):e.push(o),e),[])}class Nt{get strategy(){return this._strategy===null&&(Nl||Nt.setDefaultStrategy(Nt.supportsAdoptedStyleSheets?Mm():Hm()),this.withStrategy(Nl)),this._strategy}constructor(e){this.styles=e,this.targets=new WeakSet,this._strategy=null}addStylesTo(e){this.strategy.addStylesTo(e),this.targets.add(e)}removeStylesFrom(e){this.strategy.removeStylesFrom(e),this.targets.delete(e)}isAttachedTo(e){return this.targets.has(e)}withStrategy(e){return this._strategy=new e(i0(this.styles)),this}static setDefaultStrategy(e){Nl=e}static normalize(e){return e===void 0?void 0:Array.isArray(e)?new Nt(e):e instanceof Nt?e:new Nt([e])}}Nt.supportsAdoptedStyleSheets=Array.isArray(document.adoptedStyleSheets)&&"replace"in CSSStyleSheet.prototype;function Mm(){const t=new Map;return class{constructor(o){this.sheets=o.map(n=>{if(n instanceof CSSStyleSheet)return n;let r=t.get(n);return r===void 0&&(r=new CSSStyleSheet,r.replaceSync(n),t.set(n,r)),r})}addStylesTo(o){const n=o;n.adoptedStyleSheets=[...n.adoptedStyleSheets,...this.sheets]}removeStylesFrom(o){const n=o;n.adoptedStyleSheets=n.adoptedStyleSheets.filter(r=>this.sheets.indexOf(r)===-1)}}}let Lm=0;function Hm(){return class{constructor(e){this.styles=e,this.styleClass=`fast-${++Lm}`}addStylesTo(e){const o=e===document?document.body:e;for(let n=0;n<this.styles.length;n++){const r=document.createElement("style");r.innerHTML=this.styles[n],r.className=this.styleClass,o.append(r)}}removeStylesFrom(e){const o=e===document?document.body:e,n=o.querySelectorAll(`.${this.styleClass}`);for(let r=0,s=n.length;r<s;++r)o.removeChild(n[r])}}}const Uu={define(t,e,o,n,r){n.define(t,e,o)}},Dm={},ju=new WeakMap,Fl=Kc(),ha=new WeakMap,Wu=new WeakMap,ri=Object.freeze({register(t){if(!Fl.register(t))return!1;const e=a0(t.registry);return Object.prototype.hasOwnProperty.call(e,t.name)||ve.defineProperty(e,t.name),e[t.name]=t.type,!0},getByType:Fl.getByType,getForInstance:Fl.getForInstance,whenRegistered:Rm});function a0(t=customElements){if(t===customElements)return Dm;let e=ju.get(t);return e||(e={},ju.set(t,e)),e}function qu(t){return t===void 0?void 0:ri.getByType(t)}function Rm(t,e=customElements){const o=a0(e);Object.prototype.hasOwnProperty.call(o,t)||ve.defineProperty(o,t);const n=qu(o[t]);return n!==void 0?Promise.resolve(n):new Promise(r=>{const s=ve.getNotifier(o),i={handleChange:()=>{const a=qu(o[t]);a!==void 0&&(s.unsubscribe(i,t),r(a))}};s.subscribe(i,t)})}function Vm(t,e){if(Wu.has(e))return!1;let o=ha.get(t);const n=o===void 0;o===void 0&&(o=new Set,ha.set(t,o));const r=new WeakRef(e);return o.add(r),Wu.set(e,r),n}function Um(t,e){const o=ha.get(t);if(o!==void 0){ha.delete(t);for(const n of o){const r=n.deref();r!==void 0&&e(r)}}}const Gu={mode:"open"},Ku={},Xu=new Set,fa=new WeakMap,Gi=new WeakMap,pr=new WeakMap,Ju=new WeakMap,jm=new WeakMap;function Wm(t){return mi(t)}function qm(t){return typeof(t==null?void 0:t.then)=="function"}function Yu(t,e){if(Gi.delete(t),t.template===void 0&&e!==void 0&&(t.template=e),t.template!==void 0)return pr.delete(t),fa.delete(t),t.template}function l0(t,e=t.registry,o){if(!(o!=null&&o.length))return;const n=t;let r=Ju.get(n);if(!(r!=null&&r.has(e))){r===void 0&&(r=new WeakSet,Ju.set(n,r)),r.add(e);for(const s of o)s(t)}}function El(t){var e;return(e=jm.get(t))!==null&&e!==void 0?e:null}function c0(t){if(t.template!==void 0)return pr.delete(t),t.template;const e=Gi.get(t);if(e)return e;const o=fa.get(t);if(!o)return;pr.delete(t);let n;try{n=o(t)}catch(r){throw pr.set(t,r),r}if(qm(n)){const r=Promise.resolve(n).then(s=>Yu(t,s)).catch(s=>{throw Gi.delete(t),pr.set(t,s),s});return Gi.set(t,r),r}return Yu(t,n)}function Gm(t,e){const o=t;if(e===void 0){pr.delete(o);return}pr.set(o,e)}class Ko{get isDefined(){return this.platformDefined}constructor(e,o=e.definition){var n;this.platformDefined=!1,_n(o)&&(o={name:o}),this.type=e,this.name=o.name,this.registry=(n=o.registry)!==null&&n!==void 0?n:customElements,Wm(o.template)?fa.set(this,o.template):this.template=o.template;const r=e.prototype,s=ua.collect(e,o.attributes),i=new Array(s.length),a={},l={};for(let d=0,c=s.length;d<c;++d){const p=s[d];i[d]=p.attribute,a[p.name]=p,l[p.attribute]=p,ve.defineProperty(r,p)}Reflect.defineProperty(e,"observedAttributes",{value:i,enumerable:!0}),this.attributes=s,this.propertyLookup=a,this.attributeLookup=l,this.shadowOptions=o.shadowOptions===void 0?Gu:o.shadowOptions===null?void 0:Object.assign(Object.assign({},Gu),o.shadowOptions),this.elementOptions=o.elementOptions===void 0?Ku:Object.assign(Object.assign({},Ku),o.elementOptions),this.styles=Nt.normalize(o.styles),this.schema=o.schema,ri.register(this)}define(e=this.registry,o){const n=this.type;if(!e.get(this.name)){if(l0(this,e,o),this.template===void 0&&fa.has(this))return Promise.resolve().then(()=>c0(this)).then(r=>{r!==void 0&&!e.get(this.name)&&(this.platformDefined,this.platformDefined=!0,Uu.define(this.name,n,this.elementOptions,e))}).catch(r=>{Gm(this,r),ve.notify(this,"template")}),this;this.platformDefined,this.platformDefined=!0,Uu.define(this.name,n,this.elementOptions,e)}return this}static compose(e,o){const n=Xu.has(e)||ri.getByType(e)?new Ko(class extends e{},o):new Ko(e,o);return Promise.resolve(n)}static registerBaseType(e){Xu.add(e)}}Ko.getByType=ri.getByType;Ko.getForInstance=ri.getForInstance;ve.defineProperty(Ko.prototype,"template");const Km={bubbles:!0,composed:!0,cancelable:!0},Ol="isConnected",d0=new WeakMap,zl=Symbol("fast-late-attribute-observer");function Ki(t){var e,o;return(o=(e=t.shadowRoot)!==null&&e!==void 0?e:d0.get(t))!==null&&o!==void 0?o:null}let Qu;var Mt;(function(t){t[t.connecting=0]="connecting",t[t.connected=1]="connected",t[t.disconnecting=2]="disconnecting",t[t.disconnected=3]="disconnected"})(Mt||(Mt={}));class Lo{get isConnected(){return ve.track(this,Ol),this.stage===Mt.connected}get context(){var e,o;return(o=(e=this.view)===null||e===void 0?void 0:e.context)!==null&&o!==void 0?o:ni.default}get isBound(){var e,o;return(o=(e=this.view)===null||e===void 0?void 0:e.isBound)!==null&&o!==void 0?o:!1}get sourceLifetime(){var e;return(e=this.view)===null||e===void 0?void 0:e.sourceLifetime}get template(){var e;if(this._template===null){const o=this.definition;this.source.resolveTemplate?this._template=this.source.resolveTemplate():o.template&&(this._template=(e=o.template)!==null&&e!==void 0?e:null)}return this._template}set template(e){this._template!==e&&(this._template=e,this.needsInitialization||this.renderTemplate(e))}get shadowOptions(){return this._shadowRootOptions}set shadowOptions(e){if(this._shadowRootOptions===void 0&&e!==void 0){this._shadowRootOptions=e;let o=this.source.shadowRoot;o?this.hasExistingShadowRoot=!0:(o=this.source.attachShadow(e),e.mode==="closed"&&d0.set(this.source,o))}}get mainStyles(){var e;if(this._mainStyles===null){const o=this.definition;this.source.resolveStyles?this._mainStyles=this.source.resolveStyles():o.styles&&(this._mainStyles=(e=o.styles)!==null&&e!==void 0?e:null)}return this._mainStyles}set mainStyles(e){this._mainStyles!==e&&(this._mainStyles!==null&&this.removeStyles(this._mainStyles),this._mainStyles=e,this.needsInitialization||this.addStyles(e))}constructor(e,o){this.boundObservables=null,this.needsInitialization=!0,this.hasExistingShadowRoot=!1,this.isPrerendered=new Promise(s=>{this._resolvePrerendered=s}),this.isHydrated=new Promise(s=>{this._resolveHydrated=s}),this._template=null,this.stage=Mt.disconnected,this.guardBehaviorConnection=!1,this.behaviors=null,this.behaviorsConnected=!1,this._mainStyles=null,this.$fastController=this,this.view=null,this._notifier=new n0(e),this.source=e,this.definition=o,this.shadowOptions=o.shadowOptions;const n=Reflect.getPrototypeOf(e),r=n===null?[]:ve.getAccessors(n);if(r.length>0){const s=this.boundObservables=Object.create(null);for(let i=0,a=r.length;i<a;++i){const l=r[i].name,d=e[l];d!==void 0&&(delete e[l],s[l]=d)}Object.keys(s).length===0&&(this.boundObservables=null)}this.captureBoundObservables()}get subject(){return this._notifier.subject}notify(e){this._notifier.notify(e)}subscribe(e,o){this._notifier.subscribe(e,o)}unsubscribe(e,o){this._notifier.unsubscribe(e,o)}onUnbind(e){var o;(o=this.view)===null||o===void 0||o.onUnbind(e)}addBehavior(e){var o,n;const r=(o=this.behaviors)!==null&&o!==void 0?o:this.behaviors=new Map,s=(n=r.get(e))!==null&&n!==void 0?n:0;s===0?(r.set(e,1),e.addedCallback&&e.addedCallback(this),e.connectedCallback&&!this.guardBehaviorConnection&&(this.stage===Mt.connected||this.stage===Mt.connecting)&&e.connectedCallback(this)):r.set(e,s+1)}removeBehavior(e,o=!1){const n=this.behaviors;if(n===null)return;const r=n.get(e);r!==void 0&&(r===1||o?(n.delete(e),e.disconnectedCallback&&this.stage!==Mt.disconnected&&e.disconnectedCallback(this),e.removedCallback&&e.removedCallback(this)):n.set(e,r-1))}addStyles(e){var o;if(!e)return;const n=this.source;e instanceof HTMLElement?((o=Ki(n))!==null&&o!==void 0?o:this.source).append(e):e.isAttachedTo(n)||e.addStylesTo(n)}removeStyles(e){var o;if(!e)return;const n=this.source;e instanceof HTMLElement?((o=Ki(n))!==null&&o!==void 0?o:n).removeChild(e):e.isAttachedTo(n)&&e.removeStylesFrom(n)}connect(){this.stage===Mt.disconnected&&(this.stage=Mt.connecting,this.captureBoundObservables(),this.syncLateAttributes(),this.observeLateAttributes(),this.bindObservables(),this.connectBehaviors(),this.needsInitialization?(this.renderTemplate(this.template),this.addStyles(this.mainStyles),this.needsInitialization=!1):this.view!==null&&this.view.bind(this.source),this.stage=Mt.connected,ve.notify(this,Ol))}bindObservables(){if(this.boundObservables!==null){const e=this.source,o=this.boundObservables,n=Object.keys(o);for(let r=0,s=n.length;r<s;++r){const i=n[r];e[i]=o[i]}this.boundObservables=null}}captureBoundObservables(){const e=this.source,o=Object.getOwnPropertyNames(e),n=s=>{let i=Reflect.getPrototypeOf(e);for(;i!==null;){const a=Reflect.getOwnPropertyDescriptor(i,s);if(a!=null&&a.get||a!=null&&a.set)return!0;i=Reflect.getPrototypeOf(i)}return!1};let r=this.boundObservables;for(let s=0,i=o.length;s<i;++s){const l=o[s];if(!n(l))continue;const d=e[l];if(d===void 0){delete e[l];continue}delete e[l],(r??(r=this.boundObservables=Object.create(null)))[l]=d}}syncLateAttributes(){const e=El(this.definition);if(e!==null)for(const o of Object.keys(e))this.source.hasAttribute(o)&&this.onAttributeChangedCallback(o,null,this.source.getAttribute(o))}observeLateAttributes(){const e=El(this.definition);if(e===null)return;const o=this.source;o[zl]===void 0&&(o[zl]=new MutationObserver(n=>{const r=o.$fastController,s=El(r.definition);if(s!==null)for(let i=0,a=n.length;i<a;++i){const l=n[i].attributeName;l===null||s[l]===void 0||r.onAttributeChangedCallback(l,null,o.getAttribute(l))}}),o[zl].observe(o,{attributes:!0,attributeFilter:Object.keys(e)}))}connectBehaviors(){if(this.behaviorsConnected===!1){const e=this.behaviors;if(e!==null){this.guardBehaviorConnection=!0;for(const o of e.keys())o.connectedCallback&&o.connectedCallback(this);this.guardBehaviorConnection=!1}this.behaviorsConnected=!0}}disconnectBehaviors(){if(this.behaviorsConnected===!0){const e=this.behaviors;if(e!==null)for(const o of e.keys())o.disconnectedCallback&&o.disconnectedCallback(this);this.behaviorsConnected=!1}}disconnect(){this.stage===Mt.connected&&(this.stage=Mt.disconnecting,ve.notify(this,Ol),this.view!==null&&this.view.unbind(),this.disconnectBehaviors(),this.stage=Mt.disconnected)}onAttributeChangedCallback(e,o,n){const r=this.definition.attributeLookup[e];r!==void 0&&r.onAttributeChangedCallback(this.source,n)}emit(e,o,n){return this.stage===Mt.connected?this.source.dispatchEvent(new CustomEvent(e,Object.assign(Object.assign({detail:o},Km),n))):!1}renderTemplate(e){var o;const n=this.source,r=(o=Ki(n))!==null&&o!==void 0?o:n;if(this.view!==null)this.view.dispose(),this.view=null;else if((!this.needsInitialization||this.hasExistingShadowRoot)&&(!this.hasExistingShadowRoot||!this.needsInitialization))for(let s=r.firstChild;s!==null;s=r.firstChild)r.removeChild(s);if(e){const s=this.hasExistingShadowRoot&&this.needsInitialization;let i=!1;s&&Lo.hydrationHook&&(i=Lo.hydrationHook(this,e,n,r)),i||this.renderClientSide(e,n,r),this._resolvePrerendered(s),this._resolveHydrated(i)}else this.needsInitialization&&(this._resolvePrerendered(!1),this._resolveHydrated(!1))}renderClientSide(e,o,n){if(this.hasExistingShadowRoot){for(let r=n.firstChild;r!==null;r=n.firstChild)n.removeChild(r);this.hasExistingShadowRoot=!1}this.view=e.render(o,n,o),this.view.sourceLifetime=Ga.coupled}static forCustomElement(e,o=!1){const n=e.$fastController;if(n!==void 0&&!o)return n;const r=Ko.getForInstance(e);if(r===void 0)throw wo.error(Xt.missingElementDefinition);if(r.template===void 0&&Vm(r,e)){const s=ve.getNotifier(r),i={handleChange:()=>{s.unsubscribe(i,"template"),Um(r,a=>{const l=a;Lo.forCustomElement(l,!0),l.isConnected&&l.$fastController.connect()})}};s.subscribe(i,"template")}return e.$fastController=new Qu(e,r)}static setStrategy(e){Qu=e}static installHydrationHook(e){Lo.hydrationHook=e}}Lo.hydrationHook=null;Fr(Lo);Lo.setStrategy(Lo);function pa(t){var e;return"adoptedStyleSheets"in t?t:(e=Ki(t))!==null&&e!==void 0?e:t.getRootNode()}class Ka{constructor(e){const o=Ka.styleSheetCache;this.sheets=e.map(n=>{if(n instanceof CSSStyleSheet)return n;let r=o.get(n);return r===void 0&&(r=new CSSStyleSheet,r.replaceSync(n),o.set(n,r)),r})}addStylesTo(e){u0(pa(e),this.sheets)}removeStylesFrom(e){h0(pa(e),this.sheets)}}Ka.styleSheetCache=new Map;let Xm=0;const Jm=()=>`fast-${++Xm}`;function Zu(t){return t===document?document.body:t}class Ym{constructor(e){this.styles=e,this.styleClass=Jm()}addStylesTo(e){e=Zu(pa(e));const o=this.styles,n=this.styleClass;for(let r=0;r<o.length;r++){const s=document.createElement("style");s.innerHTML=o[r],s.className=n,e.append(s)}}removeStylesFrom(e){e=Zu(pa(e));const o=e.querySelectorAll(`.${this.styleClass}`);for(let n=0,r=o.length;n<r;++n)e.removeChild(o[n])}}let u0=(t,e)=>{t.adoptedStyleSheets=[...t.adoptedStyleSheets,...e]},h0=(t,e)=>{t.adoptedStyleSheets=t.adoptedStyleSheets.filter(o=>e.indexOf(o)===-1)};if(Nt.supportsAdoptedStyleSheets){try{document.adoptedStyleSheets.push(),document.adoptedStyleSheets.splice(),u0=(t,e)=>{t.adoptedStyleSheets.push(...e)},h0=(t,e)=>{for(const o of e){const n=t.adoptedStyleSheets.indexOf(o);n!==-1&&t.adoptedStyleSheets.splice(n,1)}}}catch{}Nt.setDefaultStrategy(Ka)}else Nt.setDefaultStrategy(Ym);function f0(t){const e=class extends t{constructor(){super(),Lo.forCustomElement(this)}$emit(o,n,r){return this.$fastController.emit(o,n,r)}connectedCallback(){this.$fastController.connect()}disconnectedCallback(){this.$fastController.disconnect()}attributeChangedCallback(o,n,r){this.$fastController.onAttributeChangedCallback(o,n,r)}};return Ko.registerBaseType(e),e}function Qm(t){return typeof(t==null?void 0:t.then)=="function"}function Zm(t,e,o){return Array.isArray(e)&&(o=e,e=void 0),(mi(t)?Ko.compose(t,e):Ko.compose(this,t)).then(r=>{l0(r,r.registry,o);const s=c0(r);return Qm(s)?s.then(()=>r.define().type):r.define().type})}function e1(t){return f0(t)}const Ct=Object.assign(f0(HTMLElement),{from:e1,define:Zm});function p0(t,e,o){return Object.assign({},o,{get(){return ve.trackVolatile(),o.get.apply(this)}})}const Ml=Kc(),g0=Object.freeze({getForInstance:Ml.getForInstance,getByType:Ml.getByType,define(t){return Ml.register({type:t}),t}});function b0(t,e){const o=[];let n="";for(let r=0,s=t.length-1;r<s;++r){n+=t[r];let i=e[r];g0.getForInstance(i)!==void 0&&(i=i.createCSS()),i instanceof Nt||i instanceof CSSStyleSheet?(n.trim()!==""&&(o.push(n),n=""),o.push(i)):n+=i}return n+=t[t.length-1],n.trim()!==""&&o.push(n),o}const fe=((t,...e)=>new Nt(b0(t,e)));class v0{constructor(e){this.value=e.length===0?"":e.length===1?e[0]:new Nt(e)}createCSS(){return this.value}}g0.define(v0);fe.partial=(t,...e)=>new v0(b0(t,e));const Jc=`fast-${Math.random().toString(36).substring(2,8)}`,Xi=`${Jc}{`,Rs=`}${Jc}`,t1=Rs.length;let o1=0;const Yc=()=>`${Jc}-${++o1}`,m0=Object.freeze({interpolation:t=>`${Xi}${t}${Rs}`,attribute:t=>`${Yc()}="${Xi}${t}${Rs}"`,comment:t=>`<!--${Xi}${t}${Rs}-->`}),Xa=Object.freeze({parse(t,e){const o=t.split(Xi);if(o.length===1)return null;const n=[];for(let r=0,s=o.length;r<s;++r){const i=o[r],a=i.indexOf(Rs);let l;if(a===-1)l=i;else{const d=i.substring(0,a);n.push(e[d]),l=i.substring(a+t1)}l!==""&&n.push(l)}return n}}),Ll=Kc(),Xo=Object.freeze({getForInstance:Ll.getForInstance,getByType:Ll.getByType,define(t,e){return e=e||{},e.type=t,Ll.register(e),t},assignAspect(t,e){if(!e){t.aspectType=Ge.content;return}switch(t.sourceAspect=e,e[0]){case":":t.targetAspect=e.substring(1),t.aspectType=t.targetAspect==="classList"?Ge.tokenList:Ge.property;break;case"?":t.targetAspect=e.substring(1),t.aspectType=Ge.booleanAttribute;break;case"@":t.targetAspect=e.substring(1),t.aspectType=Ge.event;break;default:t.targetAspect=e,t.aspectType=Ge.attribute;break}}});class Qc{constructor(e){this.options=e}createHTML(e){return m0.attribute(e(this))}createBehavior(){return this}}Fr(Qc);const n1=t=>t.nodeType===1,r1=t=>t?e=>e.nodeType===1&&e.matches(t):n1;class s1 extends Qc{get id(){return this._id}set id(e){this._id=e,this._controllerProperty=`${e}-c`}bind(e){const o=e.targets[this.targetNodeId];o[this._controllerProperty]=e,this.updateTarget(e.source,this.computeNodes(o)),this.observe(o),e.onUnbind(this)}unbind(e){const o=e.targets[this.targetNodeId];this.updateTarget(e.source,vm),this.disconnect(o),o[this._controllerProperty]=null}getSource(e){return e[this._controllerProperty].source}updateTarget(e,o){e[this.options.property]=o}computeNodes(e){let o=this.getNodes(e);return"filter"in this.options&&(o=o.filter(this.options.filter)),o}}const i1=Symbol(),y0=new WeakMap;function a1(t){const e=Object.freeze(Object.assign(Object.assign({},t),{[i1]:!0}));return y0.set(e,e),e}function eh(t){return t.nodeType===Node.COMMENT_NODE}function th(t){const e=t.getAttribute("data-fe");if(e===null)return null;const o=e.trim();if(!/^\d+$/.test(o))throw wo.error(Xt.invalidHydrationAttributeMarker);const n=parseInt(o,10);if(n<1)throw wo.error(Xt.invalidHydrationAttributeMarker);return n}const Is=a1({attributeMarkerName:"data-fe",contentBindingStartMarker(){return"fe:b"},contentBindingEndMarker(){return"fe:/b"},repeatStartMarker(){return"fe:r"},repeatEndMarker(){return"fe:/r"},elementBoundaryStartMarker(){return"fe:e"},elementBoundaryEndMarker(){return"fe:/e"},parseAttributeBindingCount:th,resolveAttributeBindings(t,e,o){const n=th(t);return n!==null?{factoryIndices:Array.from({length:n},(s,i)=>e+i),nextFactoryPointer:e+n,cleanup:()=>t.removeAttribute("data-fe")}:null},resolveContentBinding(t,e,o){return t==="fe:b"?{factoryIndices:[e],nextFactoryPointer:e+1}:null},isContentBindingStartMarker(t){return t==="fe:b"},isContentBindingEndMarker(t){return t==="fe:/b"},isRepeatViewStartMarker(t){return t==="fe:r"},isRepeatViewEndMarker(t){return t==="fe:/r"},isElementBoundaryStartMarker(t){return eh(t)&&t.data==="fe:e"},isElementBoundaryEndMarker(t){return eh(t)&&t.data==="fe:/e"}});let l1=y0.get(Is);function c1(){return l1}const ga=Symbol.for("fe-hydration");function Hl(t){return t[ga]===ga}const d1="unknown",u1="content following `<!--fe:b-->` content binding marker",h1="matching `<!--fe:/b-->` content binding close marker",f1="matching `<!--fe:/e-->` element boundary close marker";function p1(t,e){const o=e?`: ${e}`:"";return`Hydration mismatch in <${t}>${o}. Install hydrationDebugger() from "@microsoft/fast-element/hydration.js" and pass it as enableHydration({ debugger: hydrationDebugger() }) for an "Expected / Received" report including the SSR HTML snippet.`}function oh(t){return`no more attribute bindings (template defines ${t})`}function g1(t){return`no more content bindings (template defines ${t})`}function nh(t,e){const o=(t??d1).toLowerCase();return p1(o,e)}const b1={formatBindingMismatch(t,e,o,n){return{message:nh(n,void 0)}},formatStructuralError(t,e,o){return{message:nh(e,o)}}};let v1=b1;function k0(){return v1}function w0(t){var e;return t?(e=t.getRootNode().host)===null||e===void 0?void 0:e.nodeName:void 0}var Dl,Rl;(Dl=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(customElements),"define"))===null||Dl===void 0||Dl.value;(Rl=Object.getOwnPropertyDescriptor(Array.prototype,Symbol.iterator))===null||Rl===void 0||Rl.value;const m1=new WeakMap;function y1(t){return m1.get(Object.getPrototypeOf(t))===!0}function Zc(t){return t.nodeType===8}function k1(t){return t.nodeType===3}function $0(t){return Zc(t)||k1(t)?t.data.length:t.childNodes.length}const S0=133;function x0(t,e){const o=document.createRange();return o.setStart(t,0),o.setEnd(e,$0(e)),o}function rh(t,e,o=t){const n=x0(t,e);let r=n.startContainer===t?document.createTreeWalker(n.commonAncestorContainer,S0):null,s=e.contains(o),i=!1;r!==null&&(r.currentNode=o);function a(l){if(r===null||!i&&l&&r.currentNode.contains(e))return null;const d=r.currentNode,c=l?r.nextSibling():r.nextNode();return i||!s||e.contains(c)?(c===e&&(s=!0),c):(r.currentNode=d,null)}return[a,()=>{if(r!==null&&!i&&(n.startContainer!==t||n.endContainer!==e||n.endOffset!==$0(e)||r.currentNode!==t&&r.currentNode!==e&&!n.intersectsNode(r.currentNode))){const l=r.currentNode;r=document.createTreeWalker(r.root,r.whatToShow,{acceptNode:d=>n.comparePoint(d,0)===0?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT}),r.currentNode=l,i=!0}}]}function w1(t,e){const o=t.parentNode;if(o===null||o!==e.parentNode||t!==e&&!(t.compareDocumentPosition(e)&Node.DOCUMENT_POSITION_FOLLOWING)){const[i,a]=rh(t,e);return[i,a,()=>{}]}let n=t,r=null;function s(i=!1){if(r!==null)return r[0](i);if(i&&n===e)return null;let a=n;do if(i){if(a===e)return null;a=a.nextSibling}else{let l=a;for(a=a.firstChild;a===null;){if(l===e)return null;if(a=l.nextSibling,l=l.parentNode,l===o||l===null)break}}while(a!==null&&!(S0&1<<a.nodeType-1));return a!==null&&(n=a),a}return[s,()=>r==null?void 0:r[1](),()=>{r??(r=rh(t,e,n))}]}class _0 extends Error{constructor(e,o,n,r,s){super(e),this.factories=o,this.node=n,this.expected=r,this.received=s}}const sh=Element.prototype.removeAttribute,ih=Element.prototype.getAttribute,$1=Element.prototype.hasAttribute;function C0(t,e,o){let n=t;for(;n!==null;){const r=Object.getOwnPropertyDescriptor(n,e);if(r!==void 0)return r.value===o;n=Object.getPrototypeOf(n)}return!1}function ah(t,e){return e?$1.call(t,"is")||!C0(t,"removeAttribute",sh):t.localName.includes("-")||t.hasAttribute("is")||"attributeChangedCallback"in t||t.removeAttribute!==sh}function qr(t,e,o){const n=k0().formatStructuralError(t,w0(t),o);throw new _0(n.message,e,t,n.expected,n.received)}function S1(t,e,o){var n;const[r,s,i]=w1(t,e),a={},l={},d=c1(),c=d===Is;d!==Is&&i();const p=C1(o);let v=p,w=t;for(;w!==null;){switch(w.nodeType){case Node.ELEMENT_NODE:{const A=w,N=c&&A.localName.includes("-"),M=N&&y1(A);if((N?!C0(A,"getAttribute",ih):A.getAttribute!==ih)&&i(),c){const Z=Is.parseAttributeBindingCount(A);if(Z!==null){Z>4294967295&&Is.resolveAttributeBindings(A,v,p);for(let Y=0;Y<Z;Y++){const P=o[v++];P||qr(w,o,oh(o.length)),ba(P,w,a)}ah(A,M)&&i(),A.removeAttribute("data-fe"),s()}break}const ee=d.resolveAttributeBindings(A,v,p);if(ee!==null){v=ee.nextFactoryPointer;for(const Z of ee.factoryIndices){const Y=o[Z];Y||qr(w,o,oh(o.length)),ba(Y,w,a)}ah(A,!1)&&i(),(n=ee.cleanup)===null||n===void 0||n.call(ee),s()}break}case 8:{const A=w.data;if(c?A==="fe:e":d.isElementBoundaryStartMarker(w))w.data="",_1(r,o,w,d,c);else{let N;if(c){if(A!=="fe:b")break;N=v++}else{const ee=d.resolveContentBinding(A,v,p);if(ee===null)break;v=ee.nextFactoryPointer,N=ee.factoryIndices[0]}const M=o[N];M||qr(w,o,g1(o.length)),x1(w,r,M,o,a,l,d,c)}break}}w=r()}return{targets:a,boundaries:l}}function x1(t,e,o,n,r,s,i,a){let l=e(!0);t.data="",l===null&&qr(t,n,u1);const d=l;let c=0;for(;l!==null;){if(Zc(l)){if(a?l.data==="fe:b":i.isContentBindingStartMarker(l.data))c++;else if(a?l.data==="fe:/b":i.isContentBindingEndMarker(l.data)){if(c===0)break;c--}}l=e(!0)}l===null&&qr(t,n,h1),l.data="",l!==d&&l.previousSibling!==null&&(s[o.targetNodeId]={first:d,last:l.previousSibling}),ba(o,l,r)}function _1(t,e,o,n,r){let s=0,i=t(!0);for(;i!==null;){if(Zc(i)){if(r?i.data==="fe:e":n.isElementBoundaryStartMarker(i))i.data="",s++;else if((r?i.data==="fe:/e":n.isElementBoundaryEndMarker(i))&&(i.data="",s--===0))return}i=t(!0)}qr(o,e,f1)}function C1(t){let e=0;for(;e<t.length&&t[e].targetNodeId==="h";)e++;return e}function ba(t,e,o){const n=t.targetNodeId;if(n===void 0)throw new Error("Factory could not be target to the node");o[n]=e}function va(t,e){const o=t.parentNode;let n=t,r;for(;n!==e;){if(r=n.nextSibling,!r)throw new Error(`Unmatched first/last child inside "${e.getRootNode().host.nodeName}".`);o.removeChild(n),n=r}o.removeChild(e)}class B0{constructor(){this.index=0,this.length=0}get event(){return ni.getEvent()}get isEven(){return this.index%2===0}get isOdd(){return this.index%2!==0}get isFirst(){return this.index===0}get isInMiddle(){return!this.isFirst&&!this.isLast}get isLast(){return this.index===this.length-1}eventDetail(){return this.event.detail}eventTarget(){return this.event.target}}class Ja extends B0{constructor(e,o,n){super(),this.fragment=e,this.factories=o,this.targets=n,this.behaviors=null,this.unbindables=[],this.source=null,this.isBound=!1,this.sourceLifetime=Ga.unknown,this._skipAttrUpdates=!1,this.isPrerendered=Promise.resolve(!1),this.isHydrated=Promise.resolve(!1),this.context=this,this.firstChild=e.firstChild,this.lastChild=e.lastChild}appendTo(e){e.appendChild(this.fragment)}insertBefore(e){if(this.fragment.hasChildNodes())e.parentNode.insertBefore(this.fragment,e);else{const o=this.lastChild;if(e.previousSibling===o)return;const n=e.parentNode;let r=this.firstChild,s;for(;r!==o;)s=r.nextSibling,n.insertBefore(r,e),r=s;n.insertBefore(o,e)}}remove(){const e=this.fragment,o=this.lastChild;let n=this.firstChild,r;for(;n!==o;)r=n.nextSibling,e.appendChild(n),n=r;e.appendChild(o)}dispose(){va(this.firstChild,this.lastChild),this.unbind()}onUnbind(e){this.unbindables.push(e)}bind(e,o=this){if(this.source===e&&this.context===o)return;let n=this.behaviors;if(n===null){this.source=e,this.context=o,this.behaviors=n=new Array(this.factories.length);const r=this.factories;for(let s=0,i=r.length;s<i;++s){const a=r[s].createBehavior();a.bind(this),n[s]=a}}else{this.source!==null&&this.evaluateUnbindables(),this.isBound=!1,this.source=e,this.context=o;for(let r=0,s=n.length;r<s;++r)n[r].bind(this)}this.isBound=!0}unbind(){!this.isBound||this.source===null||(this.evaluateUnbindables(),this.source=null,this.context=this,this.isBound=!1)}evaluateUnbindables(){const e=this.unbindables;for(let o=0,n=e.length;o<n;++o)e[o].unbind(this);e.length=0}static disposeContiguousBatch(e){if(e.length!==0){va(e[0].firstChild,e[e.length-1].lastChild);for(let o=0,n=e.length;o<n;++o)e[o].unbind()}}}Fr(Ja);ve.defineProperty(Ja.prototype,"index");ve.defineProperty(Ja.prototype,"length");var A0;const Rr={unhydrated:"unhydrated",hydrating:"hydrating",hydrated:"hydrated"};class B1 extends Error{constructor(e,o,n,r,s,i){super(e),this.factory=o,this.fragment=n,this.templateString=r,this.expected=s,this.received=i}}class A1 extends B0{get hydrationStage(){return this._hydrationStage}get targets(){return this._targets}get bindingViewBoundaries(){return this._bindingViewBoundaries}constructor(e,o,n,r){super(),this.firstChild=e,this.lastChild=o,this.sourceTemplate=n,this.hostBindingTarget=r,this[A0]=ga,this.context=this,this.source=null,this.isBound=!1,this.sourceLifetime=Ga.unknown,this.unbindables=[],this.fragment=null,this.behaviors=null,this._hydrationStage=Rr.unhydrated,this._bindingViewBoundaries={},this._targets={},this.factories=n.compile().factories}insertBefore(e){if(this.fragment!==null)if(this.fragment.hasChildNodes())e.parentNode.insertBefore(this.fragment,e);else{const o=this.lastChild;if(e.previousSibling===o)return;const n=e.parentNode;let r=this.firstChild,s;for(;r!==o;)s=r.nextSibling,n.insertBefore(r,e),r=s;n.insertBefore(o,e)}}appendTo(e){this.fragment!==null&&e.appendChild(this.fragment)}remove(){const e=this.fragment||(this.fragment=document.createDocumentFragment()),o=this.lastChild;let n=this.firstChild,r;for(;n!==o;){if(r=n.nextSibling,!r)throw new Error(`Unmatched first/last child inside "${o.getRootNode().host.nodeName}".`);e.appendChild(n),n=r}e.appendChild(o)}bind(e,o=this){if(this.source===e&&this.context===o)return;this.hydrationStage!==Rr.hydrated&&(this._hydrationStage=Rr.hydrating);let n=this.behaviors;if(n===null){this.source=e,this.context=o;try{const{targets:s,boundaries:i}=S1(this.firstChild,this.lastChild,this.factories);this._targets=s,this._bindingViewBoundaries=i}catch(s){if(s instanceof _0){let i=this.sourceTemplate.html;typeof i!="string"&&(i=i.innerHTML),s.templateString=i}throw s}this.behaviors=n=new Array(this.factories.length);const r=this.factories;for(let s=0,i=r.length;s<i;++s){const a=r[s];if(a.targetNodeId==="h"&&this.hostBindingTarget&&ba(a,this.hostBindingTarget,this._targets),a.targetNodeId in this.targets){const l=a.createBehavior();l.bind(this),n[s]=l}else{let l=this.sourceTemplate.html;typeof l!="string"&&(l=l.innerHTML);const d=x0(this.firstChild,this.lastChild).cloneContents(),c=k0().formatBindingMismatch(a,this.firstChild,this.lastChild,w0(this.firstChild));throw new B1(c.message,a,d,l,c.expected,c.received)}}}else{this.source!==null&&this.evaluateUnbindables(),this.isBound=!1,this.source=e,this.context=o;for(let r=0,s=n.length;r<s;++r)n[r].bind(this)}this.isBound=!0,this._hydrationStage=Rr.hydrated}unbind(){!this.isBound||this.source===null||(this.evaluateUnbindables(),this.source=null,this.context=this,this.isBound=!1)}dispose(){va(this.firstChild,this.lastChild),this.unbind()}onUnbind(e){this.unbindables.push(e)}evaluateUnbindables(){const e=this.unbindables;for(let o=0,n=e.length;o<n;++o)e[o].unbind(this);e.length=0}}A0=ga;Fr(A1);function P1(t){return t.create!==void 0}function lh(t,e){if(t.nodeType!==8){t.textContent=e;return}let o=t.$fastText;o!==void 0&&(o.textContent=e),e===""?o==null||o.remove():(o===void 0&&(t.$fastText=o=document.createTextNode(e)),o.parentNode!==t.parentNode&&t.parentNode.insertBefore(o,t))}function I1(t,e,o,n){if(o==null&&(o=""),P1(o)){lh(t,"");let r=t.$fastView;if(r===void 0)if(Hl(n)&&Hl(o)&&n.bindingViewBoundaries[this.targetNodeId]!==void 0&&n.hydrationStage!==Rr.hydrated){const s=n.bindingViewBoundaries[this.targetNodeId];r=o.hydrate(s.first,s.last)}else r=o.create();else t.$fastTemplate!==o&&(r.isComposed&&(r.remove(),r.unbind()),r=o.create());r.isComposed?r.needsBindOnly&&(r.needsBindOnly=!1,r.bind(n.source,n.context)):(r.isComposed=!0,r.bind(n.source,n.context),r.insertBefore(t),t.$fastView=r,t.$fastTemplate=o)}else{const r=t.$fastView;if(r!==void 0&&r.isComposed&&(r.isComposed=!1,r.remove(),r.needsBindOnly?r.needsBindOnly=!1:r.unbind()),r===void 0&&Hl(n)&&n.hydrationStage!==Rr.hydrated){const s=n.bindingViewBoundaries[this.targetNodeId];s!==void 0&&(t.nodeType===8&&s.first===s.last&&s.first.nodeType===3?t.$fastText=s.first:va(s.first,s.last),delete n.bindingViewBoundaries[this.targetNodeId])}lh(t,o)}}function T1(t,e,o){var n;const r=`${this.id}-t`,s=(n=t[r])!==null&&n!==void 0?n:t[r]={v:0,cv:Object.create(null)},i=s.cv;let a=s.v;const l=t[e];if(o!=null&&o.length){const d=o.split(/\s+/);for(let c=0,p=d.length;c<p;++c){const v=d[c];v!==""&&(i[v]=a,l.add(v))}}if(s.v=a+1,a!==0){a-=1;for(const d in i)i[d]===a&&l.remove(d)}}const N1={[Ge.attribute]:es.setAttribute,[Ge.booleanAttribute]:es.setBooleanAttribute,[Ge.property]:(t,e,o)=>t[e]=o,[Ge.content]:I1,[Ge.tokenList]:T1,[Ge.event]:()=>{}};class kr{constructor(e){this.updateTarget=null,this.aspectType=Ge.content,this.dataBinding=e}createHTML(e){return m0.interpolation(e(this))}createBehavior(){var e;if(this.updateTarget===null){const o=N1[this.aspectType],n=(e=this.dataBinding.policy)!==null&&e!==void 0?e:this.policy;if(!o)throw wo.error(Xt.unsupportedBindingBehavior);this.data=`${this.id}-d`,this.updateTarget=n.protect(this.targetTagName,this.aspectType,this.targetAspect,o)}return this}bind(e){var o;const n=e.targets[this.targetNodeId];switch(this.aspectType){case Ge.event:n[this.data]=e,n.addEventListener(this.targetAspect,this,this.dataBinding.options);break;case Ge.content:e.onUnbind(this);default:{const r=(o=n[this.data])!==null&&o!==void 0?o:n[this.data]=this.dataBinding.createObserver(this,this);r.target=n,r.controller=e;const s=r.bind(e);if(e._skipAttrUpdates&&(this.aspectType===Ge.attribute||this.aspectType===Ge.booleanAttribute))break;this.updateTarget(n,this.targetAspect,s,e);break}}}unbind(e){const n=e.targets[this.targetNodeId].$fastView;n!==void 0&&n.isComposed&&(n.unbind(),n.needsBindOnly=!0)}handleEvent(e){const o=e.currentTarget[this.data];if(o.isBound){ni.setEvent(e);const n=this.dataBinding.evaluate(o.source,o.context);ni.setEvent(null),n!==!0&&e.preventDefault()}}handleChange(e,o){const n=o.controller;if(!n.isBound)return;const r=o.target;this.updateTarget(r,this.targetAspect,o.bind(n),n)}}Xo.define(kr,{aspected:!0});const P0=(t,e)=>`${t}.${e}`,ch={},zo={index:0,node:null};function dh(t){t.startsWith("fast-")||wo.warn(Xt.hostBindingWithoutHost)}const F1=new Proxy(document.createElement("div"),{get(t,e){dh(e);const o=Reflect.get(t,e);return mi(o)?o.bind(t):o},set(t,e,o){return dh(e),Reflect.set(t,e,o)}});class E1{constructor(e,o,n){this.fragment=e,this.directives=o,this.policy=n,this.proto=null,this.nodeIds=new Set,this.descriptors={},this.factories=[]}addFactory(e,o,n,r,s){var i,a;this.nodeIds.has(n)||(this.nodeIds.add(n),this.addTargetDescriptor(o,n,r)),e.id=(i=e.id)!==null&&i!==void 0?i:Yc(),e.targetNodeId=n,e.targetTagName=s,e.policy=(a=e.policy)!==null&&a!==void 0?a:this.policy,this.factories.push(e)}freeze(){return this.proto=Object.create(null,this.descriptors),this}addTargetDescriptor(e,o,n){const r=this.descriptors;if(o==="r"||o==="h"||r[o])return;if(!r[e]){const i=e.lastIndexOf("."),a=e.substring(0,i),l=parseInt(e.substring(i+1),10);this.addTargetDescriptor(a,e,l)}let s=ch[o];if(!s){const i=`_${o}`;ch[o]=s={get(){var a;return(a=this[i])!==null&&a!==void 0?a:this[i]=this[e].childNodes[n]}}}r[o]=s}createView(e){const o=this.fragment.cloneNode(!0),n=Object.create(this.proto);n.r=o,n.h=e??F1;for(const r of this.nodeIds)Reflect.get(n,r);return new Ja(o,this.factories,n)}}function I0(t,e,o,n,r,s=!1){const i=o.attributes,a=t.directives;for(let l=0,d=i.length;l<d;++l){const c=i[l],p=c.value,v=Xa.parse(p,a);let w=null;v===null?s&&(w=new kr(o0(()=>p,t.policy)),Xo.assignAspect(w,c.name)):w=ed.aggregate(v,t.policy),w!==null&&(o.removeAttributeNode(c),l--,d--,t.addFactory(w,e,n,r,o.tagName))}}function O1(t,e,o,n,r){const s=Xa.parse(e.textContent,t.directives);if(s===null)return zo.node=e.nextSibling,zo.index=r+1,zo;let i,a=i=e;for(let l=0,d=s.length;l<d;++l){const c=s[l];if(l!==0&&(r++,n=P0(o,r),i=a.parentNode.insertBefore(document.createTextNode(""),a.nextSibling)),_n(c))i.textContent=c;else{if(Xo.assignAspect(c),c instanceof kr){const p=document.createComment("");i.parentNode.replaceChild(p,i),i=p}else i.textContent=" ";t.addFactory(c,o,n,r,null)}a=i}return zo.index=r+1,zo.node=a.nextSibling,zo}function T0(t,e,o){let n=0,r=e.firstChild;for(;r;){const s=z1(t,o,r,n);r=s.node,n=s.index}}function z1(t,e,o,n){const r=P0(e,n);switch(o.nodeType){case 1:I0(t,e,o,r,n),T0(t,o,r);break;case 3:return O1(t,o,e,r,n);case 8:{const s=Xa.parse(o.data,t.directives);s!==null&&t.addFactory(ed.aggregate(s),e,r,n,null);break}}return zo.index=n+1,zo.node=o.nextSibling,zo}function M1(t,e){if(!t||t.nodeType!==8&&t.nodeType!==3)return!1;const o=Xa.parse(t.data,e);return o!==null&&(t.nodeType===8||!_n(o[0]))}const uh="TEMPLATE",ed={compile(t,e,o=es.policy){let n;if(_n(t)){n=document.createElement(uh),n.innerHTML=o.createHTML(t);const i=n.content.firstElementChild;i!==null&&i.tagName===uh&&(n=i)}else n=t;!n.content.firstChild&&!n.content.lastChild&&n.content.appendChild(document.createComment(""));const r=document.adoptNode(n.content),s=new E1(r,e,o);return I0(s,"",n,"h",0,!0),(M1(r.firstChild,e)||r.childNodes.length===1&&Object.keys(e).length>0)&&r.insertBefore(document.createComment(""),r.firstChild),T0(s,r,"r"),zo.node=null,s.freeze()},setDefaultStrategy(t){this.compile=t},aggregate(t,e=es.policy){if(t.length===1)return t[0];let o,n=!1,r;const s=t.length,i=t.map(d=>_n(d)?()=>d:(o=d.sourceAspect||o,n=n||d.dataBinding.isVolatile,r=r||d.dataBinding.policy,d.dataBinding.evaluate)),a=(d,c)=>{let p="";for(let v=0;v<s;++v)p+=i[v](d,c);return p},l=new kr(r0(a,r??e,n));return Xo.assignAspect(l,o),l}};class N0 extends Qc{bind(e){e.source[this.options]=e.targets[this.targetNodeId]}}Xo.define(N0);const St=t=>new N0(t),L1=/([ \x09\x0a\x0c\x0d])([^\0-\x1F\x7F-\x9F "'>=/]+)([ \x09\x0a\x0c\x0d]*=[ \x09\x0a\x0c\x0d]*(?:[^ \x09\x0a\x0c\x0d"'`<>=]*|"[^"]*|'[^']*))$/,H1=Object.create(null);class _r{constructor(e,o=H1){this.html=e,this.factories=o}createHTML(e){const o=this.factories;for(const n in o)e(o[n]);return this.html}}_r.empty=new _r("");Xo.define(_r);function D1(t,e,o,n=Xo.getForInstance(t)){if(n.aspected){const r=L1.exec(e);r!==null&&Xo.assignAspect(t,r[2])}return t.createHTML(o)}class Ya{constructor(e,o={},n){this.policy=n,this.result=null,this.html=e,this.factories=o}compile(){return this.result===null&&(this.result=ed.compile(this.html,this.factories,this.policy)),this.result}inline(){return new _r(_n(this.html)?this.html:this.html.innerHTML,this.factories)}withPolicy(e){if(this.result)throw wo.error(Xt.cannotSetTemplatePolicyAfterCompilation);if(this.policy)throw wo.error(Xt.onlySetTemplatePolicyOnce);return this.policy=e,this}render(e,o,n){const r=this.create(n);return r.bind(e),r.appendTo(o),r}create(e){return this.compile().createView(e)}static create(e,o,n){let r="";const s=Object.create(null),i=a=>{var l;const d=(l=a.id)!==null&&l!==void 0?l:a.id=Yc();return s[d]=a,d};for(let a=0,l=e.length-1;a<l;++a){const d=e[a];let c=o[a],p;if(r+=d,mi(c))c=new kr(r0(c));else if(c instanceof Gc)c=new kr(c);else if(!(p=Xo.getForInstance(c))){const v=c;c=new kr(o0(()=>v))}r+=D1(c,d,i,p)}return new Ya(r+e[e.length-1],s,n)}}Fr(Ya);const He=((t,...e)=>{if(Array.isArray(t)&&Array.isArray(t.raw))return Ya.create(t,e);throw wo.error(Xt.directCallToHTMLTagNotAllowed)});He.partial=t=>new _r(t);const hh="slotchange";class F0 extends s1{observe(e){e.addEventListener(hh,this)}disconnect(e){e.removeEventListener(hh,this)}getNodes(e){return e.assignedNodes(this.options)}handleEvent(e){const o=e.currentTarget;this.updateTarget(this.getSource(o),this.computeNodes(o))}}Xo.define(F0);function qn(t){return _n(t)&&(t={property:t}),new F0(t)}function Gn(t){return t?typeof t=="string"?new _r(t):"inline"in t?t.inline():t:_r.empty}class Qa{}function Za(t){return He` <slot name="end" ${St("end")}>${Gn(t.end)}</slot> `.inline()}function yi(t){return He` <slot name="start" ${St("start")}>${Gn(t.start)}</slot> `.inline()}function el(t,...e){const o=da.locate(t);e.forEach(n=>{Object.getOwnPropertyNames(n.prototype).forEach(s=>{s!=="constructor"&&Object.defineProperty(t.prototype,s,Object.getOwnPropertyDescriptor(n.prototype,s))}),da.locate(n).forEach(s=>o.push(s))})}const ke=Object.freeze({prefix:"fluent",shadowRootMode:"open",registry:globalThis.customElements}),R1=":host([hidden]){display:none}";function vt(t){return`${R1}:host{display:${t}}`}const Lt="var(--colorNeutralForeground1)",E0="var(--colorNeutralForeground1Hover)",V1="var(--colorNeutralForeground1Pressed)",ts="var(--colorNeutralForeground2)",td="var(--colorNeutralForeground2Hover)",od="var(--colorNeutralForeground2Pressed)",U1="var(--colorNeutralForeground2Selected)",uc="var(--colorNeutralForeground2BrandHover)",hc="var(--colorNeutralForeground2BrandPressed)",j1="var(--colorNeutralForeground2BrandSelected)",Gt="var(--colorNeutralForeground3)",W1="var(--colorNeutralForeground3Hover)",q1="var(--colorNeutralForeground3Pressed)",nd="var(--colorNeutralForeground4)",ft="var(--colorNeutralForegroundDisabled)",G1="var(--colorBrandForegroundLink)",K1="var(--colorBrandForegroundLinkHover)",X1="var(--colorBrandForegroundLinkPressed)",J1="var(--colorNeutralForeground2Link)",Y1="var(--colorNeutralForeground2LinkHover)",Q1="var(--colorNeutralForeground2LinkPressed)",Z1="var(--colorCompoundBrandForeground1Hover)",Rn="var(--colorNeutralForegroundOnBrand)",us="var(--colorNeutralForegroundInverted)",e2="var(--colorNeutralForegroundInvertedHover)",t2="var(--colorNeutralForegroundInvertedPressed)",O0="var(--colorNeutralForegroundStaticInverted)",rd="var(--colorBrandForeground1)",o2="var(--colorBrandForeground2)",n2="var(--colorNeutralForeground1Static)",gt="var(--colorNeutralBackground1)",sd="var(--colorNeutralBackground1Hover)",id="var(--colorNeutralBackground1Pressed)",r2="var(--colorNeutralBackground1Selected)",ma="var(--colorNeutralBackground3)",s2="var(--colorNeutralBackground4)",i2="var(--colorNeutralBackground5)",Ji="var(--colorNeutralBackground6)",z0="var(--colorNeutralBackgroundInverted)",a2="var(--colorSubtleBackground)",ad="var(--colorSubtleBackgroundHover)",ya="var(--colorSubtleBackgroundPressed)",l2="var(--colorSubtleBackgroundSelected)",oo="var(--colorTransparentBackground)",fc="var(--colorTransparentBackgroundHover)",pc="var(--colorTransparentBackgroundPressed)",c2="var(--colorTransparentBackgroundSelected)",ki="var(--colorNeutralBackgroundDisabled)",M0="var(--colorBrandBackground)",L0="var(--colorBrandBackgroundHover)",H0="var(--colorBrandBackgroundPressed)",d2="var(--colorBrandBackgroundSelected)",si="var(--colorCompoundBrandBackground)",ka="var(--colorCompoundBrandBackgroundHover)",wa="var(--colorCompoundBrandBackgroundPressed)",fh="var(--colorBrandBackgroundStatic)",u2="var(--colorBrandBackground2)",Kn="var(--colorNeutralStrokeAccessible)",os="var(--colorNeutralStrokeAccessibleHover)",ns="var(--colorNeutralStrokeAccessiblePressed)",Cr="var(--colorNeutralStroke1)",Br="var(--colorNeutralStroke1Hover)",wi="var(--colorNeutralStroke1Pressed)",$a="var(--colorNeutralStroke2)",h2="var(--colorNeutralStroke3)",f2="var(--colorNeutralStrokeOnBrand2)",D0="var(--colorBrandStroke1)",R0="var(--colorBrandStroke2)",wn="var(--colorCompoundBrandStroke)",p2="var(--colorCompoundBrandStrokeHover)",V0="var(--colorCompoundBrandStrokePressed)",yo="var(--colorNeutralStrokeDisabled)",Kt="var(--colorTransparentStroke)",Sa="var(--colorTransparentStrokeInteractive)",U0="var(--colorStrokeFocus1)",Xn="var(--colorStrokeFocus2)",g2="var(--colorNeutralShadowAmbient)",b2="var(--colorNeutralShadowKey)",v2="var(--colorPaletteRedBackground1)",m2="var(--colorPaletteRedBackground2)",j0="var(--colorPaletteRedBackground3)",y2="var(--colorPaletteRedBorder1)",gc="var(--colorPaletteRedBorder2)",k2="var(--colorPaletteRedForeground1)",w2="var(--colorPaletteRedForeground2)",W0="var(--colorPaletteRedForeground3)",$2="var(--colorPaletteGreenBackground1)",q0="var(--colorPaletteGreenBackground3)",S2="var(--colorPaletteGreenBorder2)",x2="var(--colorPaletteGreenForeground1)",_2="var(--colorPaletteGreenForeground2)",C2="var(--colorPaletteGreenForeground3)",B2="var(--colorPaletteDarkOrangeBackground1)",G0="var(--colorPaletteDarkOrangeBackground3)",A2="var(--colorPaletteDarkOrangeBorder1)",P2="var(--colorPaletteDarkOrangeForeground1)",K0="var(--colorPaletteDarkOrangeForeground3)",I2="var(--colorPaletteYellowBackground1)",T2="var(--colorPaletteYellowBackground3)",N2="var(--colorPaletteYellowBorder1)",ld="var(--colorPaletteYellowForeground2)",F2="var(--colorPaletteMarigoldBackground2)",E2="var(--colorPaletteMarigoldForeground2)",O2="var(--colorPaletteAnchorBackground2)",z2="var(--colorPaletteAnchorForeground2)",M2="var(--colorPaletteBeigeBackground2)",L2="var(--colorPaletteBeigeForeground2)",H2="var(--colorPaletteBlueBackground2)",D2="var(--colorPaletteBlueForeground2)",R2="var(--colorPaletteBrassBackground2)",V2="var(--colorPaletteBrassForeground2)",U2="var(--colorPaletteBrownBackground2)",j2="var(--colorPaletteBrownForeground2)",W2="var(--colorPaletteCornflowerBackground2)",q2="var(--colorPaletteCornflowerForeground2)",G2="var(--colorPaletteCranberryBackground2)",K2="var(--colorPaletteCranberryForeground2)",X2="var(--colorPaletteDarkGreenBackground2)",J2="var(--colorPaletteDarkGreenForeground2)",Y2="var(--colorPaletteDarkRedBackground2)",Q2="var(--colorPaletteDarkRedForeground2)",Z2="var(--colorPaletteForestBackground2)",ey="var(--colorPaletteForestForeground2)",ty="var(--colorPaletteGoldBackground2)",oy="var(--colorPaletteGoldForeground2)",ny="var(--colorPaletteGrapeBackground2)",ry="var(--colorPaletteGrapeForeground2)",sy="var(--colorPaletteLavenderBackground2)",iy="var(--colorPaletteLavenderForeground2)",ay="var(--colorPaletteLightTealBackground2)",ly="var(--colorPaletteLightTealForeground2)",cy="var(--colorPaletteLilacBackground2)",dy="var(--colorPaletteLilacForeground2)",uy="var(--colorPaletteMagentaBackground2)",hy="var(--colorPaletteMagentaForeground2)",fy="var(--colorPaletteMinkBackground2)",py="var(--colorPaletteMinkForeground2)",gy="var(--colorPaletteNavyBackground2)",by="var(--colorPaletteNavyForeground2)",vy="var(--colorPalettePeachBackground2)",my="var(--colorPalettePeachForeground2)",yy="var(--colorPalettePinkBackground2)",ky="var(--colorPalettePinkForeground2)",wy="var(--colorPalettePlatinumBackground2)",$y="var(--colorPalettePlatinumForeground2)",Sy="var(--colorPalettePlumBackground2)",xy="var(--colorPalettePlumForeground2)",_y="var(--colorPalettePumpkinBackground2)",Cy="var(--colorPalettePumpkinForeground2)",By="var(--colorPalettePurpleBackground2)",Ay="var(--colorPalettePurpleForeground2)",Py="var(--colorPaletteRoyalBlueBackground2)",Iy="var(--colorPaletteRoyalBlueForeground2)",Ty="var(--colorPaletteSeafoamBackground2)",Ny="var(--colorPaletteSeafoamForeground2)",Fy="var(--colorPaletteSteelBackground2)",Ey="var(--colorPaletteSteelForeground2)",Oy="var(--colorPaletteTealBackground2)",zy="var(--colorPaletteTealForeground2)",tl="var(--borderRadiusNone)",Ar="var(--borderRadiusSmall)",it="var(--borderRadiusMedium)",X0="var(--borderRadiusLarge)",My="var(--borderRadiusXLarge)",Jo="var(--borderRadiusCircular)",Le="var(--fontFamilyBase)",ol="var(--fontSizeBase100)",ao="var(--fontSizeBase200)",$o="var(--fontSizeBase300)",Cn="var(--fontSizeBase400)",cd="var(--fontSizeBase500)",dd="var(--fontSizeBase600)",Ly="var(--fontSizeHero700)",Hy="var(--fontSizeHero800)",Dy="var(--fontSizeHero900)",Ry="var(--fontSizeHero1000)",qt="var(--fontWeightRegular)",Et="var(--fontWeightSemibold)",ud="var(--fontWeightBold)",hd="var(--lineHeightBase100)",So="var(--lineHeightBase200)",Yo="var(--lineHeightBase300)",Yn="var(--lineHeightBase400)",Vy="var(--lineHeightBase500)",Uy="var(--lineHeightBase600)",jy="var(--lineHeightHero700)",Wy="var(--lineHeightHero800)",qy="var(--lineHeightHero900)",Gy="var(--lineHeightHero1000)",fd="var(--shadow2)",pd="var(--shadow4)",Ky="var(--shadow8)",J0="var(--shadow16)",Xy="var(--shadow28)",Ye="var(--strokeWidthThin)",no="var(--strokeWidthThick)",eo="var(--strokeWidthThicker)",bc="var(--strokeWidthThickest)",Ft="var(--spacingHorizontalXXS)",Bn="var(--spacingHorizontalXS)",Uo="var(--spacingHorizontalSNudge)",gd="var(--spacingHorizontalS)",gn="var(--spacingHorizontalMNudge)",hs="var(--spacingHorizontalM)",Jy="var(--spacingHorizontalL)",Yy="var(--spacingVerticalXXS)",rs="var(--spacingVerticalXS)",ii="var(--spacingVerticalSNudge)",Gr="var(--spacingVerticalS)",Qy="var(--spacingVerticalMNudge)",Zy="var(--spacingVerticalL)",bd="var(--durationUltraFast)",vc="var(--durationFaster)",nl="var(--durationNormal)",e5="var(--durationSlow)",ph="var(--durationSlower)",Li="var(--durationUltraSlow)",vd="var(--curveAccelerateMid)",t5="var(--curveDecelerateMax)",md="var(--curveDecelerateMid)",o5="var(--curveDecelerateMin)",n5="var(--curveEasyEaseMax)",yd="var(--curveEasyEase)",r5="var(--curveLinear)";function gh(t,e){if("requestIdleCallback"in globalThis)return globalThis.requestIdleCallback(t,e);const o=Date.now();return setTimeout(()=>{t({didTimeout:e!=null&&e.timeout?Date.now()-o>=e.timeout:!1,timeRemaining:()=>0})},(e==null?void 0:e.timeout)??1)}function xa(t,e,o){const n=(o==null?void 0:o.shallow)??!1,r=(o==null?void 0:o.timeout)??50,s=(o==null?void 0:o.idleCallback)??!1,i=`${n?":scope > ":""}:not(:defined)`,a=l=>{if(t.querySelector(i)===null||l&&l.timeRemaining()<=0){s?gh(e,{timeout:r}):e();return}gh(a,{timeout:r})};a()}const Hi={submit:"submit",reset:"reset"},s5=`${ke.prefix}-button`,i5={download:"download",href:"href",hreflang:"hreflang",ping:"ping",referrerpolicy:"referrerpolicy",rel:"rel",target:"target",type:"type"};`${ke.prefix}`;const a5=`${ke.prefix}-link`,l5=fe`
  ${vt("inline")}

  :host {
    position: relative;
    box-sizing: border-box;
    background-color: transparent;
    color: ${G1};
    cursor: pointer;
    font-family: ${Le};
    font-size: ${$o};
    font-weight: ${qt};
    overflow: inherit;
    text-align: start;
    text-decoration: none;
    text-decoration-thickness: ${Ye};
    text-overflow: inherit;
    user-select: text;
  }

  :host(:hover) {
    outline: none;
    text-decoration-line: underline;
  }

  @media (hover: hover) {
    :host(:hover) {
      color: ${K1};
    }

    :host(:active) {
      color: ${X1};
    }

    :host([appearance='subtle']:hover) {
      color: ${Y1};
    }

    :host([appearance='subtle']:active) {
      color: ${Q1};
    }
  }

  :host([appearance='subtle']) {
    color: ${J1};
  }

  :host-context(:is(h1, h2, h3, h4, h5, h6, p, fluent-text)),
  :host([inline]) {
    font: inherit;
    text-decoration: underline;
  }

  :host(:focus-visible),
  :host-context(:is(h1, h2, h3, h4, h5, h6, p, fluent-text)):focus-visible,
  :host([inline]:focus-visible) {
    outline-style: none;
    text-decoration-line: underline;
    text-decoration-style: double;
    text-decoration-color: ${Xn};
  }

  :host(:not([href])) {
    color: inherit;
    text-decoration: none;
  }

  ::slotted(a) {
    position: absolute;
    inset: 0;
  }

  @media (forced-colors: active) {
    :host {
      color: LinkText;
    }
  }
`;function c5(){return He`
    <template
      @click="${(t,e)=>t.clickHandler(e.event)}"
      @keydown="${(t,e)=>t.keydownHandler(e.event)}"
    >
      <slot></slot>
    </template>
  `}const d5=c5(),u5={name:a5,registry:ke.registry,styles:l5,template:d5};class In extends Ct{constructor(){super(),this.isMac=navigator.userAgent.includes("Mac"),this.elementInternals=this.attachInternals(),this.internalProxyAnchor=this.createProxyElement(),this.elementInternals.role="link"}connectedCallback(){super.connectedCallback(),this.tabIndex=Number(this.getAttribute("tabindex")??0)<0?-1:0,ve.getNotifier(this).subscribe(this),Object.keys(this.$fastController.definition.attributeLookup).forEach(e=>{this.handleChange(this,e)}),this.append(this.internalProxyAnchor)}disconnectedCallback(){super.disconnectedCallback(),ve.getNotifier(this).unsubscribe(this)}handleChange(e,o){var n;if(o in i5){const r=(n=this.$fastController.definition.attributeLookup[o])==null?void 0:n.attribute;r&&this.handleProxyAttributeChange(r,this[o])}}clickHandler(e){if(e.composedPath()[0]===this.internalProxyAnchor)return e.stopImmediatePropagation(),!0;if(this.href){const o=e.ctrlKey||e.metaKey;this.handleNavigation(o)}return!0}keydownHandler(e){if(this.href&&e.key==="Enter"){const o=this.isMac&&e.metaKey||e.ctrlKey;this.handleNavigation(o);return}return!0}handleNavigation(e){e?window.open(this.href,"_blank"):this.internalProxyAnchor.click()}handleProxyAttributeChange(e,o){o?this.internalProxyAnchor.setAttribute(e,o):this.internalProxyAnchor.removeAttribute(e)}createProxyElement(){const e=this.internalProxyAnchor??document.createElement("a");return e.inert=!0,e}}$([E],In.prototype,"download",void 0);$([E],In.prototype,"href",void 0);$([E],In.prototype,"hreflang",void 0);$([E],In.prototype,"ping",void 0);$([E],In.prototype,"referrerpolicy",void 0);$([E],In.prototype,"rel",void 0);$([E],In.prototype,"target",void 0);$([E],In.prototype,"type",void 0);class h5 extends In{}const f5=/[\(\[\{][^\)\]\}]*[\)\]\}]/g,p5=/[\0-\u001F\!-/:-@\[-`\{-\u00BF\u0250-\u036F\uD800-\uFFFF]/g,g5=/^(?:\d[\d\s]*\d|\d[\d\s]*(?:ext|x)\s*\d+)$/i,b5=/\s+/g,v5=/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\u1100-\u11FF\u3130-\u318F\uA960-\uA97F\uAC00-\uD7AF\uD7B0-\uD7FF\u3040-\u309F\u30A0-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]|[\uD840-\uD869][\uDC00-\uDED6]/;function m5(t,e,o){let n="";const r=t.split(" ");return r.length!==0&&(n+=r[0].charAt(0).toUpperCase()),o||(r.length===2?n+=r[1].charAt(0).toUpperCase():r.length===3&&(n+=r[2].charAt(0).toUpperCase())),e&&n.length>1?n.charAt(1)+n.charAt(0):n}function y5(t){return t=t.replace(f5,""),t=t.replace(p5,""),t=t.replace(b5," "),t=t.trim(),t}function Y0(t,e,o){return!t||(t=y5(t),v5.test(t)||!(o!=null&&o.allowPhoneInitials)&&g5.test(t))?"":m5(t,e,o==null?void 0:o.firstInitialOnly)}class fs extends Ct{defaultSlotChanged(){if(!CSS.supports("selector(:has-slotted)")){const e=this.defaultSlot.assignedElements();this.defaultSlot.classList.toggle("has-slotted",e.length>0)}$t.enqueue(()=>{this.cleanupSlottedContent()})}monogramChanged(){this.updateMonogram()}slottedDefaultsChanged(){this.defaultSlot&&this.cleanupSlottedContent()}nameChanged(){this.updateMonogram()}initialsChanged(){this.updateMonogram()}constructor(){super(),this.slottedDefaults=[],this.elementInternals=this.attachInternals(),this.elementInternals.role="img"}generateInitials(){return this.initials||Y0(this.name,window.getComputedStyle(this).direction==="rtl")}updateMonogram(){this.monogram&&(this.monogram.textContent=this.generateInitials()??"")}cleanupSlottedContent(){this.normalize(),CSS.supports("selector(:has-slotted)")||this.defaultSlot.classList.toggle("has-slotted",!!this.slottedDefaults.length),this.innerText.trim()||this.slottedDefaults.forEach(e=>{e.nodeType===Node.TEXT_NODE&&e.remove()})}}$([Fe],fs.prototype,"defaultSlot",void 0);$([Fe],fs.prototype,"monogram",void 0);$([Fe],fs.prototype,"slottedDefaults",void 0);$([E],fs.prototype,"name",void 0);$([E],fs.prototype,"initials",void 0);const Q0={darkRed:"dark-red",cranberry:"cranberry",red:"red",pumpkin:"pumpkin",peach:"peach",marigold:"marigold",gold:"gold",brass:"brass",brown:"brown",forest:"forest",seafoam:"seafoam",darkGreen:"dark-green",lightTeal:"light-teal",teal:"teal",steel:"steel",blue:"blue",royalBlue:"royal-blue",cornflower:"cornflower",navy:"navy",lavender:"lavender",purple:"purple",grape:"grape",lilac:"lilac",pink:"pink",magenta:"magenta",plum:"plum",beige:"beige",mink:"mink",platinum:"platinum",anchor:"anchor"},bh={neutral:"neutral",colorful:"colorful",...Q0},k5=`${ke.prefix}-avatar`,qs=class qs extends fs{handleChange(e,o){switch(o){case"color":case"colorId":this.generateColor();break}}generateInitials(){if(!this.name&&!this.initials)return;const e=this.size??32;return this.initials||Y0(this.name,window.getComputedStyle(this).direction==="rtl",{firstInitialOnly:e<=16})}generateColor(){const e=this.color===bh.colorful;this.currentColor,this.currentColor=e&&this.colorId?this.colorId:e?qs.colors[w5(this.name??"")%qs.colors.length]:this.color??bh.neutral,this.setAttribute("data-color",this.currentColor)}connectedCallback(){super.connectedCallback(),ve.getNotifier(this).subscribe(this),this.generateColor()}disconnectedCallback(){super.disconnectedCallback(),ve.getNotifier(this).unsubscribe(this)}};qs.colors=Object.values(Q0);let ss=qs;$([E({converter:Zo})],ss.prototype,"size",void 0);$([E],ss.prototype,"color",void 0);$([E({attribute:"color-id"})],ss.prototype,"colorId",void 0);const w5=t=>{let e=0;for(let o=t.length-1;o>=0;o--){const n=t.charCodeAt(o),r=o%8;e^=(n<<r)+(n>>8-r)}return e},$5=He`<svg
  width="1em"
  height="1em"
  viewBox="0 0 20 20"
  class="default-icon"
  fill="currentcolor"
  aria-hidden="true"
>
  <path
    d="M10 2a4 4 0 100 8 4 4 0 000-8zM7 6a3 3 0 116 0 3 3 0 01-6 0zm-2 5a2 2 0 00-2 2c0 1.7.83 2.97 2.13 3.8A9.14 9.14 0 0010 18c1.85 0 3.58-.39 4.87-1.2A4.35 4.35 0 0017 13a2 2 0 00-2-2H5zm-1 2a1 1 0 011-1h10a1 1 0 011 1c0 1.3-.62 2.28-1.67 2.95A8.16 8.16 0 0110 17a8.16 8.16 0 01-4.33-1.05A3.36 3.36 0 014 13z"
  ></path>
</svg>`;function S5(){return He`
    <slot class="default-slot" ${qn("slottedDefaults")} ${St("defaultSlot")}></slot>
    <span class="monogram" ${St("monogram")}>${t=>t.initials}</span>
    ${$5}
    <slot name="badge"></slot>
  `}const x5=S5(),Fn={fastOutSlowInMin:o5,fastEase:n5,nullEasing:r5},_5=fe`
  ${vt("inline-grid")} :host {
    position: relative;
    place-items: center;
    place-content: center;
    grid-template: 1fr / 1fr;
    flex-shrink: 0;
    width: 32px;
    height: 32px;
    font-family: ${Le};
    font-weight: ${Et};
    font-size: ${$o};
    border-radius: ${Jo};
    color: ${Gt};
    background-color: ${Ji};
    contain: layout style;
  }

  .monogram,
  .default-icon {
    grid-area: 1 / 1 / -1 / -1;
  }

  .monogram:empty {
    display: none;
  }

  .default-slot:is(.has-slotted, :has-slotted) ~ .default-icon,
  .default-slot:is(.has-slotted, :has-slotted) ~ .monogram,
  :host(:is([name]):not([name=''])) .default-icon,
  :host(:is([initials]):not([initials=''])) .default-icon {
    display: none;
  }

  .default-icon,
  ::slotted(svg) {
    width: 20px;
    height: 20px;
    font-size: 20px;
  }

  ::slotted(img) {
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    border-radius: ${Jo};
  }

  ::slotted([slot='badge']) {
    position: absolute;
    bottom: 0;
    right: 0;
    box-shadow: 0 0 0 ${Ye} ${gt};
  }

  :host([size='64']) ::slotted([slot='badge']),
  :host([size='72']) ::slotted([slot='badge']),
  :host([size='96']) ::slotted([slot='badge']),
  :host([size='120']) ::slotted([slot='badge']),
  :host([size='128']) ::slotted([slot='badge']) {
    box-shadow: 0 0 0 ${no} ${gt};
  }

  :host([size='16']),
  :host([size='20']),
  :host([size='24']) {
    font-size: ${ol};
    font-weight: ${qt};
  }

  :host([size='16']) {
    width: 16px;
    height: 16px;
  }

  :host([size='20']) {
    width: 20px;
    height: 20px;
  }

  :host([size='24']) {
    width: 24px;
    height: 24px;
  }

  :host([size='16']) .default-icon,
  :host([size='16']) ::slotted(svg) {
    width: 12px;
    height: 12px;
    font-size: 12px;
  }

  :host([size='20']) .default-icon,
  :host([size='24']) .default-icon,
  :host([size='20']) ::slotted(svg),
  :host([size='24']) ::slotted(svg) {
    width: 16px;
    height: 16px;
    font-size: 16px;
  }

  :host([size='28']) {
    width: 28px;
    height: 28px;
    font-size: ${ao};
  }

  :host([size='36']) {
    width: 36px;
    height: 36px;
  }

  :host([size='40']) {
    width: 40px;
    height: 40px;
  }

  :host([size='48']),
  :host([size='56']) {
    font-size: ${Cn};
  }

  :host([size='48']) {
    width: 48px;
    height: 48px;
  }

  :host([size='48']) .default-icon,
  :host([size='48']) ::slotted(svg) {
    width: 24px;
    height: 24px;
    font-size: 24px;
  }

  :host([size='56']) {
    width: 56px;
    height: 56px;
  }

  :host([size='56']) .default-icon,
  :host([size='56']) ::slotted(svg) {
    width: 28px;
    height: 28px;
    font-size: 28px;
  }

  :host([size='64']),
  :host([size='72']),
  :host([size='96']) {
    font-size: ${cd};
  }

  :host([size='64']) .default-icon,
  :host([size='72']) .default-icon,
  :host([size='64']) ::slotted(svg),
  :host([size='72']) ::slotted(svg) {
    width: 32px;
    height: 32px;
    font-size: 32px;
  }

  :host([size='64']) {
    width: 64px;
    height: 64px;
  }

  :host([size='72']) {
    width: 72px;
    height: 72px;
  }

  :host([size='96']) {
    width: 96px;
    height: 96px;
  }

  :host([size='96']) .default-icon,
  :host([size='120']) .default-icon,
  :host([size='128']) .default-icon,
  :host([size='96']) ::slotted(svg),
  :host([size='120']) ::slotted(svg),
  :host([size='128']) ::slotted(svg) {
    width: 48px;
    height: 48px;
    font-size: 48px;
  }

  :host([size='120']),
  :host([size='128']) {
    font-size: ${dd};
  }

  :host([size='120']) {
    width: 120px;
    height: 120px;
  }

  :host([size='128']) {
    width: 128px;
    height: 128px;
  }

  :host([shape='square']) {
    border-radius: ${it};
  }

  :host([shape='square'][size='20']),
  :host([shape='square'][size='24']) {
    border-radius: ${Ar};
  }

  :host([shape='square'][size='56']),
  :host([shape='square'][size='64']),
  :host([shape='square'][size='72']) {
    border-radius: ${X0};
  }
  :host([shape='square'][size='96']),
  :host([shape='square'][size='120']),
  :host([shape='square'][size='128']) {
    border-radius: ${My};
  }

  :host([data-color='brand']) {
    color: ${O0};
    background-color: ${fh};
  }

  :host([data-color='dark-red']) {
    color: ${Q2};
    background-color: ${Y2};
  }

  :host([data-color='cranberry']) {
    color: ${K2};
    background-color: ${G2};
  }

  :host([data-color='red']) {
    color: ${w2};
    background-color: ${m2};
  }

  :host([data-color='pumpkin']) {
    color: ${Cy};
    background-color: ${_y};
  }

  :host([data-color='peach']) {
    color: ${my};
    background-color: ${vy};
  }

  :host([data-color='marigold']) {
    color: ${E2};
    background-color: ${F2};
  }

  :host([data-color='gold']) {
    color: ${oy};
    background-color: ${ty};
  }

  :host([data-color='brass']) {
    color: ${V2};
    background-color: ${R2};
  }

  :host([data-color='brown']) {
    color: ${j2};
    background-color: ${U2};
  }

  :host([data-color='forest']) {
    color: ${ey};
    background-color: ${Z2};
  }

  :host([data-color='seafoam']) {
    color: ${Ny};
    background-color: ${Ty};
  }

  :host([data-color='dark-green']) {
    color: ${J2};
    background-color: ${X2};
  }

  :host([data-color='light-teal']) {
    color: ${ly};
    background-color: ${ay};
  }

  :host([data-color='teal']) {
    color: ${zy};
    background-color: ${Oy};
  }

  :host([data-color='steel']) {
    color: ${Ey};
    background-color: ${Fy};
  }

  :host([data-color='blue']) {
    color: ${D2};
    background-color: ${H2};
  }

  :host([data-color='royal-blue']) {
    color: ${Iy};
    background-color: ${Py};
  }

  :host([data-color='cornflower']) {
    color: ${q2};
    background-color: ${W2};
  }

  :host([data-color='navy']) {
    color: ${by};
    background-color: ${gy};
  }

  :host([data-color='lavender']) {
    color: ${iy};
    background-color: ${sy};
  }

  :host([data-color='purple']) {
    color: ${Ay};
    background-color: ${By};
  }

  :host([data-color='grape']) {
    color: ${ry};
    background-color: ${ny};
  }

  :host([data-color='lilac']) {
    color: ${dy};
    background-color: ${cy};
  }

  :host([data-color='pink']) {
    color: ${ky};
    background-color: ${yy};
  }

  :host([data-color='magenta']) {
    color: ${hy};
    background-color: ${uy};
  }

  :host([data-color='plum']) {
    color: ${xy};
    background-color: ${Sy};
  }

  :host([data-color='beige']) {
    color: ${L2};
    background-color: ${M2};
  }

  :host([data-color='mink']) {
    color: ${py};
    background-color: ${fy};
  }

  :host([data-color='platinum']) {
    color: ${$y};
    background-color: ${wy};
  }

  :host([data-color='anchor']) {
    color: ${z2};
    background-color: ${O2};
  }

  :host([active]) {
    /* Work-around for text pixel snapping at the end of the animation */
    transform: perspective(1px);
    transition-property: transform, opacity;
    transition-duration: ${Li}, ${vc};
    transition-delay: ${Fn.fastEase}, ${Fn.nullEasing};
  }

  :host([active])::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    bottom: 0;
    right: 0;
    border-radius: inherit;
    transition-property: margin, opacity;
    transition-duration: ${Li}, ${ph};
    transition-delay: ${Fn.fastEase}, ${Fn.nullEasing};
  }
  :host([active])::before {
    box-shadow: ${Ky};
    border-style: solid;
    border-color: ${fh};
  }

  :host([active][appearance='shadow'])::before {
    border-style: none;
    border-color: none;
  }

  :host([active]:not([appearance='shadow']))::before {
    margin: calc(-2 * ${no});
    border-width: ${no};
  }

  :host([size='56'][active]:not([appearance='shadow']))::before,
  :host([size='64'][active]:not([appearance='shadow']))::before {
    margin: calc(-2 * ${eo});
    border-width: ${eo};
  }

  :host([size='72'][active]:not([appearance='shadow']))::before,
  :host([size='96'][active]:not([appearance='shadow']))::before,
  :host([size='120'][active]:not([appearance='shadow']))::before,
  :host([size='128'][active]:not([appearance='shadow']))::before {
    margin: calc(-2 * ${bc});
    border-width: ${bc};
  }

  :host([size='20'][active][appearance])::before,
  :host([size='24'][active][appearance])::before,
  :host([size='28'][active][appearance])::before {
    box-shadow: ${pd};
  }

  :host([size='56'][active][appearance])::before,
  :host([size='64'][active][appearance])::before {
    box-shadow: ${J0};
  }

  :host([size='72'][active][appearance])::before,
  :host([size='96'][active][appearance])::before,
  :host([size='120'][active][appearance])::before,
  :host([size='128'][active][appearance])::before {
    box-shadow: ${Xy};
  }

  :host([active][appearance='ring'])::before {
    box-shadow: none;
  }

  :host([active='inactive']) {
    opacity: 0.8;
    transform: scale(0.875);
    transition-property: transform, opacity;
    transition-duration: ${Li}, ${vc};
    transition-delay: ${Fn.fastOutSlowInMin}, ${Fn.nullEasing};
  }

  :host([active='inactive'])::before {
    margin: 0;
    opacity: 0;
    transition-property: margin, opacity;
    transition-duration: ${Li}, ${ph};
    transition-delay: ${Fn.fastOutSlowInMin}, ${Fn.nullEasing};
  }

  @media screen and (prefers-reduced-motion: reduce) {
    :host([active]) {
      transition-duration: 0.01ms;
    }

    :host([active])::before {
      transition-duration: 0.01ms;
      transition-delay: 0.01ms;
    }
  }
`,C5={name:k5,registry:ke.registry,styles:_5,template:x5},B5=`${ke.prefix}-badge`,A5=fe.partial`
  ${vt("inline-flex")} :host {
    position: relative;
    box-sizing: border-box;
    align-items: center;
    justify-content: center;
    font-family: ${Le};
    font-weight: ${Et};
    font-size: ${ao};
    line-height: ${So};
    min-width: 20px;
    height: 20px;
    padding-inline: calc(${Bn} + ${Ft});
    border-radius: ${Jo};
    border-color: ${Kt};
    background-color: ${M0};
    color: ${Rn};
    contain: content;
  }

  ::slotted(svg) {
    font-size: 12px;
  }

  :host(:not([appearance='ghost']))::after {
    position: absolute;
    content: '';
    top: 0;
    left: 0;
    bottom: 0;
    right: 0;
    border-style: solid;
    border-width: ${Ye};
    border-color: inherit;
    border-radius: inherit;
  }
`,P5=fe.partial`
  :host([size='tiny']) {
    width: 6px;
    height: 6px;
    font-size: 4px;
    line-height: 4px;
    padding-inline: 0;
    min-width: unset;
  }
  :host([size='tiny']) ::slotted(svg) {
    font-size: 6px;
  }
  :host([size='extra-small']) {
    width: 10px;
    height: 10px;
    font-size: 6px;
    line-height: 6px;
    padding-inline: 0;
    min-width: unset;
  }
  :host([size='extra-small']) ::slotted(svg) {
    font-size: 10px;
  }
  :host([size='small']) {
    min-width: 16px;
    height: 16px;
    font-size: ${ol};
    line-height: ${hd};
    padding-inline: calc(${Ft} + ${Ft});
  }
  :host([size='small']) ::slotted(svg) {
    font-size: 12px;
  }
  :host([size='large']) {
    min-width: 24px;
    height: 24px;
    font-size: ${ao};
    line-height: ${So};
    padding-inline: calc(${Bn} + ${Ft});
  }
  :host([size='large']) ::slotted(svg) {
    font-size: 16px;
  }
  :host([size='extra-large']) {
    min-width: 32px;
    height: 32px;
    font-size: ${ao};
    line-height: ${So};
    padding-inline: calc(${Uo} + ${Ft});
  }
  :host([size='extra-large']) ::slotted(svg) {
    font-size: 20px;
  }
`,I5=fe.partial`
  :host([color='danger']) {
    background-color: ${j0};
    color: ${Rn};
  }

  :host([color='important']) {
    background-color: ${Lt};
    color: ${gt};
  }

  :host([color='informative']) {
    background-color: ${i2};
    color: ${Gt};
  }

  :host([color='severe']) {
    background-color: ${G0};
    color: ${Rn};
  }

  :host([color='subtle']) {
    background-color: ${gt};
    color: ${Lt};
  }

  :host([color='success']) {
    background-color: ${q0};
    color: ${Rn};
  }

  :host([color='warning']) {
    background-color: ${T2};
    color: ${n2};
  }
`,T5=fe.partial`
  :host([appearance='ghost']) {
    color: ${rd};
    background-color: initial;
  }

  :host([appearance='ghost'][color='danger']) {
    color: ${W0};
  }

  :host([appearance='ghost'][color='important']) {
    color: ${Lt};
  }

  :host([appearance='ghost'][color='informative']) {
    color: ${Gt};
  }

  :host([appearance='ghost'][color='severe']) {
    color: ${K0};
  }

  :host([appearance='ghost'][color='subtle']) {
    color: ${us};
  }

  :host([appearance='ghost'][color='success']) {
    color: ${C2};
  }

  :host([appearance='ghost'][color='warning']) {
    color: ${ld};
  }
`,N5=fe.partial`
  :host([appearance='outline']) {
    border-color: currentColor;
    color: ${rd};
    background-color: initial;
  }

  :host([appearance='outline'][color='danger']) {
    color: ${W0};
  }

  :host([appearance='outline'][color='important']) {
    color: ${Gt};
    border-color: ${Kn};
  }

  :host([appearance='outline'][color='informative']) {
    color: ${Gt};
    border-color: ${$a};
  }

  :host([appearance='outline'][color='severe']) {
    color: ${K0};
  }

  :host([appearance='outline'][color='subtle']) {
    color: ${O0};
  }

  :host([appearance='outline'][color='success']) {
    color: ${_2};
  }

  :host([appearance='outline'][color='warning']) {
    color: ${ld};
  }
`,F5=fe.partial`
  :host([appearance='tint']) {
    background-color: ${u2};
    color: ${o2};
    border-color: ${R0};
  }

  :host([appearance='tint'][color='danger']) {
    background-color: ${v2};
    color: ${k2};
    border-color: ${y2};
  }

  :host([appearance='tint'][color='important']) {
    background-color: ${Gt};
    color: ${gt};
    border-color: ${Kt};
  }

  :host([appearance='tint'][color='informative']) {
    background-color: ${s2};
    color: ${Gt};
    border-color: ${$a};
  }

  :host([appearance='tint'][color='severe']) {
    background-color: ${B2};
    color: ${P2};
    border-color: ${A2};
  }

  :host([appearance='tint'][color='subtle']) {
    background-color: ${gt};
    color: ${Gt};
    border-color: ${$a};
  }

  :host([appearance='tint'][color='success']) {
    background-color: ${$2};
    color: ${x2};
    border-color: ${S2};
  }

  :host([appearance='tint'][color='warning']) {
    background-color: ${I2};
    color: ${ld};
    border-color: ${N2};
  }
`,E5=fe`
  :host([shape='square']) {
    border-radius: ${tl};
  }

  :host([shape='rounded']) {
    border-radius: ${it};
  }

  :host([shape='rounded']:is([size='tiny'], [size='extra-small'], [size='small'])) {
    border-radius: ${Ar};
  }

  ${F5}
  ${N5}
  ${T5}
  ${I5}
  ${P5}
  ${A5}

  @media (forced-colors: active) {
    :host,
    :host([appearance='outline']),
    :host([appearance='tint']) {
      border-color: CanvasText;
    }
  }
`;function O5(t={}){return He`
    ${yi(t)}
    <slot>${Gn(t.defaultContent)}</slot>
    ${Za(t)}
  `}const z5=O5(),M5={name:B5,registry:ke.registry,styles:E5,template:z5};class Z0 extends Ct{}el(Z0,Qa);const L5=fe`
  ${vt("inline-flex")}

  :host {
    --icon-spacing: ${Uo};
    position: relative;
    contain: layout style;
    vertical-align: middle;
    align-items: center;
    box-sizing: border-box;
    justify-content: center;
    text-align: center;
    text-decoration-line: none;
    margin: 0;
    min-height: 32px;
    outline-style: none;
    background-color: ${gt};
    color: ${Lt};
    border: ${Ye} solid ${Cr};
    padding: 0 ${hs};
    min-width: 96px;
    border-radius: ${it};
    font-size: ${$o};
    font-family: ${Le};
    font-weight: ${Et};
    line-height: ${Yo};
    transition-duration: ${vc};
    transition-property: background, border, color;
    transition-timing-function: ${yd};
    cursor: pointer;
    user-select: none;
  }

  .content {
    display: inherit;
  }

  :host(:hover) {
    background-color: ${sd};
    color: ${E0};
    border-color: ${Br};
  }

  :host(:hover:active) {
    background-color: ${id};
    border-color: ${wi};
    color: ${V1};
    outline-style: none;
  }

  :host(:focus-visible) {
    border-color: ${Kt};
    outline: ${no} solid ${Kt};
    box-shadow: ${pd}, 0 0 0 2px ${Xn};
  }

  @media screen and (prefers-reduced-motion: reduce) {
    :host {
      transition-duration: 0.01ms;
    }
  }

  ::slotted(svg) {
    font-size: 20px;
    height: 20px;
    width: 20px;
    fill: currentColor;
  }

  ::slotted([slot='start']) {
    margin-inline-end: var(--icon-spacing);
  }

  ::slotted([slot='end']),
  [slot='end'] {
    flex-shrink: 0;
    margin-inline-start: var(--icon-spacing);
  }

  :host([icon-only]) {
    min-width: 32px;
    max-width: 32px;
  }

  :host([size='small']) {
    --icon-spacing: ${Bn};
    min-height: 24px;
    min-width: 64px;
    padding: 0 ${gd};
    border-radius: ${Ar};
    font-size: ${ao};
    line-height: ${So};
    font-weight: ${qt};
  }

  :host([size='small'][icon-only]) {
    min-width: 24px;
    max-width: 24px;
  }

  :host([size='large']) {
    min-height: 40px;
    border-radius: ${X0};
    padding: 0 ${Jy};
    font-size: ${Cn};
    line-height: ${Yn};
  }

  :host([size='large'][icon-only]) {
    min-width: 40px;
    max-width: 40px;
  }

  :host([size='large']) ::slotted(svg) {
    font-size: 24px;
    height: 24px;
    width: 24px;
  }

  :host(:is([shape='circular'], [shape='circular']:focus-visible)) {
    border-radius: ${Jo};
  }

  :host(:is([shape='square'], [shape='square']:focus-visible)) {
    border-radius: ${tl};
  }

  :host([appearance='primary']) {
    background-color: ${M0};
    color: ${Rn};
    border-color: transparent;
  }

  :host([appearance='primary']:hover) {
    background-color: ${L0};
  }

  :host([appearance='primary']:is(:hover, :hover:active):not(:focus-visible)) {
    border-color: transparent;
  }

  :host([appearance='primary']:is(:hover, :hover:active)) {
    color: ${Rn};
  }

  :host([appearance='primary']:hover:active) {
    background-color: ${H0};
  }

  :host([appearance='primary']:focus-visible) {
    border-color: ${Rn};
    box-shadow: ${fd}, 0 0 0 2px ${Xn};
  }

  :host([appearance='outline']) {
    background-color: ${oo};
  }

  :host([appearance='outline']:hover) {
    background-color: ${fc};
  }

  :host([appearance='outline']:hover:active) {
    background-color: ${pc};
  }

  :host([appearance='subtle']) {
    background-color: ${a2};
    color: ${ts};
    border-color: transparent;
  }

  :host([appearance='subtle']:hover) {
    background-color: ${ad};
    color: ${td};
    border-color: transparent;
  }

  :host([appearance='subtle']:hover:active) {
    background-color: ${ya};
    color: ${od};
    border-color: transparent;
  }

  :host([appearance='subtle']:hover) ::slotted(svg) {
    fill: ${uc};
  }

  :host([appearance='subtle']:hover:active) ::slotted(svg) {
    fill: ${hc};
  }

  :host([appearance='transparent']) {
    background-color: ${oo};
    color: ${ts};
  }

  :host([appearance='transparent']:hover) {
    background-color: ${fc};
    color: ${uc};
  }

  :host([appearance='transparent']:hover:active) {
    background-color: ${pc};
    color: ${hc};
  }

  :host(:is([appearance='transparent'], [appearance='transparent']:is(:hover, :active))) {
    border-color: transparent;
  }
`,ep=fe`
  ${L5}

  :host(:is(:disabled, [disabled], [disabled-focusable], [appearance]:disabled, [appearance][disabled], [appearance][disabled-focusable])),
  :host(:is(:disabled, [disabled], [disabled-focusable], [appearance]:disabled, [appearance][disabled], [appearance][disabled-focusable]):hover),
  :host(:is(:disabled, [disabled], [disabled-focusable], [appearance]:disabled, [appearance][disabled], [appearance][disabled-focusable]):hover:active) {
    background-color: ${ki};
    border-color: ${yo};
    color: ${ft};
    cursor: not-allowed;
  }

  :host([appearance='primary']:is(:disabled, [disabled], [disabled-focusable])),
  :host([appearance='primary']:is(:disabled, [disabled], [disabled-focusable]):is(:hover, :hover:active)) {
    border-color: transparent;
  }

  :host([appearance='outline']:is(:disabled, [disabled], [disabled-focusable])),
  :host([appearance='outline']:is(:disabled, [disabled], [disabled-focusable]):is(:hover, :hover:active)) {
    background-color: ${oo};
  }

  :host([appearance='subtle']:is(:disabled, [disabled], [disabled-focusable])),
  :host([appearance='subtle']:is(:disabled, [disabled], [disabled-focusable]):is(:hover, :hover:active)) {
    background-color: ${oo};
    border-color: transparent;
  }

  :host([appearance='transparent']:is(:disabled, [disabled], [disabled-focusable])),
  :host([appearance='transparent']:is(:disabled, [disabled], [disabled-focusable]):is(:hover, :hover:active)) {
    border-color: transparent;
    background-color: ${oo};
  }

  @media (forced-colors: active) {
    :host {
      background-color: ButtonFace;
      color: ButtonText;
    }

    :host(:is(:hover, :focus-visible)) {
      border-color: Highlight !important;
    }

    :host([appearance='primary']:not(:is(:hover, :focus-visible))) {
      background-color: Highlight;
      color: HighlightText;
      forced-color-adjust: none;
    }

    :host(
        :is(
            :disabled,
            [disabled],
            [disabled-focusable],
            [appearance]:disabled,
            [appearance][disabled],
            [appearance][disabled-focusable]
          )
      ) {
      background-color: ButtonFace;
      color: GrayText;
      border-color: ButtonText;
    }
  }
`;function tp(t={}){return He`
    <template
      @click="${(e,o)=>e.clickHandler(o.event)}"
      @keypress="${(e,o)=>e.keypressHandler(o.event)}"
    >
      ${yi(t)}
      <span class="content" part="content">
        <slot ${qn("defaultSlottedContent")}></slot>
      </span>
      ${Za(t)}
    </template>
  `}const H5=tp(),D5={name:s5,registry:ke.registry,styles:ep,template:H5};function ps(t){var o;const e=t.ownerDocument;t!=null&&t.isConnected&&(t!=null&&t.hasAttribute("autofocus"))&&((o=t==null?void 0:t.checkVisibility)!=null&&o.call(t,{contentVisibilityAuto:!0,visibilityProperty:!0}))&&[null,t,e.body,e.documentElement].includes(e.activeElement)&&$t.enqueue(()=>{t.focus()})}const Hd=class Hd extends Ct{disabledChanged(){this.setTabIndex()}disabledFocusableChanged(e,o){this.elementInternals&&(this.elementInternals.ariaDisabled=`${!!o}`)}get form(){return this.elementInternals.form}get labels(){return Object.freeze(Array.from(this.elementInternals.labels))}typeChanged(e,o){var n,r,s;o!==Hi.submit&&((n=this.formSubmissionFallbackControl)==null||n.remove(),(s=(r=this.shadowRoot)==null?void 0:r.querySelector('slot[name="internal"]'))==null||s.remove())}clickHandler(e){if(e&&this.disabledFocusable){e.stopImmediatePropagation();return}return this.press(),!0}connectedCallback(){super.connectedCallback(),this.elementInternals.ariaDisabled=`${!!this.disabledFocusable}`,this.setTabIndex(),ps(this)}constructor(){super(),this.disabledFocusable=!1,this.elementInternals=this.attachInternals(),this.elementInternals.role="button"}createAndInsertFormSubmissionFallbackControl(){var n,r;const e=this.formSubmissionFallbackControlSlot??document.createElement("slot");e.setAttribute("name","internal"),(n=this.shadowRoot)==null||n.appendChild(e),this.formSubmissionFallbackControlSlot=e;const o=this.formSubmissionFallbackControl??document.createElement("button");o.style.display="none",o.setAttribute("type","submit"),o.setAttribute("slot","internal"),this.formNoValidate&&o.toggleAttribute("formnovalidate",!0),(r=this.elementInternals.form)!=null&&r.id&&o.setAttribute("form",this.elementInternals.form.id),this.name&&o.setAttribute("name",this.name),this.value&&o.setAttribute("value",this.value),this.formAction&&o.setAttribute("formaction",this.formAction??""),this.formEnctype&&o.setAttribute("formenctype",this.formEnctype??""),this.formMethod&&o.setAttribute("formmethod",this.formMethod??""),this.formTarget&&o.setAttribute("formtarget",this.formTarget??""),this.append(o),this.formSubmissionFallbackControl=o}formDisabledCallback(e){this.disabled=e}keypressHandler(e){if(e&&this.disabledFocusable){e.stopImmediatePropagation();return}if(e.key==="Enter"||e.key===" "){this.click();return}return!0}press(){switch(this.type){case Hi.reset:{this.resetForm();break}case Hi.submit:{this.submitForm();break}}}resetForm(){var e;(e=this.elementInternals.form)==null||e.reset()}setTabIndex(){if(this.disabled){this.removeAttribute("tabindex");return}this.tabIndex=Number(this.getAttribute("tabindex")??0)<0?-1:0}submitForm(){if(!(!this.elementInternals.form||this.disabled||this.type!==Hi.submit)){if(!this.name&&!this.formAction&&!this.formEnctype&&!this.formAttribute&&!this.formMethod&&!this.formNoValidate&&!this.formTarget){this.elementInternals.form.requestSubmit();return}try{this.elementInternals.setFormValue(this.value??""),this.elementInternals.form.requestSubmit(this)}catch{this.createAndInsertFormSubmissionFallbackControl(),this.elementInternals.setFormValue(null),this.elementInternals.form.requestSubmit(this.formSubmissionFallbackControl)}}}};Hd.formAssociated=!0;let Ot=Hd;$([Fe],Ot.prototype,"defaultSlottedContent",void 0);$([E({mode:"boolean"})],Ot.prototype,"disabled",void 0);$([E({attribute:"disabled-focusable",mode:"boolean"})],Ot.prototype,"disabledFocusable",void 0);$([E({attribute:"formaction"})],Ot.prototype,"formAction",void 0);$([E({attribute:"form"})],Ot.prototype,"formAttribute",void 0);$([E({attribute:"formenctype"})],Ot.prototype,"formEnctype",void 0);$([E({attribute:"formmethod"})],Ot.prototype,"formMethod",void 0);$([E({attribute:"formnovalidate",mode:"boolean"})],Ot.prototype,"formNoValidate",void 0);$([E({attribute:"formtarget"})],Ot.prototype,"formTarget",void 0);$([E],Ot.prototype,"name",void 0);$([E],Ot.prototype,"type",void 0);$([E],Ot.prototype,"value",void 0);class kd extends Ot{}el(kd,Qa);const R5=`${ke.prefix}-checkbox`,_a=CSS.supports("anchor-name: --a"),V5="anchor"in HTMLElement.prototype,op=CSS.supports("selector(:state(g))"),vh=new Map;function ze(t){return vh.get(t)??vh.set(t,op?`:state(${t})`:`[state--${t}]`).get(t)}function tt(t,e,o){if(!(!e||!t)){if(!op){t.shadowRoot.host.toggleAttribute(`state--${e}`,o);return}if(o??!t.states.has(e)){t.states.add(e);return}t.states.delete(e)}}const Vl=new WeakMap;function U5(t,e){if(!t||!e)return!1;if(Vl.has(t))return Vl.get(t).has(e);const o=new Set(Object.values(t));return Vl.set(t,o),o.has(e)}function np(t,e="",o="",n,r=""){tt(t,`${r}${e}`,!1),(!n||U5(n,o))&&tt(t,`${r}${o}`,!0)}ze("active");ze("bad-input");const Re=ze("checked");ze("custom-error");const j5=ze("description");ze("disabled");const ge=":is([disabled], :disabled)";ze("error");const W5=ze("flip-block");ze("focus-visible");ze("has-message");const ir=ze("indeterminate"),Lr=ze("multiple"),q5=ze("open");ze("pattern-mismatch");const G5=ze("placeholder-shown"),Xe=ze("pressed");ze("range-overflow");ze("range-underflow");ze("required");const Ul=ze("selected");ze("step-mismatch");ze("submenu");ze("too-long");ze("too-short");ze("type-mismatch");const K5=ze("user-invalid");ze("valid");ze("value-missing");const X5=fe`
  ${vt("inline-flex")}

  :host {
    --size: 16px;
    background-color: ${gt};
    border-radius: ${Ar};
    border: ${Ye} solid ${Kn};
    box-sizing: border-box;
    cursor: pointer;
    position: relative;
    width: var(--size);
  }

  :host,
  .indeterminate-indicator,
  .checked-indicator {
    aspect-ratio: 1;
  }

  :host(:hover) {
    border-color: ${os};
  }

  :host(:active) {
    border-color: ${ns};
  }

  :host(${Re}:hover) {
    background-color: ${ka};
    border-color: ${p2};
  }

  :host(${Re}:active) {
    background-color: ${wa};
    border-color: ${V0};
  }

  :host(:focus-visible) {
    outline: none;
  }

  :host(:not([slot='input']))::after {
    content: '';
    position: absolute;
    inset: -8px;
    box-sizing: border-box;
    outline: none;
    border: ${no} solid ${Kt};
    border-radius: ${it};
  }

  :host(:not([slot='input']):focus-visible)::after {
    border-color: ${Xn};
  }

  .indeterminate-indicator,
  .checked-indicator {
    color: ${us};
    inset: 0;
    margin: auto;
    position: absolute;
  }

  ::slotted([slot='checked-indicator']),
  .checked-indicator {
    fill: currentColor;
    display: inline-flex;
    flex: 1 0 auto;
    width: 12px;
  }

  :host(:not(${Re})) *:is(::slotted([slot='checked-indicator']), .checked-indicator) {
    display: none;
  }

  :host(${Re}),
  :host(${ir}) {
    border-color: ${wn};
  }

  :host(${Re}),
  :host(${ir}) .indeterminate-indicator {
    background-color: ${si};
  }

  :host(${ir}) .indeterminate-indicator {
    border-radius: ${Ar};
    position: absolute;
    width: calc(var(--size) / 2);
    inset: 0;
  }

  :host([size='large']) {
    --size: 20px;
  }

  :host([size='large']) ::slotted([slot='checked-indicator']),
  :host([size='large']) .checked-indicator {
    width: 16px;
  }

  :host([shape='circular']),
  :host([shape='circular']) .indeterminate-indicator {
    border-radius: ${Jo};
  }

  :host(${ge}),
  :host(${ge}${Re}) {
    background-color: ${ki};
    border-color: ${yo};
  }

  :host(${ge}) {
    cursor: unset;
  }

  :host(${ge}${ir}) .indeterminate-indicator {
    background-color: ${yo};
  }

  :host(${ge}${Re}) .checked-indicator {
    color: ${yo};
  }

  @media (forced-colors: active) {
    :host {
      border-color: FieldText;
    }

    :host(:not([slot='input']:focus-visible))::after {
      border-color: Canvas;
    }

    :host(:not(${ge}):hover),
    :host(${Re}:not(${ge}):hover),
    :host(:not([slot='input']):focus-visible)::after {
      border-color: Highlight;
    }

    .indeterminate-indicator,
    .checked-indicator {
      color: HighlightText;
    }

    :host(${Re}),
    :host(${ir}) .indeterminate-indicator {
      background-color: FieldText;
    }

    :host(${Re}:not(${ge}):hover),
    :host(${ir}:not(${ge}):hover) .indeterminate-indicator {
      background-color: Highlight;
    }

    :host(${ge}) {
      border-color: GrayText;
    }

    :host(${ge}${ir}) .indeterminate-indicator {
      background-color: GrayText;
    }

    :host(${ge}),
    :host(${ge}${Re}) .checked-indicator {
      color: GrayText;
    }
  }
`,J5=He.partial(`
    <svg
        fill="currentColor"
        aria-hidden="true"
        class="checked-indicator"
        width="1em"
        height="1em"
        viewBox="0 0 12 12"
        xmlns="http://www.w3.org/2000/svg">
            <path d="M9.76 3.2c.3.29.32.76.04 1.06l-4.25 4.5a.75.75 0 0 1-1.08.02L2.22 6.53a.75.75 0 0 1 1.06-1.06l1.7 1.7L8.7 3.24a.75.75 0 0 1 1.06-.04Z" fill="currentColor"></path>
    </svg>
`),Y5=He.partial(`
    <span class="indeterminate-indicator"></span>
`);function Q5(t={}){return He`
    <template
      @click="${(e,o)=>e.clickHandler(o.event)}"
      @input="${(e,o)=>e.inputHandler(o.event)}"
      @keydown="${(e,o)=>e.keydownHandler(o.event)}"
      @keyup="${(e,o)=>e.keyupHandler(o.event)}"
    >
      <slot name="checked-indicator">${Gn(t.checkedIndicator)}</slot>
      <slot name="indeterminate-indicator">${Gn(t.indeterminateIndicator)}</slot>
    </template>
  `}const Z5=Q5({checkedIndicator:J5,indeterminateIndicator:Y5}),ek={name:R5,registry:ke.registry,styles:X5,template:Z5},Dd=class Dd extends Ct{constructor(){super(...arguments),this.initialValue="on",this._keydownPressed=!1,this.dirtyChecked=!1,this.elementInternals=this.attachInternals(),this._validationFallbackMessage="",this._value=this.initialValue}get checked(){return ve.track(this,"checked"),!!this._checked}set checked(e){this._checked=e,this.setFormValue(e?this.value:null),this.setValidity(),this.setAriaChecked(),tt(this.elementInternals,"checked",e),ve.notify(this,"checked")}disabledChanged(e,o){this.disabled?this.removeAttribute("tabindex"):this.tabIndex=Number(this.getAttribute("tabindex")??0)<0?-1:0,this.elementInternals.ariaDisabled=this.disabled?"true":"false",tt(this.elementInternals,"disabled",this.disabled)}disabledAttributeChanged(e,o){this.disabled=!!o}initialCheckedChanged(e,o){this.dirtyChecked||(this.checked=!!o)}initialValueChanged(e,o){this._value=o}requiredChanged(e,o){this.elementInternals&&(this.setValidity(),this.elementInternals.ariaRequired=this.required?"true":"false")}get form(){return this.elementInternals.form}get labels(){return Object.freeze(Array.from(this.elementInternals.labels))}get validationMessage(){var e;if((e=this.elementInternals)!=null&&e.validationMessage)return this.elementInternals.validationMessage;if(!this._validationFallbackMessage){const o=document.createElement("input");o.type="checkbox",o.required=!0,o.checked=!1,this._validationFallbackMessage=o.validationMessage}return this._validationFallbackMessage}get validity(){return this.elementInternals.validity}get value(){return ve.track(this,"value"),this._value}set value(e){this._value=e,this.elementInternals&&(this.setFormValue(e),this.setValidity()),ve.notify(this,"value")}get willValidate(){return this.elementInternals.willValidate}checkValidity(){return this.elementInternals.checkValidity()}clickHandler(e){if(this.disabled)return;this.dirtyChecked=!0;const o=this.checked;return this.toggleChecked(),o!==this.checked&&(this.$emit("change"),this.$emit("input")),!0}connectedCallback(){super.connectedCallback(),this.disabled=!!this.disabledAttribute,this.setAriaChecked(),this.setValidity(),ps(this)}inputHandler(e){return this.setFormValue(this.value),this.setValidity(),!0}keydownHandler(e){if(e.key!==" ")return!0;this._keydownPressed=!0}keyupHandler(e){if(!this._keydownPressed||e.key!==" ")return!0;this._keydownPressed=!1,this.click()}formResetCallback(){this.checked=this.initialChecked??!1,this.dirtyChecked=!1,this.setValidity()}reportValidity(){return this.elementInternals.reportValidity()}setAriaChecked(e=this.checked){this.elementInternals&&(this.elementInternals.ariaChecked=e?"true":"false")}setFormValue(e,o){var n;(n=this.elementInternals)==null||n.setFormValue(e,e??o)}setCustomValidity(e){this.elementInternals.setValidity({customError:!0},e),this.setValidity()}setValidity(e,o,n){if(this.elementInternals){if(this.disabled||!this.required){this.elementInternals.setValidity({});return}this.elementInternals.setValidity({valueMissing:!!this.required&&!this.checked,...e},o??this.validationMessage,n)}}toggleChecked(e=!this.checked){this.checked=e}};Dd.formAssociated=!0;let xo=Dd;$([Fe],xo.prototype,"disabled",void 0);$([E({attribute:"disabled",mode:"boolean"})],xo.prototype,"disabledAttribute",void 0);$([E({attribute:"form"})],xo.prototype,"formAttribute",void 0);$([E({attribute:"checked",mode:"boolean"})],xo.prototype,"initialChecked",void 0);$([E({attribute:"value",mode:"fromView"})],xo.prototype,"initialValue",void 0);$([E],xo.prototype,"name",void 0);$([E({mode:"boolean"})],xo.prototype,"required",void 0);class rp extends xo{indeterminateChanged(e,o){this.setAriaChecked(),tt(this.elementInternals,"indeterminate",o)}constructor(){super(),this.elementInternals.role="checkbox"}setAriaChecked(e=this.checked){if(this.indeterminate){this.elementInternals.ariaChecked="mixed";return}super.setAriaChecked(e)}toggleChecked(e=!this.checked){this.indeterminate=!1,super.toggleChecked(e)}}$([Fe],rp.prototype,"indeterminate",void 0);const sp={horizontal:"horizontal",vertical:"vertical"},Ss={separator:"separator",presentation:"presentation"},mh=sp,tk=`${ke.prefix}-divider`;class wd extends Ct{constructor(){super(...arguments),this.elementInternals=this.attachInternals()}connectedCallback(){super.connectedCallback(),this.elementInternals.role=this.role??Ss.separator,this.role!==Ss.presentation&&(this.elementInternals.ariaOrientation=this.orientation??mh.horizontal)}roleChanged(e,o){this.$fastController.isConnected&&(this.elementInternals.role=`${o??Ss.separator}`),o===Ss.presentation&&(this.elementInternals.ariaOrientation=null)}orientationChanged(e,o){this.elementInternals.ariaOrientation=this.role!==Ss.presentation?o??null:null,np(this.elementInternals,e,o,mh)}}$([E],wd.prototype,"role",void 0);$([E],wd.prototype,"orientation",void 0);class ok extends wd{}const nk=fe`
  ${vt("flex")}

  :host {
    --_vertical-min-height: 10px;

    contain: content;
  }

  :host::after,
  :host::before {
    align-self: center;
    background: ${$a};
    box-sizing: border-box;
    content: '';
    display: flex;
    flex-grow: 1;
    height: ${Ye};
  }

  :host([inset]) {
    padding: 0 12px;
  }

  :host ::slotted(*) {
    color: ${ts};
    font-family: ${Le};
    font-size: ${ao};
    font-weight: ${qt};
    margin: 0;
    padding: 0 12px;
  }

  :host([align-content='start'])::before,
  :host([align-content='end'])::after {
    flex-basis: 12px;
    flex-grow: 0;
    flex-shrink: 0;
  }

  :host([orientation='vertical']) {
    align-items: center;
    flex-direction: column;
    height: 100%;
  }

  :host([orientation='vertical'][inset])::before {
    margin-top: 12px;
  }

  :host([orientation='vertical'][inset])::after {
    margin-bottom: 12px;
  }

  :host([orientation='vertical'])::before,
  :host([orientation='vertical'])::after {
    width: ${Ye};
    min-height: var(--_vertical-min-height);
    height: 100%;
  }

  /**
   * Use @supports to avoid the scoped styles from applying in Safari. Because
   * Safari supports @scope but ':scope:has(*)' would select a host with no
   * children.
   */
  @supports not selector(:host(:has(*))) {
    @scope {
      :scope:has(*) {
        --_vertical-min-height: 20px;
      }
    }
  }

  :host(:has(*)) {
    --_vertical-min-height: 20px;
  }

  :host([orientation='vertical']) ::slotted(*) {
    display: flex;
    flex-direction: column;
    padding: 12px 0;
    line-height: 20px;
  }

  :host([orientation='vertical'][align-content='start'])::before {
    min-height: 8px;
  }
  :host([orientation='vertical'][align-content='end'])::after {
    min-height: 8px;
  }

  :host([appearance='strong'])::before,
  :host([appearance='strong'])::after {
    background: ${Cr};
  }
  :host([appearance='strong']) ::slotted(*) {
    color: ${Lt};
  }
  :host([appearance='brand'])::before,
  :host([appearance='brand'])::after {
    background: ${D0};
  }
  :host([appearance='brand']) ::slotted(*) {
    color: ${rd};
  }
  :host([appearance='subtle'])::before,
  :host([appearance='subtle'])::after {
    background: ${h2};
  }
  :host([appearance='subtle']) ::slotted(*) {
    color: ${Gt};
  }

  @media (forced-colors: active) {
    :host([appearance='strong'])::before,
    :host([appearance='strong'])::after,
    :host([appearance='brand'])::before,
    :host([appearance='brand'])::after,
    :host([appearance='subtle'])::before,
    :host([appearance='subtle'])::after,
    :host::after,
    :host::before {
      background: WindowText;
      color: WindowText;
    }
  }
`;function rk(){return He`<slot></slot>`}const sk=rk(),ik={name:tk,registry:ke.registry,styles:nk,template:sk},ip=fe.partial`
  font-family: ${Le};
  font-size: ${$o};
  line-height: ${Yo};
  font-weight: ${qt};
`;fe.partial`
  font-family: ${Le};
  font-size: ${$o};
  line-height: ${Yo};
  font-weight: ${Et};
`;fe.partial`
  font-family: ${Le};
  font-size: ${$o};
  line-height: ${Yo};
  font-weight: ${ud};
`;const ak=fe.partial`
  font-family: ${Le};
  font-size: ${Cn};
  line-height: ${Yn};
  font-weight: ${qt};
`,ap=fe.partial`
  font-family: ${Le};
  font-size: ${ao};
  line-height: ${So};
  font-weight: ${qt};
`;fe.partial`
  font-family: ${Le};
  font-size: ${ao};
  line-height: ${So};
  font-weight: ${Et};
`;fe.partial`
  font-family: ${Le};
  font-size: ${ao};
  line-height: ${So};
  font-weight: ${ud};
`;fe.partial`
  font-family: ${Le};
  font-size: ${ol};
  line-height: ${hd};
  font-weight: ${qt};
`;fe.partial`
  font-family: ${Le};
  font-size: ${ol};
  line-height: ${hd};
  font-weight: ${Et};
`;fe.partial`
  font-family: ${Le};
  font-size: ${cd};
  line-height: ${Vy};
  font-weight: ${Et};
`;fe.partial`
  font-family: ${Le};
  font-size: ${Cn};
  line-height: ${Yn};
  font-weight: ${Et};
`;fe.partial`
  font-family: ${Le};
  font-size: ${Cn};
  line-height: ${Yn};
  font-weight: ${ud};
`;fe.partial`
  font-family: ${Le};
  font-size: ${Hy};
  line-height: ${Wy};
  font-weight: ${Et};
`;fe.partial`
  font-family: ${Le};
  font-size: ${Ly};
  line-height: ${jy};
  font-weight: ${Et};
`;fe.partial`
  font-family: ${Le};
  font-size: ${dd};
  line-height: ${Uy};
  font-weight: ${Et};
`;fe.partial`
  font-family: ${Le};
  font-size: ${Dy};
  line-height: ${qy};
  font-weight: ${Et};
`;fe.partial`
  font-family: ${Le};
  font-size: ${Ry};
  line-height: ${Gy};
  font-weight: ${Et};
`;const jl={combobox:"combobox",dropdown:"dropdown"},lk=`${ke.prefix}-dropdown`,ck=fe`
  ${vt("inline-flex")}

  :host {
    --_indicator-size: 20px;
    --_placeholder-color: ${nd};
    --_initial-display: attr(initial-display raw-string, attr(placeholder raw-string, none));

    box-sizing: border-box;
    color: ${Lt};
    cursor: pointer;
  }

  :host(${G5}) {
    color: var(--_placeholder-color);
  }

  .control {
    --control-border-color: ${Cr};
    appearance: none;
    background-color: ${gt};
    border-radius: ${it};
    border: ${Ye} solid ${Kt};
    box-shadow: inset 0 0 0 ${Ye} var(--control-border-color);
    box-sizing: border-box;
    color: inherit;
    column-gap: ${Ft};
    display: inline-grid;
    grid-template-columns: 1fr var(--_indicator-size);
    justify-content: space-between;
    min-width: 160px;
    overflow: hidden;
    padding: ${ii} ${gn};
    white-space: normal;
    position: relative;
    text-align: start;
    width: 100%;
    z-index: 1;
    ${ip}
  }

  :host([size='small']) .control {
    column-gap: ${Ft};
    padding: ${rs} ${Uo};
    ${ap}
  }

  :host([size='large']) .control {
    column-gap: ${gd};
    padding: ${Gr} ${hs};
    ${ak}
  }

  /* webkit, firefox */
  :host(:not(:has([slot='control']))) slot[name='control']::before {
    content: var(--_initial-display);
  }
  /* chromium */
  @scope {
    :scope:not(:has([slot='control'])) slot[name='control']::before {
      content: var(--_initial-display);
    }
  }

  :host(:is(:not([value]), [value=''])) slot[name='control']::before {
    color: var(--_placeholder-color);
  }

  ::slotted(:is(input, button)) {
    all: unset;
  }

  slot[name='control']::before,
  ::slotted(:is(input, button)) {
    grid-area: 1 / 1;
  }

  ::slotted(button) {
    cursor: pointer;
  }

  ::slotted(input) {
    cursor: text;
    min-width: 0;
    width: 100%;
  }

  ::slotted(input)::placeholder {
    color: var(--_placeholder-color);
  }

  :where(slot[name='indicator'] > *, ::slotted([slot='indicator'])) {
    all: unset;
    align-items: center;
    appearance: none;
    aspect-ratio: 1;
    color: ${Gt};
    display: inline-flex;
    grid-area: 1 / 2;
    justify-content: center;
    width: var(--_indicator-size);
  }

  :host([size='small']) :where(slot[name='indicator'] > *, ::slotted([slot='indicator'])) {
    --_indicator-size: 16px;
  }

  :host([size='large']) :where(slot[name='indicator'] > *, ::slotted([slot='indicator'])) {
    --_indicator-size: 24px;
  }

  .control::after,
  .control::before {
    content: '' / '';
    inset: auto 0 0;
    pointer-events: none;
    position: absolute;
  }

  .control::before {
    background-color: ${Kn};
    height: ${Ye};
  }

  .control::after {
    background-color: ${wn};
    height: ${no};
    scale: 0 1;
    transition: scale ${bd} ${md};
  }

  /**
  * focus-ring style uses lingering :focus-within selector due to platform limitations
  * TODO: Convert selector to \`:host(:has(:focus-visible)) .control\` when browser support increases
  * ISSUE: https://issues.chromium.org/issues/40062355
  */
  :host(:where(:focus-within)) .control {
    border-radius: ${it};
    box-shadow: inset 0 0 0 1px ${U0};
    outline: ${no} solid ${Xn};
  }

  :host(:where(${q5}, :focus-within)) .control::after {
    scale: 1 1;
    transition-duration: ${nl};
    transition-timing-function: ${vd};
  }

  :host([appearance='transparent']) .control {
    --control-border-color: ${Sa};
    background-color: ${oo};
    border-radius: ${tl};
  }

  .control:hover {
    --control-border-color: ${Br};
  }

  .control:hover::before {
    background-color: ${os};
  }

  .control:hover::after {
    background-color: ${ka};
  }

  .control:active {
    --control-border-color: ${wi};
  }

  .control:active::before {
    background-color: ${ns};
  }

  .control:active::after {
    background-color: ${wa};
  }

  :host([appearance='transparent']) .control:is(:hover, :active) {
    --control-border-color: ${Sa};
  }

  :host([appearance='transparent']) .control:hover::after {
    background-color: ${wn};
  }

  :host([appearance='filled-darker']) .control {
    background-color: ${ma};
  }

  :host(:where([appearance='filled-lighter'], [appearance='filled-darker'])) .control {
    --control-border-color: ${Kt};
  }

  :host(:where([appearance='filled-lighter'], [appearance='filled-darker'])) .control:is(:hover, :active) {
    --control-border-color: ${Kt};
  }

  :host(:where([appearance='filled-lighter'], [appearance='filled-darker'])) .control::before {
    background-color: initial;
  }

  :host(:where([appearance='filled-lighter'], [appearance='filled-darker'])) .control:is(:hover, :active)::after {
    background-color: ${wn};
  }

  :host(${ge}),
  :host(${ge}) ::slotted(:where(button, input)) {
    cursor: not-allowed;
  }

  :host(${ge}) .control::before,
  :host(${ge}) .control::after {
    content: none;
  }

  :host(${ge}) .control:is(*, :active, :hover),
  :host(${ge}) :where(slot[name='indicator'] > *, ::slotted([slot='indicator'])) {
    --control-border-color: ${yo};
    background-color: ${ki};
    color: ${ft};
  }

  ::slotted(:not([slot]):not([popover])),
  ::slotted([popover]:not(:popover-open)) {
    display: none;
  }

  @supports not (anchor-name: --anchor) {
    :host {
      --listbox-max-height: 50vh;
      --margin-offset: calc(${Yo} + (${ii} * 2) + ${Ye});
    }

    :host([size='small']) {
      --margin-offset: calc(${So} + (${rs} * 2) + ${Ye});
    }

    :host([size='large']) {
      --margin-offset: calc(${Yn} + (${Gr} * 2) + ${Ye});
    }
  }

  @media (forced-colors: active) {
    :host(${ge}) .control {
      border-color: GrayText;
    }
    :host(${ge}) :where(slot[name='indicator'] > *, ::slotted([slot='indicator'])) {
      color: GrayText;
    }
  }
`,dk=He`
  <svg class="chevron-down-20-regular" aria-hidden="true" slot="indicator" viewBox="0 0 20 20" ${St("indicator")}>
    <path
      d="M15.85 7.65a.5.5 0 0 1 0 .7l-5.46 5.49a.55.55 0 0 1-.78 0L4.15 8.35a.5.5 0 1 1 .7-.7L10 12.8l5.15-5.16a.5.5 0 0 1 .7 0"
      fill="currentColor"
    />
  </svg>
`,uk=He`
  <input
    @input="${(t,e)=>t.inputHandler(e.event)}"
    @change="${(t,e)=>t.changeHandler(e.event)}"
    aria-activedescendant="${t=>t.activeDescendant}"
    aria-controls="${t=>{var e;return((e=t.listbox)==null?void 0:e.id)??null}}"
    aria-labelledby="${t=>t.ariaLabelledBy}"
    aria-expanded="${t=>t.open}"
    aria-haspopup="listbox"
    size="1"
    placeholder="${t=>t.placeholder}"
    role="combobox"
    ?disabled="${t=>t.disabled}"
    value="${t=>t.initialValue}"
    slot="control"
    ${St("control")}
  />
`,hk=He`
  <button
    aria-activedescendant="${t=>t.activeDescendant}"
    aria-controls="${t=>{var e;return((e=t.listbox)==null?void 0:e.id)??null}}"
    aria-expanded="${t=>t.open}"
    aria-haspopup="listbox"
    role="combobox"
    ?disabled="${t=>t.disabled}"
    type="button"
    slot="control"
    ${St("control")}
  >
    ${t=>t.displayValue}
  </button>
`;function fk(t={}){return He`
    <template
      @click="${(e,o)=>e.clickHandler(o.event)}"
      @focusout="${(e,o)=>e.focusoutHandler(o.event)}"
      @keydown="${(e,o)=>e.keydownHandler(o.event)}"
      @mousedown="${(e,o)=>e.mousedownHandler(o.event)}"
    >
      <div class="control">
        <slot name="control" ${St("controlSlot")}></slot>
        <slot name="indicator" ${St("indicatorSlot")}>${Gn(t.indicator)}</slot>
      </div>
      <slot @slotchange="${(e,o)=>e.slotchangeHandler(o.event)}"></slot>
    </template>
  `}const pk=fk({indicator:dk}),gk={name:lk,registry:ke.registry,styles:ck,template:pk};function yh(t,e="-listbox"){return(t==null?void 0:t.nodeType)!==Node.ELEMENT_NODE?!1:t.tagName.toLowerCase().endsWith(e)}const bk=`${ke.prefix}-listbox`;function gr(t,e="-option"){return(t==null?void 0:t.nodeType)!==Node.ELEMENT_NODE?!1:t.tagName.toLowerCase().endsWith(e)}const vk=`${ke.prefix}-option`,kh={ltr:"ltr",rtl:"rtl"},mk=t=>{var e;return((e=t.closest("[dir]"))==null?void 0:e.dir)==="rtl"?kh.rtl:kh.ltr};function wh(t){var e;return((e=t.closest("[lang]"))==null?void 0:e.lang)??"en"}let yk=0;function $n(t="id-"){const e=`${t}${yk++}`;return document.getElementById(e)?$n(t):e}const ln=class ln extends Ct{get activeDescendant(){var e;if(this.open)return(e=this.enabledOptions[this.activeIndex])==null?void 0:e.id}activeIndexChanged(e,o){var n;if(typeof o=="number"){const r=this.matches(":has(:focus-visible)")?o:-1;this.enabledOptions.forEach((s,i)=>{s.toggleAttribute("active",i===r)}),this.open&&((n=this.enabledOptions[r])==null||n.scrollIntoView({block:"nearest"}))}}controlChanged(e,o){o&&(o.id=o.id||$n("input-"))}disabledChanged(e,o){this.listbox&&$t.enqueue(()=>{this.options.forEach(n=>{n.disabled=n.disabledAttribute||this.disabled})})}get displayValue(){if(!this.$fastController.isConnected||!this.control||this.isCombobox&&this.multiple)return tt(this.elementInternals,"placeholder-shown",!1),"";this.listFormatter=this.listFormatter??new Intl.ListFormat(wh(this),{type:"conjunction",style:"narrow"});const e=this.listFormatter.format(this.selectedOptions.map(o=>o.text));return tt(this.elementInternals,"placeholder-shown",!e),this.isCombobox?e:e||this.placeholder}listboxChanged(e,o){if(e&&ve.getNotifier(this).unsubscribe(e),o){o.dropdown=this,o.popover="manual",o.tabIndex=-1;const n=ve.getNotifier(this);if(n.subscribe(o),n.notify("multiple"),$t.enqueue(()=>{this.options.forEach(r=>{r.disabled=r.disabledAttribute||this.disabled,r.name=this.name}),this.enabledOptions.filter(r=>r.defaultSelected).forEach((r,s)=>{r.selected=this.multiple||s===0}),this.setValidity()}),_a){const r=this.style.getPropertyValue("anchor-name")||$n("--dropdown-anchor-");this.style.setProperty("anchor-name",r),this.listbox.style.setProperty("position-anchor",r)}}}multipleChanged(e,o){this.elementInternals.ariaMultiSelectable=o?"true":"false",tt(this.elementInternals,"multiple",o),this.value=null}nameChanged(e,o){this.listbox&&$t.enqueue(()=>{this.options.forEach(n=>{n.name=o})})}openChanged(e,o){tt(this.elementInternals,"open",o),this.elementInternals.ariaExpanded=o?"true":"false",this.activeIndex=this.selectedIndex??-1,_a||this.anchorPositionFallback(o)}typeChanged(e,o){this.$fastController.isConnected&&this.insertControl()}get enabledOptions(){var e;return((e=this.listbox)==null?void 0:e.enabledOptions)??Array.from(this.querySelectorAll("*")).filter(o=>gr(o)&&!o.disabled)}get freeformOption(){return this.enabledOptions.find(e=>e.freeform)}get isCombobox(){return this.type===jl.combobox}get labels(){return Object.freeze(Array.from(this.elementInternals.labels))}get options(){var e;return((e=this.listbox)==null?void 0:e.options)??Array.from(this.querySelectorAll("*")).filter(o=>gr(o))}get selectedIndex(){return this.enabledOptions.findIndex(e=>e.selected)??-1}get selectedOptions(){var e;return((e=this.listbox)==null?void 0:e.selectedOptions)??[]}get validationMessage(){if(this.elementInternals.validationMessage)return this.elementInternals.validationMessage;if(!this._validationFallbackMessage){const e=document.createElement("input");e.type="radio",e.name="validation-message-fallback",e.required=!0,e.checked=!1,this._validationFallbackMessage=e.validationMessage}return!this.disabled&&this.required&&this.listbox.selectedOptions.length===0?this._validationFallbackMessage:""}get validity(){return this.elementInternals.validity}get value(){var e;return ve.notify(this,"value"),((e=this.enabledOptions.find(o=>o.selected))==null?void 0:e.value)??null}set value(e){this.multiple||(this.selectOption(this.enabledOptions.findIndex(o=>o.value===e)),ve.track(this,"value"))}get willValidate(){return this.elementInternals.willValidate}changeHandler(e){if(this===e.target)return!0;const o=this.isCombobox?this.enabledOptions.findIndex(n=>n.text===this.control.value):this.enabledOptions.indexOf(e.target);return this.selectOption(o,!0),!0}checkValidity(){return this.elementInternals.checkValidity()}clickHandler(e){if(this.disabled)return;const o=e.target;if(this.focus(),(o===this.control||e.composedPath().includes(this.indicator))&&!this.isCombobox)return this.listbox.togglePopover(),!0;if(!this.open)return this.listbox.showPopover(),!0;if(gr(o)){if(o.disabled)return;this.selectOption(this.enabledOptions.indexOf(o),!0),this.multiple||(this.isCombobox&&(this.control.value=o.text,this.updateFreeformOption()),this.listbox.hidePopover())}return!0}constructor(){super(),this.activeIndex=0,this.id=$n("dropdown-"),this.required=!1,this.type=jl.dropdown,this.repositionListbox=()=>{this.frameId&&cancelAnimationFrame(this.frameId),this.frameId=requestAnimationFrame(()=>{const e=this.getBoundingClientRect(),o=window.innerWidth-e.right,n=e.left;this.listbox.style.minWidth=`${e.width}px`,this.listbox.style.top=`${e.top}px`,n+e.width>window.innerWidth||mk(this)==="rtl"&&o-e.width>0?(this.listbox.style.right=`${o}px`,this.listbox.style.left="unset"):(this.listbox.style.left=`${n}px`,this.listbox.style.right="unset")})},this.elementInternals=this.attachInternals(),this._insertingControl=!1,this.searchTimeoutMs=500,this.searchString="",this.elementInternals.role="presentation"}filterOptions(e,o=this.enabledOptions){return this.listCollator||(this.listCollator=new Intl.Collator(wh(this),{usage:"search",sensitivity:"base"})),o.filter(n=>this.listCollator.compare(n.text.substring(0,Math.min(n.text.length,e.length)),e)===0)}focus(e){this.disabled||this.control.focus(e)}focusoutHandler(e){const o=e.relatedTarget;return this.open&&!this.contains(o)&&this.listbox.togglePopover(),!0}formResetCallback(){this.enabledOptions.forEach((e,o)=>{if(this.multiple){e.selected=!!e.defaultSelected;return}if(!e.defaultSelected){e.selected=!1;return}this.selectOption(o)}),this.setValidity()}getEnabledIndexInBounds(e,o=this.enabledOptions.length||0){return o===0?-1:(e+o)%o}inputHandler(e){this.open||this.listbox.showPopover(),this.updateFreeformOption();const o=this.control.value,n=this.enabledOptions.indexOf(this.filterOptions(o)[0]??null);return this.activeIndex=n,!0}insertControl(){var e;if(!this._insertingControl){if(this._insertingControl=!0,(e=this.controlSlot)==null||e.assignedNodes().forEach(o=>this.removeChild(o)),this.type===jl.combobox){uk.render(this,this);return}hk.render(this,this),this._insertingControl=!1}}handleSearchCharacter(e){const o=this.searchString===e.repeat(this.searchString.length);this.searchString+=e;let n=this.searchString.length>1?this.filterOptions(this.searchString):[],r=!1;if(!n.length&&o&&(n=this.filterOptions(e),r=!0),n.length){const s=this.enabledOptions[this.activeIndex],i=n.indexOf(s),a=r?n[this.getEnabledIndexInBounds(i+1,n.length)]:i>=0?s:n[0];this.activeIndex=this.enabledOptions.indexOf(a)}clearTimeout(this.searchTimeout),this.searchTimeout=setTimeout(()=>{this.searchString="",this.searchTimeout=void 0},this.searchTimeoutMs)}keydownHandler(e){var s;let o=0;switch(e.key){case"ArrowUp":{e.preventDefault(),o=-1;break}case"ArrowDown":{e.preventDefault(),o=1;break}case" ":case"Enter":case"Tab":{if(e.key===" "){if(this.isCombobox)break;e.preventDefault()}if(this.open){if(this.selectOption(this.activeIndex,!0),this.multiple)break;return this.listbox.hidePopover(),e.key==="Tab"}this.listbox.showPopover();break}case"Escape":{this.activeIndex=this.multiple?0:this.selectedIndex,this.listbox.hidePopover();break}}if(!o)return!this.isCombobox&&e.key.length===1&&e.key!==" "&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&(this.open||this.listbox.showPopover(),this.handleSearchCharacter(e.key)),!0;if(!this.open){this.listbox.showPopover();return}let n=this.activeIndex;n+=o;let r=this.getEnabledIndexInBounds(n);return r===0&&((s=this.freeformOption)!=null&&s.hidden)&&(r=this.getEnabledIndexInBounds(n+o)),this.activeIndex=r,!0}mousedownHandler(e){if(!(this.disabled||e.target===this.control&&!this.isCombobox))return!gr(e.target)}reportValidity(){return this.elementInternals.reportValidity()}selectOption(e=this.selectedIndex,o=!1){this.listbox.selectOption(e),this.control&&(this.control.value=this.displayValue),this.setValidity(),this.updateFreeformOption(),o&&this.$emit("change")}setValidity(e,o,n){if(!this.elementInternals)return;if(this.disabled||!this.required){this.elementInternals.setValidity({});return}const r=this.required&&this.listbox.selectedOptions.length===0;this.elementInternals.setValidity({valueMissing:r,...e},o??this.validationMessage,n??this.control)}slotchangeHandler(e){const o=e.target;xa(this,()=>{const n=o.assignedElements().find(r=>yh(r));n&&(this.listbox=n)})}updateFreeformOption(e=this.control.value){if(this.freeformOption){if(e===""||this.filterOptions(e,this.enabledOptions.filter(o=>!o.freeform)).length){this.freeformOption.value="",this.freeformOption.selected=!1,this.freeformOption.hidden=!0;return}this.freeformOption.value=e,this.freeformOption.hidden=!1}}connectedCallback(){super.connectedCallback(),$t.enqueue(()=>{this.insertControl()}),ps(this)}disconnectedCallback(){var e,o;(e=ln.AnchorPositionFallbackObserver)==null||e.disconnect(),(o=this.debounceController)==null||o.abort(),this.searchTimeout&&(clearTimeout(this.searchTimeout),this.searchTimeout=void 0,this.searchString=""),super.disconnectedCallback()}anchorPositionFallback(e){var o;if(ln.AnchorPositionFallbackObserver||(ln.AnchorPositionFallbackObserver=new IntersectionObserver(n=>{n.forEach(({boundingClientRect:r,isIntersecting:s,target:i})=>{if(yh(i)){if(r.bottom>window.innerHeight){tt(i.elementInternals,"flip-block",!0);return}r.top<0&&tt(i.elementInternals,"flip-block",!1)}})},{threshold:1})),e){this.debounceController=new AbortController,ln.AnchorPositionFallbackObserver.observe(this.listbox),window.addEventListener("scroll",this.repositionListbox,{passive:!0,capture:!0,signal:this.debounceController.signal}),window.addEventListener("resize",this.repositionListbox,{passive:!0,signal:this.debounceController.signal}),this.repositionListbox();return}ln.AnchorPositionFallbackObserver.unobserve(this.listbox),(o=this.debounceController)==null||o.abort(),this.frameId&&(cancelAnimationFrame(this.frameId),this.frameId=void 0)}};ln.elementIdentity="dropdown",ln.formAssociated=!0;let at=ln;$([p0],at.prototype,"activeDescendant",null);$([Fe],at.prototype,"activeIndex",void 0);$([E({attribute:"aria-labelledby",mode:"fromView"})],at.prototype,"ariaLabelledBy",void 0);$([Fe],at.prototype,"control",void 0);$([E({mode:"boolean"})],at.prototype,"disabled",void 0);$([p0],at.prototype,"displayValue",null);$([E({attribute:"id"})],at.prototype,"id",void 0);$([Fe],at.prototype,"indicator",void 0);$([Fe],at.prototype,"indicatorSlot",void 0);$([E({attribute:"value",mode:"fromView"})],at.prototype,"initialValue",void 0);$([Fe],at.prototype,"listbox",void 0);$([E({mode:"boolean"})],at.prototype,"multiple",void 0);$([E],at.prototype,"name",void 0);$([Fe],at.prototype,"open",void 0);$([E],at.prototype,"placeholder",void 0);$([E({mode:"boolean"})],at.prototype,"required",void 0);$([E],at.prototype,"type",void 0);class kk extends at{}const wk=fe`
  ${vt("inline-flex")}

  :host {
    background-color: ${gt};
    border-radius: ${it};
    border: ${Ye} solid ${Kt};
    box-shadow: ${J0};
    box-sizing: border-box;
    flex-direction: column;
    margin: 0;
    min-inline-size: 160px;
    padding: ${Bn};
    row-gap: ${Ft};
    width: auto;
  }

  :host([popover]) {
    inset: unset;
    overflow: auto;
  }

  @supports (anchor-name: --anchor) {
    :host([popover]) {
      position: fixed;
      max-block-size: var(--listbox-max-height, calc(50vh - anchor-size(self-block)));
      min-inline-size: anchor-size(inline);
      inset-block-start: anchor(outside);
      inset-inline-start: anchor(inside);
      position-try-fallbacks: flip-block, flip-inline, flip-inline flip-block;
    }
  }

  @supports not (anchor-name: --anchor) {
    :host([popover]) {
      margin-block-start: var(--margin-offset, 0);
      max-block-size: var(--listbox-max-height, 50vh);
      position: absolute;
    }

    :host([popover]${W5}) {
      margin-block-start: revert;
      translate: 0 -100%;
    }
  }
`;function $k(){return He`
    <template
      @beforetoggle="${(t,e)=>t.beforetoggleHandler(e.event)}"
      @click="${(t,e)=>t.clickHandler(e.event)}"
    >
      <slot ${St("defaultSlot")} @slotchange="${(t,e)=>t.slotchangeHandler(e.event)}"></slot>
    </template>
  `}const Sk=$k(),xk={name:bk,registry:ke.registry,styles:wk,template:Sk};class gs extends Ct{defaultSlotChanged(){this.slotchangeHandler()}multipleChanged(e,o){this.elementInternals.ariaMultiSelectable=o?"true":"false",tt(this.elementInternals,"multiple",o),$t.enqueue(()=>{this.options.forEach(n=>{n.multiple=!!o})})}optionsChanged(e,o){o==null||o.forEach((n,r)=>{n.elementInternals.ariaPosInSet=`${r+1}`,n.elementInternals.ariaSetSize=`${o.length}`})}beforetoggleHandler(e){if(!this.dropdown)return!0;if(this.dropdown.disabled){this.dropdown.open=!1;return}return this.dropdown.open=e.newState==="open",!0}get enabledOptions(){var e;return((e=this.options)==null?void 0:e.filter(o=>!o.disabled))??Array.from(this.querySelectorAll("*")).filter(o=>gr(o)&&!o.disabled)??[]}get selectedOptions(){var e;return((e=this.options)==null?void 0:e.filter(o=>o.selected))??[]}clickHandler(e){if(this.dropdown)return!0;const o=e.target;return gr(o)&&this.selectOption(this.enabledOptions.indexOf(o)),!0}constructor(){super(),this.elementInternals=this.attachInternals(),this.elementInternals.role="listbox"}connectedCallback(){super.connectedCallback(),xa(this,()=>{this.id=this.id||$n("listbox-")},{shallow:!0})}handleChange(e,o){if(o==="multiple"){this.multiple=e.multiple;return}}selectOption(e=this.selectedIndex){let o=this.selectedIndex;if(!this.multiple)this.enabledOptions.forEach((n,r)=>{const s=r===e;n.selected=s,s&&(o=r)});else{const n=this.enabledOptions[e];n&&(n.selected=!n.selected),o=e}this.selectedIndex=o}slotchangeHandler(e){xa(this,()=>{if(this.defaultSlot){const o=this.defaultSlot.assignedElements().filter(n=>gr(n));this.options=o}})}}$([Fe],gs.prototype,"defaultSlot",void 0);$([Fe],gs.prototype,"multiple",void 0);$([Fe],gs.prototype,"options",void 0);$([Fe],gs.prototype,"selectedIndex",void 0);$([Fe],gs.prototype,"dropdown",void 0);var xs={AUTHOR_TABINDEX:"data-fg-ati"},_k={NONE:"none"};function Wl(t,e){return t.contains(e)}function Ck(){var t,e;return"focusgroup"in(((t=globalThis==null?void 0:globalThis.HTMLElement)==null?void 0:t.prototype)??{})||"focusGroup"in(((e=globalThis==null?void 0:globalThis.HTMLElement)==null?void 0:e.prototype)??{})}function Bk(t,e,o){const n="forward",r="backward",s="block",i="inline";if(Ak(t.composedPath()[0]))return t.key==="Tab"?t.shiftKey?r:n:null;if(t.shiftKey||t.ctrlKey||t.metaKey)return null;const{writingMode:a,direction:l}=window.getComputedStyle(e),d=!a.startsWith("horizontal-"),c=l==="rtl",p=d?s:i,v=d?i:s,w=d?a.endsWith("-rl")!==c:c,A=d&&c,N={ArrowUp:{axis:v,dir:A?n:r},ArrowDown:{axis:v,dir:A?r:n},ArrowLeft:{axis:p,dir:w?n:r},ArrowRight:{axis:p,dir:w?r:n},Home:{dir:"start"},End:{dir:"end"}}[t.key];return!N||o&&N.axis&&N.axis!==o?null:N.dir}function Ak(t){return(t==null?void 0:t.nodeType)===Node.ELEMENT_NODE&&(["INPUT","TEXTAREA","SELECT"].includes(t.nodeName)&&!["checkbox","radio"].includes(t.getAttribute("type"))||t.isContentEditable||["AUDIO","VIDEO"].includes(t.nodeName)&&t.hasAttribute("controls")||["IFRAME","OBJECT"].includes(t.nodeName))}globalThis.__FOCUSGROUP_POLYFILL__??(globalThis.__FOCUSGROUP_POLYFILL__={o:new Set,b:!1});var Pk=globalThis.__FOCUSGROUP_POLYFILL__,Ik=Pk.o;function ql(){for(const t of Ik)t.takeRecords()}var st,Ee,dn,fi,Xr,br,Qt,mt,un,vr,pi,Jr,Yr,Te,mc,yc,kc,lp,cp,dp,wc,lr,$c,Th,Tk=(Th=class{constructor(t,e,o={}){Bt(this,Te);Bt(this,st);Bt(this,Ee);Bt(this,dn,null);Bt(this,fi);Bt(this,Xr,!1);Bt(this,br,!0);Bt(this,Qt);Bt(this,mt,null);Bt(this,un,!1);Bt(this,vr,null);Bt(this,pi,new AbortController);Bt(this,Jr);Bt(this,Yr);var r;if(Ck()||!t)return;Ze(this,st,t),Ze(this,Ee,e),Ze(this,Jr,o.decorateOwner),Ze(this,Yr,o.decorateItem),rt(this,Te,mc).call(this,o.definition),(r=q(this,Jr))==null||r.call(this,q(this,st),q(this,dn)),rt(this,Te,yc).call(this);const n={signal:q(this,pi).signal};q(this,st).addEventListener("keydown",rt(this,Te,lp).bind(this),n),q(this,st).addEventListener("focusin",rt(this,Te,cp).bind(this),n),q(this,st).addEventListener("focusout",rt(this,Te,dp).bind(this),n)}disconnect(){var t,e;rt(this,Te,lr).call(this),q(this,pi).abort(),(e=(t=q(this,Ee))==null?void 0:t.disconnect)==null||e.call(t),Ze(this,st,null)}update(t={}){var e;if(q(this,st)){if(t.definition!==void 0&&(rt(this,Te,mc).call(this,t.definition),(e=q(this,Jr))==null||e.call(this,q(this,st),q(this,dn))),t.authorTabindexChanges)for(const o of t.authorTabindexChanges)o.setAttribute(xs.AUTHOR_TABINDEX,o.getAttribute("tabindex")??"none");rt(this,Te,kc).call(this),rt(this,Te,yc).call(this)}}},st=new WeakMap,Ee=new WeakMap,dn=new WeakMap,fi=new WeakMap,Xr=new WeakMap,br=new WeakMap,Qt=new WeakMap,mt=new WeakMap,un=new WeakMap,vr=new WeakMap,pi=new WeakMap,Jr=new WeakMap,Yr=new WeakMap,Te=new WeakSet,mc=function(t){Ze(this,dn,(t==null?void 0:t.behavior)??null),Ze(this,Xr,(t==null?void 0:t.wrap)??!1),Ze(this,fi,t==null?void 0:t.axis),Ze(this,br,(t==null?void 0:t.memory)??!0),q(this,br)||Ze(this,mt,null)},yc=function(){var e,o,n,r,s,i,a,l,d,c;if(!q(this,dn)||q(this,dn)===_k.NONE){rt(this,Te,kc).call(this);return}(o=(e=q(this,Ee)).decorate)==null||o.call(e);for(const{element:p,segmentBoundary:v}of q(this,Ee).items())(n=q(this,Yr))==null||n.call(this,p,q(this,dn)),p.setAttribute(xs.AUTHOR_TABINDEX,p.getAttribute("tabindex")??"none"),p.tabIndex=v?0:-1;(!((r=q(this,mt))!=null&&r.isConnected)||!(((i=(s=q(this,Ee)).isItem)==null?void 0:i.call(s,q(this,mt)))??q(this,Ee).contains(q(this,mt))))&&Ze(this,mt,null);const t=q(this,mt)??q(this,Ee).start??((l=(a=q(this,Ee)).first)==null?void 0:l.call(a))??null;t&&(t.tabIndex=0,Ze(this,Qt,t),rt(this,Te,lr).call(this),rt(this,Te,wc).call(this,t)),(c=(d=q(this,Ee)).flush)==null||c.call(d)},kc=function(){var e,o,n,r,s;rt(this,Te,lr).call(this);let t=!1;for(const{element:i}of q(this,Ee).items()){t=!0,(e=q(this,Yr))==null||e.call(this,i,null);const a=i.getAttribute(xs.AUTHOR_TABINDEX);a&&(a==="none"?i.removeAttribute("tabindex"):i.setAttribute("tabindex",a),i.removeAttribute(xs.AUTHOR_TABINDEX))}(n=(o=q(this,Ee)).undecorate)==null||n.call(o),t&&((s=(r=q(this,Ee)).flush)==null||s.call(r))},lp=function(t){const e=t.composedPath()[0];if(t.defaultPrevented||e===q(this,st)||!q(this,Ee).contains(e))return;let o;switch(Bk(t,e,q(this,fi))){case"start":o=q(this,Ee).first();break;case"end":o=q(this,Ee).last();break;case"forward":o=q(this,Ee).next(e),!o&&q(this,Xr)&&(o=q(this,Ee).first());break;case"backward":o=q(this,Ee).previous(e),!o&&q(this,Xr)&&(o=q(this,Ee).last());break}o&&o!==e&&(rt(this,Te,$c).call(this,e,o,!0),Ze(this,mt,o),t.preventDefault())},cp=function(t){const e=t.composedPath()[0];if(e===q(this,st)&&q(this,un)&&(!t.relatedTarget||!Wl(q(this,st),t.relatedTarget))){const n=q(this,mt)||q(this,Qt);rt(this,Te,lr).call(this),n&&n.focus(),t.stopPropagation();return}if(!q(this,Ee).contains(e))return;q(this,un)&&rt(this,Te,lr).call(this);const o=q(this,mt);if(Ze(this,mt,e),o!==e&&e.tabIndex<0){const n=o??q(this,Qt);n&&rt(this,Te,$c).call(this,n,e)}},dp=function(t){var n,r,s,i;if(!t.relatedTarget||!Wl(q(this,st),t.relatedTarget)){const a=q(this,br)?q(this,mt)||q(this,Qt):q(this,Qt);a&&rt(this,Te,wc).call(this,a)}if(t.relatedTarget&&Wl(q(this,st),t.relatedTarget)||q(this,br)||!q(this,Qt))return;const e=q(this,mt);Ze(this,mt,null);const o=q(this,Ee).start??((r=(n=q(this,Ee)).first)==null?void 0:r.call(n))??null;if(e!==q(this,Qt)||o!==q(this,Qt)){for(const{element:a,segmentBoundary:l}of q(this,Ee).items())a.tabIndex=l?0:-1;o&&(o.tabIndex=0,Ze(this,Qt,o)),(i=(s=q(this,Ee)).flush)==null||i.call(s)}},wc=function(t){const e=(t.assignedSlot??t).getRootNode(),o=e instanceof ShadowRoot&&e.host.hasAttribute(xs.AUTHOR_TABINDEX);q(this,un)||!o||(Ze(this,vr,q(this,st).getAttribute("tabindex")),q(this,st).tabIndex=0,Ze(this,un,!0),ql())},lr=function(){var t,e;q(this,un)&&(q(this,vr)!==null?q(this,st).setAttribute("tabindex",q(this,vr)):q(this,st).removeAttribute("tabindex"),Ze(this,un,!1),Ze(this,vr,null),(e=(t=q(this,Ee)).flush)==null||e.call(t),ql())},$c=function(t,e,o=!1){var n,r;e.tabIndex=0,o&&e.focus(),t.tabIndex=((r=(n=q(this,Ee)).sameSegment)==null?void 0:r.call(n,t,e))??!0?-1:0,rt(this,Te,lr).call(this),ql()},Th);class Nk{constructor(e,o){this.getItems=e,this.getStart=o}get start(){var e;return((e=this.getStart)==null?void 0:e.call(this))??null}first(){return this.getItems()[0]??null}last(){const e=this.getItems();return e[e.length-1]??null}next(e){const o=this.getItems(),n=o.indexOf(e);return n===-1?null:o[n+1]??null}previous(e){const o=this.getItems(),n=o.indexOf(e);return n<=0?null:o[n-1]??null}*items(){for(const e of this.getItems())yield{element:e}}contains(e){return this.getItems().includes(e)}}const Fk=fe`
  ${vt("inline-grid")}

  :host {
    -webkit-tap-highlight-color: transparent;
    ${ip}
    align-items: center;
    background-color: ${gt};
    border-radius: ${it};
    box-sizing: border-box;
    color: ${ts};
    column-gap: ${Bn};
    cursor: pointer;
    grid-template-areas: 'indicator start content';
    grid-template-columns: auto auto 1fr;
    min-height: 32px;
    padding: ${Uo};
    text-align: start;
  }

  .content {
    grid-area: content;
    line-height: 1;
  }

  ::slotted([slot='start']) {
    grid-area: start;
  }

  :host(:hover) {
    background-color: ${sd};
    color: ${td};
  }

  :host(:active) {
    background-color: ${id};
    color: ${od};
  }

  :host(${ge}) {
    background-color: ${gt};
    color: ${ft};
    cursor: default;
  }

  .checkmark-16-filled {
    fill: currentColor;
    width: 16px;
  }

  slot[name='checked-indicator'] > *,
  ::slotted([slot='checked-indicator']) {
    aspect-ratio: 1;
    flex: 0 0 auto;
    grid-area: indicator;
    visibility: hidden;
  }

  :host(${Ul}) :is(slot[name='checked-indicator'] > *, ::slotted([slot='checked-indicator'])) {
    visibility: visible;
  }

  :host(${Lr}) .checkmark-16-filled,
  :host(:not(${Lr})) .checkmark-12-regular {
    display: none;
  }

  :host(${Lr}) .checkmark-12-regular {
    background-color: ${gt};
    border-radius: ${Ar};
    border: ${Ye} solid ${Kn};
    box-sizing: border-box;
    cursor: pointer;
    fill: transparent;
    position: relative;
    visibility: visible;
    width: 16px;
  }

  :host(${Lr}${Ul}) .checkmark-12-regular {
    background-color: ${si};
    border-color: ${wn};
    fill: ${us};
  }

  :host(${ge}${Lr}) .checkmark-12-regular {
    border-color: ${yo};
  }

  :host(${ge}${Lr}${Ul}) .checkmark-12-regular {
    background-color: ${ki};
  }

  :host([active]) {
    border: ${no} solid ${Xn};
  }

  @supports (selector(:host(:has(*)))) {
    :host(:has([slot='start']:not([size='16']))) {
      column-gap: ${Uo};
    }
  }

  :host(${j5}) {
    column-gap: ${Uo};
    grid-template-areas:
      'indicator start content'
      'indicator start description';
  }

  ::slotted([slot='description']) {
    color: ${Gt};
    grid-area: description;
    ${ap}
  }

  @media (forced-colors: active) {
    :host(${ge}) {
      color: GrayText;
    }
  }
`,Ek=He.partial(`
  <svg aria-hidden="true" class="checkmark-16-filled" viewBox="0 0 16 16">
    <path
      d="M14.046 3.486a.75.75 0 0 1-.032 1.06l-7.93 7.474a.85.85 0 0 1-1.188-.022l-2.68-2.72a.75.75 0 1 1 1.068-1.053l2.234 2.267l7.468-7.038a.75.75 0 0 1 1.06.032"
    />
  </svg>
  <svg aria-hidden="true" class="checkmark-12-regular" viewBox="0 0 12 12">
    <path
      d="M9.854 3.146a.5.5 0 0 1 0 .708l-4.5 4.5a.5.5 0 0 1-.708 0l-2-2a.5.5 0 1 1 .708-.708L5 7.293l4.146-4.147a.5.5 0 0 1 .708 0"
    />
  </svg>
`);function Ok(t={}){return He`
    <slot name="checked-indicator">${Gn(t.checkedIndicator)}</slot>
    ${yi(t)}
    <div class="content" part="content">
      <slot ${qn({property:"freeformOutputs",filter:r1("output")})}></slot>
    </div>
    <div class="description" part="description">
      <slot name="description" ${qn("descriptionSlot")}></slot>
    </div>
  `}const zk=Ok({checkedIndicator:Ek}),Mk={name:vk,registry:ke.registry,styles:Fk,template:zk},Rd=class Rd extends Ct{currentSelectedChanged(e,o){this.selected=!!o}defaultSelectedChanged(e,o){this.selected=!!o}descriptionSlotChanged(e,o){tt(this.elementInternals,"description",!!(o!=null&&o.length))}disabledChanged(e,o){this.elementInternals.ariaDisabled=this.disabled?"true":"false",tt(this.elementInternals,"disabled",this.disabled),this.setFormValue(!this.disabled&&this.selected?this.value:null)}disabledAttributeChanged(e,o){this.disabled=!!o}initialValueChanged(e,o){this._value=o}multipleChanged(e,o){tt(this.elementInternals,"multiple",o),this.selected=!1}get form(){return this.elementInternals.form}get labels(){return Object.freeze(Array.from(this.elementInternals.labels))}get selected(){return ve.track(this,"selected"),!!this.currentSelected}set selected(e){this.currentSelected=e,$t.enqueue(()=>{this.elementInternals&&(this.setFormValue(e?this.value:null),this.elementInternals.ariaSelected=e?"true":"false",tt(this.elementInternals,"selected",e))}),ve.notify(this,"selected")}get text(){var e;return this.freeform?this.value.replace(/\s+/g," ").trim():((e=this.textAttribute??this.textContent)==null?void 0:e.replace(/\s+/g," ").trim())??""}get value(){return ve.track(this,"value"),this._value??this.text}set value(e){var o;this._value=e,this.$fastController.isConnected&&(this.setFormValue(this.selected?e:null),(o=this.freeformOutputs)==null||o.forEach(n=>{n.value=e}),ve.notify(this,"value"))}connectedCallback(){super.connectedCallback(),this.freeform&&(this.value="",this.hidden=!0,this.selected=!1)}constructor(){super(),this.id=$n("option-"),this.initialValue="",this.multiple=!1,this.elementInternals=this.attachInternals(),this._value=this.initialValue,this.elementInternals.role="option"}setFormValue(e,o){if(this.disabled){this.elementInternals.setFormValue(null);return}this.elementInternals.setFormValue(e,e??o)}toggleSelected(e=!this.selected){this.selected=e}};Rd.formAssociated=!0;let _t=Rd;$([E({attribute:"current-selected",mode:"boolean"})],_t.prototype,"currentSelected",void 0);$([E({attribute:"selected",mode:"boolean"})],_t.prototype,"defaultSelected",void 0);$([Fe],_t.prototype,"descriptionSlot",void 0);$([Fe],_t.prototype,"disabled",void 0);$([E({attribute:"disabled",mode:"boolean"})],_t.prototype,"disabledAttribute",void 0);$([E({attribute:"form"})],_t.prototype,"formAttribute",void 0);$([E({mode:"boolean"})],_t.prototype,"freeform",void 0);$([E({attribute:"id"})],_t.prototype,"id",void 0);$([E({attribute:"value",mode:"fromView"})],_t.prototype,"initialValue",void 0);$([Fe],_t.prototype,"multiple",void 0);$([E],_t.prototype,"name",void 0);$([Fe],_t.prototype,"start",void 0);$([E({attribute:"text",mode:"fromView"})],_t.prototype,"textAttribute",void 0);const Lk=`${ke.prefix}-progress-bar`,Hk=fe`
  ${vt("block")}

  :host {
    width: 100%;
    height: 2px;
    overflow-x: hidden;
    background-color: ${Ji};
    border-radius: ${it};
    contain: content;

    @supports (width: attr(value type(<number>))) {
      --max: attr(max type(<number>), 100);
      --min: attr(min type(<number>), 0);
      --value: attr(value type(<number>), 0);
      --indicator-width: clamp(0%, calc((var(--value) - var(--min)) / (var(--max) - var(--min)) * 100%), 100%);
    }
  }

  :host([thickness='large']) {
    height: 4px;
  }

  :host([shape='square']) {
    border-radius: ${tl};
  }

  .indicator {
    background-color: ${si};
    border-radius: inherit;
    height: 100%;
  }

  :host([value]) .indicator {
    transition: all 0.2s ease-in-out;

    @supports (width: attr(value type(<number>))) {
      width: var(--indicator-width);
    }
  }

  :host(:not([value])) .indicator {
    position: relative;
    width: 33%;
    background-image: linear-gradient(
      to right,
      ${Ji} 0%,
      ${oo} 50%,
      ${Ji} 100%
    );
    animation-name: indeterminate;
    animation-duration: 3s;
    animation-timing-function: linear;
    animation-iteration-count: infinite;
  }

  :host([validation-state='error']) .indicator {
    background-color: ${j0};
  }

  :host([validation-state='warning']) .indicator {
    background-color: ${G0};
  }

  :host([validation-state='success']) .indicator {
    background-color: ${q0};
  }

  @layer animations {
    /* Disable animations for reduced motion */
    @media (prefers-reduced-motion: no-preference) {
      :host([value]) {
        transition: none;
      }
      :host(:not([value])) .indicator {
        animation-duration: 0.01ms;
        animation-iteration-count: 1;
      }
    }
  }

  @keyframes indeterminate {
    0% {
      inset-inline-start: -33%;
    }
    100% {
      inset-inline-start: 100%;
    }
  }

  @media (forced-colors: active) {
    :host {
      background-color: CanvasText;
    }
    .indicator,
    :host(:is([validation-state='success'], [validation-state='warning'], [validation-state='error'])) .indicator {
      background-color: Highlight;
    }
  }
`;function Dk(){return He` <div class="indicator" part="indicator" ${St("indicator")}></div> `}const Rk=Dk(),Vk={name:Lk,registry:ke.registry,styles:Hk,template:Rk};class $i extends Ct{indicatorChanged(){this.setIndicatorWidth()}valueChanged(e,o){this.elementInternals&&(this.elementInternals.ariaValueNow=typeof o=="number"?`${o}`:null),this.setIndicatorWidth()}minChanged(e,o){this.elementInternals&&(this.elementInternals.ariaValueMin=typeof o=="number"?`${o}`:null),this.setIndicatorWidth()}maxChanged(e,o){this.elementInternals&&(this.elementInternals.ariaValueMax=typeof o=="number"?`${o}`:null),this.setIndicatorWidth()}constructor(){super(),this.elementInternals=this.attachInternals(),this.elementInternals.role="progressbar"}setIndicatorWidth(){CSS.supports("width: attr(value type(<number>))")||$t.enqueue(()=>{var i,a;if(typeof this.value!="number"){(i=this.indicator)==null||i.style.removeProperty("width");return}const e=this.min??0,o=this.max??100,n=this.value??0,r=o-e,s=r===0?0:Math.fround((n-e)/r*100);(a=this.indicator)==null||a.style.setProperty("width",`${s}%`)})}}$([Fe],$i.prototype,"indicator",void 0);$([E({converter:Zo})],$i.prototype,"value",void 0);$([E({converter:Zo})],$i.prototype,"min",void 0);$([E({converter:Zo})],$i.prototype,"max",void 0);class Uk extends $i{}class jk extends Ct{constructor(){super(),this.elementInternals=this.attachInternals(),this.elementInternals.role="progressbar"}}class Wk extends jk{}const qk=`${ke.prefix}-spinner`,Gk=He`
  <slot name="indicator">
    <div class="background"></div>
    <div class="progress">
      <div class="spinner">
        <div class="start">
          <div class="indicator"></div>
        </div>
        <div class="end">
          <div class="indicator"></div>
        </div>
      </div>
    </div>
  </slot>
`,Kk=fe`
  ${vt("inline-flex")}

  :host {
    --duration: 1.5s;
    --indicatorSize: ${eo};
    --size: 32px;
    height: var(--size);
    width: var(--size);
    contain: strict;
    content-visibility: auto;
  }

  :host([size='tiny']) {
    --indicatorSize: ${no};
    --size: 20px;
  }
  :host([size='extra-small']) {
    --indicatorSize: ${no};
    --size: 24px;
  }
  :host([size='small']) {
    --indicatorSize: ${no};
    --size: 28px;
  }
  :host([size='large']) {
    --indicatorSize: ${eo};
    --size: 36px;
  }
  :host([size='extra-large']) {
    --indicatorSize: ${eo};
    --size: 40px;
  }
  :host([size='huge']) {
    --indicatorSize: ${bc};
    --size: 44px;
  }

  .progress,
  .background,
  .spinner,
  .start,
  .end,
  .indicator {
    position: absolute;
    inset: 0;
  }

  .progress,
  .spinner,
  .indicator {
    animation: none var(--duration) infinite ${yd};
  }

  .progress {
    animation-timing-function: linear;
    animation-name: spin-linear;
  }

  .background {
    border: var(--indicatorSize) solid ${R0};
    border-radius: 50%;
  }

  :host([appearance='inverted']) .background {
    border-color: rgba(255, 255, 255, 0.2);
  }

  .spinner {
    animation-name: spin-swing;
  }

  .start {
    overflow: hidden;
    right: 50%;
  }

  .end {
    overflow: hidden;
    left: 50%;
  }

  .indicator {
    color: ${D0};
    box-sizing: border-box;
    border-radius: 50%;
    border: var(--indicatorSize) solid transparent;
    border-block-start-color: currentcolor;
    border-right-color: currentcolor;
  }

  :host([appearance='inverted']) .indicator {
    color: ${f2};
  }

  .start .indicator {
    rotate: 135deg; /* Starts 9 o'clock */
    inset: 0 -100% 0 0;
    animation-name: spin-start;
  }

  .end .indicator {
    rotate: 135deg; /* Ends at 3 o'clock */
    inset: 0 0 0 -100%;
    animation-name: spin-end;
  }

  @keyframes spin-linear {
    100% {
      transform: rotate(360deg);
    }
  }

  @keyframes spin-swing {
    0% {
      transform: rotate(-135deg);
    }
    50% {
      transform: rotate(0deg);
    }
    100% {
      transform: rotate(225deg);
    }
  }

  @keyframes spin-start {
    0%,
    100% {
      transform: rotate(0deg);
    }
    50% {
      transform: rotate(-80deg);
    }
  }

  @keyframes spin-end {
    0%,
    100% {
      transform: rotate(0deg);
    }
    50% {
      transform: rotate(70deg);
    }
  }

  @media (forced-colors: active) {
    .background {
      display: none;
    }
    .indicator {
      border-color: Canvas;
      border-block-start-color: Highlight;
      border-right-color: Highlight;
    }
  }
`,Xk={name:qk,registry:ke.registry,styles:Kk,template:Gk},Jk=`${ke.prefix}-switch`,Yk=fe`
  ${vt("inline-flex")}

  :host {
    box-sizing: border-box;
    align-items: center;
    flex-direction: row;
    outline: none;
    user-select: none;
    contain: content;
    padding: 0 ${Ft};
    width: 40px;
    height: 20px;
    background-color: ${oo};
    border: 1px solid ${Kn};
    border-radius: ${Jo};
  }

  :host(:enabled) {
    cursor: pointer;
  }

  :host(:hover) {
    background: none;
    border-color: ${os};
  }
  :host(:active) {
    border-color: ${ns};
  }
  :host(${ge}),
  :host([readonly]) {
    border: 1px solid ${yo};
    background-color: none;
    pointer: default;
  }
  :host(${Re}) {
    background: ${si};
    border-color: ${si};
  }
  :host(${Re}:hover) {
    background: ${ka};
    border-color: ${ka};
  }
  :host(${Re}:active) {
    background: ${wa};
    border-color: ${wa};
  }
  :host(${Re}${ge}) {
    background: ${ki};
    border-color: ${yo};
  }
  .checked-indicator {
    height: 14px;
    width: 14px;
    border-radius: 50%;
    margin-inline-start: 0;
    background-color: ${Gt};
    transition-duration: ${nl};
    transition-timing-function: ${yd};
    transition-property: margin-inline-start;
  }
  :host(${Re}) .checked-indicator {
    background-color: ${us};
    margin-inline-start: calc(100% - 14px);
  }
  :host(${Re}:hover) .checked-indicator {
    background: ${e2};
  }
  :host(${Re}:active) .checked-indicator {
    background: ${t2};
  }
  :host(:hover) .checked-indicator {
    background-color: ${W1};
  }
  :host(:active) .checked-indicator {
    background-color: ${q1};
  }
  :host(${ge}) .checked-indicator,
  :host([readonly]) .checked-indicator {
    background: ${ft};
  }
  :host(${Re}${ge}) .checked-indicator {
    background: ${ft};
  }

  :host(:focus-visible) {
    outline: none;
  }

  :host(:not([slot='input']):focus-visible) {
    border-color: ${Kt};
    outline: ${no} solid ${Kt};
    outline-offset: 1px;
    box-shadow: ${pd}, 0 0 0 2px ${Xn};
  }

  @media (forced-colors: active) {
    :host {
      border-color: InactiveBorder;
    }
    :host(${Re}),
    :host(${Re}:active),
    :host(${Re}:hover) {
      background: Highlight;
      border-color: Highlight;
    }
    .checked-indicator,
    :host(:hover) .checked-indicator,
    :host(:active) .checked-indicator {
      background-color: CanvasText;
    }
    :host(${Re}) .checked-indicator,
    :host(${Re}:hover) .checked-indicator,
    :host(${Re}:active) .checked-indicator {
      background-color: HighlightText;
    }
    :host(${ge}) .checked-indicator,
    :host(${Re}${ge}) .checked-indicator {
      background-color: GrayText;
    }
  }
`;function Qk(t={}){return He`
    <template
      @click="${(e,o)=>e.clickHandler(o.event)}"
      @input="${(e,o)=>e.inputHandler(o.event)}"
      @keydown="${(e,o)=>e.keydownHandler(o.event)}"
      @keyup="${(e,o)=>e.keyupHandler(o.event)}"
    >
      <slot name="switch">${Gn(t.switch)}</slot>
    </template>
  `}const Zk=Qk({switch:'<span class="checked-indicator" part="checked-indicator"></span>'}),ew={name:Jk,registry:ke.registry,styles:Yk,template:Zk};class tw extends xo{constructor(){super(),this.elementInternals.role="switch"}}function _s(t,e="-tab"){return(t==null?void 0:t.nodeType)!==Node.ELEMENT_NODE?!1:t.tagName.toLowerCase().endsWith(e)}const ow=`${ke.prefix}-tab`,nw=fe`
  ${vt("inline-flex")}

  :host {
    position: relative;
    flex-direction: row;
    align-items: center;
    cursor: pointer;
    box-sizing: border-box;
    justify-content: center;
    line-height: ${Yo};
    font-family: ${Le};
    font-size: ${$o};
    color: ${ts};
    fill: currentcolor;
    grid-row: 1;
    padding: ${hs} ${gn};
    border-radius: ${it};
    gap: 4px;
  }

  :host .tab-content {
    display: inline-flex;
    flex-direction: column;
    padding: 0 2px;
    grid-column: 3;
  }

  :host([aria-selected='true']) {
    color: ${Lt};
    font-weight: ${Et};
  }

  /* adds hidden textContent to prevent shifting ui on bold / unbolding of text */
  :host .tab-content::after {
    content: var(--textContent);
    visibility: hidden;
    height: 0;
    line-height: ${Yo};
    font-weight: ${Et};
  }

  :host([aria-selected='true'])::after {
    background-color: ${wn};
    border-radius: ${Jo};
    content: '';
    inset: 0;
    position: absolute;
    z-index: 2;
  }

  :host([aria-selected='false']:hover)::after {
    background-color: ${Br};
    border-radius: ${Jo};
    content: '';
    inset: 0;
    position: absolute;
    z-index: 1;
  }

  /*
   * TODO: Remove '(text-size-adjust: auto)' after this bug is fixed:
   * https://bugs.webkit.org/show_bug.cgi?id=298646
   * Also remove the same trick from tablist.styles.ts.
   * Using '@supports (text-size-adjust: auto)' here to exclude Safari 26 from
   * using CSS Anchor Positioning here because it crashes.
   */
  @supports (anchor-name: --a) and (text-size-adjust: auto) {
    :host([aria-selected='true'])::after {
      background-color: transparent;
    }

    :host([aria-selected='true']:hover)::after {
      background-color: ${Br};
    }
  }

  :host([aria-selected='true'][disabled])::after {
    background-color: ${ft};
  }

  ::slotted([slot='start']) {
    grid-column: 2;
  }

  ::slotted([slot='end']) {
    grid-column: -1;
  }

  ::slotted([slot='start']),
  ::slotted([slot='end']) {
    display: flex;
  }
  :host([disabled]) {
    cursor: not-allowed;
    fill: ${ft};
    color: ${ft};
    pointer-events: none;
  }

  :host([disabled]:hover)::after {
    background-color: unset;
  }

  :host(:focus) {
    outline: none;
  }

  :host(:focus-visible) {
    border-radius: ${Ar};
    box-shadow: 0 0 0 3px ${Xn};
    outline: 1px solid ${U0};
  }

  @media (forced-colors: active) {
    :host([aria-selected='true'])::after {
      background-color: Highlight;
    }
  }
`;function rw(t={}){return He`
    <template>
      ${yi(t)}
      <span class="tab-content"><slot></slot></span>
      ${Za(t)}
    </template>
  `}const sw=rw({}),iw={name:ow,registry:ke.registry,styles:nw,template:sw};class $d extends Ct{disabledChanged(e,o){this.setDisabledSideEffect(o)}constructor(){super(),this.elementInternals=this.attachInternals(),this.elementInternals.role="tab"}connectedCallback(){super.connectedCallback(),this.slot||(this.slot="tab"),this.role??(this.role="tab"),this.setDisabledSideEffect(this.disabled),this.styles&&this.$fastController.removeStyles(this.styles),this.styles=fe`
      :host {
        --textContent: '${this.textContent}';
      }
    `,this.$fastController.addStyles(this.styles),ps(this)}setDisabledSideEffect(e){e?this.setAttribute("aria-disabled","true"):this.removeAttribute("aria-disabled"),this.tabIndex=e&&this.getAttribute("aria-selected")!=="true"?-1:0}}$([E({mode:"boolean"})],$d.prototype,"disabled",void 0);el($d,Qa);const Di=sp,aw=`${ke.prefix}-tablist`,lw=fe`
  ${vt("flex")}

  :host {
    --tabPaddingInline: ${gn};
    --tabPaddingBlock: ${hs};
    --tabIndicatorInsetInline: var(--tabPaddingInline);
    --tabIndicatorInsetBlock: 0;
    box-sizing: border-box;
    color: ${ts};
    flex-direction: row;
    position: relative;
  }

  :host([size='small']) {
    --tabPaddingBlock: ${ii};
    --tabPaddingInline: ${Uo};
  }

  :host([size='large']) {
    --tabPaddingBlock: ${Zy};
    --tabPaddingInline: ${gn};
  }

  :host([orientation='vertical']) {
    --tabPaddingBlock: ${Gr};
    --tabIndicatorInsetBlock: ${Gr};
    --_col-start-width: 0px;
    display: grid;
    grid-template-columns: ${gn} var(--_col-start-width) 1fr auto ${gn};
  }

  :host(:has([slot='start'])) {
    --_col-start-width: 24px;
  }

  @scope {
    :scope:has([slot='start']) {
      --_col-start-width: 24px;
    }
  }

  :host([orientation='vertical'][size='small']) {
    --tabPaddingBlock: ${Yy};
    --tabIndicatorInsetBlock: ${ii};
  }

  :host([orientation='vertical'][size='large']) {
    --tabPaddingBlock: ${Gr};
    --tabIndicatorInsetBlock: ${Qy};
  }

  ::slotted([slot='tab']) {
    padding-inline: var(--tabPaddingInline);
    padding-block: var(--tabPaddingBlock);
  }

  :host([orientation='vertical']) ::slotted([role='tab']) {
    justify-content: flex-start;
    display: grid;
    gap: 0;
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
    grid-row: unset;
    padding-inline: 0;
  }

  :host ::slotted([slot='tab'])::after {
    height: ${eo};
    margin-block-start: auto;
  }

  :host([orientation='vertical']) ::slotted([slot='tab'])::after {
    width: ${eo};
    height: unset;
    margin-block-start: unset;
  }

  /* ::before adds a secondary indicator placeholder that appears right after click on the active tab */
  :host ::slotted([slot='tab'])::before {
    height: ${eo};
    border-radius: ${Jo};
    content: '';
    inset-inline: var(--tabIndicatorInsetInline);
    inset-block: var(--tabIndicatorInsetBlock);
    position: absolute;
    margin-top: auto;
  }

  :host ::slotted([slot='tab'])::before {
    inset-inline: var(--tabIndicatorInsetInline);
    inset-block: var(--tabIndicatorInsetBlock);
  }

  :host ::slotted([slot='tab'][aria-selected='true'])::before {
    background-color: ${ft};
  }

  :host ::slotted([slot='tab'][aria-selected='false']:hover)::after {
    height: ${eo};
    margin-block-start: auto;
    transform-origin: left;
  }

  :host([orientation='vertical']) ::slotted([slot='tab'])::before,
  :host([orientation='vertical']) ::slotted([slot='tab'][aria-selected='false']:hover)::after {
    height: unset;
    width: ${eo};
    margin-inline-end: auto;
    transform-origin: top;
  }

  :host([size='small']) ::slotted([slot='tab']) {
    font-size: ${$o};
    line-height: ${Yo};
  }

  :host([size='large']) ::slotted([slot='tab']) {
    font-size: ${Cn};
    line-height: ${Yn};
  }

  /* horizontal spacing for indicator */
  :host ::slotted([slot='tab'])::after,
  :host ::slotted([slot='tab'])::before,
  :host ::slotted([slot='tab']:hover)::after {
    inset-inline: var(--tabIndicatorInsetInline);
  }

  :host([orientation='vertical']) ::slotted([slot='tab'])::after,
  :host([orientation='vertical']) ::slotted([slot='tab'])::before,
  :host([orientation='vertical']) ::slotted([slot='tab']:hover)::after {
    inset-inline: 0;
    inset-block: var(--tabIndicatorInsetBlock);
  }

  /* disabled styles */
  :host([disabled]) {
    cursor: not-allowed;
    color: ${ft};
  }

  :host([disabled]) ::slotted([slot='tab']) {
    pointer-events: none;
    cursor: not-allowed;
    color: ${ft};
  }

  :host([disabled]) ::slotted([slot='tab']:after) {
    background-color: ${ft};
  }

  :host([disabled]) ::slotted([slot='tab'][aria-selected='true'])::after {
    background-color: ${ft};
  }

  :host([disabled]) ::slotted([slot='tab']:hover):before {
    content: unset;
  }

  :host([appearance='subtle']) ::slotted([slot='tab']:hover) {
    background-color: ${ad};
    color: ${E0};
    fill: ${Z1};
  }

  :host([appearance='subtle']) ::slotted([slot='tab']:active) {
    background-color: ${ya};
    fill: ${ya};
    color: ${Lt};
  }

  /*
   * TODO: Remove '(text-size-adjust: auto)' after this bug is fixed:
   * https://bugs.webkit.org/show_bug.cgi?id=298646
   * Also remove the same trick from tab.styles.ts.
   * Using '@supports (text-size-adjust: auto)' here to exclude Safari 26.0 from
   * using CSS Anchor Positioning here because it crashes.
   */
  @supports (anchor-name: --a) and (text-size-adjust: auto) {
    ::slotted([slot='tab'][aria-selected='true']) {
      anchor-name: --tab;
    }

    :host::after {
      background-color: ${wn};
      content: '';
      inline-size: 100%;
      inset-block: auto anchor(end);
      inset-inline: anchor(center) auto;
      position: fixed;
      position-anchor: --tab;
      transform: translateX(-50%);
      transition-property: inset-inline, width;
      transition-duration: ${e5};
      transition-timing-function: ${t5};
      z-index: 3;

      /* These styles should be in sync with tab.styles.ts’s :host::after */
      border-radius: ${Jo};
      width: calc(anchor-size() - var(--tabIndicatorInsetInline) * 2);
      height: ${eo};
    }

    :host(:dir(rtl))::after {
      transform: translateX(50%);
    }

    :host([orientation='vertical'])::after {
      inset-block: anchor(center) auto;
      inset-inline: anchor(start) auto;
      transform: translateY(-50%);
      transition-property: inset-block, height;

      /* These styles should be in sync with #vertical-tab-highlight above */
      width: ${eo};
      height: calc(anchor-size() - var(--tabIndicatorInsetBlock) * 2);
    }

    :host([disabled])::after {
      background-color: ${ft};
    }
  }
`,cw=He`
  <template
    @click="${(t,e)=>t.handleClick(e.event)}"
    @focusin="${(t,e)=>t.handleFocusIn(e.event)}"
  >
    <slot name="tab" ${qn("slottedTabs")}></slot>
  </template>
`,dw={name:aw,registry:ke.registry,styles:lw,template:cw};class bs extends Ct{disabledChanged(e,o){this.elementInternals&&tt(this.elementInternals,"disabled",o),this.setTabs({forceDisabled:!0})}orientationChanged(e,o){this.elementInternals&&(this.elementInternals.ariaOrientation=o??Di.horizontal,np(this.elementInternals,e,o,Di)),this.setTabs()}activeidChanged(e,o){var n;((n=this.tabs)==null?void 0:n.length)>0&&this.changeTab(e,o)}slottedTabsChanged(e,o){this.tabs=(o==null?void 0:o.filter(n=>_s(n)))??[]}tabsChanged(e,o){var n;((n=this.tabs)==null?void 0:n.length)>0&&this.setTabs({connectToPanel:!0})}setTabs({connectToPanel:e=!1,forceDisabled:o=!1}={}){if(!this.tabs)return;const n=this.getRootNode();let r="";for(const s of this.tabs){if(s.slot!=="tab")continue;s.id||(s.id=$n("tab-")),o?s.disabled=this.disabled:s.disabled=s.disabled||this.disabled,!r&&!s.disabled&&(r=s.id);const i=this.activeid===s.id;if(s.toggleAttribute("focusgroupstart",i),s.setAttribute("aria-selected",i.toString()),e){const a=s.getAttribute("aria-controls")??"",l=n.getElementById(a);a&&l&&(l.role??(l.role="tabpanel"),l.hidden=this.activeid!==s.id,this.tabPanelMap.set(s,l))}}this.disabled||(this.activeid?this.changeTab(void 0,this.activeid):r&&(this.activeid=r))}handleFocusIn(e){const o=e.target;!_s(o)||o.disabled||(this.activeid=o.id)}handleClick(e){if(e.isTrusted)return;const o=e.target;!_s(o)||o.disabled||(this.activeid=o.id)}changeTab(e,o){const n=this.getRootNode(),r=e?n.getElementById(e):null,s=n.getElementById(o);if(!_s(s)||s.disabled||!this.contains(s))return;if(r){r.setAttribute("aria-selected","false"),_s(r)&&r.disabled&&(r.tabIndex=-1);const a=this.tabPanelMap.get(r);a&&(a.hidden=!0)}s.setAttribute("aria-selected","true");const i=this.tabPanelMap.get(s);i&&(i.hidden=!1),this.activetab=s,this.change()}constructor(){super(),this.elementInternals=this.attachInternals(),this.disabled=!1,this.orientation=Di.horizontal,this.tabs=[],this.tabPanelMap=new WeakMap,this.change=()=>{this.$emit("change",this.activetab)},this.elementInternals.role="tablist",this.elementInternals.ariaOrientation=this.orientation??Di.horizontal}connectedCallback(){super.connectedCallback(),this.role??(this.role="tablist"),this.hasAttribute("focusgroup")||this.setAttribute("focusgroup","tablist inline block"),xa(this,()=>{this.setTabs()},{shallow:!0})}}$([E({mode:"boolean"})],bs.prototype,"disabled",void 0);$([E],bs.prototype,"orientation",void 0);$([E],bs.prototype,"activeid",void 0);$([Fe],bs.prototype,"slottedTabs",void 0);$([Fe],bs.prototype,"tabs",void 0);class uw extends bs{disconnectedCallback(){var e;(e=this.fg)==null||e.disconnect(),super.disconnectedCallback()}tabsChanged(e,o){super.tabsChanged(e,o),this.fgItems??(this.fgItems=new Nk(()=>{var n;return((n=this.tabs)==null?void 0:n.filter(r=>(r.getAttribute("aria-selected")==="true"||!r.disabled)&&!r.hidden))??[]},()=>this.activetab??null)),this.fg?this.fg.update():this.fg=new Tk(this,this.fgItems,{definition:{behavior:"tablist",axis:void 0,memory:!1,wrap:!0}})}}const hw=`${ke.prefix}-textarea`,fw=fe`
  ${vt("inline-block")}

  :host {
    /* typography */
    --font-size: ${$o};
    --line-height: ${Yo};

    /* layout */
    --padding-inline: ${gn};
    --padding-block: ${ii};
    --min-block-size: 52px;
    --block-size: var(--min-block-size);
    --inline-size: 18rem;
    --border-width: ${Ye};
    --control-padding-inline: ${Ft};

    /* colors */
    --color: ${Lt};
    --background-color: ${gt};
    --border-color: ${Cr};
    --border-block-end-color: ${Kn};
    --placeholder-color: ${nd};
    --focus-indicator-color: ${wn};

    /* elevations */
    --box-shadow: none;

    /* others */
    --contain-size: size;
    --resize: none;

    color: var(--color);
    font-family: ${Le};
    font-size: var(--font-size);
    font-weight: ${qt};
    line-height: var(--line-height);
    position: relative;
  }

  :host(:hover) {
    --border-color: ${Br};
    --border-block-end-color: ${os};
  }

  :host(:active) {
    --border-color: ${wi};
    --border-block-end-color: ${ns};
  }

  :host(:focus-within) {
    outline: none;
  }

  :host([block]:not([hidden])) {
    display: block;
  }

  :host([size='small']) {
    --font-size: ${ao};
    --line-height: ${So};
    --min-block-size: 40px;
    --padding-block: ${rs};
    --padding-inline: ${Uo};
    --control-padding-inline: ${Ft};
  }

  :host([size='large']) {
    --font-size: ${Cn};
    --line-height: ${Yn};
    --min-block-size: 64px;
    --padding-block: ${Gr};
    --padding-inline: ${hs};
    --control-padding-inline: ${Uo};
  }

  :host([resize='both']:not(${ge})) {
    --resize: both;
  }

  :host([resize='horizontal']:not(${ge})) {
    --resize: horizontal;
  }

  :host([resize='vertical']:not(${ge})) {
    --resize: vertical;
  }

  :host([auto-resize]) {
    --block-size: auto;
    --contain-size: inline-size;
  }

  :host([appearance='filled-darker']) {
    --background-color: ${ma};
    --border-color: var(--background-color);
    --border-block-end-color: var(--border-color);
  }

  :host([appearance='filled-lighter']) {
    --border-color: var(--background-color);
    --border-block-end-color: var(--border-color);
  }

  :host([appearance='filled-darker'][display-shadow]),
  :host([appearance='filled-lighter'][display-shadow]) {
    --box-shadow: ${fd};
  }

  :host(${K5}) {
    --border-color: ${gc};
    --border-block-end-color: ${gc};
  }

  :host(${ge}) {
    --color: ${ft};
    --background-color: ${oo};
    --border-color: ${yo};
    --border-block-end-color: var(--border-color);
    --box-shadow: none;
    --placeholder-color: ${ft};

    cursor: no-drop;
    user-select: none;
  }

  .root {
    background-color: var(--background-color);
    border: var(--border-width) solid var(--border-color);
    border-block-end-color: var(--border-block-end-color);
    border-radius: ${it};
    box-sizing: border-box;
    box-shadow: var(--box-shadow);
    contain: paint layout style var(--contain-size);
    display: grid;
    grid-template: 1fr / 1fr;
    inline-size: var(--inline-size);
    min-block-size: var(--min-block-size);
    block-size: var(--block-size);
    overflow: hidden;
    padding: var(--padding-block) var(--padding-inline);
    position: relative;
    resize: var(--resize);
  }

  :host([block]) .root {
    inline-size: auto;
  }

  .root::after {
    border-bottom: 2px solid var(--focus-indicator-color);
    border-radius: 0 0 ${it} ${it};
    box-sizing: border-box;
    clip-path: inset(calc(100% - 2px) 1px 0px);
    content: '';
    height: max(2px, ${it});
    inset: auto -1px 0;
    position: absolute;
    transform: scaleX(0);
    transition-delay: ${vd};
    transition-duration: ${bd};
    transition-property: transform;
  }

  :host(:focus-within) .root::after {
    transform: scaleX(1);
    transition-property: transform;
    transition-duration: ${nl};
    transition-delay: ${md};
  }

  :host([readonly]) .root::after,
  :host(${ge}) .root::after {
    content: none;
  }

  label {
    color: var(--color);
    display: flex;
    inline-size: fit-content;
    padding-block-end: ${rs};
    padding-inline-end: ${Bn};
  }

  :host(:empty) label,
  label[hidden] {
    display: none;
  }

  .auto-sizer,
  .control {
    box-sizing: border-box;
    font: inherit;
    grid-column: 1 / -1;
    grid-row: 1 / -1;
    letter-space: inherit;
    padding: 0 var(--control-padding-inline);
  }

  .auto-sizer {
    display: none;
    padding-block-end: 2px; /* avoid scroll bar in Firefox */
    pointer-events: none;
    visibility: hidden;
    white-space: pre-wrap;
  }

  :host([auto-resize]) .auto-sizer {
    display: block;
  }

  .control {
    appearance: none;
    background-color: transparent;
    border: 0;
    color: inherit;
    field-sizing: content;
    max-block-size: 100%;
    outline: 0;
    overflow: auto;
    resize: none;
    text-align: inherit;
  }

  .control:disabled {
    cursor: inherit;
  }

  .control::placeholder {
    color: var(--placeholder-color);
  }

  ::selection {
    color: ${us};
    background-color: ${z0};
  }

  @media (forced-colors: active) {
    :host {
      --border-color: FieldText;
      --border-block-end-color: FieldText;
      --focus-indicator-color: Highlight;
      --placeholder-color: FieldText;
    }

    :host(:hover),
    :host(:active),
    :host(:focus-within) {
      --border-color: Highlight;
      --border-block-end-color: Highlight;
    }

    :host(${ge}) {
      --color: GrayText;
      --border-color: GrayText;
      --border-block-end-color: GrayText;
      --placeholder-color: GrayText;
    }
  }
`;function pw(){return He`
    <template>
      <label ${St("labelEl")} for="control" part="label">
        <slot name="label" ${qn("labelSlottedNodes")}></slot>
      </label>
      <div class="root" part="root" ${St("rootEl")}>
        <textarea
          ${St("controlEl")}
          id="control"
          class="control"
          part="control"
          ?required="${t=>t.required}"
          ?disabled="${t=>t.disabled}"
          ?readonly="${t=>t.readOnly}"
          spellcheck="${t=>t.spellcheck}"
          autocomplete="${t=>t.autocomplete}"
          maxlength="${t=>t.maxLength}"
          minlength="${t=>t.minLength}"
          placeholder="${t=>t.placeholder}"
          @change="${t=>t.handleControlChange()}"
          @select="${t=>t.handleControlSelect()}"
          @input="${t=>t.handleControlInput()}"
        ></textarea>
      </div>
      <div hidden>
        <slot ${qn("defaultSlottedNodes")}></slot>
      </div>
    </template>
  `}const gw=pw(),bw={name:hw,registry:ke.registry,shadowOptions:{delegatesFocus:!0},styles:fw,template:gw},vw=t=>{var e;return t.nodeType!==Node.TEXT_NODE||!!((e=t.nodeValue)!=null&&e.trim().length)},Vd=class Vd extends Ct{controlElChanged(){this.controlEl.spellcheck=this.spellcheck,this.controlElAttrObserver=new MutationObserver(()=>{this.setValidity()}),this.controlElAttrObserver.observe(this.controlEl,{attributes:!0,attributeFilter:["disabled","required","readonly","maxlength","minlength"]}),this.controlEl.addEventListener("input",()=>this.userInteracted=!0,{once:!0})}defaultSlottedNodesChanged(){$t.enqueue(()=>{const e=this.getContent();this.defaultValue=e,this.value=e})}labelSlottedNodesChanged(){this.filteredLabelSlottedNodes=this.labelSlottedNodes.filter(vw),this.labelEl&&(this.labelEl.hidden=!this.filteredLabelSlottedNodes.length),this.filteredLabelSlottedNodes.forEach(e=>{e.toggleAttribute("disabled",this.disabled),e.required=this.required})}autoResizeChanged(){this.maybeCreateAutoSizerEl(),tt(this.elementInternals,"auto-resize",this.autoResize)}disabledChanged(){this.setDisabledSideEffect(this.disabled)}get form(){return this.elementInternals.form}get labels(){return this.elementInternals.labels}readOnlyChanged(){this.elementInternals&&(this.elementInternals.ariaReadOnly=`${!!this.readOnly}`,this.setValidity())}requiredChanged(){var e;this.elementInternals.ariaRequired=`${!!this.required}`,(e=this.filteredLabelSlottedNodes)!=null&&e.length&&this.filteredLabelSlottedNodes.forEach(o=>o.required=this.required)}get textLength(){return this.controlEl.textLength}get type(){return"textarea"}get validity(){return this.elementInternals.validity}get validationMessage(){return this.elementInternals.validationMessage||this.controlEl.validationMessage}get willValidate(){return this.elementInternals.willValidate}get defaultValue(){var e;return((e=this.controlEl)==null?void 0:e.defaultValue)??this.preConnectControlEl.defaultValue}set defaultValue(e){const o=this.controlEl??this.preConnectControlEl;o.defaultValue=e,this.controlEl&&!this.userInteracted&&(this.controlEl.value=e)}get value(){var e;return((e=this.controlEl)==null?void 0:e.value)??this.preConnectControlEl.value}set value(e){const o=this.controlEl??this.preConnectControlEl;o.value=e,this.setFormValue(e),this.setValidity()}constructor(){super(),this.elementInternals=this.attachInternals(),this.filteredLabelSlottedNodes=[],this.labelSlottedNodes=[],this.userInteracted=!1,this.preConnectControlEl=document.createElement("textarea"),this.autoResize=!1,this.disabled=!1,this.readOnly=!1,this.required=!1,this.spellcheck=!1}connectedCallback(){super.connectedCallback(),requestAnimationFrame(()=>{if(!this.$fastController.isConnected)return;const e=this.preConnectControlEl,o=this.getContent();this.defaultValue=o||(e==null?void 0:e.defaultValue)||"",this.value=(e==null?void 0:e.value)||this.defaultValue,this.setFormValue(this.value),this.setValidity(),this.preConnectControlEl=null,this.maybeCreateAutoSizerEl(),ps(this)})}disconnectedCallback(){var e,o;super.disconnectedCallback(),(e=this.autoSizerObserver)==null||e.disconnect(),(o=this.controlElAttrObserver)==null||o.disconnect()}formResetCallback(){this.value=this.defaultValue}formDisabledCallback(e){this.setDisabledSideEffect(e),this.setValidity()}setFormValue(e,o){this.elementInternals.setFormValue(e,e??o)}checkValidity(){return this.elementInternals.checkValidity()}reportValidity(){return this.elementInternals.reportValidity()}setCustomValidity(e){var o;(o=this.elementInternals)==null||o.setValidity({customError:!!e},e?e.toString():void 0),this.reportValidity()}setValidity(e,o,n){var r,s;this.elementInternals&&(this.disabled||this.readOnly?this.elementInternals.setValidity({}):this.elementInternals.setValidity(e??((r=this.controlEl)==null?void 0:r.validity),o??((s=this.controlEl)==null?void 0:s.validationMessage),n??this.controlEl),this.userInteracted&&this.toggleUserValidityState())}select(){this.controlEl.select()}getContent(){var e;return((e=this.defaultSlottedNodes)==null?void 0:e.map(o=>{switch(o.nodeType){case Node.ELEMENT_NODE:return o.outerHTML;case Node.TEXT_NODE:return o.textContent.trim();default:return""}}).join(""))||""}setDisabledSideEffect(e){var o;this.elementInternals.ariaDisabled=`${e}`,this.controlEl&&(this.controlEl.disabled=e),(o=this.filteredLabelSlottedNodes)!=null&&o.length&&this.filteredLabelSlottedNodes.forEach(n=>n.toggleAttribute("disabled",this.disabled))}toggleUserValidityState(){tt(this.elementInternals,"user-invalid",!this.validity.valid),tt(this.elementInternals,"user-valid",this.validity.valid)}maybeCreateAutoSizerEl(){var e,o,n;if(!CSS.supports("field-sizing: content")){if(!this.autoResize){(e=this.autoSizerEl)==null||e.remove(),(o=this.autoSizerObserver)==null||o.disconnect();return}this.autoSizerEl||(this.autoSizerEl=document.createElement("div"),this.autoSizerEl.classList.add("auto-sizer"),this.autoSizerEl.ariaHidden="true"),(n=this.rootEl)==null||n.prepend(this.autoSizerEl),this.autoSizerObserver||(this.autoSizerObserver=new ResizeObserver((r,s)=>{var a;const i=window.getComputedStyle(this).writingMode.startsWith("horizontal")?"height":"width";this.style.getPropertyValue(i)!==""&&((a=this.autoSizerEl)==null||a.remove(),s.disconnect())})),this.autoSizerObserver.observe(this)}}handleControlInput(){this.autoResize&&this.autoSizerEl&&(this.autoSizerEl.textContent=this.value+" "),this.setFormValue(this.value),this.setValidity()}handleControlChange(){this.toggleUserValidityState(),this.$emit("change")}handleControlSelect(){this.$emit("select")}};Vd.formAssociated=!0;let ct=Vd;$([Fe],ct.prototype,"controlEl",void 0);$([Fe],ct.prototype,"defaultSlottedNodes",void 0);$([Fe],ct.prototype,"labelSlottedNodes",void 0);$([E],ct.prototype,"autocomplete",void 0);$([E({attribute:"auto-resize",mode:"boolean"})],ct.prototype,"autoResize",void 0);$([E({attribute:"dirname"})],ct.prototype,"dirName",void 0);$([E({mode:"boolean"})],ct.prototype,"disabled",void 0);$([E({attribute:"form"})],ct.prototype,"initialForm",void 0);$([E({attribute:"maxlength",converter:Zo})],ct.prototype,"maxLength",void 0);$([E({attribute:"minlength",converter:Zo})],ct.prototype,"minLength",void 0);$([E],ct.prototype,"name",void 0);$([E],ct.prototype,"placeholder",void 0);$([E({attribute:"readonly",mode:"boolean"})],ct.prototype,"readOnly",void 0);$([E({mode:"boolean"})],ct.prototype,"required",void 0);$([E({converter:{fromView:t=>typeof t=="string"?["true",""].includes(t.trim().toLowerCase()):t,toView:t=>t==null?null:t.toString()}})],ct.prototype,"spellcheck",void 0);class up extends ct{labelSlottedNodesChanged(){super.labelSlottedNodesChanged(),this.labelSlottedNodes.forEach(e=>{this.size?e.setAttribute("size",this.size):e.removeAttribute("size")})}handleChange(e,o){switch(o){case"size":this.labelSlottedNodes.forEach(n=>{this.size?n.setAttribute("size",this.size):n.removeAttribute("size")});break}}connectedCallback(){super.connectedCallback(),ve.getNotifier(this).subscribe(this,"size")}disconnectedCallback(){super.disconnectedCallback(),ve.getNotifier(this).unsubscribe(this,"size")}}$([E],up.prototype,"size",void 0);const mw={text:"text"},yw=["date","datetime-local","email","month","number","password","search","tel","text","time","url","week"],kw=`${ke.prefix}-text-input`,ww=fe`
  ${vt("block")}

  :host {
    font-family: ${Le};
    font-size: ${$o};
    font-weight: ${qt};
    line-height: ${Yo};
    max-width: 400px;
  }
  .label {
    display: flex;
    color: ${Lt};
    padding-bottom: ${rs};
    flex-shrink: 0;
    padding-inline-end: ${Bn};
  }

  .label[hidden],
  :host(:empty) .label {
    display: none;
  }

  .root {
    align-items: center;
    background-color: ${gt};
    border: ${Ye} solid ${Cr};
    border-bottom-color: ${Kn};
    border-radius: ${it};
    box-sizing: border-box;
    height: 32px;
    display: inline-flex;
    flex-direction: row;
    gap: ${Ft};
    padding: 0 ${gn};
    position: relative;
    width: 100%;
  }

  :has(.control:user-invalid) {
    border-color: ${gc};
  }

  .root::after {
    box-sizing: border-box;
    content: '';
    position: absolute;
    left: -1px;
    bottom: 0px;
    right: -1px;
    height: max(2px, ${it});
    border-radius: 0 0 ${it} ${it};
    border-bottom: 2px solid ${wn};
    clip-path: inset(calc(100% - 2px) 1px 0px);
    transform: scaleX(0);
    transition-property: transform;
    transition-duration: ${bd};
    transition-delay: ${vd};
  }
  .control {
    width: 100%;
    height: 100%;
    box-sizing: border-box;
    color: ${Lt};
    border-radius: ${it};
    background: ${oo};
    font-family: ${Le};
    font-weight: ${qt};
    font-size: ${$o};
    border: none;
    vertical-align: center;
  }
  .control:focus-visible {
    outline: 0;
    border: 0;
  }
  .control::placeholder {
    color: ${nd};
  }
  :host ::slotted([slot='start']),
  :host ::slotted([slot='end']) {
    display: flex;
    align-items: center;
    justify-content: center;
    color: ${Gt};
    font-size: ${cd};
  }
  :host ::slotted([slot='start']) {
    padding-right: ${Ft};
  }
  :host ::slotted([slot='end']) {
    padding-left: ${Ft};
    gap: ${Bn};
  }
  :host(:hover) .root {
    border-color: ${Br};
    border-bottom-color: ${os};
  }
  :host(:active) .root {
    border-color: ${wi};
  }
  :host(:focus-within) .root {
    outline: transparent solid 2px;
    border-bottom: 0;
  }
  :host(:focus-within) .root::after {
    transform: scaleX(1);
    transition-property: transform;
    transition-duration: ${nl};
    transition-delay: ${md};
  }
  :host(:focus-within:active) .root:after {
    border-bottom-color: ${V0};
  }
  :host([appearance='outline']:focus-within) .root {
    border: ${Ye} solid ${Cr};
  }
  :host(:focus-within) .control {
    color: ${Lt};
  }
  :host(${ge}) .root {
    background: ${oo};
    border: ${Ye} solid ${yo};
  }
  :host(${ge}) .control::placeholder,
  :host(${ge}) ::slotted([slot='start']),
  :host(${ge}) ::slotted([slot='end']) {
    color: ${ft};
  }
  ::selection {
    color: ${us};
    background-color: ${z0};
  }
  :host([control-size='small']) .control {
    font-size: ${ao};
    font-weight: ${qt};
    line-height: ${So};
  }
  :host([control-size='small']) .root {
    height: 24px;
    gap: ${Ft};
    padding: 0 ${Uo};
  }
  :host([control-size='small']) ::slotted([slot='start']),
  :host([control-size='small']) ::slotted([slot='end']) {
    font-size: ${Cn};
  }
  :host([control-size='large']) .control {
    font-size: ${Cn};
    font-weight: ${qt};
    line-height: ${Yn};
  }
  :host([control-size='large']) .root {
    height: 40px;
    gap: ${gd};
    padding: 0 ${hs};
  }
  :host([control-size='large']) ::slotted([slot='start']),
  :host([control-size='large']) ::slotted([slot='end']) {
    font-size: ${dd};
  }
  :host([appearance='underline']) .root {
    background: ${oo};
    border: 0;
    border-radius: 0;
    border-bottom: ${Ye} solid ${Kn};
  }
  :host([appearance='underline']:hover) .root {
    border-bottom-color: ${os};
  }
  :host([appearance='underline']:active) .root {
    border-bottom-color: ${ns};
  }
  :host([appearance='underline']:focus-within) .root {
    border: 0;
    border-bottom-color: ${ns};
  }
  :host([appearance='underline']${ge}) .root {
    border-bottom-color: ${yo};
  }
  :host([appearance='filled-lighter']) .root,
  :host([appearance='filled-darker']) .root {
    border: ${Ye} solid ${Kt};
    box-shadow: ${fd};
  }
  :host([appearance='filled-lighter']) .root {
    background: ${gt};
  }
  :host([appearance='filled-darker']) .root {
    background: ${ma};
  }
  :host([appearance='filled-lighter']:hover) .root,
  :host([appearance='filled-darker']:hover) .root {
    border-color: ${Sa};
  }
  :host([appearance='filled-lighter']:active) .root,
  :host([appearance='filled-darker']:active) .root {
    border-color: ${Sa};
    background: ${ma};
  }
`;function $w(t={}){return He`
    <template @keydown="${(e,o)=>e.keydownHandler(o.event)}">
      <label part="label" for="control" class="label" ${St("controlLabel")}>
        <slot ${qn("defaultSlottedNodes")}></slot>
      </label>
      <div class="root" part="root">
        ${yi(t)}
        <input
          class="control"
          part="control"
          id="control"
          @change="${(e,o)=>e.changeHandler(o.event)}"
          @input="${(e,o)=>e.inputHandler(o.event)}"
          autocomplete="${e=>e.autocomplete}"
          ?disabled="${e=>e.disabled}"
          list="${e=>e.list}"
          maxlength="${e=>e.maxlength}"
          minlength="${e=>e.minlength}"
          ?multiple="${e=>e.multiple}"
          name="${e=>e.name}"
          pattern="${e=>e.pattern}"
          placeholder="${e=>e.placeholder}"
          ?readonly="${e=>e.readOnly}"
          ?required="${e=>e.required}"
          size="${e=>e.size}"
          spellcheck="${e=>e.spellcheck}"
          type="${e=>e.type}"
          value="${e=>e.value}"
          ${St("control")}
        />
        ${Za(t)}
      </div>
    </template>
  `}const Sw=$w(),xw={name:kw,registry:ke.registry,shadowOptions:{delegatesFocus:!0},styles:ww,template:Sw},Ud=class Ud extends Ct{constructor(){super(...arguments),this.type=mw.text,this.dirtyValue=!1,this.committedValue="",this.isUserInput=!1,this.elementInternals=this.attachInternals()}currentValueChanged(e,o){this.value=o}defaultSlottedNodesChanged(e,o){$t.enqueue(()=>{this.controlLabel&&(this.controlLabel.hidden=!(o!=null&&o.some(n=>{var r;return n.nodeType===Node.ELEMENT_NODE||n.nodeType===Node.TEXT_NODE&&!!((r=n.textContent)!=null&&r.trim())})))})}initialValueChanged(){this.dirtyValue||(this.value=this.initialValue)}readOnlyChanged(){this.$fastController.isConnected&&(this.elementInternals.ariaReadOnly=`${!!this.readOnly}`)}requiredChanged(e,o){this.$fastController.isConnected&&(this.elementInternals.ariaRequired=`${!!o}`)}controlChanged(e,o){$t.enqueue(()=>{this.$fastController.isConnected&&this.setValidity()})}get validity(){return this.elementInternals.validity}get validationMessage(){return this.elementInternals.validationMessage||this.control.validationMessage}get value(){return ve.track(this,"value"),this.currentValue}set value(e){this.currentValue=e,this.isUserInput||(this.committedValue=e??""),this.elementInternals&&this.control&&(this.control.value=e??"",this.setFormValue(e),this.setValidity(),ve.notify(this,"value"))}get willValidate(){return this.elementInternals.willValidate}get form(){return this.elementInternals.form}changeHandler(e){return this.control.value!==this.committedValue&&this.emitChange(e),!0}emitChange(e){this.committedValue=this.control.value,this.setValidity(),this.$emit("change",e,{bubbles:!0,composed:!0})}checkValidity(){return this.elementInternals.checkValidity()}clickHandler(e){var o;return e.target===this&&((o=this.control)==null||o.click()),!0}connectedCallback(){super.connectedCallback(),this.setFormValue(this.value),this.setValidity(),ps(this)}formResetCallback(){this.value=this.initialValue,this.dirtyValue=!1}implicitSubmit(){if(!this.elementInternals.form)return;if(this.elementInternals.form.elements.length===1){this.elementInternals.form.requestSubmit();return}const e=[...this.elementInternals.form.elements],o=e.find(r=>r.getAttribute("type")==="submit");if(o){o.click();return}e.filter(r=>yw.includes(r.getAttribute("type")??"")).length>1||this.elementInternals.form.requestSubmit()}inputHandler(e){this.dirtyValue=!0,this.isUserInput=!0;try{this.value=this.control.value}finally{this.isUserInput=!1}return!0}keydownHandler(e){return e.key!=="Enter"||e.isComposing||e.keyCode===229||e.composedPath()[0]!==this.control||(this.control.value!==this.committedValue&&this.emitChange(),this.implicitSubmit()),!0}select(){this.control.select(),this.$emit("select")}setCustomValidity(e){this.elementInternals.setValidity({customError:!0},e),this.reportValidity()}reportValidity(){return this.elementInternals.reportValidity()}setFormValue(e,o){var n;(n=this.elementInternals)==null||n.setFormValue(e,e??o)}setValidity(e,o,n){if(this.elementInternals&&this.control){if(this.disabled){this.elementInternals.setValidity({});return}this.elementInternals.setValidity(e??this.control.validity,o??this.validationMessage,n??this.control)}}};Ud.formAssociated=!0;let je=Ud;$([E],je.prototype,"autocomplete",void 0);$([E({attribute:"current-value"})],je.prototype,"currentValue",void 0);$([Fe],je.prototype,"defaultSlottedNodes",void 0);$([E],je.prototype,"dirname",void 0);$([E({mode:"boolean"})],je.prototype,"disabled",void 0);$([E({attribute:"form"})],je.prototype,"formAttribute",void 0);$([E({attribute:"value",mode:"fromView"})],je.prototype,"initialValue",void 0);$([E],je.prototype,"list",void 0);$([E({converter:Zo})],je.prototype,"maxlength",void 0);$([E({converter:Zo})],je.prototype,"minlength",void 0);$([E({mode:"boolean"})],je.prototype,"multiple",void 0);$([E],je.prototype,"name",void 0);$([E],je.prototype,"pattern",void 0);$([E],je.prototype,"placeholder",void 0);$([E({attribute:"readonly",mode:"boolean"})],je.prototype,"readOnly",void 0);$([E({mode:"boolean"})],je.prototype,"required",void 0);$([E({converter:Zo})],je.prototype,"size",void 0);$([E({converter:{fromView:t=>typeof t=="string"?["true",""].includes(t.trim().toLowerCase()):t,toView:t=>t==null?null:t.toString()}})],je.prototype,"spellcheck",void 0);$([E],je.prototype,"type",void 0);$([Fe],je.prototype,"control",void 0);$([Fe],je.prototype,"controlLabel",void 0);class hp extends je{}el(hp,Qa);const _w="adoptedStyleSheets"in document,Cw="CSSScopeRule"in window,$h=new WeakMap,Sh=new Map,Vs=new WeakMap,Gl=new WeakMap,Cs=new CSSStyleSheet;function Bw(t,e=document){if(!(!e||!Nw(e))){if(!_w||e instanceof HTMLElement&&!e.shadowRoot&&!Cw){const o=e===document?document.documentElement:e;Mw(t,o);return}[document,document.documentElement,document.body].includes(e)?Fw(t):Ew(t,e)}}const Aw=/^[a-zA-Z_-][a-zA-Z0-9_-]*$/;function Pw(t){return Aw.test(t)?t:""}const Iw=/(;|{|}|\/\*|\*\/|@import|url\s*\(|expression\s*\(|javascript:)/i;function Tw(t){return Iw.test(t)?"":t}function Sc(t){let e=$h.get(t);return e===void 0&&(e=Object.keys(t).reduce((o,n)=>{const r=Pw(n),s=Tw(t[n].toString());return r&&s?`${o}--${r}:${s};`:o},""),$h.set(t,e)),e}function Nw(t){return[document,document.documentElement].includes(t)||t instanceof HTMLElement&&!!t.closest("body")}function Fw(t){if(t===null){document.adoptedStyleSheets.includes(Cs)&&Cs.replaceSync("");return}Cs.replaceSync(`
    html {
      ${Sc(t)}
    }
  `),document.adoptedStyleSheets.includes(Cs)||document.adoptedStyleSheets.push(Cs)}function Ew(t,e){if(t===null){e.shadowRoot&&Vs.has(e)?Vs.get(e).replaceSync(""):(delete e.dataset.fluentTheme,xh(e));return}e.shadowRoot?Ow(e).replaceSync(`
      :host {
        ${Sc(t)}
      }
    `):(e.dataset.fluentTheme=zw(Sc(t)),xh(e))}function Ow(t){var e;if(!Vs.has(t)){const o=new CSSStyleSheet;Vs.set(t,o),(e=t.shadowRoot)==null||e.adoptedStyleSheets.push(o)}return Vs.get(t)}function zw(t){let e=Sh.get(t);if(e===void 0){e=$n("fluent-theme-");const o=new CSSStyleSheet;Sh.set(t,e),o.replaceSync(`
      @scope ([data-fluent-theme="${e}"]) {
        :scope {
          ${t}
        }
      }
    `),document.adoptedStyleSheets.push(o)}return e}function Mw(t,e){let o;if(t===null){if(!Gl.has(e))return;o=Gl.get(e)}else Gl.set(e,t),o=t;for(const[n,r]of Object.entries(o))t===null?e.style.removeProperty(`--${n}`):e.style.setProperty(`--${n}`,r.toString())}const{userAgent:Lw}=navigator,Hw=/\bAppleWebKit\/[\d+\.]+\b/.test(Lw);function xh(t){if(!Hw)return;const e="visibility",o="hidden",n=t.style.getPropertyValue(e);t.style.setProperty(e,o),$t.process(),t.style.setProperty(e,n)}const Dw=`${ke.prefix}-toggle-button`,Rw=fe`
  ${ep}

  :host(${Xe}) {
    border-color: ${Cr};
    background-color: ${r2};
    color: ${Lt};
    border-width: ${Ye};
  }

  :host(${Xe}:hover) {
    border-color: ${Br};
    background-color: ${sd};
  }

  :host(${Xe}:active) {
    border-color: ${wi};
    background-color: ${id};
  }

  :host(${Xe}[appearance='primary']:not(:focus-visible)) {
    border-color: transparent;
  }

  :host(${Xe}[appearance='primary']) {
    background-color: ${d2};
    color: ${Rn};
  }

  :host(${Xe}[appearance='primary']:hover) {
    background-color: ${L0};
  }

  :host(${Xe}[appearance='primary']:active) {
    background-color: ${H0};
  }

  :host(${Xe}[appearance='subtle']) {
    border-color: transparent;
    background-color: ${l2};
    color: ${U1};
  }

  :host(${Xe}[appearance='subtle']:hover) {
    background-color: ${ad};
    color: ${td};
  }

  :host(${Xe}[appearance='subtle']:active) {
    background-color: ${ya};
    color: ${od};
  }

  :host(${Xe}[appearance='outline']),
  :host(${Xe}[appearance='transparent']) {
    background-color: ${c2};
  }

  :host(${Xe}[appearance='outline']:hover),
  :host(${Xe}[appearance='transparent']:hover) {
    background-color: ${fc};
  }

  :host(${Xe}[appearance='outline']:active),
  :host(${Xe}[appearance='transparent']:active) {
    background-color: ${pc};
  }

  :host(${Xe}[appearance='transparent']) {
    border-color: transparent;
    color: ${j1};
  }

  :host(${Xe}[appearance='transparent']:hover) {
    color: ${uc};
  }

  :host(${Xe}[appearance='transparent']:active) {
    color: ${hc};
  }

  @media (forced-colors: active) {
    :host(${Xe}),
    :host(
        ${Xe}:is([appearance='primary'], [appearance='subtle'], [appearance='outline'], [appearance='transparent'])
      ) {
      background: SelectedItem;
    }

    :host(${Xe}[appearance='primary']) {
      color: SelectedItemText;
    }
  }
`,Vw=tp(),Uw={name:Dw,registry:ke.registry,styles:Rw,template:Vw};class Sd extends kd{pressedChanged(){this.setPressedState()}mixedChanged(){this.setPressedState()}press(){this.pressed=!this.pressed}connectedCallback(){super.connectedCallback(),this.setPressedState()}setPressedState(){this.elementInternals&&(this.elementInternals.ariaPressed=`${this.mixed?"mixed":!!this.pressed}`,tt(this.elementInternals,"pressed",!!this.pressed||!!this.mixed))}}$([E({mode:"boolean"})],Sd.prototype,"pressed",void 0);$([E({mode:"boolean"})],Sd.prototype,"mixed",void 0);const jw=`${ke.prefix}-tooltip`,Ww=fe`
  ${vt("inline-flex")}

  :host(:not(:popover-open)) {
    display: none;
  }

  :host {
    --position-area: block-start;
    --position-try-options: flip-block;
    --block-offset: ${rs};
    --inline-offset: ${Bn};
    background: ${gt};
    border-radius: ${it};
    border: 1px solid ${Kt};
    box-sizing: border-box;
    color: ${Lt};
    display: inline-flex;
    filter: drop-shadow(0 0 2px ${g2}) drop-shadow(0 4px 8px ${b2});
    font-family: ${Le};
    font-size: ${ao};
    inset: unset;
    line-height: ${So};
    margin: unset; /* Remove browser default for [popover] */
    max-width: 240px;
    overflow: visible;
    padding: 4px ${gn} 6px;
    position: absolute;
    position-area: var(--position-area);
    position-try-fallbacks: var(--position-try-options);
    width: auto;
    z-index: 1;
  }

  @supports (inset-area: block-start) {
    :host {
      inset-area: var(--position-area);
      position-try-fallbacks: var(--position-try-options);
    }
  }

  :host(:is([positioning^='above'], [positioning^='below'], :not([positioning]))) {
    margin-block: var(--block-offset);
  }

  :host(:is([positioning^='before'], [positioning^='after'])) {
    margin-inline: var(--inline-offset);
    --position-try-options: flip-inline;
  }

  :host([positioning='above-start']) {
    --position-area: block-start span-inline-end;
  }
  :host([positioning='above']) {
    --position-area: block-start;
  }
  :host([positioning='above-end']) {
    --position-area: block-start span-inline-start;
  }
  :host([positioning='below-start']) {
    --position-area: block-end span-inline-end;
  }
  :host([positioning='below']) {
    --position-area: block-end;
  }
  :host([positioning='below-end']) {
    --position-area: block-end span-inline-start;
  }
  :host([positioning='before-top']) {
    --position-area: inline-start span-block-end;
  }
  :host([positioning='before']) {
    --position-area: inline-start;
  }
  :host([positioning='before-bottom']) {
    --position-area: inline-start span-block-start;
  }
  :host([positioning='after-top']) {
    --position-area: inline-end span-block-end;
  }
  :host([positioning='after']) {
    --position-area: inline-end;
  }
  :host([positioning='after-bottom']) {
    --position-area: inline-end span-block-start;
  }
`,qw=He`
  <template>
    <slot></slot>
  </template>
`,Gw={name:jw,registry:ke.registry,styles:Ww,template:qw};class Si extends Ct{positioningChanged(){this.setFallbackStyles()}get anchorElement(){const e=this.getRootNode();return(e instanceof ShadowRoot?e:document).getElementById(this.anchor??"")}constructor(){super(),this.elementInternals=this.attachInternals(),this.id=$n("tooltip-"),this.defaultDelay=250,this.anchor="",this.anchorPositioningStyleElement=null,this.mouseenterAnchorHandler=()=>this.showTooltip(this.delay),this.mouseleaveAnchorHandler=()=>this.hideTooltip(this.delay),this.focusAnchorHandler=()=>this.showTooltip(0),this.blurAnchorHandler=()=>this.hideTooltip(0),this.anchorPositioningReady=!1,this.elementInternals.role="tooltip"}connectedCallback(){if(super.connectedCallback(),this.popover??(this.popover="auto"),this.ariaHidden??(this.ariaHidden="true"),!this.anchorElement)return;const e=this.anchorElement.style.anchorName||`--${this.anchor}`,o=this.anchorElement.getAttribute("aria-describedby");if(this.anchorElement.setAttribute("aria-describedby",o?`${o} ${this.id}`:this.id),this.anchorElement.addEventListener("focus",this.focusAnchorHandler),this.anchorElement.addEventListener("blur",this.blurAnchorHandler),this.anchorElement.addEventListener("mouseenter",this.mouseenterAnchorHandler),this.anchorElement.addEventListener("mouseleave",this.mouseleaveAnchorHandler),_a){V5||(this.anchorElement.style.anchorName=e,this.style.positionAnchor=e);return}$t.enqueue(()=>this.setFallbackStyles())}disconnectedCallback(){var e,o,n,r;if((e=this.anchorElement)==null||e.removeEventListener("focus",this.focusAnchorHandler),(o=this.anchorElement)==null||o.removeEventListener("blur",this.blurAnchorHandler),(n=this.anchorElement)==null||n.removeEventListener("mouseenter",this.mouseenterAnchorHandler),(r=this.anchorElement)==null||r.removeEventListener("mouseleave",this.mouseleaveAnchorHandler),this.anchorElement){const i=(this.anchorElement.getAttribute("aria-describedby")??"").trim().split(/\s+/).filter(a=>a!==this.id);i.length?this.anchorElement.setAttribute("aria-describedby",i.join(" ")):this.anchorElement.removeAttribute("aria-describedby")}super.disconnectedCallback()}showTooltip(e=this.defaultDelay){if(!this.anchorPositioningReady){this.setFallbackStyles().then(()=>{this.showTooltip(e)});return}setTimeout(()=>{this.setAttribute("aria-hidden","false"),this.showPopover()},e)}hideTooltip(e=this.defaultDelay){setTimeout(()=>{var o;if(this.matches(":hover")||(o=this.anchorElement)!=null&&o.matches(":hover")){this.hideTooltip(e);return}this.setAttribute("aria-hidden","true"),this.hidePopover()},e)}async setFallbackStyles(){var l;if(_a){this.anchorPositioningReady=!0;return}if(!this.anchorElement)return;const e=this.anchorElement.style.anchorName||`--${this.anchor}`;this.anchorPositioningStyleElement||(this.anchorPositioningStyleElement=document.createElement("style"),document.head.append(this.anchorPositioningStyleElement));let[o,n]=((l=this.positioning)==null?void 0:l.split("-"))??[];n||((o==="above"||o==="below")&&(n="centerX"),(o==="before"||o==="after")&&(n="centerY"));const r={above:"bottom: anchor(top);",below:"top: anchor(bottom);",before:"right: anchor(left);",after:"left: anchor(right);"},s=r[o]??r.above,i={start:"left: anchor(left);",end:"right: anchor(right);",top:"top: anchor(top);",bottom:"bottom: anchor(bottom);",centerX:"left: anchor(center); translate: -50% 0;",centerY:"top: anchor(center); translate: 0 -50%;"},a=i[n]??i.centerX;this.anchorPositioningStyleElement.textContent=`
      #${this.anchor} {
        anchor-name: ${e};
      }
      #${this.id} {
        inset: unset;
        position-anchor: ${e};
        position: fixed;
        ${s}
        ${a}
      }
    `,window.CSS_ANCHOR_POLYFILL&&(await window.CSS_ANCHOR_POLYFILL({elements:[this.anchorPositioningStyleElement]}),this.anchorPositioningReady=!0)}}$([E],Si.prototype,"id",void 0);$([E({converter:Zo})],Si.prototype,"delay",void 0);$([E],Si.prototype,"positioning",void 0);$([E],Si.prototype,"anchor",void 0);const m={2:"#050505",4:"#0a0a0a",6:"#0f0f0f",8:"#141414",10:"#1a1a1a",12:"#1f1f1f",14:"#242424",16:"#292929",18:"#2e2e2e",20:"#333333",22:"#383838",24:"#3d3d3d",26:"#424242",30:"#4d4d4d",32:"#525252",34:"#575757",36:"#5c5c5c",38:"#616161",40:"#666666",42:"#6b6b6b",44:"#707070",46:"#757575",60:"#999999",68:"#adadad",70:"#b3b3b3",74:"#bdbdbd",78:"#c7c7c7",82:"#d1d1d1",84:"#d6d6d6",86:"#dbdbdb",88:"#e0e0e0",90:"#e6e6e6",92:"#ebebeb",94:"#f0f0f0",96:"#f5f5f5",98:"#fafafa",99:"#fcfcfc"},yt={5:"rgba(255, 255, 255, 0.05)",10:"rgba(255, 255, 255, 0.1)",20:"rgba(255, 255, 255, 0.2)",40:"rgba(255, 255, 255, 0.4)",50:"rgba(255, 255, 255, 0.5)",60:"rgba(255, 255, 255, 0.6)",70:"rgba(255, 255, 255, 0.7)",80:"rgba(255, 255, 255, 0.8)"},Zt={5:"rgba(0, 0, 0, 0.05)",10:"rgba(0, 0, 0, 0.1)",20:"rgba(0, 0, 0, 0.2)",30:"rgba(0, 0, 0, 0.3)",40:"rgba(0, 0, 0, 0.4)",50:"rgba(0, 0, 0, 0.5)"},Kw={50:"rgba(26, 26, 26, 0.5)"},Xw={70:"rgba(31, 31, 31, 0.7)"},_h={50:"rgba(36, 36, 36, 0.5)",80:"rgba(36, 36, 36, 0.8)"},ce="#ffffff",Yi="#000000",Jw={shade50:"#130204",shade40:"#230308",shade30:"#420610",shade20:"#590815",shade10:"#690a19",primary:"#750b1c",tint10:"#861b2c",tint20:"#962f3f",tint30:"#ac4f5e",tint40:"#d69ca5",tint50:"#e9c7cd",tint60:"#f9f0f2"},fp={shade50:"#200205",shade40:"#3b0509",shade30:"#6e0811",shade20:"#960b18",shade10:"#b10e1c",primary:"#c50f1f",tint10:"#cc2635",tint20:"#d33f4c",tint30:"#dc626d",tint40:"#eeacb2",tint50:"#f6d1d5",tint60:"#fdf3f4"},Yw={shade50:"#210809",shade40:"#3f1011",shade30:"#751d1f",shade20:"#9f282b",shade10:"#bc2f32",primary:"#d13438",tint10:"#d7494c",tint20:"#dc5e62",tint30:"#e37d80",tint40:"#f1bbbc",tint50:"#f8dadb",tint60:"#fdf6f6"},Qw={shade50:"#230900",shade40:"#411200",shade30:"#7a2101",shade20:"#a62d01",shade10:"#c43501",primary:"#da3b01",tint10:"#de501c",tint20:"#e36537",tint30:"#e9835e",tint40:"#f4bfab",tint50:"#f9dcd1",tint60:"#fdf6f3"},Zw={shade50:"#200d03",shade40:"#3d1805",shade30:"#712d09",shade20:"#9a3d0c",shade10:"#b6480e",primary:"#ca5010",tint10:"#d06228",tint20:"#d77440",tint30:"#df8e64",tint40:"#efc4ad",tint50:"#f7dfd2",tint60:"#fdf7f4"},e$={shade50:"#271002",shade40:"#4a1e04",shade30:"#8a3707",shade20:"#bc4b09",shade10:"#de590b",primary:"#f7630c",tint10:"#f87528",tint20:"#f98845",tint30:"#faa06b",tint40:"#fdcfb4",tint50:"#fee5d7",tint60:"#fff9f5"},t$={shade50:"#291600",shade40:"#4d2a00",shade30:"#8f4e00",shade20:"#c26a00",shade10:"#e67e00",primary:"#ff8c00",tint10:"#ff9a1f",tint20:"#ffa83d",tint30:"#ffba66",tint40:"#ffddb3",tint50:"#ffedd6",tint60:"#fffaf5"},o$={shade50:"#251a00",shade40:"#463100",shade30:"#835b00",shade20:"#b27c00",shade10:"#d39300",primary:"#eaa300",tint10:"#edad1c",tint20:"#efb839",tint30:"#f2c661",tint40:"#f9e2ae",tint50:"#fcefd3",tint60:"#fefbf4"},n$={shade50:"#282400",shade40:"#4c4400",shade30:"#817400",shade20:"#c0ad00",shade10:"#e4cc00",primary:"#fde300",tint10:"#fde61e",tint20:"#fdea3d",tint30:"#feee66",tint40:"#fef7b2",tint50:"#fffad6",tint60:"#fffef5"},r$={shade50:"#1f1900",shade40:"#3a2f00",shade30:"#6c5700",shade20:"#937700",shade10:"#ae8c00",primary:"#c19c00",tint10:"#c8a718",tint20:"#d0b232",tint30:"#dac157",tint40:"#ecdfa5",tint50:"#f5eece",tint60:"#fdfbf2"},s$={shade50:"#181202",shade40:"#2e2103",shade30:"#553e06",shade20:"#745408",shade10:"#89640a",primary:"#986f0b",tint10:"#a47d1e",tint20:"#b18c34",tint30:"#c1a256",tint40:"#e0cea2",tint50:"#efe4cb",tint60:"#fbf8f2"},i$={shade50:"#170e07",shade40:"#2b1a0e",shade30:"#50301a",shade20:"#6c4123",shade10:"#804d29",primary:"#8e562e",tint10:"#9c663f",tint20:"#a97652",tint30:"#bb8f6f",tint40:"#ddc3b0",tint50:"#edded3",tint60:"#faf7f4"},a$={shade50:"#0c1501",shade40:"#162702",shade30:"#294903",shade20:"#376304",shade10:"#427505",primary:"#498205",tint10:"#599116",tint20:"#6ba02b",tint30:"#85b44c",tint40:"#bdd99b",tint50:"#dbebc7",tint60:"#f6faf0"},l$={shade50:"#002111",shade40:"#003d20",shade30:"#00723b",shade20:"#009b51",shade10:"#00b85f",primary:"#00cc6a",tint10:"#19d279",tint20:"#34d889",tint30:"#5ae0a0",tint40:"#a8f0cd",tint50:"#cff7e4",tint60:"#f3fdf8"},c$={shade50:"#031a02",shade40:"#063004",shade30:"#0b5a08",shade20:"#0e7a0b",shade10:"#11910d",primary:"#13a10e",tint10:"#27ac22",tint20:"#3db838",tint30:"#5ec75a",tint40:"#a7e3a5",tint50:"#cef0cd",tint60:"#f2fbf2"},pp={shade50:"#031403",shade40:"#052505",shade30:"#094509",shade20:"#0c5e0c",shade10:"#0e700e",primary:"#107c10",tint10:"#218c21",tint20:"#359b35",tint30:"#54b054",tint40:"#9fd89f",tint50:"#c9eac9",tint60:"#f1faf1"},d$={shade50:"#021102",shade40:"#032003",shade30:"#063b06",shade20:"#085108",shade10:"#0a5f0a",primary:"#0b6a0b",tint10:"#1a7c1a",tint20:"#2d8e2d",tint30:"#4da64d",tint40:"#9ad29a",tint50:"#c6e7c6",tint60:"#f0f9f0"},u$={shade50:"#001d1f",shade40:"#00373a",shade30:"#00666d",shade20:"#008b94",shade10:"#00a5af",primary:"#00b7c3",tint10:"#18bfca",tint20:"#32c8d1",tint30:"#58d3db",tint40:"#a6e9ed",tint50:"#cef3f5",tint60:"#f2fcfd"},h$={shade50:"#001516",shade40:"#012728",shade30:"#02494c",shade20:"#026467",shade10:"#037679",primary:"#038387",tint10:"#159195",tint20:"#2aa0a4",tint30:"#4cb4b7",tint40:"#9bd9db",tint50:"#c7ebec",tint60:"#f0fafa"},f$={shade50:"#000f12",shade40:"#001b22",shade30:"#00333f",shade20:"#004555",shade10:"#005265",primary:"#005b70",tint10:"#0f6c81",tint20:"#237d92",tint30:"#4496a9",tint40:"#94c8d4",tint50:"#c3e1e8",tint60:"#eff7f9"},p$={shade50:"#001322",shade40:"#002440",shade30:"#004377",shade20:"#005ba1",shade10:"#006cbf",primary:"#0078d4",tint10:"#1a86d9",tint20:"#3595de",tint30:"#5caae5",tint40:"#a9d3f2",tint50:"#d0e7f8",tint60:"#f3f9fd"},g$={shade50:"#000c16",shade40:"#00172a",shade30:"#002c4e",shade20:"#003b6a",shade10:"#00467e",primary:"#004e8c",tint10:"#125e9a",tint20:"#286fa8",tint30:"#4a89ba",tint40:"#9abfdc",tint50:"#c7dced",tint60:"#f0f6fa"},b$={shade50:"#0d1126",shade40:"#182047",shade30:"#2c3c85",shade20:"#3c51b4",shade10:"#4760d5",primary:"#4f6bed",tint10:"#637cef",tint20:"#778df1",tint30:"#93a4f4",tint40:"#c8d1fa",tint50:"#e1e6fc",tint60:"#f7f9fe"},v$={shade50:"#00061d",shade40:"#000c36",shade30:"#001665",shade20:"#001e89",shade10:"#0023a2",primary:"#0027b4",tint10:"#173bbd",tint20:"#3050c6",tint30:"#546fd2",tint40:"#a3b2e8",tint50:"#ccd5f3",tint60:"#f2f4fc"},m$={shade50:"#120f25",shade40:"#221d46",shade30:"#3f3682",shade20:"#5649b0",shade10:"#6656d1",primary:"#7160e8",tint10:"#8172eb",tint20:"#9184ee",tint30:"#a79cf1",tint40:"#d2ccf8",tint50:"#e7e4fb",tint60:"#f9f8fe"},y$={shade50:"#0f0717",shade40:"#1c0e2b",shade30:"#341a51",shade20:"#46236e",shade10:"#532982",primary:"#5c2e91",tint10:"#6b3f9e",tint20:"#7c52ab",tint30:"#9470bd",tint40:"#c6b1de",tint50:"#e0d3ed",tint60:"#f7f4fb"},k$={shade50:"#160418",shade40:"#29072e",shade30:"#4c0d55",shade20:"#671174",shade10:"#7a1589",primary:"#881798",tint10:"#952aa4",tint20:"#a33fb1",tint30:"#b55fc1",tint40:"#d9a7e0",tint50:"#eaceef",tint60:"#faf2fb"},w$={shade50:"#1f091d",shade40:"#3a1136",shade30:"#6d2064",shade20:"#932b88",shade10:"#af33a1",primary:"#c239b3",tint10:"#c94cbc",tint20:"#d161c4",tint30:"#da7ed0",tint40:"#edbbe7",tint50:"#f5daf2",tint60:"#fdf5fc"},$$={shade50:"#1c0b1f",shade40:"#35153a",shade30:"#63276d",shade20:"#863593",shade10:"#9f3faf",primary:"#b146c2",tint10:"#ba58c9",tint20:"#c36bd1",tint30:"#cf87da",tint40:"#e6bfed",tint50:"#f2dcf5",tint60:"#fcf6fd"},S$={shade50:"#24091b",shade40:"#441232",shade30:"#80215d",shade20:"#ad2d7e",shade10:"#cd3595",primary:"#e43ba6",tint10:"#e750b0",tint20:"#ea66ba",tint30:"#ef85c8",tint40:"#f7c0e3",tint50:"#fbddf0",tint60:"#fef6fb"},x$={shade50:"#1f0013",shade40:"#390024",shade30:"#6b0043",shade20:"#91005a",shade10:"#ac006b",primary:"#bf0077",tint10:"#c71885",tint20:"#ce3293",tint30:"#d957a8",tint40:"#eca5d1",tint50:"#f5cee6",tint60:"#fcf2f9"},_$={shade50:"#13000c",shade40:"#240017",shade30:"#43002b",shade20:"#5a003b",shade10:"#6b0045",primary:"#77004d",tint10:"#87105d",tint20:"#98246f",tint30:"#ad4589",tint40:"#d696c0",tint50:"#e9c4dc",tint60:"#faf0f6"},C$={shade50:"#141313",shade40:"#252323",shade30:"#444241",shade20:"#5d5958",shade10:"#6e6968",primary:"#7a7574",tint10:"#8a8584",tint20:"#9a9594",tint30:"#afabaa",tint40:"#d7d4d4",tint50:"#eae8e8",tint60:"#faf9f9"},B$={shade50:"#0f0e0e",shade40:"#1c1b1a",shade30:"#343231",shade20:"#474443",shade10:"#54514f",primary:"#5d5a58",tint10:"#706d6b",tint20:"#84817e",tint30:"#9e9b99",tint40:"#cecccb",tint50:"#e5e4e3",tint60:"#f8f8f8"},A$={shade50:"#111314",shade40:"#1f2426",shade30:"#3b4447",shade20:"#505c60",shade10:"#5f6d71",primary:"#69797e",tint10:"#79898d",tint20:"#89989d",tint30:"#a0adb2",tint40:"#cdd6d8",tint50:"#e4e9ea",tint60:"#f8f9fa"},P$={shade50:"#090a0b",shade40:"#111315",shade30:"#202427",shade20:"#2b3135",shade10:"#333a3f",primary:"#394146",tint10:"#4d565c",tint20:"#626c72",tint30:"#808a90",tint40:"#bcc3c7",tint50:"#dbdfe1",tint60:"#f6f7f8"},Pe={red:Yw,green:pp,darkOrange:Qw,yellow:n$,berry:w$,lightGreen:c$,marigold:o$},Vn={darkRed:Jw,cranberry:fp,pumpkin:Zw,peach:t$,gold:r$,brass:s$,brown:i$,forest:a$,seafoam:l$,darkGreen:d$,lightTeal:u$,teal:h$,steel:f$,blue:p$,royalBlue:g$,cornflower:b$,navy:v$,lavender:m$,purple:y$,grape:k$,lilac:$$,pink:S$,magenta:x$,plum:_$,beige:C$,mink:B$,platinum:A$,anchor:P$},Be={cranberry:fp,green:pp,orange:e$},gp=["red","green","darkOrange","yellow","berry","lightGreen","marigold"],bp=["darkRed","cranberry","pumpkin","peach","gold","brass","brown","forest","seafoam","darkGreen","lightTeal","teal","steel","blue","royalBlue","cornflower","navy","lavender","purple","grape","lilac","pink","magenta","plum","beige","mink","platinum","anchor"],Ht={success:"green",warning:"orange",danger:"cranberry"},xi=gp.reduce((t,e)=>{const o=e.slice(0,1).toUpperCase()+e.slice(1),n={[`colorPalette${o}Background1`]:Pe[e].tint60,[`colorPalette${o}Background2`]:Pe[e].tint40,[`colorPalette${o}Background3`]:Pe[e].primary,[`colorPalette${o}Foreground1`]:Pe[e].shade10,[`colorPalette${o}Foreground2`]:Pe[e].shade30,[`colorPalette${o}Foreground3`]:Pe[e].primary,[`colorPalette${o}BorderActive`]:Pe[e].primary,[`colorPalette${o}Border1`]:Pe[e].tint40,[`colorPalette${o}Border2`]:Pe[e].primary};return Object.assign(t,n)},{});xi.colorPaletteYellowForeground1=Pe.yellow.shade30;xi.colorPaletteRedForegroundInverted=Pe.red.tint20;xi.colorPaletteGreenForegroundInverted=Pe.green.tint20;xi.colorPaletteYellowForegroundInverted=Pe.yellow.tint40;const I$=bp.reduce((t,e)=>{const o=e.slice(0,1).toUpperCase()+e.slice(1),n={[`colorPalette${o}Background2`]:Vn[e].tint40,[`colorPalette${o}Foreground2`]:Vn[e].shade30,[`colorPalette${o}BorderActive`]:Vn[e].primary};return Object.assign(t,n)},{}),T$={...xi,...I$},vs=Object.entries(Ht).reduce((t,[e,o])=>{const n=e.slice(0,1).toUpperCase()+e.slice(1),r={[`colorStatus${n}Background1`]:Be[o].tint60,[`colorStatus${n}Background2`]:Be[o].tint40,[`colorStatus${n}Background3`]:Be[o].primary,[`colorStatus${n}Foreground1`]:Be[o].shade10,[`colorStatus${n}Foreground2`]:Be[o].shade30,[`colorStatus${n}Foreground3`]:Be[o].primary,[`colorStatus${n}ForegroundInverted`]:Be[o].tint30,[`colorStatus${n}BorderActive`]:Be[o].primary,[`colorStatus${n}Border1`]:Be[o].tint40,[`colorStatus${n}Border2`]:Be[o].primary};return Object.assign(t,r)},{});vs.colorStatusDangerBackground3Hover=Be[Ht.danger].shade10;vs.colorStatusDangerBackground3Pressed=Be[Ht.danger].shade20;vs.colorStatusWarningForeground1=Be[Ht.warning].shade20;vs.colorStatusWarningForeground3=Be[Ht.warning].shade20;vs.colorStatusWarningBorder2=Be[Ht.warning].shade20;const N$=t=>({colorNeutralForeground1:m[14],colorNeutralForeground1Hover:m[14],colorNeutralForeground1Pressed:m[14],colorNeutralForeground1Selected:m[14],colorNeutralForeground2:m[26],colorNeutralForeground2Hover:m[14],colorNeutralForeground2Pressed:m[14],colorNeutralForeground2Selected:m[14],colorNeutralForeground2BrandHover:t[80],colorNeutralForeground2BrandPressed:t[70],colorNeutralForeground2BrandSelected:t[80],colorNeutralForeground3:m[38],colorNeutralForeground3Hover:m[26],colorNeutralForeground3Pressed:m[26],colorNeutralForeground3Selected:m[26],colorNeutralForeground3BrandHover:t[80],colorNeutralForeground3BrandPressed:t[70],colorNeutralForeground3BrandSelected:t[80],colorNeutralForeground4:m[44],colorNeutralForeground5:m[38],colorNeutralForeground5Hover:m[14],colorNeutralForeground5Pressed:m[14],colorNeutralForeground5Selected:m[14],colorNeutralForegroundDisabled:m[74],colorNeutralForegroundInvertedDisabled:yt[40],colorBrandForegroundLink:t[70],colorBrandForegroundLinkHover:t[60],colorBrandForegroundLinkPressed:t[40],colorBrandForegroundLinkSelected:t[70],colorNeutralForeground2Link:m[26],colorNeutralForeground2LinkHover:m[14],colorNeutralForeground2LinkPressed:m[14],colorNeutralForeground2LinkSelected:m[14],colorCompoundBrandForeground1:t[80],colorCompoundBrandForeground1Hover:t[70],colorCompoundBrandForeground1Pressed:t[60],colorBrandForeground1:t[80],colorBrandForeground2:t[70],colorBrandForeground2Hover:t[60],colorBrandForeground2Pressed:t[30],colorNeutralForeground1Static:m[14],colorNeutralForegroundStaticInverted:ce,colorNeutralForegroundInverted:ce,colorNeutralForegroundInvertedHover:ce,colorNeutralForegroundInvertedPressed:ce,colorNeutralForegroundInvertedSelected:ce,colorNeutralForegroundInverted2:ce,colorNeutralForegroundOnBrand:ce,colorNeutralForegroundInvertedLink:ce,colorNeutralForegroundInvertedLinkHover:ce,colorNeutralForegroundInvertedLinkPressed:ce,colorNeutralForegroundInvertedLinkSelected:ce,colorBrandForegroundInverted:t[100],colorBrandForegroundInvertedHover:t[110],colorBrandForegroundInvertedPressed:t[100],colorBrandForegroundOnLight:t[80],colorBrandForegroundOnLightHover:t[70],colorBrandForegroundOnLightPressed:t[50],colorBrandForegroundOnLightSelected:t[60],colorNeutralBackground1:ce,colorNeutralBackground1Hover:m[96],colorNeutralBackground1Pressed:m[88],colorNeutralBackground1Selected:m[92],colorNeutralBackground2:m[98],colorNeutralBackground2Hover:m[94],colorNeutralBackground2Pressed:m[86],colorNeutralBackground2Selected:m[90],colorNeutralBackground3:m[96],colorNeutralBackground3Hover:m[92],colorNeutralBackground3Pressed:m[84],colorNeutralBackground3Selected:m[88],colorNeutralBackground4:m[94],colorNeutralBackground4Hover:m[98],colorNeutralBackground4Pressed:m[96],colorNeutralBackground4Selected:ce,colorNeutralBackground5:m[92],colorNeutralBackground5Hover:m[96],colorNeutralBackground5Pressed:m[94],colorNeutralBackground5Selected:m[98],colorNeutralBackground6:m[90],colorNeutralBackground7:"#00000000",colorNeutralBackground7Hover:m[92],colorNeutralBackground7Pressed:m[84],colorNeutralBackground7Selected:"#00000000",colorNeutralBackground8:m[99],colorNeutralBackgroundInverted:m[16],colorNeutralBackgroundInvertedHover:m[24],colorNeutralBackgroundInvertedPressed:m[12],colorNeutralBackgroundInvertedSelected:m[22],colorNeutralBackgroundStatic:m[20],colorNeutralBackgroundAlpha:yt[50],colorNeutralBackgroundAlpha2:yt[80],colorSubtleBackground:"transparent",colorSubtleBackgroundHover:m[96],colorSubtleBackgroundPressed:m[88],colorSubtleBackgroundSelected:m[92],colorSubtleBackgroundLightAlphaHover:yt[70],colorSubtleBackgroundLightAlphaPressed:yt[50],colorSubtleBackgroundLightAlphaSelected:"transparent",colorSubtleBackgroundInverted:"transparent",colorSubtleBackgroundInvertedHover:Zt[10],colorSubtleBackgroundInvertedPressed:Zt[30],colorSubtleBackgroundInvertedSelected:Zt[20],colorTransparentBackground:"transparent",colorTransparentBackgroundHover:"transparent",colorTransparentBackgroundPressed:"transparent",colorTransparentBackgroundSelected:"transparent",colorNeutralBackgroundDisabled:m[94],colorNeutralBackgroundDisabled2:ce,colorNeutralBackgroundInvertedDisabled:yt[10],colorNeutralStencil1:m[90],colorNeutralStencil2:m[98],colorNeutralStencil1Alpha:Zt[10],colorNeutralStencil2Alpha:Zt[5],colorBackgroundOverlay:Zt[40],colorScrollbarOverlay:Zt[50],colorBrandBackground:t[80],colorBrandBackgroundHover:t[70],colorBrandBackgroundPressed:t[40],colorBrandBackgroundSelected:t[60],colorCompoundBrandBackground:t[80],colorCompoundBrandBackgroundHover:t[70],colorCompoundBrandBackgroundPressed:t[60],colorBrandBackgroundStatic:t[80],colorBrandBackground2:t[160],colorBrandBackground2Hover:t[150],colorBrandBackground2Pressed:t[130],colorBrandBackground3Static:t[60],colorBrandBackground4Static:t[40],colorBrandBackgroundInverted:ce,colorBrandBackgroundInvertedHover:t[160],colorBrandBackgroundInvertedPressed:t[140],colorBrandBackgroundInvertedSelected:t[150],colorNeutralCardBackground:m[98],colorNeutralCardBackgroundHover:ce,colorNeutralCardBackgroundPressed:m[96],colorNeutralCardBackgroundSelected:m[92],colorNeutralCardBackgroundDisabled:m[94],colorNeutralStrokeAccessible:m[38],colorNeutralStrokeAccessibleHover:m[34],colorNeutralStrokeAccessiblePressed:m[30],colorNeutralStrokeAccessibleSelected:t[80],colorNeutralStroke1:m[82],colorNeutralStroke1Hover:m[78],colorNeutralStroke1Pressed:m[70],colorNeutralStroke1Selected:m[74],colorNeutralStroke2:m[88],colorNeutralStroke3:m[94],colorNeutralStroke4:m[92],colorNeutralStroke4Hover:m[88],colorNeutralStroke4Pressed:m[84],colorNeutralStroke4Selected:m[92],colorNeutralStrokeSubtle:m[88],colorNeutralStrokeOnBrand:ce,colorNeutralStrokeOnBrand2:ce,colorNeutralStrokeOnBrand2Hover:ce,colorNeutralStrokeOnBrand2Pressed:ce,colorNeutralStrokeOnBrand2Selected:ce,colorBrandStroke1:t[80],colorBrandStroke2:t[140],colorBrandStroke2Hover:t[120],colorBrandStroke2Pressed:t[80],colorBrandStroke2Contrast:t[140],colorCompoundBrandStroke:t[80],colorCompoundBrandStrokeHover:t[70],colorCompoundBrandStrokePressed:t[60],colorNeutralStrokeDisabled:m[88],colorNeutralStrokeDisabled2:m[92],colorNeutralStrokeInvertedDisabled:yt[40],colorTransparentStroke:"transparent",colorTransparentStrokeInteractive:"transparent",colorTransparentStrokeDisabled:"transparent",colorNeutralStrokeAlpha:Zt[5],colorNeutralStrokeAlpha2:yt[20],colorStrokeFocus1:ce,colorStrokeFocus2:Yi,colorNeutralShadowAmbient:"rgba(0,0,0,0.12)",colorNeutralShadowKey:"rgba(0,0,0,0.14)",colorNeutralShadowAmbientLighter:"rgba(0,0,0,0.06)",colorNeutralShadowKeyLighter:"rgba(0,0,0,0.07)",colorNeutralShadowAmbientDarker:"rgba(0,0,0,0.20)",colorNeutralShadowKeyDarker:"rgba(0,0,0,0.24)",colorBrandShadowAmbient:"rgba(0,0,0,0.30)",colorBrandShadowKey:"rgba(0,0,0,0.25)"}),vp={borderRadiusNone:"0",borderRadiusSmall:"2px",borderRadiusMedium:"4px",borderRadiusLarge:"6px",borderRadiusXLarge:"8px",borderRadius2XLarge:"12px",borderRadius3XLarge:"16px",borderRadius4XLarge:"24px",borderRadius5XLarge:"32px",borderRadius6XLarge:"40px",borderRadiusCircular:"10000px"},mp={curveAccelerateMax:"cubic-bezier(0.9,0.1,1,0.2)",curveAccelerateMid:"cubic-bezier(1,0,1,1)",curveAccelerateMin:"cubic-bezier(0.8,0,0.78,1)",curveDecelerateMax:"cubic-bezier(0.1,0.9,0.2,1)",curveDecelerateMid:"cubic-bezier(0,0,0,1)",curveDecelerateMin:"cubic-bezier(0.33,0,0.1,1)",curveEasyEaseMax:"cubic-bezier(0.8,0,0.2,1)",curveEasyEase:"cubic-bezier(0.33,0,0.67,1)",curveLinear:"cubic-bezier(0,0,1,1)"},yp={durationUltraFast:"50ms",durationFaster:"100ms",durationFast:"150ms",durationNormal:"200ms",durationGentle:"250ms",durationSlow:"300ms",durationSlower:"400ms",durationUltraSlow:"500ms"},kp={fontSizeBase100:"10px",fontSizeBase200:"12px",fontSizeBase300:"14px",fontSizeBase400:"16px",fontSizeBase500:"20px",fontSizeBase600:"24px",fontSizeHero700:"28px",fontSizeHero800:"32px",fontSizeHero900:"40px",fontSizeHero1000:"68px"},wp={lineHeightBase100:"14px",lineHeightBase200:"16px",lineHeightBase300:"20px",lineHeightBase400:"22px",lineHeightBase500:"28px",lineHeightBase600:"32px",lineHeightHero700:"36px",lineHeightHero800:"40px",lineHeightHero900:"52px",lineHeightHero1000:"92px"},$p={fontWeightRegular:400,fontWeightMedium:500,fontWeightSemibold:600,fontWeightBold:700},Sp={fontFamilyBase:"'Segoe UI', 'Segoe UI Web (West European)', -apple-system, BlinkMacSystemFont, Roboto, 'Helvetica Neue', sans-serif",fontFamilyMonospace:"Consolas, 'Courier New', Courier, monospace",fontFamilyNumeric:"Bahnschrift, 'Segoe UI', 'Segoe UI Web (West European)', -apple-system, BlinkMacSystemFont, Roboto, 'Helvetica Neue', sans-serif"},Je={none:"0",xxs:"2px",xs:"4px",sNudge:"6px",s:"8px",mNudge:"10px",m:"12px",l:"16px",xl:"20px",xxl:"24px",xxxl:"32px"},xp={spacingHorizontalNone:Je.none,spacingHorizontalXXS:Je.xxs,spacingHorizontalXS:Je.xs,spacingHorizontalSNudge:Je.sNudge,spacingHorizontalS:Je.s,spacingHorizontalMNudge:Je.mNudge,spacingHorizontalM:Je.m,spacingHorizontalL:Je.l,spacingHorizontalXL:Je.xl,spacingHorizontalXXL:Je.xxl,spacingHorizontalXXXL:Je.xxxl},_p={spacingVerticalNone:Je.none,spacingVerticalXXS:Je.xxs,spacingVerticalXS:Je.xs,spacingVerticalSNudge:Je.sNudge,spacingVerticalS:Je.s,spacingVerticalMNudge:Je.mNudge,spacingVerticalM:Je.m,spacingVerticalL:Je.l,spacingVerticalXL:Je.xl,spacingVerticalXXL:Je.xxl,spacingVerticalXXXL:Je.xxxl},Cp={strokeWidthThin:"1px",strokeWidthThick:"2px",strokeWidthThicker:"3px",strokeWidthThickest:"4px"};function Ca(t,e,o=""){return{[`shadow2${o}`]:`0 0 2px ${t}, 0 1px 2px ${e}`,[`shadow4${o}`]:`0 0 2px ${t}, 0 2px 4px ${e}`,[`shadow8${o}`]:`0 0 2px ${t}, 0 4px 8px ${e}`,[`shadow16${o}`]:`0 0 2px ${t}, 0 8px 16px ${e}`,[`shadow28${o}`]:`0 0 8px ${t}, 0 14px 28px ${e}`,[`shadow64${o}`]:`0 0 8px ${t}, 0 32px 64px ${e}`}}const F$=t=>{const e=N$(t);return{...vp,...kp,...wp,...Sp,...$p,...Cp,...xp,..._p,...yp,...mp,...e,...T$,...vs,...Ca(e.colorNeutralShadowAmbient,e.colorNeutralShadowKey),...Ca(e.colorBrandShadowAmbient,e.colorBrandShadowKey,"Brand")}},Bp={10:"#061724",20:"#082338",30:"#0a2e4a",40:"#0c3b5e",50:"#0e4775",60:"#0f548c",70:"#115ea3",80:"#0f6cbd",90:"#2886de",100:"#479ef5",110:"#62abf5",120:"#77b7f7",130:"#96c6fa",140:"#b4d6fa",150:"#cfe4fa",160:"#ebf3fc"},en=gp.reduce((t,e)=>{const o=e.slice(0,1).toUpperCase()+e.slice(1),n={[`colorPalette${o}Background1`]:Pe[e].shade40,[`colorPalette${o}Background2`]:Pe[e].shade30,[`colorPalette${o}Background3`]:Pe[e].primary,[`colorPalette${o}Foreground1`]:Pe[e].tint30,[`colorPalette${o}Foreground2`]:Pe[e].tint40,[`colorPalette${o}Foreground3`]:Pe[e].tint20,[`colorPalette${o}BorderActive`]:Pe[e].tint30,[`colorPalette${o}Border1`]:Pe[e].primary,[`colorPalette${o}Border2`]:Pe[e].tint20};return Object.assign(t,n)},{});en.colorPaletteRedForeground3=Pe.red.tint30;en.colorPaletteRedBorder2=Pe.red.tint30;en.colorPaletteGreenForeground3=Pe.green.tint40;en.colorPaletteGreenBorder2=Pe.green.tint40;en.colorPaletteDarkOrangeForeground3=Pe.darkOrange.tint30;en.colorPaletteDarkOrangeBorder2=Pe.darkOrange.tint30;en.colorPaletteRedForegroundInverted=Pe.red.primary;en.colorPaletteGreenForegroundInverted=Pe.green.primary;en.colorPaletteYellowForegroundInverted=Pe.yellow.shade30;const xd=bp.reduce((t,e)=>{const o=e.slice(0,1).toUpperCase()+e.slice(1),n={[`colorPalette${o}Background2`]:Vn[e].shade30,[`colorPalette${o}Foreground2`]:Vn[e].tint40,[`colorPalette${o}BorderActive`]:Vn[e].tint30};return Object.assign(t,n)},{});xd.colorPaletteDarkRedBackground2=Vn.darkRed.shade20;xd.colorPalettePlumBackground2=Vn.plum.shade20;const E$={...en,...xd},Qn=Object.entries(Ht).reduce((t,[e,o])=>{const n=e.slice(0,1).toUpperCase()+e.slice(1),r={[`colorStatus${n}Background1`]:Be[o].shade40,[`colorStatus${n}Background2`]:Be[o].shade30,[`colorStatus${n}Background3`]:Be[o].primary,[`colorStatus${n}Foreground1`]:Be[o].tint30,[`colorStatus${n}Foreground2`]:Be[o].tint40,[`colorStatus${n}Foreground3`]:Be[o].tint20,[`colorStatus${n}BorderActive`]:Be[o].tint30,[`colorStatus${n}ForegroundInverted`]:Be[o].shade10,[`colorStatus${n}Border1`]:Be[o].primary,[`colorStatus${n}Border2`]:Be[o].tint20};return Object.assign(t,r)},{});Qn.colorStatusDangerBackground3Hover=Be[Ht.danger].shade10;Qn.colorStatusDangerBackground3Pressed=Be[Ht.danger].shade20;Qn.colorStatusDangerForeground3=Be[Ht.danger].tint40;Qn.colorStatusDangerBorder2=Be[Ht.danger].tint30;Qn.colorStatusSuccessForeground3=Be[Ht.success].tint40;Qn.colorStatusSuccessBorder2=Be[Ht.success].tint40;Qn.colorStatusWarningForegroundInverted=Be[Ht.warning].shade20;const O$=F$(Bp),z$=t=>({colorNeutralForeground1:ce,colorNeutralForeground1Hover:ce,colorNeutralForeground1Pressed:ce,colorNeutralForeground1Selected:ce,colorNeutralForeground2:m[84],colorNeutralForeground2Hover:ce,colorNeutralForeground2Pressed:ce,colorNeutralForeground2Selected:ce,colorNeutralForeground2BrandHover:t[100],colorNeutralForeground2BrandPressed:t[90],colorNeutralForeground2BrandSelected:t[100],colorNeutralForeground3:m[68],colorNeutralForeground3Hover:m[84],colorNeutralForeground3Pressed:m[84],colorNeutralForeground3Selected:m[84],colorNeutralForeground3BrandHover:t[100],colorNeutralForeground3BrandPressed:t[90],colorNeutralForeground3BrandSelected:t[100],colorNeutralForeground4:m[60],colorNeutralForeground5:m[68],colorNeutralForeground5Hover:ce,colorNeutralForeground5Pressed:ce,colorNeutralForeground5Selected:ce,colorNeutralForegroundDisabled:m[36],colorNeutralForegroundInvertedDisabled:yt[40],colorBrandForegroundLink:t[100],colorBrandForegroundLinkHover:t[110],colorBrandForegroundLinkPressed:t[90],colorBrandForegroundLinkSelected:t[100],colorNeutralForeground2Link:m[84],colorNeutralForeground2LinkHover:ce,colorNeutralForeground2LinkPressed:ce,colorNeutralForeground2LinkSelected:ce,colorCompoundBrandForeground1:t[100],colorCompoundBrandForeground1Hover:t[110],colorCompoundBrandForeground1Pressed:t[90],colorBrandForeground1:t[100],colorBrandForeground2:t[110],colorBrandForeground2Hover:t[130],colorBrandForeground2Pressed:t[160],colorNeutralForeground1Static:m[14],colorNeutralForegroundStaticInverted:ce,colorNeutralForegroundInverted:m[14],colorNeutralForegroundInvertedHover:m[14],colorNeutralForegroundInvertedPressed:m[14],colorNeutralForegroundInvertedSelected:m[14],colorNeutralForegroundInverted2:m[14],colorNeutralForegroundOnBrand:ce,colorNeutralForegroundInvertedLink:ce,colorNeutralForegroundInvertedLinkHover:ce,colorNeutralForegroundInvertedLinkPressed:ce,colorNeutralForegroundInvertedLinkSelected:ce,colorBrandForegroundInverted:t[80],colorBrandForegroundInvertedHover:t[70],colorBrandForegroundInvertedPressed:t[60],colorBrandForegroundOnLight:t[80],colorBrandForegroundOnLightHover:t[70],colorBrandForegroundOnLightPressed:t[50],colorBrandForegroundOnLightSelected:t[60],colorNeutralBackground1:m[16],colorNeutralBackground1Hover:m[24],colorNeutralBackground1Pressed:m[12],colorNeutralBackground1Selected:m[22],colorNeutralBackground2:m[12],colorNeutralBackground2Hover:m[20],colorNeutralBackground2Pressed:m[8],colorNeutralBackground2Selected:m[18],colorNeutralBackground3:m[8],colorNeutralBackground3Hover:m[16],colorNeutralBackground3Pressed:m[4],colorNeutralBackground3Selected:m[14],colorNeutralBackground4:m[4],colorNeutralBackground4Hover:m[12],colorNeutralBackground4Pressed:Yi,colorNeutralBackground4Selected:m[10],colorNeutralBackground5:Yi,colorNeutralBackground5Hover:m[8],colorNeutralBackground5Pressed:m[2],colorNeutralBackground5Selected:m[6],colorNeutralBackground6:m[20],colorNeutralBackground7:"#00000000",colorNeutralBackground7Hover:m[10],colorNeutralBackground7Pressed:m[4],colorNeutralBackground7Selected:"#00000000",colorNeutralBackground8:m[16],colorNeutralBackgroundInverted:ce,colorNeutralBackgroundInvertedHover:m[96],colorNeutralBackgroundInvertedPressed:m[88],colorNeutralBackgroundInvertedSelected:m[92],colorNeutralBackgroundStatic:m[24],colorNeutralBackgroundAlpha:Kw[50],colorNeutralBackgroundAlpha2:Xw[70],colorSubtleBackground:"transparent",colorSubtleBackgroundHover:m[22],colorSubtleBackgroundPressed:m[18],colorSubtleBackgroundSelected:m[20],colorSubtleBackgroundLightAlphaHover:_h[80],colorSubtleBackgroundLightAlphaPressed:_h[50],colorSubtleBackgroundLightAlphaSelected:"transparent",colorSubtleBackgroundInverted:"transparent",colorSubtleBackgroundInvertedHover:Zt[10],colorSubtleBackgroundInvertedPressed:Zt[30],colorSubtleBackgroundInvertedSelected:Zt[20],colorTransparentBackground:"transparent",colorTransparentBackgroundHover:"transparent",colorTransparentBackgroundPressed:"transparent",colorTransparentBackgroundSelected:"transparent",colorNeutralBackgroundDisabled:m[8],colorNeutralBackgroundDisabled2:m[16],colorNeutralBackgroundInvertedDisabled:yt[10],colorNeutralStencil1:m[34],colorNeutralStencil2:m[20],colorNeutralStencil1Alpha:yt[10],colorNeutralStencil2Alpha:yt[5],colorBackgroundOverlay:Zt[50],colorScrollbarOverlay:yt[60],colorBrandBackground:t[70],colorBrandBackgroundHover:t[80],colorBrandBackgroundPressed:t[40],colorBrandBackgroundSelected:t[60],colorCompoundBrandBackground:t[100],colorCompoundBrandBackgroundHover:t[110],colorCompoundBrandBackgroundPressed:t[90],colorBrandBackgroundStatic:t[80],colorBrandBackground2:t[20],colorBrandBackground2Hover:t[40],colorBrandBackground2Pressed:t[10],colorBrandBackground3Static:t[60],colorBrandBackground4Static:t[40],colorBrandBackgroundInverted:ce,colorBrandBackgroundInvertedHover:t[160],colorBrandBackgroundInvertedPressed:t[140],colorBrandBackgroundInvertedSelected:t[150],colorNeutralCardBackground:m[20],colorNeutralCardBackgroundHover:m[24],colorNeutralCardBackgroundPressed:m[18],colorNeutralCardBackgroundSelected:m[22],colorNeutralCardBackgroundDisabled:m[8],colorNeutralStrokeAccessible:m[68],colorNeutralStrokeAccessibleHover:m[74],colorNeutralStrokeAccessiblePressed:m[70],colorNeutralStrokeAccessibleSelected:t[100],colorNeutralStroke1:m[40],colorNeutralStroke1Hover:m[46],colorNeutralStroke1Pressed:m[42],colorNeutralStroke1Selected:m[44],colorNeutralStroke2:m[32],colorNeutralStroke3:m[24],colorNeutralStroke4:m[24],colorNeutralStroke4Hover:m[18],colorNeutralStroke4Pressed:m[14],colorNeutralStroke4Selected:m[24],colorNeutralStrokeSubtle:m[4],colorNeutralStrokeOnBrand:m[16],colorNeutralStrokeOnBrand2:ce,colorNeutralStrokeOnBrand2Hover:ce,colorNeutralStrokeOnBrand2Pressed:ce,colorNeutralStrokeOnBrand2Selected:ce,colorBrandStroke1:t[100],colorBrandStroke2:t[50],colorBrandStroke2Hover:t[50],colorBrandStroke2Pressed:t[30],colorBrandStroke2Contrast:t[50],colorCompoundBrandStroke:t[100],colorCompoundBrandStrokeHover:t[110],colorCompoundBrandStrokePressed:t[90],colorNeutralStrokeDisabled:m[26],colorNeutralStrokeDisabled2:m[24],colorNeutralStrokeInvertedDisabled:yt[40],colorTransparentStroke:"transparent",colorTransparentStrokeInteractive:"transparent",colorTransparentStrokeDisabled:"transparent",colorNeutralStrokeAlpha:yt[10],colorNeutralStrokeAlpha2:yt[20],colorStrokeFocus1:Yi,colorStrokeFocus2:ce,colorNeutralShadowAmbient:"rgba(0,0,0,0.24)",colorNeutralShadowKey:"rgba(0,0,0,0.28)",colorNeutralShadowAmbientLighter:"rgba(0,0,0,0.12)",colorNeutralShadowKeyLighter:"rgba(0,0,0,0.14)",colorNeutralShadowAmbientDarker:"rgba(0,0,0,0.40)",colorNeutralShadowKeyDarker:"rgba(0,0,0,0.48)",colorBrandShadowAmbient:"rgba(0,0,0,0.30)",colorBrandShadowKey:"rgba(0,0,0,0.25)"}),M$=t=>{const e=z$(t);return{...vp,...kp,...wp,...Sp,...$p,...Cp,...xp,..._p,...yp,...mp,...e,...E$,...Qn,...Ca(e.colorNeutralShadowAmbient,e.colorNeutralShadowKey),...Ca(e.colorBrandShadowAmbient,e.colorBrandShadowKey,"Brand")}},L$=M$(Bp);kd.define(D5);Sd.define(Uw);rp.define(ek);tw.define(ew);hp.define(xw);up.define(bw);kk.define(gk);gs.define(xk);_t.define(Mk);uw.define(dw);$d.define(iw);Uk.define(Vk);Wk.define(Xk);Z0.define(M5);ss.define(C5);Si.define(Gw);ok.define(ik);h5.define(u5);function H$(t){const e=t.trim().replace(/^#/,""),o=e.length===3?e.split("").map(r=>r+r).join(""):e,n=Number.parseInt(o,16);return!Number.isFinite(n)||o.length!==6?[15,108,189]:[n>>16&255,n>>8&255,n&255]}function Ri(t){return`#${t.map(e=>Math.round(Math.min(255,Math.max(0,e))).toString(16).padStart(2,"0")).join("")}`}function Bs(t,e,o){return[0,1,2].map(n=>t[n]*(1-o)+e[n]*o)}function Ch(t){const e=t.map(o=>{const n=o/255;return n<=.03928?n/12.92:((n+.055)/1.055)**2.4});return .2126*e[0]+.7152*e[1]+.0722*e[2]}function Ap(t,e){const o=H$(t),n=Ch(o);let r=o;!e&&n>.42&&(r=Bs(o,[0,0,0],.34)),e&&n<.12&&(r=Bs(o,[255,255,255],.34));const s=Bs(r,e?[255,255,255]:[0,0,0],.12),i=Bs(r,e?[255,255,255]:[0,0,0],.22),a=Bs(r,e?[32,33,38]:[255,255,255],e?.82:.88),[l,d,c]=r;return{main:Ri(r),hover:Ri(s),pressed:Ri(i),soft:`rgba(${l}, ${d}, ${c}, ${e?.16:.1})`,ring:`rgba(${l}, ${d}, ${c}, ${e?.3:.2})`,onAccent:Ch(r)>.55?"#1b1b1f":"#ffffff",tint:Ri(a)}}function D$(t){const e=document.documentElement;e.style.setProperty("--accent",t.main),e.style.setProperty("--accent-hover",t.hover),e.style.setProperty("--accent-pressed",t.pressed),e.style.setProperty("--accent-soft",t.soft),e.style.setProperty("--accent-ring",t.ring),e.style.setProperty("--accent-on",t.onAccent),e.style.setProperty("--accent-tint",t.tint)}function R$(t,e){const o=t?L$:O$,n=e??Ap("#0f6cbd",t);Bw({...o,colorBrandBackground:n.main,colorBrandBackgroundHover:n.hover,colorBrandBackgroundPressed:n.pressed,colorBrandBackgroundSelected:n.hover,colorBrandBackground2:n.tint,colorBrandBackground2Hover:n.ring,colorBrandBackground2Pressed:n.ring,colorBrandForeground1:n.main,colorBrandForeground2:n.hover,colorBrandForeground2Hover:n.hover,colorBrandForeground2Pressed:n.pressed,colorBrandForegroundLink:n.main,colorBrandForegroundLinkHover:n.hover,colorBrandForegroundLinkPressed:n.pressed,colorBrandForegroundLinkSelected:n.main,colorBrandForegroundOnLight:n.main,colorBrandForegroundOnLightHover:n.hover,colorBrandForegroundOnLightPressed:n.pressed,colorBrandStroke1:n.main,colorBrandStroke2:n.main,colorBrandStroke2Hover:n.hover,colorBrandStroke2Pressed:n.pressed,colorCompoundBrandBackground:n.main,colorCompoundBrandBackgroundHover:n.hover,colorCompoundBrandBackgroundPressed:n.pressed,colorCompoundBrandForeground1:n.main,colorCompoundBrandForeground1Hover:n.hover,colorCompoundBrandForeground1Pressed:n.pressed,colorCompoundBrandStroke:n.main,colorCompoundBrandStrokeHover:n.hover,colorCompoundBrandStrokePressed:n.pressed,fontFamilyBase:'"Segoe UI Variable Text", "Segoe UI Variable", "Segoe UI", "Microsoft YaHei UI", system-ui, sans-serif'})}const Pp=12,Ip="{title}_{bvid}_{owner}_{page}.mp4",Tp="{title}_{bvid}_{owner}",Np="{name}_{id}",V$="{title} {bvid} {aid} {owner} {ownerMid} {page} {part} {quality} {cid}",Bh="{title} {bvid} {aid} {owner} {ownerMid} / {name} {id} {kind}",Fp=[{value:"auto",label:"自动最高"},{value:"360",label:"360P"},{value:"480",label:"480P"},{value:"720",label:"720P"},{value:"1080",label:"1080P"},{value:"1080+",label:"1080P+"},{value:"4k",label:"4K"}],U$={auto:"自动最高",360:"360P",480:"480P",720:"720P",1080:"1080P","1080+":"1080P+","4k":"4K"},j$=[{value:"avc",label:"AVC"},{value:"hevc",label:"HEVC"},{value:"av1",label:"AV1"}],W$=[{value:"system",label:"跟随系统"},{value:"dark",label:"深色"},{value:"light",label:"浅色"}],q$=[{value:"system",label:"自动"},{value:"custom",label:"手动"}],G$=["#FFB900","#FF8C00","#F7630C","#CA5010","#DA3B01","#EF6950","#D13438","#FF4343","#E74856","#E81123","#EA005E","#C30052","#E3008C","#BF0077","#C239B3","#9A0089","#0078D4","#0063B1","#8E8CD8","#6B69D6","#8764B8","#744DA9","#B146C2","#881798","#0099BC","#2D7D9A","#00B7C3","#038387","#00B294","#018574","#00CC6A","#10893E","#0078D7","#B4009E","#5C2D91","#008272","#567C73","#486860","#498205","#107C10","#FFC000","#00BCF2","#7FBA00","#F25022","#647C64","#525E54","#847545","#7E735F","#BAD80A","#00A4EF","#C50F1F","#03787C","#A4262C","#004578"],K$=[{key:"download",label:"下载",icon:"download"},{key:"queue",label:"任务队列",icon:"queue"},{key:"settings",label:"设置",icon:"settings"}],Us=um,X$=H("download"),Qo=H("system"),Er=H("system"),Pr=H("#0f6cbd"),Ir=H([]),Ep=H(!1),_d=H("#0f6cbd"),Op="bili-dl.appearance.v1",Cd=9;function zp(){if(!de)return{};try{const t=localStorage.getItem(Op);if(!t)return{};const e=JSON.parse(t);return e&&typeof e=="object"?e:{}}catch{return{}}}function J$(t){if(de)try{localStorage.setItem(Op,JSON.stringify(t))}catch{}}function Mp(t){(t.themeMode==="system"||t.themeMode==="dark"||t.themeMode==="light")&&(Qo.value=t.themeMode),Er.value="custom",as(t.customAccent)&&(Pr.value=t.customAccent.toLowerCase()),Array.isArray(t.recentAccents)&&(Ir.value=t.recentAccents.filter(as).slice(0,Cd).map(e=>e.toLowerCase()))}de&&Mp(zp());const xc=H(!1),rl=H(""),bn=H("video"),ai=H("auto"),Zn=H(2),wr=H(256),Bd=H(Math.floor((navigator.deviceMemory||8)*1024*.2)),_i=H(!1),Lp=H(!1),Ci=H("./download"),sl=H(Ip),il=H(Tp),al=H(Np),bt=H(!1),Vr=H([]),_c=H(""),et=H(""),Ba=H({}),Sn=H(!1),is=H(2636),xn=H(""),zn=H(""),Aa=H(""),Or=H(!1),go=H({isLogin:!1}),Ad=H(!1),jt=H({image:"",url:"",message:"",status:"idle"}),Pa=H(0),Y$=ue(()=>Pa.value>0);function Q$(){Pa.value+=1}function Z$(){Pa.value=Math.max(0,Pa.value-1)}const Pd=H(!1),Id=H([]),Hp=H(0),Td=H(!1);function e3(t,e){t.length&&(Id.value=t,Hp.value=e,Td.value=!1,Pd.value=!0)}async function t3(){const t=[...Id.value],e=Td.value;Pd.value=!1,await rg(t,e)}const Nd=H(!1);function Dp(){if(bt.value){Nd.value=!0;return}Rp()}async function Rp(){Nd.value=!1;try{await ye("shutdown_app")}catch{}}const js=H(!1),ll=H("input"),lo=H(null),Tr=H(""),Bi=H(null);let Ts=0;const An=H(new Set),$r=H({}),li=H({}),zt=H(new Set),xt=H({}),Sr=H({}),ci=H({}),xr=H(new Set),Nr=H(new Set);let di=[],Ho=null;const vn=H("auto"),_o=H(["avc","hevc","av1"]),Ia=H([]),Ie=H([]);let Vp=!1;mn(Ie,t=>{if(Vp)for(const e of t)ye("upsert_download_queue",{task:{...e,args:JSON.stringify(e.args||[]),files:JSON.stringify(e.files||[]),items:JSON.stringify(e.items||[])}})},{deep:!0});const ui=ue(()=>Qo.value==="system"?Ep.value:Qo.value==="dark"),Up=ue(()=>!de&&Er.value==="system"?_d.value:Pr.value),Ta=ue(()=>Ap(Up.value,ui.value)),o3=ue(()=>ll.value==="result"&&lo.value!==null),jp=ue(()=>!Number.isFinite(wr.value)||wr.value<0||wr.value>Bd.value);let Wp=!1,Cc=!0,Vi;const n3=ue(()=>{var t;return((t=lo.value)==null?void 0:t.kind)==="video"}),ms=ue(()=>{var t;return((t=lo.value)==null?void 0:t.kind)==="video"?lo.value:null}),Tn=ue(()=>{var t;return((t=lo.value)==null?void 0:t.kind)==="list"?lo.value:null}),r3=ue(()=>{var e;const t=new Map;for(const o of((e=Tn.value)==null?void 0:e.items)||[])t.set(o.index,o);return t}),s3=ue(()=>Ie.value.filter(t=>t.status==="running"||t.status==="queued").length),i3=ue(()=>Ie.value.filter(t=>t.status==="done").length),a3=ue(()=>Ie.value.length?Math.round(Ie.value.reduce((t,e)=>t+e.progress,0)/Ie.value.length):0),Fd=ue(()=>_o.value.map(t=>t.toUpperCase()).join(" → "));let Ur=[],Ws;function he(t){_c.value=t,Ws&&window.clearTimeout(Ws),Ws=window.setTimeout(()=>_c.value="",2800)}function me(t,e){Vr.value.push({level:t,text:e}),Vr.value.length>80&&Vr.value.splice(0,Vr.value.length-80)}function Ed(t){return U$[t]||t.toUpperCase()}function l3(t){return["auto",...t.qualities.filter(e=>e!=="auto")]}function c3(t){const e=new Set(["auto"]);for(const o of t.pages)for(const n of o.qualities)n!=="auto"&&e.add(n);return[...e]}function d3(t){return[...new Set(t.codecs)]}function u3(t){const e=new Set;for(const o of t.pages)for(const n of o.codecs)e.add(n);return[...e]}function h3(t){var e;return((e=j$.find(o=>o.value===t))==null?void 0:e.label)||t.toUpperCase()}function f3(t){const e=Math.floor(t/60),o=Math.floor(t%60);return`${e}:${String(o).padStart(2,"0")}`}function p3(t){const e=new Date(t),o=n=>String(n).padStart(2,"0");return`${e.getFullYear()}-${o(e.getMonth()+1)}-${o(e.getDate())} ${o(e.getHours())}:${o(e.getMinutes())}`}async function qp(){try{const t=await ye("list_inspect_history",{limit:Pp});Ia.value=t.map(e=>{if(e.owner||!e.result)return e;try{const o=JSON.parse(e.result);if(o.owner)return{...e,owner:o.owner}}catch{}return e})}catch(t){me("warn",`读取历史记录失败：${t}`)}}async function Bc(t){Ia.value=[t,...Ia.value.filter(e=>e.bvid!==t.bvid)].slice(0,Pp);try{await ye("push_inspect_history",{entry:t})}catch(e){me("warn",`保存历史记录失败：${e}`)}}function g3(t){const e=t.kind==="user"||t.kind==="video"||t.kind==="series"?t.kind:"season";e!==bn.value&&(bn.value=e),Bi.value=t.kind,rl.value=t.input,Tr.value=t.input;let o=!1;if(t.result)try{ng(JSON.parse(t.result)),o=!0,me("info","已从本地缓存恢复，正在后台更新…")}catch{}Ld({silent:o})}let Qi,Ac="",Gp=0,Zi=!1;async function Od(){try{go.value=await ye("auth_status")}catch(t){go.value={isLogin:!1},me("warn",`读取登录态失败：${t}`)}}async function Kp(){go.value.isLogin||!go.value.hasCredentials||(me("warn","登录凭据已失效，请重新扫码登录"),he("登录已失效，请重新扫码登录"),zd())}async function b3(){if(!go.value.isLogin||!go.value.mid)return zd();if(de){window.open(`https://space.bilibili.com/${go.value.mid}`,"_blank","noopener");return}try{await ye("open_user_space",{mid:go.value.mid})}catch(t){he(`打开主页失败：${t}`)}}async function v3(){try{await ye("auth_logout"),go.value={isLogin:!1},he("已退出登录"),me("success","已退出登录，本地 Cookie 已清除")}catch(t){he(`退出登录失败：${t}`),me("error",`退出登录失败：${t}`)}}async function m3(t,e){if(!t||!e)return he("文件信息缺失，无法打开");if(de){const o=`/files/${e.split(/[\\/]/).map(encodeURIComponent).join("/")}`;window.open(o,"_blank","noopener");return}try{await ye("open_video_file",{dir:t,rel:e})}catch(o){he(`打开视频失败：${o}`)}}async function y3(t,e){if(!t||!e)return he("文件信息缺失，无法打开目录");try{await ye("show_in_folder",{dir:t,rel:e})}catch(o){he(`打开目录失败：${o}`)}}function Kr(){Qi&&window.clearInterval(Qi),Qi=void 0,Zi=!1}async function Xp(){Kr(),Ad.value=!0,jt.value={image:"",url:"",message:"正在生成二维码…",status:"loading"};try{const t=await ye("auth_qr_start");Ac=t.key,jt.value={image:t.qrDataUrl,url:t.url,message:"请用 B 站 App 扫码，并在手机上确认",status:"pending"},Gp=Date.now()+18e4,Qi=window.setInterval(()=>void w3(),2e3)}catch(t){jt.value={...jt.value,message:`二维码获取失败：${t}`,status:"failed"}}}function zd(){Xp()}function Jp(){Ad.value=!1,Kr()}function k3(){Xp()}async function w3(){if(!(Zi||!Ac)){if(Date.now()>Gp){Kr(),jt.value={...jt.value,message:"二维码已过期，请刷新",status:"expired"};return}Zi=!0;try{const t=await ye("auth_qr_poll",{key:Ac});t.status==="success"?(Jp(),await Od(),he("登录成功"),me("success","B 站扫码登录成功")):t.status==="scanned"?jt.value={...jt.value,message:"已扫描，请在手机上确认…",status:"scanned"}:t.status==="expired"?(Kr(),jt.value={...jt.value,message:"二维码已失效，请刷新",status:"expired"}):t.status==="failed"&&(Kr(),jt.value={...jt.value,message:"扫码成功但未获取到 Cookie，请刷新重试",status:"failed"})}catch{}finally{Zi=!1}}}function $3(t){const e=new Set(An.value);e.has(t)?e.delete(t):e.add(t),An.value=e}function Yp(){var e;const t=((e=ms.value)==null?void 0:e.pages)||[];return t.length>0&&t.every(o=>An.value.has(o.page))}function S3(){var e;const t=((e=ms.value)==null?void 0:e.pages)||[];t.length&&(An.value=Yp()?new Set:new Set(t.map(o=>o.page)))}function Qp(){var e;return(((e=ms.value)==null?void 0:e.pages)||[]).filter(o=>An.value.has(o.page)).map(o=>o.page)}function x3(t){const e=new Set(zt.value);e.has(t)?e.delete(t):e.add(t),zt.value=e}function Zp(){var e;const t=((e=Tn.value)==null?void 0:e.items)||[];return t.length>0&&t.every(o=>zt.value.has(o.index))}function _3(){const t=Tn.value;if(!t||!t.items.length)return;if(Zp()){zt.value=new Set;return}zt.value=new Set(t.items.map(o=>o.index));const e={...xt.value};for(const o of t.items)(!e[o.index]||e[o.index].size===0)&&(e[o.index]=new Set(o.pages.map(n=>n.page)));xt.value=e}function Na(t){const e=r3.value.get(t);if(!e)return!1;if(!e.pages.length)return!0;const o=xt.value[t];return o?e.pages.every(n=>o.has(n.page)):!1}function C3(t){var i;const e=(i=Tn.value)==null?void 0:i.items.find(a=>a.index===t);if(!e)return;const o=Na(t),n=new Set(o?[]:e.pages.map(a=>a.page)),r={...xt.value,[t]:n};xt.value=r;const s=new Set(zt.value);o?s.delete(t):s.add(t),zt.value=s}function B3(t,e){const o=xt.value[t]||new Set,n=new Set(o);n.has(e)?n.delete(e):n.add(e),xt.value={...xt.value,[t]:n};const r=new Set(zt.value);n.size===0?r.delete(t):r.add(t),zt.value=r}function eg(){const t=Tn.value;if(!t)return"";const e=t.items.filter(n=>zt.value.has(n.index));return e.length===t.items.length&&e.every(n=>Na(n.index))?"":e.map(n=>{if(!n.pages.length)return String(n.index);const r=xt.value[n.index]||new Set;return r.size===0?null:Na(n.index)?String(n.index):`${n.index}(${[...r].sort((s,i)=>s-i).join(",")})`}).filter(Boolean).join(",")}async function A3(){if(!Tn.value)return;const e=[...new Set(di)].filter(o=>!Nr.value.has(o)&&!xr.value.has(o));if(di=[],!!e.length){for(const o of e)xr.value.add(o);try{const o=await ye("inspect_items",{bvids:e}),n=new Map(o.map(a=>[a.bvid,a])),r=lo.value;if((r==null?void 0:r.kind)!=="list")return;let s=!1;const i=r.items.map(a=>{const l=n.get(a.bvid);return l?(s=!0,{...a,pic:l.pic||a.pic,duration:l.duration||a.duration,sizeMB:l.sizeMB||a.sizeMB||0,pages:l.pages}):a});s&&(lo.value={...r,items:i});for(const a of i){if(!n.has(a.bvid)||!a.pages.length)continue;const l=xt.value[a.index];(!l||l.size===0)&&(xt.value[a.index]=new Set(a.pages.map(d=>d.page)))}for(const a of o)Nr.value.add(a.bvid)}catch(o){me("warn",`加载列表项详情失败：${o}`)}finally{for(const o of e)xr.value.delete(o)}}}let No=null;const Fa=new Map;function P3(){return No||typeof IntersectionObserver>"u"||(No=new IntersectionObserver(t=>{for(const e of t){if(!e.isIntersecting)continue;const o=Fa.get(e.target);o&&tg(o),No==null||No.unobserve(e.target),Fa.delete(e.target)}},{rootMargin:"200px"})),No}function I3(t,e){if(!e||Nr.value.has(e))return;const o=P3();o&&(Fa.set(t,e),o.observe(t))}function T3(t){No==null||No.unobserve(t),Fa.delete(t)}function tg(t){!t||Nr.value.has(t)||xr.value.has(t)||(di.push(t),Ho&&clearTimeout(Ho),Ho=setTimeout(()=>{Ho=null,A3()},120))}function N3(t){t!==bn.value&&(bn.value=t,og())}function og(){Ts++,js.value=!1,ll.value="input",rl.value="",lo.value=null,Tr.value="",Bi.value=null,An.value=new Set,$r.value={},li.value={},zt.value=new Set,xt.value={},Sr.value={},ci.value={},Nr.value=new Set,xr.value=new Set,di=[],Ho&&(clearTimeout(Ho),Ho=null)}function F3(){!lo.value||!Tr.value||Ld({source:Tr.value})}function Md(t,e){var o;return t==="video"?((o=e.match(/BV[0-9A-Za-z]{10}/))==null?void 0:o[0])||e:`${t}:${e}`}function ng(t){if(ll.value="result",lo.value=t,Bi.value=t.kind==="video"?"video":t.source,An.value=new Set,$r.value={},li.value={},zt.value=new Set,xt.value={},Sr.value={},ci.value={},Nr.value=new Set,xr.value=new Set,di=[],Ho&&(clearTimeout(Ho),Ho=null),t.kind==="video"){An.value=new Set(t.pages.map(e=>e.page));for(const e of t.pages)$r.value[e.page]="auto",li.value[e.page]=""}else{zt.value=new Set(t.items.map(r=>r.index));const e={},o={},n={};for(const r of t.items)e[r.index]=new Set(r.pages.map(s=>s.page)),o[r.index]="auto",n[r.index]="";xt.value=e,Sr.value=o,ci.value=n}}async function Ld(t){var s;const e=((s=t==null?void 0:t.source)==null?void 0:s.trim())||rl.value.trim();if(!e){const i=bn.value==="video"?"视频链接或 BV 号":bn.value==="user"?"UP 主链接或 UID":bn.value==="series"?"视频列表链接或 series_id":"合集链接或 season_id";return he(`请先输入${i}`)}if(js.value&&!(t!=null&&t.silent))return;const o=!!(t!=null&&t.silent),n=Bi.value??bn.value,r=++Ts;js.value=!0,Tr.value=e;try{const i=await ye("inspect_video",{target:e,kind:n});if(r!==Ts)return;if(ng(i),i.kind==="video")Bc({input:e,title:i.title,bvid:i.bvid,owner:i.owner,at:Date.now(),kind:"video",result:JSON.stringify(i)});else{const a=i.source;Bc({input:e,title:i.name,bvid:Md(a,e),owner:i.owner,at:Date.now(),kind:a,result:JSON.stringify(i)})}me("success",`解析完成：${i.kind==="video"?i.title:i.name}`)}catch(i){if(r!==Ts)return;if(o)me("warn",`后台刷新失败，继续使用缓存数据：${i}`);else{const a=String(i);he(a.includes("没找到")?"没找到":"解析失败"),me("error",`解析失败：${a}`)}}finally{r===Ts&&(js.value=!1)}}function cl(t,e){bt.value=!0,et.value=t.id,t.status="running",t.detail="正在解析…",Vr.value=[],me("info",`开始下载：${t.title}`);const o=go.value.isLogin?[...e]:[...e,"--guest"];return ye("run_cli",{args:o,runId:t.id}).catch(n=>{bt.value=!1,me("error",String(n)),t.status="failed",t.detail=String(n),he("启动下载失败")})}function Ai(t,e,o,n,r){const s=`task-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,i=bt.value,a={id:s,title:e,bvid:o,quality:n,codec:r,status:i?"queued":"running",progress:0,detail:i?"排队中…":"正在解析…",args:[...t],files:[],items:[]};return Ie.value=[a,...Ie.value],i?(me("info",`已加入队列：${e}`),he("已加入下载队列"),Promise.resolve()):cl(a,t)}function hi(){if(!bt.value)for(let t=Ie.value.length-1;t>=0;t--){const e=Ie.value[t];if(e.status==="queued"){cl(e,e.args);return}}}function E3(){const t=ms.value;if(!t)return he("请先解析视频");const e=Qp();if(!e.length)return he("请选择视频");const o=["video",t.bvid,"-p",e.join(",")];vn.value!=="auto"&&o.push("-q",vn.value),_o.value.length&&o.push("-dc",..._o.value),o.push("--concurrency",String(Zn.value)),_i.value&&o.push("-f");const n=vn.value==="auto"?"自动最高":vn.value.toUpperCase();Ai(o,t.title,t.bvid,n,Fd.value)}function O3(t){const e=ms.value;if(!e)return;const o=$r.value[t.page]&&$r.value[t.page]!=="auto"?$r.value[t.page]:"",n=li.value[t.page],r=n?[n]:[..._o.value],s=["video",e.bvid,"-p",String(t.page)];o&&s.push("-q",o),r.length&&s.push("-dc",...r),s.push("--concurrency",String(Zn.value)),_i.value&&s.push("-f");const i=o?Ed(o):"自动最高";Ai(s,`${e.title} · P${t.page}`,e.bvid,i,r.map(a=>a.toUpperCase()).join(" → "))}function z3(){const t=Tn.value;if(!t)return he("请先解析");const e=eg();if(!e&&zt.value.size===0)return he("请选择视频");if(e.startsWith(","))return he("请至少选择一个分 P");const o=Tr.value;if(!o)return he("请先解析");const n=[t.source,o];e&&n.push("-p",e),vn.value!=="auto"&&n.push("-q",vn.value),_o.value.length&&n.push("-dc",..._o.value),n.push("--concurrency",String(Zn.value)),_i.value&&n.push("-f"),Lp.value&&n.push("--all-pages");const r=vn.value==="auto"?"自动最高":vn.value.toUpperCase();Ai(n,t.name,Md(t.source,o),r,Fd.value)}function M3(t){const e=Tn.value,o=e==null?void 0:e.items.find(c=>c.index===t);if(!e||!o)return;const n=[...xt.value[t]||new Set].sort((c,p)=>c-p),r=!o.pages.length;if(!n.length&&!r)return he("该项未选择分 P");const s=Sr.value[t]&&Sr.value[t]!=="auto"?Sr.value[t]:"",i=ci.value[t],a=i?[i]:[..._o.value],l=["video",o.bvid];r||l.push("-p",n.join(",")),s&&l.push("-q",s),a.length&&l.push("-dc",...a),l.push("--concurrency",String(Zn.value)),_i.value&&l.push("-f");const d=s?Ed(s):"自动最高";Ai(l,o.title,o.bvid,d,a.map(c=>c.toUpperCase()).join(" → "))}async function L3(t){const e=Ie.value.find(o=>o.id===t);if(!(!e||e.status!=="running"&&e.status!=="queued")){if(e.status==="running"&&et.value===t){et.value="";try{await ye("cancel_cli")}catch(o){me("warn",`暂停时取消进程失败：${o}`)}bt.value=!1}e.status="paused",e.detail="已暂停（可续传）";for(const o of e.items)(o.status==="running"||o.status==="queued")&&(o.status="paused");he("已暂停"),hi()}}async function H3(t){const e=Ie.value.find(o=>o.id===t);if(!(!e||e.status!=="paused")){for(const o of e.items)o.status==="paused"&&(o.status="queued");if(bt.value){e.status="queued",e.detail="排队中…",he("已加入下载队列");return}await cl(e,e.args)}}async function D3(t){const e=Ie.value.find(r=>r.id===t);if(!e)return;bt.value&&et.value===t&&(et.value="",await ye("cancel_cli").catch(()=>{}),bt.value=!1);const n=e.args.includes("-f")?[...e.args]:[...e.args,"-f"];if(e.args=n,e.progress=0,e.files=[],e.items=[],bt.value){e.status="queued",e.detail="排队中…",he("已加入下载队列");return}await cl(e,n)}async function rg(t,e=!1){if(!t.length)return;const o=Ie.value.filter(n=>t.includes(n.id));if(o.some(n=>n.id===et.value)&&(et.value="",await ye("cancel_cli").catch(()=>{}),bt.value=!1),e){const n=[];for(const r of o)if(r.dir)for(const s of r.files)n.push(`${r.dir.replace(/[\\/]+$/,"")}/${s.replace(/^[\\/]+/,"")}`);if(n.length)try{const r=await ye("remove_task_files",{paths:n});r>0&&he(`已删除 ${r} 个文件`)}catch(r){me("warn",`删除文件失败：${r}`)}}if(!bt.value)try{await ye("clean_partial_files")}catch{}Ie.value=Ie.value.filter(n=>!t.includes(n.id)),hi();try{await ye("delete_download_tasks",{ids:t}),he(`已删除 ${o.length} 个任务`)}catch(n){me("error",`删除任务失败：${n}`),he("删除任务失败")}}function sg(t){const e=Ie.value.find(o=>o.id===et.value);if(e)if(t.includes("清晰度")){const o=t.match(/(\d{3,4}x\d{3,4})/);o&&(e.detail=`已选流 ${o[1]}`)}else t.includes("完成：成功")&&(e.status="done",e.progress=100,e.detail="已完成")}function ig(t){let e;try{e=JSON.parse(t)}catch{me("info",t);return}if(e.type==="plan"){const o=Ie.value.find(n=>n.id===et.value);o&&Array.isArray(e.items)&&(o.items=e.items.map(n=>({bvid:n.bvid,page:n.page,title:n.title,pic:n.pic,file:n.file,relPath:n.relPath||n.file,owner:n.owner||"",source:n.source||"video",collectionName:n.collectionName||"",collectionKind:n.collectionKind||"",index:n.index||0,taskId:o.id,status:"queued",progress:0})))}else if(e.type==="item"){const o=Ie.value.find(n=>n.id===et.value);if(o){const n=o.items.find(r=>r.bvid===e.bvid&&r.page===e.page&&r.file===e.file)||o.items.find(r=>r.file===e.file);n&&e.status&&(n.status=e.status==="skipped"?"done":e.status,n.status==="done"&&(n.progress=100))}}else if(e.type==="progress-item"){const o=Ie.value.find(n=>n.id===et.value);if(o&&typeof e.percent=="number"){const n=o.items.find(r=>r.bvid===e.bvid&&r.page===e.page&&r.file===e.file)||o.items.find(r=>r.file===e.file);n&&(n.progress=Math.max(0,Math.min(100,Math.round(e.percent))),e.stage&&(n.stage=e.stage),n.status==="queued"&&(n.status="running"))}}else if(e.type==="log"){const o=e.message||"";me(e.level||"info",o),sg(o)}else if(e.type==="progress"){const o=Ie.value.find(n=>n.id===et.value);o&&e.total&&(o.progress=Math.round((e.current||0)/e.total*100),o.detail=e.label?`正在处理 ${e.current}/${e.total}`:`${o.progress}%`)}else if(e.type==="error"){me("error",e.message||"未知错误"),bt.value=!1;const o=Ie.value.find(n=>n.id===et.value);if(o){o.status="failed",o.detail=e.message||"下载失败";for(const n of o.items)(n.status==="queued"||n.status==="running")&&(n.status="failed")}et.value="",hi()}else if(e.type==="done"){bt.value=!1;const o=Ie.value.find(n=>n.id===et.value);if(o){o.status="done",o.progress=100,o.detail="已完成";for(const n of o.items)n.status!=="failed"&&(n.status="done",n.progress=100);Array.isArray(e.files)&&(o.files=e.files),typeof e.dir=="string"&&e.dir&&(o.dir=e.dir)}et.value="",me("success","任务已完成"),hi()}}function R3(t){const e=["avc","hevc","av1"],n=(Array.isArray(t)?t:typeof t=="string"&&t?[t]:[]).filter(s=>e.includes(s)),r=[...new Set(n)];for(const s of e)r.includes(s)||r.push(s);return r}async function ag(){Cc=!0;try{const t=await ye("read_config");Ba.value=t,typeof t.concurrency=="number"&&(Zn.value=t.concurrency),typeof t.downloadCacheMB=="number"&&(wr.value=t.downloadCacheMB),typeof t.downloadDir=="string"&&(Ci.value=t.downloadDir),typeof t.namingTemplate=="string"&&t.namingTemplate.trim()&&(sl.value=t.namingTemplate),typeof t.multiPageDirTemplate=="string"&&t.multiPageDirTemplate.trim()&&(il.value=t.multiPageDirTemplate),typeof t.collectionDirTemplate=="string"&&t.collectionDirTemplate.trim()&&(al.value=t.collectionDirTemplate),_o.value=R3(t.codec),typeof t.quality=="string"&&t.quality?ai.value=t.quality:typeof t.quality=="number"&&(ai.value=t.quality===0?"auto":String(t.quality)),typeof t.webRemote=="boolean"&&(Sn.value=t.webRemote),typeof t.webPort=="number"&&(is.value=t.webPort),typeof t.webUsername=="string"&&t.webUsername.trim()&&(xn.value=t.webUsername),Or.value=typeof t.webPasswordHash=="string"&&!!t.webPasswordHash,de?Mp(zp()):((t.themeMode==="system"||t.themeMode==="dark"||t.themeMode==="light")&&(Qo.value=t.themeMode),(t.accentMode==="system"||t.accentMode==="custom")&&(Er.value=t.accentMode),as(t.accentColor)&&(Pr.value=t.accentColor.toLowerCase()),Array.isArray(t.recentAccents)&&(Ir.value=t.recentAccents.filter(as).slice(0,Cd).map(e=>e.toLowerCase())))}catch(t){me("warn",`读取配置失败：${t}`)}finally{Wp=!0,Cc=!1}}function as(t){return typeof t=="string"&&/^#[0-9a-f]{6}$/i.test(t)}function Kl(t,e){return t.trim()?t.trim():e}async function dl(t){const e=!!(t!=null&&t.silent),o={...Ba.value,concurrency:Zn.value,quality:ai.value,downloadCacheMB:wr.value,downloadDir:Ci.value,namingTemplate:Kl(sl.value,Ip),multiPageDirTemplate:Kl(il.value,Tp),collectionDirTemplate:Kl(al.value,Np),codec:_o.value};de?(delete o.themeMode,delete o.accentMode,delete o.accentColor,delete o.recentAccents,J$({themeMode:Qo.value,customAccent:Pr.value,recentAccents:[...Ir.value]})):(o.themeMode=Qo.value,o.accentMode=Er.value,o.accentColor=Pr.value,o.recentAccents=[...Ir.value]);try{await ye("save_config",{value:o}),Ba.value=o,e||(he("设置已保存"),me("success",de?"设置已保存，外观偏好存于当前浏览器":"设置已写入 data/config.json"))}catch(n){e||he("保存失败"),me("error",String(n))}}async function lg(){try{const t=await ye("web_remote_status");Sn.value=t.enabled,is.value=t.port,xn.value=t.username,Or.value=t.hasPassword}catch(t){me("warn",`读取 Web 远程设置失败：${t}`)}}async function cg(){try{const t=await ye("web_remote_reset");return Sn.value=!1,is.value=t.port,xn.value="",zn.value="",Aa.value="",Or.value=!1,de||await ye("web_remote_stop").catch(()=>{}),he("已重置 Web 远程账户与全部通行密钥"),me("success",`Web 远程已恢复为未设置状态，清除 ${t.credentialsRemoved??0} 个通行密钥`),!0}catch(t){return he("重置 Web 远程失败"),me("error",`重置 Web 远程失败：${t}`),!1}}async function V3(t){if(t&&(!xn.value.trim()||!Or.value)){Sn.value=!1,he("请先设置远程用户名和密码，再开启 Web 远程");return}try{const e=await ye("web_remote_set_enabled",{enabled:t});Sn.value=e.enabled,he(t?"Web 远程已开启":"Web 远程已关闭"),me("success",`Web 远程已${t?"开启":"关闭"}`)}catch(e){Sn.value=!t,he(t?"开启 Web 远程失败":"关闭 Web 远程失败"),me("error",`切换 Web 远程失败：${e}`)}}async function U3(){if(!xn.value.trim()){await cg();return}if(zn.value){if(zn.value.length<6){he("密码至少 6 位，且不能全是数字");return}if(/^\d+$/.test(zn.value)){he("密码不能全是数字");return}if(zn.value!==Aa.value){he("两次输入的密码不一致");return}}try{const t=await ye("web_remote_save_config",{port:is.value,username:xn.value.trim(),password:zn.value});Sn.value=t.enabled,is.value=t.port,xn.value=t.username,Or.value=t.hasPassword,zn.value="",Aa.value="",he("远程设置已保存"),me("success",`远程设置已保存，端口 ${t.port}`)}catch(t){he("保存远程设置失败"),me("error",String(t))}}function j3(){!Wp||Cc||jp.value||(Vi&&window.clearTimeout(Vi),Vi=window.setTimeout(()=>{Vi=void 0,dl({silent:!0})},180))}mn([Ci,sl,il,al,ai,_o,Zn,wr],j3,{deep:!0});async function W3(){try{const t=await ye("choose_download_dir");if(!t)return;Ci.value=t,he("下载目录已更新")}catch(t){he("当前环境无法选择文件夹"),me("warn",`选择下载目录失败：${t}`)}}function dg(){document.documentElement.dataset.theme=ui.value?"dark":"light",D$(Ta.value),R$(ui.value,Ta.value),de||Us.setTheme(Qo.value==="system"?null:Qo.value).catch(()=>{})}mn([ui,Ta],dg);function q3(t){Qo.value=t,dl({silent:!0})}function G3(t){Er.value=t,dl({silent:!0})}function K3(t){if(!as(t))return;const e=t.toLowerCase();Er.value="custom",Pr.value=e,Ir.value=[e,...Ir.value.filter(o=>o!==e)].slice(0,Cd),dl({silent:!0})}async function ug(){try{const t=await ye("max_download_cache_mb");Number.isFinite(t)&&t>0&&(Bd.value=t)}catch{}}async function Ea(){if(!de)try{const t=await ye("system_accent_color");as(t)&&(_d.value=t.toLowerCase())}catch{}}let po=null;function Pc(t){Ep.value=t.matches}async function X3(t){try{t==="min"&&await Us.minimize(),t==="max"&&await Us.toggleMaximize(),t==="close"&&await Us.close()}catch{}}async function hg(){try{const e=(await ye("list_download_queue")).map(o=>({...o,args:Array.isArray(o.args)?o.args:Ah(o.args),files:Array.isArray(o.files)?o.files:Ah(o.files),items:(Array.isArray(o.items)?o.items:Y3(o.items)).map(n=>({...n,taskId:o.id}))}));Ie.value=e}catch(t){me("warn",`读取下载队列失败：${t}`)}Vp=!0}async function J3(){let t="";if(de)try{const o=await ye("cli_status");o.running&&o.runId&&(t=o.runId)}catch{}const e=t&&Ie.value.some(o=>o.id===t&&o.status==="running");e&&(et.value=t,bt.value=!0);for(const o of Ie.value)if(!(o.id===t&&e)&&(o.status==="running"||o.status==="queued")){o.status="paused",o.detail="已暂停（可续传）";for(const n of o.items)(n.status==="running"||n.status==="queued")&&(n.status="paused")}e&&me("info","已恢复进行中的下载任务")}function Ah(t){if(typeof t!="string"||!t.trim())return[];try{const e=JSON.parse(t);return Array.isArray(e)?e.filter(o=>typeof o=="string"):[]}catch{return[]}}function Y3(t){if(typeof t!="string"||!t.trim())return[];try{const e=JSON.parse(t);return Array.isArray(e)?e.filter(o=>!!o&&typeof o=="object").map(o=>({bvid:String(o.bvid||""),page:Number(o.page)||1,title:String(o.title||""),pic:String(o.pic||""),file:String(o.file||""),relPath:String(o.relPath||o.file||""),owner:String(o.owner||""),source:["video","user","season","series"].includes(String(o.source))?o.source:"video",collectionName:String(o.collectionName||""),collectionKind:["user","season","series"].includes(String(o.collectionKind))?o.collectionKind:"",index:Number(o.index)||0,taskId:String(o.taskId||""),status:["running","queued","done","failed","paused"].includes(String(o.status))?o.status:"queued",progress:typeof o.progress=="number"?Math.max(0,Math.min(100,o.progress)):0,stage:["video","audio","merge"].includes(String(o.stage))?o.stage:void 0})):[]}catch{return[]}}async function Q3(){const t=Ie.value.filter(o=>o.status==="running"),e=t.map(o=>o.id);try{await ye("clear_download_queue",{keepIds:e}),Ie.value=t,he("已清空队列")}catch(o){me("warn",`清空队列失败：${o}`),he("清空队列失败")}}async function Z3(){var n,r;Ur.forEach(s=>s&&s()),Ur=[];const t=await Pl("close-requested",Dp);Ur.push(t),po=((n=window.matchMedia)==null?void 0:n.call(window,"(prefers-color-scheme: dark)"))??null,po&&(Pc(po),(r=po.addEventListener)==null||r.call(po,"change",Pc)),de||window.addEventListener("focus",Ea),await Promise.all([qp(),hg(),Od(),ug(),...de?[]:[Ea()]]),await J3(),await ag(),await lg(),!de&&Sn.value&&xn.value.trim()&&Or.value&&await ye("web_remote_start").catch(s=>me("warn",`自动启动 Web 远程失败：${s}`)),dg(),await Kp();const e=await Pl("cli-line",s=>{s.payload.run_id===et.value&&ig(s.payload.line)}),o=await Pl("cli-done",s=>{if(s.payload.run_id===et.value){if(s.payload.code!==0){const i=Ie.value.find(a=>a.id===s.payload.run_id);if(i&&i.status==="running"){i.status="failed",i.detail=`下载失败（进程退出码 ${s.payload.code}）`;for(const a of i.items)(a.status==="queued"||a.status==="running")&&(a.status="failed")}he("下载失败，请查看日志")}bt.value=!1,et.value="",hi()}});Ur.push(e,o);try{xc.value=await Us.isMaximized()}catch{xc.value=!1}}function e4(){var t;Ur.forEach(e=>e&&e()),Ur=[],Kr(),(t=po==null?void 0:po.removeEventListener)==null||t.call(po,"change",Pc),window.removeEventListener("focus",Ea),Ws&&window.clearTimeout(Ws)}const t4={nav:X$,dark:ui,themeMode:Qo,accentMode:Er,customAccent:Pr,recentAccents:Ir,effectiveAccent:Up,systemAccent:_d,maximized:xc,target:rl,kind:bn,quality:ai,concurrency:Zn,cacheMB:wr,maxCacheMB:Bd,force:_i,allPages:Lp,downloadDir:Ci,namingTemplate:sl,multiPageDirTemplate:il,collectionDirTemplate:al,running:bt,logs:Vr,toast:_c,activeRunId:et,configRaw:Ba,webRemote:Sn,webRemotePort:is,webRemoteUsername:xn,webRemotePassword:zn,webRemotePasswordConfirm:Aa,webRemoteHasPassword:Or,user:go,loginDialogOpen:Ad,qr:jt,modalOpen:Y$,openModal:Q$,closeModal:Z$,confirmOpen:Pd,confirmTaskIds:Id,confirmRowCount:Hp,alsoDeleteFiles:Td,askDelete:e3,confirmDelete:t3,closeConfirmOpen:Nd,requestClose:Dp,doShutdown:Rp,inspecting:js,inspectStage:ll,inspectResult:lo,inspectSource:Tr,inspectKind:Bi,selectedPages:An,pageQuality:$r,pageCodec:li,batchQuality:vn,listSelected:zt,itemPages:xt,itemQuality:Sr,itemCodec:ci,codecOrder:_o,history:Ia,tasks:Ie,itemDetailLoading:xr,itemDetailLoaded:Nr,showResult:o3,cacheInvalid:jp,isVideo:n3,videoInfo:ms,listInfo:Tn,activeCount:s3,doneCount:i3,overall:a3,codecOrderLabel:Fd,accentColors:Ta,notify:he,addLog:me,qualityLabelFor:Ed,qualityOptionsFor:l3,qualityOptionsForItem:c3,codecLabelFor:h3,codecOptionsFor:d3,codecOptionsForItem:u3,fmtDuration:f3,formatTime:p3,loadHistory:qp,pushHistory:Bc,useHistory:g3,refreshLoginState:Od,checkExpiredCredentials:Kp,openUserSpace:b3,logout:v3,openVideoFile:m3,showInFolder:y3,openLoginDialog:zd,closeLoginDialog:Jp,refreshQr:k3,togglePage:$3,isAllPagesSelected:Yp,toggleAllPages:S3,effectiveSelected:Qp,toggleListItem:x3,isAllListItemsSelected:Zp,toggleAllListItems:_3,isItemAllPages:Na,toggleItemAllPages:C3,toggleItemPage:B3,listSelectionSpec:eg,loadItemDetail:tg,observeItemDetail:I3,unobserveItemDetail:T3,switchKind:N3,resetInspect:og,reparseCurrent:F3,doInspect:Ld,historyKey:Md,launchDownload:Ai,startBatchDownload:E3,startPageDownload:O3,startListBatchDownload:z3,startItemDownload:M3,pauseTask:L3,resumeTask:H3,redownloadTask:D3,deleteTasks:rg,markTask:sg,handleCliLine:ig,loadConfig:ag,changeDownloadDir:W3,setThemeMode:q3,setAccentMode:G3,chooseAccent:K3,refreshSystemAccent:Ea,refreshMaxCache:ug,windowAction:X3,loadWebRemoteStatus:lg,saveWebRemote:U3,resetWebRemote:cg,toggleWebRemote:V3,loadQueue:hg,clearQueue:Q3,init:Z3,dispose:e4};function dt(){return t4}const o4="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAACN0lEQVR42u2bv0+DQBTHH9hGk3awIdG1ujgWJydT/gRNXOyi/gXiXyL8BcYFR+MfYIJxctKOLtrBRRNSE9tErRZ5xZpqaQHL8eP6XkJD4O7o98O9dwfHE2HKTSQABGC6Ledb4qRZBru77+wpziZnRNeNs5kgiDpslxrjCgpjmzGsQ+dXzfhN1qAmHYQHYFjXGbrj/j2iJq0GjwGGpXEkHnpaXE0BeoDr8/dcRjxBXPobE4Z7gN1VgVfz0OY1ClQ5HvWqQQDIHAOQaSJEAMLOBCM2ZSEHR2sFKBdnfh1vtD5h76oN5tMH3z3ASzwaHsNz3PcAL/FBzlEMIAAEgAAQAAJAAAgAASAABIAAEAACQAAIAAEgABkEMJ8XIikDaX0niH/+dL0IymL+3200t0ojz5mPHdi8bMFzx05nD1BX5iYS72fYNl6DYkBaAWi3r1BvslvYwLbxGqkFgL6pnL8wgYBtYttR+j8TF2ABgZV4ZjEgSggsxTMNglFAYC2e+SjQh3Dx1Ald9+zhnbn4WIbBPoTju7fAdbDsRsQTnsRXh3edtX+0neVZX/H9stwtj/tBiFt8It8HjIKQhPjEpsIoVB+Y0eF+EuLB80tRw7Ljuni54PJvtLvxKa5JQqIuMGixCqenweAA6hzrrQcBYHIMwPQHIIgat/I9tA0DcL+n1zmU75k/NC5lBhOPKtz4fk2Sw40CbgWdizs/Qrx/1hj8pNCo32lzlQxFe7Pn8xOlzdFbYQJAAHi3L/1x2083/HvKAAAAAElFTkSuQmCC",n4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M15.24 16.5a.75.75 0 0 1 .1 1.5H4.76a.75.75 0 0 1-.1-1.5h10.6M10 2c.38 0 .7.28.75.65v10.3l2.97-2.98c.27-.26.68-.29.98-.07l.08.07c.27.27.3.68.07.98l-.07.08-4.24 4.25-.07.07-.1.05-.03.03-.1.03-.11.03-.07.01H10l-.15-.01-.08-.03a1 1 0 0 1-.26-.14l-4.29-4.29A.75.75 0 0 1 6.2 9.9l.08.07 2.97 2.97V2.75c0-.41.34-.75.75-.75"/></svg>',r4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M15.5 17a.5.5 0 0 1 .09 1H4.5a.5.5 0 0 1-.09-1H15.5M10 2a.5.5 0 0 1 .5.41V14.3l3.64-3.65a.5.5 0 0 1 .64-.06l.07.06c.17.17.2.44.06.63l-.06.07-4.5 4.5a.5.5 0 0 1-.25.14L10 16a.5.5 0 0 1-.4-.2l-4.46-4.45a.5.5 0 0 1 .64-.76l.07.06 3.65 3.64V2.5c0-.27.22-.5.5-.5"/></svg>',s4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M2 4.5c0-.28.22-.5.5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5m0 10c0-.28.22-.5.5-.5h10a.5.5 0 0 1 0 1h-10a.5.5 0 0 1-.5-.5M2.5 9a.5.5 0 0 0 0 1h15a.5.5 0 0 0 0-1z"/></svg>',i4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M1.91 7.38A8.5 8.5 0 0 1 3.7 4.3a.5.5 0 0 1 .54-.13l1.92.68a1 1 0 0 0 1.32-.76l.36-2a.5.5 0 0 1 .4-.4 9 9 0 0 1 3.55 0q.32.08.38.4l.37 2a1 1 0 0 0 1.32.76l1.92-.68a.5.5 0 0 1 .54.13 8.5 8.5 0 0 1 1.78 3.08q.08.31-.15.54l-1.56 1.32a1 1 0 0 0 0 1.52l1.56 1.32a.5.5 0 0 1 .15.54 8.5 8.5 0 0 1-1.78 3.08.5.5 0 0 1-.54.13l-1.92-.68a1 1 0 0 0-1.32.76l-.37 2a.5.5 0 0 1-.38.4 8.5 8.5 0 0 1-3.56 0 .5.5 0 0 1-.39-.4l-.36-2a1 1 0 0 0-1.32-.76l-1.92.68a.5.5 0 0 1-.54-.13 8.5 8.5 0 0 1-1.78-3.08.5.5 0 0 1 .15-.54l1.56-1.32a1 1 0 0 0 0-1.52L2.06 7.92a.5.5 0 0 1-.15-.54m1.06 0 1.3 1.1a2 2 0 0 1 0 3.04l-1.3 1.1q.45 1.19 1.25 2.16l1.6-.58a2 2 0 0 1 2.63 1.53l.3 1.67a8 8 0 0 0 2.5 0l.3-1.67a2 2 0 0 1 2.64-1.53l1.6.58a8 8 0 0 0 1.24-2.16l-1.3-1.1a2 2 0 0 1 0-3.04l1.3-1.1a8 8 0 0 0-1.25-2.16l-1.6.58a2 2 0 0 1-2.63-1.53l-.3-1.67a8 8 0 0 0-2.5 0l-.3 1.67A2 2 0 0 1 5.81 5.8l-1.6-.58a8 8 0 0 0-1.24 2.16M7.5 10a2.5 2.5 0 1 1 5 0 2.5 2.5 0 0 1-5 0m1 0a1.5 1.5 0 1 0 3 0 1.5 1.5 0 0 0-3 0"/></svg>',a4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M2 6.5A2.5 2.5 0 0 1 4.5 4h11A2.5 2.5 0 0 1 18 6.5v7a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 2 13.5zM4.5 5C3.67 5 3 5.67 3 6.5v7c0 .83.67 1.5 1.5 1.5h11c.83 0 1.5-.67 1.5-1.5v-7c0-.83-.67-1.5-1.5-1.5zM15 6.5a.5.5 0 0 1 1 0v1a.5.5 0 0 1-1 0zm.5 5.5a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 1 0v-1a.5.5 0 0 0-.5-.5M15 9.5a.5.5 0 0 1 1 0v1a.5.5 0 0 1-1 0zM4.5 6a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 1 0v-1a.5.5 0 0 0-.5-.5M4 12.5a.5.5 0 0 1 1 0v1a.5.5 0 0 1-1 0zM4.5 9a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 1 0v-1a.5.5 0 0 0-.5-.5"/></svg>',l4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M4.5 6.75a2.25 2.25 0 1 1 4.5 0 2.25 2.25 0 0 1-4.5 0M6.75 3.5a3.25 3.25 0 1 0 0 6.5 3.25 3.25 0 0 0 0-6.5m5.69 11.65q.79.33 2.06.35c1.88 0 2.92-.67 3.47-1.43a3 3 0 0 0 .53-1.5v-.07c0-.83-.67-1.5-1.5-1.5h-4.63q.36.44.53 1H17c.28 0 .5.22.5.5v.1l-.04.22q-.05.29-.3.66c-.33.46-1.04 1.02-2.66 1.02q-1.08-.01-1.69-.28-.12.43-.37.93M1.5 13c0-1.1.9-2 2-2H10a2 2 0 0 1 2 2v.08l-.01.18q-.01.17-.08.45c-.08.37-.25.86-.6 1.36-.7 1.01-2.05 1.93-4.56 1.93s-3.87-.92-4.57-1.93a4 4 0 0 1-.68-1.99V13m1 .06v.1l.06.33c.07.27.2.64.45 1C3.49 15.2 4.5 16 6.75 16s3.26-.8 3.74-1.5a3 3 0 0 0 .5-1.42l.01-.02V13a1 1 0 0 0-1-1H3.5a1 1 0 0 0-1 1zM13 7.5a1.5 1.5 0 1 1 3 0 1.5 1.5 0 0 1-3 0M14.5 5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5"/></svg>',c4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M2 5c0-1.1.9-2 2-2h8a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zm2-1a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1zm2 11a2 2 0 0 1-1.73-1H12a3 3 0 0 0 3-3V5.27c.6.34 1 .99 1 1.73v4a4 4 0 0 1-4 4zm2 2a2 2 0 0 1-1.73-1H12a5 5 0 0 0 5-5V7.27c.6.34 1 .99 1 1.73v2a6 6 0 0 1-6 6z"/></svg>',d4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M7 11.25v-4.5c0-.6.67-.95 1.17-.61l3.61 2.45c.3.2.3.63 0 .82l-3.6 2.46A.75.75 0 0 1 7 11.25M2 5.5A2.5 2.5 0 0 1 4.5 3h9A2.5 2.5 0 0 1 16 5.5v7a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 2 12.5zM4.5 4C3.67 4 3 4.67 3 5.5v7c0 .83.67 1.5 1.5 1.5h9c.83 0 1.5-.67 1.5-1.5v-7c0-.83-.67-1.5-1.5-1.5zm0 12c.46.6 1.18 1 2 1H14a4 4 0 0 0 4-4V7.5c0-.82-.4-1.54-1-2V13a3 3 0 0 1-3 3z"/></svg>',u4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M11 15h2v2h-2zm4 0h2v2h-2zm-4-4h2v2h-2zm2 2h2v2h-2zm2-2h2v2h-2zM3 5c0-1.1.9-2 2-2h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm2-1a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1zm0 1h2v2H5zm-2 8c0-1.1.9-2 2-2h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm2-1a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1zm0 1h2v2H5zm6-8c0-1.1.9-2 2-2h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2zm2-1a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1zm0 1h2v2h-2z"/></svg>',h4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M8 6a.5.5 0 0 1 .09 1H6a3 3 0 0 0-.2 6H8a.5.5 0 0 1 .09 1H6a4 4 0 0 1-.22-8H8m6 0a4 4 0 0 1 .22 8H12a.5.5 0 0 1-.09-1H14a3 3 0 0 0 .2-6H12a.5.5 0 0 1-.09-1H14M6 9.5h8a.5.5 0 0 1 .09 1H6a.5.5 0 0 1-.09-1zh8z"/></svg>',f4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M13.73 14.44a6.5 6.5 0 1 1 .7-.7l3.42 3.4a.5.5 0 0 1-.63.77l-.07-.06zm-.71-.71A5.5 5.5 0 0 0 15 9.5a5.5 5.5 0 1 0-1.98 4.23"/></svg>',p4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M17.22 8.68a1.5 1.5 0 0 1 0 2.63l-10 5.5A1.5 1.5 0 0 1 5 15.5v-11A1.5 1.5 0 0 1 7.22 3.2z"/></svg>',g4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M4.5 3C3.67 3 3 3.67 3 4.5v11c0 .83.67 1.5 1.5 1.5h11c.83 0 1.5-.67 1.5-1.5v-11c0-.83-.67-1.5-1.5-1.5z"/></svg>',b4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M3.37 10.17a.5.5 0 0 0-.74.66l4 4.5c.19.22.52.23.72.02l10.5-10.5a.5.5 0 0 0-.7-.7L7.02 14.27z"/></svg>',v4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M7.65 4.15c.2-.2.5-.2.7 0l5.49 5.46c.21.22.21.57 0 .78l-5.49 5.47a.5.5 0 0 1-.7-.71L12.8 10 7.65 4.85a.5.5 0 0 1 0-.7"/></svg>',m4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M9.16 16.87a.5.5 0 1 0 .67-.74L3.67 10.5H17.5a.5.5 0 0 0 0-1H3.67l6.16-5.63a.5.5 0 0 0-.67-.74L2.24 9.44a.75.75 0 0 0 0 1.11z"/></svg>',y4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="m4.09 4.22.06-.07a.5.5 0 0 1 .63-.06l.07.06L10 9.29l5.15-5.14a.5.5 0 0 1 .63-.06l.07.06c.18.17.2.44.06.63l-.06.07L10.71 10l5.14 5.15c.18.17.2.44.06.63l-.06.07a.5.5 0 0 1-.63.06l-.07-.06L10 10.71l-5.15 5.14a.5.5 0 0 1-.63.06l-.07-.06a.5.5 0 0 1-.06-.63l.06-.07L9.29 10 4.15 4.85a.5.5 0 0 1-.06-.63l.06-.07z"/></svg>',k4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M3 10c0-.28.22-.5.5-.5h13a.5.5 0 0 1 0 1h-13A.5.5 0 0 1 3 10"/></svg>',w4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M3 5c0-1.1.9-2 2-2h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm2-1a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1z"/></svg>',$4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M4.5 3A2.5 2.5 0 0 0 2 5.5v9A2.5 2.5 0 0 0 4.5 17h11a2.5 2.5 0 0 0 2.5-2.5v-7A2.5 2.5 0 0 0 15.5 5H9.7L8.23 3.51A1.8 1.8 0 0 0 6.98 3zM3 5.5C3 4.67 3.67 4 4.5 4h2.48q.32 0 .53.22L8.8 5.5 7.44 6.85a.5.5 0 0 1-.35.15H3zM3 8h4.09c.4 0 .78-.16 1.06-.44L9.7 6h5.79c.83 0 1.5.67 1.5 1.5v7c0 .83-.67 1.5-1.5 1.5h-11A1.5 1.5 0 0 1 3 14.5z"/></svg>',S4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M4 10a6 6 0 0 1 10.47-4H12.5a.5.5 0 0 0 0 1h3a.5.5 0 0 0 .5-.5v-3a.5.5 0 0 0-1 0v1.6a7 7 0 1 0 1.98 4.36.5.5 0 1 0-1 .08L16 10a6 6 0 0 1-12 0"/></svg>',x4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M10.5 8.91a.5.5 0 0 0-1 .09v4.6a.5.5 0 0 0 1-.1V8.91m.3-2.16a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0M18 10a8 8 0 1 0-16 0 8 8 0 0 0 16 0M3 10a7 7 0 1 1 14 0 7 7 0 0 1-14 0"/></svg>',_4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M9.65 2.15c.2-.2.5-.2.7 0l2 2a.5.5 0 0 1-.7.7L10.5 3.71V6.5a.5.5 0 0 1-1 0V3.7L8.35 4.86a.5.5 0 1 1-.7-.7zM10 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4m0-1a1 1 0 1 1 0-2 1 1 0 0 1 0 2m5.85 1.35 2-2a.5.5 0 0 0 0-.7l-2-2a.5.5 0 0 0-.7.7l1.14 1.15H13.5a.5.5 0 0 0 0 1h2.8l-1.15 1.15a.5.5 0 0 0 .7.7m-5.5 5.5 2-2a.5.5 0 0 0-.7-.7l-1.15 1.14V13.5a.5.5 0 0 0-1 0v2.8l-1.15-1.15a.5.5 0 0 0-.7.7l2 2c.2.2.5.2.7 0m-8.2-7.5a.5.5 0 0 1 0-.7l2-2a.5.5 0 1 1 .7.7L3.71 9.5H6.5a.5.5 0 0 1 0 1H3.7l1.15 1.15a.5.5 0 0 1-.7.7z"/></svg>',C4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M5 2a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h2a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zM4 4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zm9-2a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h2a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zm-1 2a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1z"/></svg>',B4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M8.5 4h3a1.5 1.5 0 0 0-3 0m-1 0a2.5 2.5 0 0 1 5 0h5a.5.5 0 0 1 0 1h-1.05l-1.2 10.34A3 3 0 0 1 12.27 18H7.73a3 3 0 0 1-2.98-2.66L3.55 5H2.5a.5.5 0 0 1 0-1zM5.74 15.23A2 2 0 0 0 7.73 17h4.54a2 2 0 0 0 1.99-1.77L15.44 5H4.56zM8.5 7.5c.28 0 .5.22.5.5v6a.5.5 0 0 1-1 0V8c0-.28.22-.5.5-.5M12 8a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0z"/></svg>',A4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M15 2.5a.5.5 0 0 1 1 0v4.9a.6.6 0 0 1-.6.6h-4.9a.5.5 0 0 1 0-1h3.6l-3.48-3.02a4 4 0 1 0-5.24 6.04l8.17 7.1a.5.5 0 1 1-.66.76l-8.17-7.1a5 5 0 1 1 6.56-7.55L15 6.46z"/></svg>',P4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M8.5 11.25a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5M11 3.5a.5.5 0 0 0-.58-.5l-7 1.08a.5.5 0 0 0-.42.49v10.86c0 .25.18.46.42.5l7 1.07a.5.5 0 0 0 .58-.5V10h5.17l-1 .87a.5.5 0 0 0 .66.76l2-1.75a.5.5 0 0 0 0-.76l-2-1.75a.5.5 0 1 0-.65.76l1 .87H11zm-1 .58v11.84L4 15V5zM12.5 16H12v-5h1v4.5a.5.5 0 0 1-.5.5M12 8V4h.5c.28 0 .5.22.5.5V8z"/></svg>',Ph={app:n4,download:r4,queue:s4,settings:i4,film:a4,people:l4,collection:c4,series:d4,mica:u4,link:h4,search:f4,play:p4,stop:g4,check:b4,chevron:v4,back:m4,close:y4,minimize:k4,maximize:w4,folder:$4,refresh:S4,info:x4,drag:_4,pause:C4,delete:B4,redo:A4,signout:P4};function I4(t){return Ph[t]??Ph.info}const T4=["innerHTML"],N4=We({__name:"FluentIcon",props:{name:{},size:{default:20}},setup(t){const e=t,o=ue(()=>I4(e.name)),n=ue(()=>`${e.size}px`);return(r,s)=>(y(),C("span",{class:"fluent-icon",style:Ro({width:n.value,height:n.value}),innerHTML:o.value},null,12,T4))}}),qe=(t,e)=>{const o=t.__vccOpts||t;for(const[n,r]of e)o[n]=r;return o},ne=qe(N4,[["__scopeId","data-v-0b7a9e99"]]),F4={class:"titlebar","data-tauri-drag-region":""},E4={class:"brand","data-tauri-drag-region":""},O4=["src"],z4={class:"window-actions"},M4=We({__name:"TitleBar",setup(t){const{windowAction:e}=dt();return(o,n)=>(y(),C("header",F4,[u("div",E4,[u("img",{class:"brand-icon",src:f(o4),alt:"",draggable:"false"},null,8,O4),n[3]||(n[3]=u("span",{class:"brand-name","data-tauri-drag-region":""},"Bilibili Downloader",-1))]),u("div",z4,[u("button",{class:"chrome-btn",title:"最小化",onClick:n[0]||(n[0]=r=>f(e)("min"))},[T(ne,{name:"minimize",size:14})]),u("button",{class:"chrome-btn",title:"最大化",onClick:n[1]||(n[1]=r=>f(e)("max"))},[T(ne,{name:"maximize",size:13})]),u("button",{class:"chrome-btn close",title:"关闭",onClick:n[2]||(n[2]=r=>f(e)("close"))},[T(ne,{name:"close",size:14})])])]))}}),L4=qe(M4,[["__scopeId","data-v-a9a3a395"]]),H4='<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 32 32"><g filter="url(#svg-afa3142f-0d4a-456b-9960-9cdb474edf8f-a)"><rect width="27.875" height="27.875" x="2.066" y="1.563" fill="url(#svg-2c51e96b-d1e3-4888-8458-0901bc265d77-b)" rx="3.6"/><rect width="27.875" height="27.875" x="2.066" y="1.563" fill="url(#svg-f6140a27-d662-4cee-976d-c5bdbfdef717-c)" rx="3.6"/></g><g filter="url(#svg-b8b75542-e543-47a8-8f28-7cfab4564295-d)"><path stroke="url(#svg-94eb494d-1b99-404b-b4ae-efd8fdd61235-e)" stroke-linecap="round" stroke-width="1.5" d="M28.253 4.063v22.875"/></g><g filter="url(#svg-f1c5d283-076d-4f86-855f-ec9b0d3bca2f-f)"><path stroke="url(#svg-9fe5600f-c4a4-4855-9e89-78cb58a432d6-g)" stroke-linecap="round" stroke-width="1.5" d="M5.53 3.375h21.78"/></g><g filter="url(#svg-c1a1bc66-af22-48e9-8059-6954bd6a9456-h)"><path fill="#579fff" d="M15 6.444a1 1 0 0 0-1 1v9.75a.25.25 0 0 1-.25.25h-3.063c-.9 0-1.342 1.096-.693 1.72l5.312 5.113a1 1 0 0 0 1.387 0l5.313-5.113c.648-.624.207-1.72-.694-1.72H18.25a.25.25 0 0 1-.25-.25v-9.75a1 1 0 0 0-1-1z"/></g><g filter="url(#svg-aa0f95cc-94a3-44e3-9bcc-34875c6e76c0-i)"><path fill="#fcf2ff" d="M15 6.444a1 1 0 0 0-1 1v9.75a.25.25 0 0 1-.25.25h-3.063c-.9 0-1.342 1.096-.693 1.72l5.312 5.113a1 1 0 0 0 1.387 0l5.313-5.113c.648-.624.207-1.72-.694-1.72H18.25a.25.25 0 0 1-.25-.25v-9.75a1 1 0 0 0-1-1z"/></g><defs><filter id="svg-afa3142f-0d4a-456b-9960-9cdb474edf8f-a" width="28.875" height="28.875" x="2.066" y=".563" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx="1" dy="-1"/><feGaussianBlur stdDeviation="1.5"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.188235 0 0 0 0 0.470588 0 0 0 0 0.843137 0 0 0 1 0"/><feBlend in2="shape" result="effect1_innerShadow_18590_750"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dy="-1"/><feGaussianBlur stdDeviation="1.5"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.27451 0 0 0 0 0.34902 0 0 0 0 0.8 0 0 0 1 0"/><feBlend in2="effect1_innerShadow_18590_750" result="effect2_innerShadow_18590_750"/></filter><filter id="svg-b8b75542-e543-47a8-8f28-7cfab4564295-d" width="5.5" height="28.375" x="25.503" y="1.313" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_18590_750" stdDeviation="1"/></filter><filter id="svg-f1c5d283-076d-4f86-855f-ec9b0d3bca2f-f" width="27.281" height="5.5" x="2.78" y=".625" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_18590_750" stdDeviation="1"/></filter><filter id="svg-c1a1bc66-af22-48e9-8059-6954bd6a9456-h" width="14.63" height="20.112" x="8.685" y="5.444" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_18590_750" stdDeviation=".5"/></filter><filter id="svg-aa0f95cc-94a3-44e3-9bcc-34875c6e76c0-i" width="13.43" height="18.912" x="9.285" y="6.044" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx="-.4" dy=".4"/><feGaussianBlur stdDeviation=".375"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.901961 0 0 0 0 0.854902 0 0 0 0 0.980392 0 0 0 1 0"/><feBlend in2="shape" result="effect1_innerShadow_18590_750"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx=".4" dy="-.4"/><feGaussianBlur stdDeviation=".2"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 0.988235 0 0 0 0 1 0 0 0 1 0"/><feBlend in2="effect1_innerShadow_18590_750" result="effect2_innerShadow_18590_750"/></filter><linearGradient id="svg-2c51e96b-d1e3-4888-8458-0901bc265d77-b" x1="16.003" x2="16.003" y1="5.137" y2="38.39" gradientUnits="userSpaceOnUse"><stop stop-color="#5cb7ff"/><stop offset="1" stop-color="#4878dd"/></linearGradient><linearGradient id="svg-94eb494d-1b99-404b-b4ae-efd8fdd61235-e" x1="28.753" x2="28.753" y1="4.063" y2="26.938" gradientUnits="userSpaceOnUse"><stop stop-color="#7fd9ff"/><stop offset="1" stop-color="#639df4"/></linearGradient><linearGradient id="svg-9fe5600f-c4a4-4855-9e89-78cb58a432d6-g" x1="28.467" x2="2.936" y1="3.625" y2="3.625" gradientUnits="userSpaceOnUse"><stop stop-color="#7dd8ff"/><stop offset="1" stop-color="#5db6ff"/></linearGradient><radialGradient id="svg-f6140a27-d662-4cee-976d-c5bdbfdef717-c" cx="0" cy="0" r="1" gradientTransform="rotate(136.771 13.137 7.32)scale(2.14444 2.50466)" gradientUnits="userSpaceOnUse"><stop stop-color="#7bd7ff"/><stop offset="1" stop-color="#7bd7ff" stop-opacity="0"/></radialGradient></defs></svg>',D4='<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 32 32"><g filter="url(#svg-a00bfa46-92c3-475a-9f81-3083968bf8ab-a)"><path fill="url(#svg-1fc62560-2b43-4728-90f5-78941a5faa39-b)" d="M5.072 4.635a1.6 1.6 0 0 1 1.6-1.6h18.656a1.6 1.6 0 0 1 1.6 1.6V28.37a1.6 1.6 0 0 1-1.6 1.6H6.672a1.6 1.6 0 0 1-1.6-1.6z"/><path fill="url(#svg-25ce23ab-2504-45b7-81b8-4d510062807b-c)" d="M5.072 4.635a1.6 1.6 0 0 1 1.6-1.6h18.656a1.6 1.6 0 0 1 1.6 1.6V28.37a1.6 1.6 0 0 1-1.6 1.6H6.672a1.6 1.6 0 0 1-1.6-1.6z"/></g><g filter="url(#svg-7b64f222-cf37-4b4e-8c05-39d6f8e5e98d-d)"><path fill="#cd7d52" d="M7.951 5.531c-.69 0-1.25.56-1.25 1.25v20.192c0 .69.56 1.25 1.25 1.25h10.691a.75.75 0 0 0 .53-.22l5.153-5.153a.75.75 0 0 0 .22-.53V6.781c0-.69-.56-1.25-1.25-1.25z"/></g><g filter="url(#svg-296c162a-2513-4ef1-83b3-8a2ada1d7104-e)"><path fill="url(#svg-805ed30e-1986-434b-82d3-c3daaa18a06e-f)" d="M8.318 5.156c-.69 0-1.25.56-1.25 1.25v20.192c0 .69.56 1.25 1.25 1.25H19.01a.75.75 0 0 0 .53-.22l5.152-5.153a.75.75 0 0 0 .22-.53V6.406c0-.69-.56-1.25-1.25-1.25z"/></g><rect width="13.914" height=".977" x="9.037" y="12.016" fill="#9b96a2" rx=".488"/><rect width="13.914" height=".977" x="9.037" y="15.023" fill="#9b96a2" rx=".488"/><rect width="13.914" height=".977" x="9.037" y="18.031" fill="#9b96a2" rx=".488"/><rect width="8.969" height=".977" x="9.037" y="21.039" fill="#9b96a2" rx=".488"/><g filter="url(#svg-15127f1d-a179-4b34-9730-c5bec5d29e14-g)"><path fill="#d0c1e0" d="M24.607 22.03h-.003c0 .219-.123.27-.242.283h-4.306a.98.98 0 0 0-.979.98v4.295c-.03.147-.219.231-.318.256l-.003.004h.072a.73.73 0 0 0 .52-.215l5.044-5.046a.73.73 0 0 0 .215-.519z"/></g><g filter="url(#svg-9e860be0-485f-418c-9982-fb420a2777a6-h)"><path fill="url(#svg-c4d54c2f-e9f6-4cd5-bb53-794de63c24e7-i)" d="M24.912 21.906h-.004c0 .224-.125.277-.246.29h-4.398a1 1 0 0 0-1 1v4.387c-.03.15-.224.236-.325.26l-.003.005h.073a.75.75 0 0 0 .53-.22l5.153-5.153a.75.75 0 0 0 .22-.53z"/></g><g filter="url(#svg-b4a69875-8387-4301-9316-dfea53b2ec36-j)"><path fill="#cabfd5" d="M10.78 5.656a.5.5 0 0 1 .5-.5h9.187v2.657a.5.5 0 0 1-.5.5h-8.688a.5.5 0 0 1-.5-.5z"/></g><g filter="url(#svg-734c0ec3-d1f2-4dfa-833a-12ba5edc5d19-k)"><path fill="url(#svg-152e1797-7ce1-4846-becc-edeea38191e8-l)" fill-rule="evenodd" d="M15.99 1.984c1.08 0 1.957.862 1.984 1.935 0 .027.023.05.05.05h.943a2 2 0 0 1 2 2v1.566a.504.504 0 0 1-.504.504h-8.93a.504.504 0 0 1-.504-.504V5.97a2 2 0 0 1 2-2h.927c.027 0 .05-.023.05-.05a1.984 1.984 0 0 1 1.984-1.935m0 2.883a.898.898 0 1 0 0-1.797.898.898 0 0 0 0 1.797" clip-rule="evenodd"/></g><defs><filter id="svg-a00bfa46-92c3-475a-9f81-3083968bf8ab-a" width="22.456" height="27.434" x="4.722" y="2.785" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx=".25"/><feGaussianBlur stdDeviation=".25"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.670588 0 0 0 0 0.376471 0 0 0 0 0.278431 0 0 0 1 0"/><feBlend in2="shape" result="effect1_innerShadow_18_23055"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dy="-.25"/><feGaussianBlur stdDeviation=".25"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.643137 0 0 0 0 0.329412 0 0 0 0 0.364706 0 0 0 1 0"/><feBlend in2="effect1_innerShadow_18_23055" result="effect2_innerShadow_18_23055"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx="-.35" dy=".25"/><feGaussianBlur stdDeviation=".225"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 0.760784 0 0 0 0 0.529412 0 0 0 1 0"/><feBlend in2="effect2_innerShadow_18_23055" result="effect3_innerShadow_18_23055"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx="-.05" dy=".05"/><feGaussianBlur stdDeviation=".1"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.815686 0 0 0 0 0.560784 0 0 0 0 0.396078 0 0 0 1 0"/><feBlend in2="effect3_innerShadow_18_23055" result="effect4_innerShadow_18_23055"/></filter><filter id="svg-7b64f222-cf37-4b4e-8c05-39d6f8e5e98d-d" width="18.844" height="23.691" x="6.201" y="5.031" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_18_23055" stdDeviation=".25"/></filter><filter id="svg-296c162a-2513-4ef1-83b3-8a2ada1d7104-e" width="18.144" height="22.991" x="6.918" y="5.006" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx=".15" dy="-.15"/><feGaussianBlur stdDeviation=".15"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.792157 0 0 0 0 0.721569 0 0 0 0 0.862745 0 0 0 1 0"/><feBlend in2="shape" result="effect1_innerShadow_18_23055"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx="-.15" dy=".15"/><feGaussianBlur stdDeviation=".15"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0"/><feBlend in2="effect1_innerShadow_18_23055" result="effect2_innerShadow_18_23055"/></filter><filter id="svg-15127f1d-a179-4b34-9730-c5bec5d29e14-g" width="6.352" height="6.317" x="18.506" y="21.78" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_18_23055" stdDeviation=".125"/></filter><filter id="svg-9e860be0-485f-418c-9982-fb420a2777a6-h" width="6.126" height="6.041" x="18.936" y="21.906" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx=".15"/><feGaussianBlur stdDeviation=".125"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.662745 0 0 0 0 0.611765 0 0 0 0 0.705882 0 0 0 1 0"/><feBlend in2="shape" result="effect1_innerShadow_18_23055"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dy=".1"/><feGaussianBlur stdDeviation=".075"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.878431 0 0 0 0 0.866667 0 0 0 0 0.890196 0 0 0 1 0"/><feBlend in2="effect1_innerShadow_18_23055" result="effect2_innerShadow_18_23055"/></filter><filter id="svg-b4a69875-8387-4301-9316-dfea53b2ec36-j" width="10.488" height="3.956" x="10.379" y="4.756" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_18_23055" stdDeviation=".2"/></filter><filter id="svg-734c0ec3-d1f2-4dfa-833a-12ba5edc5d19-k" width="10.137" height="6.255" x="10.929" y="1.884" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx=".1" dy="-.1"/><feGaussianBlur stdDeviation=".1"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.556863 0 0 0 0 0.501961 0 0 0 0 0.572549 0 0 0 1 0"/><feBlend in2="shape" result="effect1_innerShadow_18_23055"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx="-.1" dy=".1"/><feGaussianBlur stdDeviation=".05"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.67451 0 0 0 0 0.65098 0 0 0 0 0.670588 0 0 0 1 0"/><feBlend in2="effect1_innerShadow_18_23055" result="effect2_innerShadow_18_23055"/></filter><linearGradient id="svg-1fc62560-2b43-4728-90f5-78941a5faa39-b" x1="16" x2="16" y1="3.035" y2="29.969" gradientUnits="userSpaceOnUse"><stop stop-color="#e8a874"/><stop offset="1" stop-color="#db925d"/></linearGradient><linearGradient id="svg-805ed30e-1986-434b-82d3-c3daaa18a06e-f" x1="15.99" x2="15.99" y1="5.156" y2="27.848" gradientUnits="userSpaceOnUse"><stop stop-color="#eae2f4"/><stop offset="1" stop-color="#e4daef"/></linearGradient><linearGradient id="svg-c4d54c2f-e9f6-4cd5-bb53-794de63c24e7-i" x1="19.342" x2="21.623" y1="22.688" y2="25.156" gradientUnits="userSpaceOnUse"><stop stop-color="#d6cde1"/><stop offset="1" stop-color="#c6bad2"/></linearGradient><linearGradient id="svg-152e1797-7ce1-4846-becc-edeea38191e8-l" x1="18.717" x2="15.654" y1="3.781" y2="8.219" gradientUnits="userSpaceOnUse"><stop stop-color="#948a94"/><stop offset="1" stop-color="#8d8291"/></linearGradient><radialGradient id="svg-25ce23ab-2504-45b7-81b8-4d510062807b-c" cx="0" cy="0" r="1" gradientTransform="matrix(0 -2.5 2.02864 0 15.685 5.313)" gradientUnits="userSpaceOnUse"><stop stop-color="#d79769"/><stop offset="1" stop-color="#d79769" stop-opacity="0"/></radialGradient></defs></svg>',R4='<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 32 32"><path fill="url(#svg-d7bbc9a8-fd79-4884-9a50-7a4dd06cabd1-a)" fill-rule="evenodd" d="M12.874 6.62c-.054.634-.82.952-1.307.54-.636-.54-1.311-1.067-1.813-1.348-1.362-.765-2.179-.915-3.497.37l-.035.036-.02.02-.016.016C4.902 7.572 5.05 8.388 5.816 9.75c.284.508.82 1.192 1.366 1.835.413.486.095 1.255-.541 1.307-.84.069-1.702.174-2.262.33-1.504.423-2.187.895-2.211 2.735v.102c.024 1.84.707 2.312 2.21 2.734.552.155 1.398.259 2.226.328.635.053.953.82.541 1.306-.532.63-1.051 1.296-1.33 1.791-.765 1.362-.913 2.179.371 3.497l.016.017.02.02.035.035c1.318 1.284 2.135 1.135 3.497.37.508-.285 1.194-.823 1.838-1.37.487-.412 1.255-.094 1.307.542.07.84.174 1.704.332 2.265.422 1.504.894 2.187 2.734 2.21h.101c1.84-.024 2.313-.706 2.735-2.21.153-.546.256-1.379.325-2.198.054-.635.82-.952 1.307-.54.636.539 1.311 1.066 1.813 1.348 1.362.765 2.178.914 3.497-.37l.035-.036.012-.012.008-.008.016-.016c1.284-1.318 1.136-2.135.37-3.497-.284-.507-.82-1.192-1.366-1.834-.413-.487-.095-1.255.541-1.307.84-.07 1.702-.174 2.262-.331 1.504-.422 2.187-.894 2.211-2.734v-.102c-.024-1.84-.707-2.312-2.21-2.734-.552-.155-1.398-.259-2.226-.328-.635-.053-.953-.82-.541-1.306.532-.63 1.051-1.296 1.33-1.792.765-1.362.913-2.178-.371-3.496l-.016-.017-.02-.02-.035-.035c-1.319-1.285-2.135-1.136-3.497-.37-.508.285-1.194.823-1.838 1.37-.487.412-1.255.094-1.308-.542-.069-.84-.173-1.705-.33-2.265-.422-1.504-.895-2.187-2.735-2.211h-.101c-1.84.024-2.313.707-2.735 2.21-.153.546-.256 1.38-.325 2.198m3.122 14.794a5.406 5.406 0 1 0 0-10.812 5.406 5.406 0 0 0 0 10.812" clip-rule="evenodd"/><g filter="url(#svg-09466fe0-bb5f-4b55-bf54-c025b697ef7b-b)"><path fill="url(#svg-bab54820-550c-4b0a-a3c2-3b4dc28d6384-c)" fill-rule="evenodd" d="M12.874 6.62c-.054.634-.82.952-1.307.54-.636-.54-1.311-1.067-1.813-1.348-1.362-.765-2.179-.915-3.497.37l-.035.036-.02.02-.016.016C4.902 7.572 5.05 8.388 5.816 9.75c.284.508.82 1.192 1.366 1.835.413.486.095 1.255-.541 1.307-.84.069-1.702.174-2.262.33-1.504.423-2.187.895-2.211 2.735v.102c.024 1.84.707 2.312 2.21 2.734.552.155 1.398.259 2.226.328.635.053.953.82.541 1.306-.532.63-1.051 1.296-1.33 1.791-.765 1.362-.913 2.179.371 3.497l.016.017.02.02.035.035c1.318 1.284 2.135 1.135 3.497.37.508-.285 1.194-.823 1.838-1.37.487-.412 1.255-.094 1.307.542.07.84.174 1.704.332 2.265.422 1.504.894 2.187 2.734 2.21h.101c1.84-.024 2.313-.706 2.735-2.21.153-.546.256-1.379.325-2.198.054-.635.82-.952 1.307-.54.636.539 1.311 1.066 1.813 1.348 1.362.765 2.178.914 3.497-.37l.035-.036.012-.012.008-.008.016-.016c1.284-1.318 1.136-2.135.37-3.497-.284-.507-.82-1.192-1.366-1.834-.413-.487-.095-1.255.541-1.307.84-.07 1.702-.174 2.262-.331 1.504-.422 2.187-.894 2.211-2.734v-.102c-.024-1.84-.707-2.312-2.21-2.734-.552-.155-1.398-.259-2.226-.328-.635-.053-.953-.82-.541-1.306.532-.63 1.051-1.296 1.33-1.792.765-1.362.913-2.178-.371-3.496l-.016-.017-.02-.02-.035-.035c-1.319-1.285-2.135-1.136-3.497-.37-.508.285-1.194.823-1.838 1.37-.487.412-1.255.094-1.308-.542-.069-.84-.173-1.705-.33-2.265-.422-1.504-.895-2.187-2.735-2.211h-.101c-1.84.024-2.313.707-2.735 2.21-.153.546-.256 1.38-.325 2.198m3.122 14.794a5.406 5.406 0 1 0 0-10.812 5.406 5.406 0 0 0 0 10.812" clip-rule="evenodd"/></g><g fill-rule="evenodd" clip-rule="evenodd" filter="url(#svg-6b1fddf0-9c1b-4659-998b-ac4b40be08a8-d)"><path fill="url(#svg-b49784e5-cb8f-4b24-a6d7-cd45dd6199e3-e)" d="M16 24.148a8.14 8.14 0 1 0 0-16.28 8.14 8.14 0 0 0 0 16.28m0-3.137a5.003 5.003 0 1 0 0-10.006 5.003 5.003 0 0 0 0 10.006"/><path fill="url(#svg-5f6e79ed-ab8e-4a24-a171-13a5cec2cb0d-f)" d="M16 24.148a8.14 8.14 0 1 0 0-16.28 8.14 8.14 0 0 0 0 16.28m0-3.137a5.003 5.003 0 1 0 0-10.006 5.003 5.003 0 0 0 0 10.006"/></g><g filter="url(#svg-8d9f9bee-f255-4229-97c6-b68e28ac8d28-g)"><path fill="url(#svg-110d1f59-d419-478b-b523-a6d44ca0cd58-h)" fill-rule="evenodd" d="M16 23.902a7.895 7.895 0 1 0 0-15.789 7.895 7.895 0 0 0 0 15.79m0-3.043a4.852 4.852 0 1 0 0-9.703 4.852 4.852 0 0 0 0 9.703" clip-rule="evenodd"/></g><g filter="url(#svg-5bc6c986-0355-400f-b49b-20ae557416ec-i)"><path fill="url(#svg-47bebdec-2cb4-41fe-afd6-32293f1a77c6-j)" fill-rule="evenodd" d="M16 21.516A5.508 5.508 0 1 0 16 10.5a5.508 5.508 0 0 0 0 11.016m4.852-5.508a4.852 4.852 0 1 1-9.704 0 4.852 4.852 0 0 1 9.704 0" clip-rule="evenodd"/></g><path fill="url(#svg-394ada70-d884-4b53-b64c-e23c8fe820f9-k)" fill-rule="evenodd" d="M16 21.477a5.469 5.469 0 1 0 0-10.938 5.469 5.469 0 0 0 0 10.938m0-1.141a4.328 4.328 0 1 0 0-8.656 4.328 4.328 0 0 0 0 8.656" clip-rule="evenodd"/><path fill="url(#svg-fd834026-9b3f-4b2d-8a65-2aec816e8140-l)" fill-rule="evenodd" d="M16 21.477a5.469 5.469 0 1 0 0-10.938 5.469 5.469 0 0 0 0 10.938m0-1.141a4.328 4.328 0 1 0 0-8.656 4.328 4.328 0 0 0 0 8.656" clip-rule="evenodd"/><path fill="url(#svg-f7da50c6-6a27-4bb9-a820-6cc3d7e63da1-m)" fill-rule="evenodd" d="M16 20.945a4.938 4.938 0 1 0 0-9.875 4.938 4.938 0 0 0 0 9.875m4.328-4.937a4.328 4.328 0 1 1-8.656 0 4.328 4.328 0 0 1 8.656 0" clip-rule="evenodd"/><path fill="url(#svg-86b42f78-d31e-4a03-88dd-bba50abf09de-n)" fill-rule="evenodd" d="M16 20.945a4.938 4.938 0 1 0 0-9.875 4.938 4.938 0 0 0 0 9.875m4.328-4.937a4.328 4.328 0 1 1-8.656 0 4.328 4.328 0 0 1 8.656 0" clip-rule="evenodd"/><path fill="url(#svg-2b10be1a-e7cf-4f55-8131-4e0b9dd6f7b0-o)" fill-rule="evenodd" d="M16 20.945a4.938 4.938 0 1 0 0-9.875 4.938 4.938 0 0 0 0 9.875m4.328-4.937a4.328 4.328 0 1 1-8.656 0 4.328 4.328 0 0 1 8.656 0" clip-rule="evenodd"/><g filter="url(#svg-c87020fa-5aa4-4c4d-b697-059519d07b7e-p)"><path stroke="url(#svg-5a4e0de4-0a51-4301-af35-2be6b59500cf-q)" stroke-width=".1" d="M16 20.945a4.938 4.938 0 1 0 0-9.875 4.938 4.938 0 0 0 0 9.875Z" clip-rule="evenodd"/></g><defs><radialGradient id="svg-5f6e79ed-ab8e-4a24-a171-13a5cec2cb0d-f" cx="0" cy="0" r="1" gradientTransform="rotate(26.764 -19.776 25.385)scale(4.02495 11.1436)" gradientUnits="userSpaceOnUse"><stop stop-color="#908b9a"/><stop offset="1" stop-color="#908b9a" stop-opacity="0"/></radialGradient><radialGradient id="svg-110d1f59-d419-478b-b523-a6d44ca0cd58-h" cx="0" cy="0" r="1" gradientTransform="rotate(133.81 8.106 10.049)scale(14.8967 19.4343)" gradientUnits="userSpaceOnUse"><stop offset=".033" stop-color="#e5dff0"/><stop offset="1" stop-color="#9b8bae"/></radialGradient><radialGradient id="svg-394ada70-d884-4b53-b64c-e23c8fe820f9-k" cx="0" cy="0" r="1" gradientTransform="rotate(128.71 7.15 11.297)scale(11.1432)" gradientUnits="userSpaceOnUse"><stop stop-color="#e6e0f1"/><stop offset="1" stop-color="#a89aba"/></radialGradient><radialGradient id="svg-fd834026-9b3f-4b2d-8a65-2aec816e8140-l" cx="0" cy="0" r="1" gradientTransform="rotate(32.574 -16.6 25.63)scale(5.34 10.7649)" gradientUnits="userSpaceOnUse"><stop stop-color="#90899a"/><stop offset="1" stop-color="#90899a" stop-opacity="0"/></radialGradient><radialGradient id="svg-f7da50c6-6a27-4bb9-a820-6cc3d7e63da1-m" cx="0" cy="0" r="1" gradientTransform="rotate(136.338 7.205 10.393)scale(9.46013 9.40439)" gradientUnits="userSpaceOnUse"><stop offset=".246" stop-color="#c9bfd7"/><stop offset="1" stop-color="#ada4bb"/></radialGradient><radialGradient id="svg-86b42f78-d31e-4a03-88dd-bba50abf09de-n" cx="0" cy="0" r="1" gradientTransform="matrix(3.4375 -3.5 5.56387 5.46451 12.063 19.688)" gradientUnits="userSpaceOnUse"><stop offset=".343" stop-color="#bcb6c4"/><stop offset="1" stop-color="#bcb6c4" stop-opacity="0"/></radialGradient><radialGradient id="svg-2b10be1a-e7cf-4f55-8131-4e0b9dd6f7b0-o" cx="0" cy="0" r="1" gradientTransform="rotate(49.259 -6.322 19.767)scale(4.16575 7.39539)" gradientUnits="userSpaceOnUse"><stop offset=".194" stop-color="#a294b3"/><stop offset="1" stop-color="#a294b3" stop-opacity="0"/></radialGradient><radialGradient id="svg-5a4e0de4-0a51-4301-af35-2be6b59500cf-q" cx="0" cy="0" r="1" gradientTransform="rotate(152.789 8.673 10.312)scale(6.85944 6.79772)" gradientUnits="userSpaceOnUse"><stop offset=".588" stop-color="#ccc3da"/><stop offset="1" stop-color="#a197af"/></radialGradient><filter id="svg-09466fe0-bb5f-4b55-bf54-c025b697ef7b-b" width="28.064" height="27.994" x="1.968" y="2.011" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx=".2" dy="-.2"/><feGaussianBlur stdDeviation=".2"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.615686 0 0 0 0 0.533333 0 0 0 0 0.717647 0 0 0 1 0"/><feBlend in2="shape" result="effect1_innerShadow_18_24453"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx="-.2" dy=".2"/><feGaussianBlur stdDeviation=".2"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.941176 0 0 0 0 0.941176 0 0 0 0 0.960784 0 0 0 1 0"/><feBlend in2="effect1_innerShadow_18_24453" result="effect2_innerShadow_18_24453"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx=".2" dy=".1"/><feGaussianBlur stdDeviation=".2"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.607843 0 0 0 0 0.6 0 0 0 0 0.631373 0 0 0 1 0"/><feBlend in2="effect2_innerShadow_18_24453" result="effect3_innerShadow_18_24453"/></filter><filter id="svg-6b1fddf0-9c1b-4659-998b-ac4b40be08a8-d" width="17.281" height="17.281" x="7.359" y="7.367" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_18_24453" stdDeviation=".25"/></filter><filter id="svg-8d9f9bee-f255-4229-97c6-b68e28ac8d28-g" width="16.039" height="16.039" x="8.105" y="7.863" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx=".25" dy="-.25"/><feGaussianBlur stdDeviation=".25"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.596078 0 0 0 0 0.521569 0 0 0 0 0.682353 0 0 0 1 0"/><feBlend in2="shape" result="effect1_innerShadow_18_24453"/></filter><filter id="svg-5bc6c986-0355-400f-b49b-20ae557416ec-i" width="11.216" height="11.216" x="10.392" y="10.4" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_18_24453" stdDeviation=".05"/></filter><filter id="svg-c87020fa-5aa4-4c4d-b697-059519d07b7e-p" width="10.175" height="10.175" x="10.912" y="10.92" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_18_24453" stdDeviation=".05"/></filter><linearGradient id="svg-d7bbc9a8-fd79-4884-9a50-7a4dd06cabd1-a" x1="25.813" x2="6.125" y1="6.063" y2="25.688" gradientUnits="userSpaceOnUse"><stop stop-color="#ded7eb"/><stop offset="1" stop-color="#c1b4d6"/></linearGradient><linearGradient id="svg-bab54820-550c-4b0a-a3c2-3b4dc28d6384-c" x1="25.813" x2="6.125" y1="6.063" y2="25.688" gradientUnits="userSpaceOnUse"><stop stop-color="#ded7eb"/><stop offset="1" stop-color="#c1b4d6"/></linearGradient><linearGradient id="svg-b49784e5-cb8f-4b24-a6d7-cd45dd6199e3-e" x1="21" x2="13.594" y1="9.445" y2="23.938" gradientUnits="userSpaceOnUse"><stop stop-color="#d0ccd9"/><stop offset=".837" stop-color="#a38ebe"/></linearGradient><linearGradient id="svg-47bebdec-2cb4-41fe-afd6-32293f1a77c6-j" x1="18.906" x2="16" y1="11" y2="21.516" gradientUnits="userSpaceOnUse"><stop stop-color="#aea9b7"/><stop offset="1" stop-color="#9888ac"/></linearGradient></defs></svg>',Ih={download:H4,queue:D4,settings:R4};function V4(t){return Ih[t]??Ih.download}const U4=["innerHTML"],j4=We({__name:"FluentEmoji",props:{name:{},size:{default:20}},setup(t){const e=t,o=ue(()=>V4(e.name)),n=ue(()=>`${e.size}px`);return(r,s)=>(y(),C("span",{class:"fluent-emoji",style:Ro({width:n.value,height:n.value}),innerHTML:o.value},null,12,U4))}}),W4=qe(j4,[["__scopeId","data-v-f8d16fbc"]]),q4={class:"nav-pane card"},G4=["title"],K4={class:"avatar"},X4=["src"],J4={class:"nav-user-text"},Y4={class:"tiny muted"},Q4=["onClick"],Z4={key:0,class:"nav-count"},eS=We({__name:"NavPane",props:{webLogoutAction:{type:Function}},setup(t){const{nav:e,activeCount:o,user:n,openUserSpace:r}=dt();return(s,i)=>(y(),C("nav",q4,[u("button",{class:"nav-user",title:f(n).isLogin?"打开 B 站个人主页":"扫码登录",onClick:i[0]||(i[0]=(...a)=>f(r)&&f(r)(...a))},[u("div",K4,[f(n).isLogin&&f(n).face?(y(),C("img",{key:0,src:f(n).face,alt:"头像",referrerpolicy:"no-referrer"},null,8,X4)):(y(),Ue(ne,{key:1,name:"people",size:22}))]),u("div",J4,[u("strong",null,z(f(n).isLogin?f(n).uname||"已登录":"登录"),1),u("span",Y4,z(f(n).isLogin?"查看个人主页":"扫码登录 B 站"),1)])],8,G4),(y(!0),C($e,null,mo(f(K$),a=>(y(),C("button",{key:a.key,class:Qe(["nav-item",{active:f(e)===a.key}]),onClick:l=>e.value=a.key},[T(W4,{name:a.icon,size:22},null,8,["name"]),u("span",null,z(a.label),1),a.key==="queue"&&f(o)?(y(),C("span",Z4,z(f(o)),1)):ie("",!0)],10,Q4))),128)),i[2]||(i[2]=u("div",{class:"nav-spacer"},null,-1)),t.webLogoutAction?(y(),C("button",{key:0,class:"nav-logout",type:"button",title:"退出 Web 登录（不影响 B 站登录）","aria-label":"退出 Web 登录",onClick:i[1]||(i[1]=a=>t.webLogoutAction())},[T(ne,{name:"signout",size:18})])):ie("",!0)]))}}),tS=qe(eS,[["__scopeId","data-v-75a4b84c"]]),oS=["type","current-value","placeholder",".disabled","min","max","aria-label"],nS=We({__name:"FluentInput",props:{modelValue:{},type:{default:"text"},placeholder:{default:""},disabled:{type:Boolean,default:!1},min:{},max:{},ariaLabel:{default:""}},emits:["update:modelValue","enter"],setup(t,{emit:e}){const o=t,n=e,r=H(String(o.modelValue));mn(()=>o.modelValue,l=>{const d=String(l);d!==r.value&&(r.value=d)});function s(l){const d=l.target.value??"";r.value=d,a(d)}function i(l){const d=l.target.value??"";r.value=d,a(d)}function a(l){if(o.type==="number"){const d=Number(l);n("update:modelValue",Number.isFinite(d)?d:0)}else n("update:modelValue",l)}return(l,d)=>(y(),C("fluent-text-input",{class:"f-input",type:t.type,"current-value":r.value,placeholder:t.placeholder,".disabled":t.disabled,min:t.min,max:t.max,"aria-label":t.ariaLabel,onInput:s,onChange:i,onKeydown:d[0]||(d[0]=oi(c=>n("enter"),["enter"]))},[Cb(l.$slots,"default",{},void 0)],40,oS))}}),ho=qe(nS,[["__scopeId","data-v-df38763b"]]),rS={class:"card hero-card"},sS={class:"hero-body"},iS={class:"input-label"},aS={class:"parse-row"},lS={class:"input-shell"},cS=[".disabled"],dS={class:"history-inline"},uS={class:"history-inline-head"},hS={class:"tiny muted"},fS={key:0,class:"empty-state tiny muted"},pS={key:1,class:"history-list"},gS=["onClick"],bS={class:"history-main"},vS={class:"task-title"},mS={class:"tiny muted history-sub"},yS={class:"mono"},kS={key:0},wS={class:"history-meta"},$S={class:"tiny muted history-time"},SS=We({__name:"BvParsePanel",setup(t){const{kind:e,target:o,inspecting:n,doInspect:r,history:s,useHistory:i,formatTime:a}=dt(),l=ue(()=>e.value==="user"?"UP 主空间链接或 UID":e.value==="season"?"合集链接或 season_id":e.value==="series"?"视频列表链接或 series_id":"视频链接或 BV 号"),d=ue(()=>e.value==="user"?"粘贴链接或输入 UID":e.value==="season"?"粘贴链接或输入 season_id":e.value==="series"?"粘贴链接或输入 series_id":"粘贴链接或输入 BV 号");function c(v){return v==="user"?"UP主":v==="season"?"合集":v==="series"?"视频列表":"视频"}function p(v){return v==="user"?"people":v==="series"?"series":v==="season"?"collection":"film"}return(v,w)=>(y(),C("div",rS,[u("div",sS,[u("label",iS,z(l.value),1),u("div",aS,[u("div",lS,[T(ho,{modelValue:f(o),"onUpdate:modelValue":w[1]||(w[1]=A=>Ce(o)?o.value=A:null),"aria-label":l.value,placeholder:d.value,onEnter:f(r)},{default:Vo(()=>[T(ne,{slot:"start",name:"link",size:16}),f(o)?(y(),C("fluent-button",{key:0,slot:"end",class:"input-clear",appearance:"subtle",size:"small","aria-label":"清空输入",title:"清空",onClick:w[0]||(w[0]=A=>o.value="")},[T(ne,{name:"close",size:14})])):ie("",!0)]),_:1},8,["modelValue","aria-label","placeholder","onEnter"])]),u("fluent-button",{class:"parse-btn",appearance:"primary",".disabled":f(n),onClick:w[2]||(w[2]=(...A)=>f(r)&&f(r)(...A))},[T(ne,{slot:"start",name:"search",size:16}),Ve(" "+z(f(n)?"解析中…":"解析"),1)],40,cS)]),u("div",dS,[u("div",uS,[w[3]||(w[3]=u("span",null,"历史记录",-1)),u("span",hS,z(f(s).length)+" 条 · 点击条目重新解析",1)]),f(s).length?(y(),C("div",pS,[(y(!0),C($e,null,mo(f(s),A=>(y(),C("button",{key:A.bvid,class:"history-item",onClick:N=>f(i)(A)},[T(ne,{name:p(A.kind),size:16},null,8,["name"]),u("div",bS,[u("div",vS,z(A.title),1),u("div",mS,[u("span",yS,z(A.kind==="video"?A.bvid:A.input.slice(0,40)),1),A.owner?(y(),C("span",kS,z(` · ${A.owner}`),1)):ie("",!0)])]),u("div",wS,[u("span",{class:Qe(["history-kind",`kind-${A.kind}`])},z(c(A.kind)),3),u("span",$S,z(f(a)(A.at)),1)])],8,gS))),128))])):(y(),C("div",fS,"暂无解析记录"))])])]))}}),xS=qe(SS,[["__scopeId","data-v-37878edd"]]),_S={key:0,class:"card info-card"},CS={class:"cover"},BS=["src"],AS={class:"info-main"},PS={class:"tiny muted"},IS={key:0},TS={key:1},NS={class:"mono"},FS=["disabled"],ES=We({__name:"VideoInfoCard",setup(t){const{videoInfo:e,inspecting:o,reparseCurrent:n,fmtDuration:r}=dt(),s=ue(()=>{var l;return((l=e.value)==null?void 0:l.pages.length)??0}),i=ue(()=>{var l;return((l=e.value)==null?void 0:l.pages.reduce((d,c)=>d+c.duration,0))??0}),a=ue(()=>{var l;return((l=e.value)==null?void 0:l.pages.reduce((d,c)=>d+c.sizeMB,0))??0});return(l,d)=>f(e)?(y(),C("div",_S,[u("div",CS,[f(e).pic?(y(),C("img",{key:0,src:f(e).pic,alt:"封面",referrerpolicy:"no-referrer"},null,8,BS)):(y(),Ue(ne,{key:1,name:"film",size:30}))]),u("div",AS,[u("h2",null,z(f(e).title),1),u("div",PS,[u("span",null,z(f(e).owner),1),i.value?(y(),C("span",IS," · "+z(f(r)(i.value)),1)):ie("",!0),a.value?(y(),C("span",TS," · "+z(a.value)+" MB",1)):ie("",!0),u("span",null," · "+z(s.value)+" 个分 P",1),u("span",null,[d[1]||(d[1]=Ve(" · ",-1)),u("span",NS,z(f(e).bvid),1)])])]),u("button",{class:"text-btn",disabled:f(o),onClick:d[0]||(d[0]=(...c)=>f(n)&&f(n)(...c))},z(f(o)?"解析中…":"重新解析"),9,FS)])):ie("",!0)}}),OS=qe(ES,[["__scopeId","data-v-029c3589"]]),zS=["value",".disabled","placeholder"],MS=["value",".selected"],LS=We({__name:"FluentSelect",props:{modelValue:{},options:{},disabled:{type:Boolean},placeholder:{}},emits:["update:modelValue"],setup(t,{emit:e}){const o=t,n=e,r=ue(()=>o.modelValue===void 0?"":String(o.modelValue));function s(i){const a=i.target.value??"",l=o.options.find(d=>String(d.value)===a);n("update:modelValue",l?l.value:a)}return(i,a)=>(y(),C("fluent-dropdown",{class:"f-select",value:r.value,".disabled":t.disabled,placeholder:t.placeholder,onChange:s},[u("fluent-listbox",null,[(y(!0),C($e,null,mo(t.options,l=>(y(),C("fluent-option",{key:String(l.value),value:String(l.value),".selected":String(l.value)===r.value},[a[0]||(a[0]=u("span",{slot:"checked-indicator",class:"option-indicator"},null,-1)),Ve(" "+z(l.label),1)],40,MS))),128))])],40,zS))}}),Un=qe(LS,[["__scopeId","data-v-f46c932e"]]),HS={key:0,class:"card pages-card"},DS={class:"card-head"},RS={class:"head-actions"},VS={class:"select-all"},US=[".checked"],jS={class:"badge"},WS={class:"pages-list"},qS=[".checked","onChange"],GS={class:"page-no"},KS={class:"page-body"},XS={class:"page-title"},JS={class:"page-sub tiny muted"},YS={class:"page-controls"},QS={class:"select-sm"},ZS={class:"select-sm"},ex=["onClick"],tx=We({__name:"PagesCard",setup(t){const{videoInfo:e,selectedPages:o,togglePage:n,isAllPagesSelected:r,toggleAllPages:s,effectiveSelected:i,pageQuality:a,pageCodec:l,qualityOptionsFor:d,qualityLabelFor:c,codecOptionsFor:p,codecLabelFor:v,fmtDuration:w,startPageDownload:A}=dt();function N(ee){return d(ee).map(Z=>({value:Z,label:c(Z)}))}function M(ee){return[{value:"",label:"默认"},...p(ee).map(Z=>({value:Z,label:v(Z)}))]}return(ee,Z)=>f(e)?(y(),C("div",HS,[u("div",DS,[Z[2]||(Z[2]=u("div",null,[u("h2",{class:"section-title"},"分 P 列表"),u("p",{class:"section-sub tiny"},"勾选要下载的分 P；默认全选，可点「全选」快速切换")],-1)),u("div",RS,[u("label",VS,[u("fluent-checkbox",{".checked":f(r)(),onChange:Z[0]||(Z[0]=(...Y)=>f(s)&&f(s)(...Y))},null,40,US),Z[1]||(Z[1]=u("span",null,"全选",-1))]),u("span",jS,z(f(i)().length)+" / "+z(f(e).pages.length)+" 选中",1)])]),u("div",WS,[(y(!0),C($e,null,mo(f(e).pages,Y=>(y(),C("div",{key:Y.page,class:Qe(["page-item",{picked:f(o).has(Y.page)}])},[u("fluent-checkbox",{class:"page-check",".checked":f(o).has(Y.page),onChange:P=>f(n)(Y.page)},null,40,qS),u("div",GS,"P"+z(Y.page),1),u("div",KS,[u("div",XS,z(Y.part),1),u("div",JS,z(f(w)(Y.duration))+" · "+z(Y.sizeMB)+" MB",1),u("div",YS,[u("div",QS,[T(Un,{modelValue:f(a)[Y.page],"onUpdate:modelValue":P=>f(a)[Y.page]=P,options:N(Y)},null,8,["modelValue","onUpdate:modelValue","options"])]),u("div",ZS,[T(Un,{modelValue:f(l)[Y.page],"onUpdate:modelValue":P=>f(l)[Y.page]=P,options:M(Y)},null,8,["modelValue","onUpdate:modelValue","options"])]),u("fluent-button",{class:"page-download",size:"small",appearance:"primary",onClick:P=>f(A)(Y)},[T(ne,{slot:"start",name:"download",size:14}),Z[3]||(Z[3]=Ve(" 下载 ",-1))],8,ex)])])],2))),128))])])):ie("",!0)}}),ox=qe(tx,[["__scopeId","data-v-71d91a09"]]),nx={class:"codec-sort-wrap"},rx=["data-codec","aria-label","onPointerdown","onKeydown"],sx={class:"sort-label"},ix={class:"sort-label"},ax=We({__name:"CodecSort",props:{modelValue:{}},emits:["update:modelValue"],setup(t,{emit:e}){const o=t,n=e;let r=null,s;const i=H(null),a=H(null),l=H(null),d=H(null),c=H(null),p=ue(()=>{if(!d.value||!r)return{};const{x:P,y:J,width:ae,height:X}=d.value,G=r.containerRect;return{width:`${ae}px`,height:`${X}px`,transform:`translate3d(${P-G.left}px, ${J-G.top}px, 0) scale(1.04)`}});function v(P,J){let ae=J.from;for(let X=J.from+1;X<J.centers.length;X++)P>=J.centers[X]&&(ae=X);for(let X=0;X<J.from;X++)if(P<=J.centers[X]){ae=X;break}return ae}function w(P,J){var le;if(J.button!==0)return;const ae=J.currentTarget,X=i.value||ae.parentElement;if(!X)return;const G=ae.getBoundingClientRect(),oe=[...X.querySelectorAll(".codec-sort-item")];r={pointerId:J.pointerId,codec:P,el:ae,containerRect:X.getBoundingClientRect(),baseOrder:[...o.modelValue],centers:oe.map(we=>{const F=we.getBoundingClientRect();return F.left+F.width/2}),from:o.modelValue.indexOf(P),grabOffsetX:J.clientX-G.left,width:G.width,height:G.height},a.value=P,l.value=r.from,d.value={x:G.left,y:G.top,width:G.width,height:G.height},c.value=null;try{(le=ae.setPointerCapture)==null||le.call(ae,J.pointerId)}catch{}J.preventDefault()}function A(P){!r||r.pointerId!==P.pointerId||!d.value||(d.value={...d.value,x:P.clientX-r.grabOffsetX},l.value=v(P.clientX,r))}function N(P){c.value=P,s&&window.clearTimeout(s),s=window.setTimeout(()=>{c.value=null},300)}async function M(P){const J=i.value;if(!J){n("update:modelValue",P);return}const ae=new Map;for(const oe of J.querySelectorAll(".codec-sort-item")){const le=oe.dataset.codec;le&&ae.set(le,oe.getBoundingClientRect())}n("update:modelValue",P),await Vc();const X=[...J.querySelectorAll(".codec-sort-item")],G=[];for(const oe of X){const le=ae.get(oe.dataset.codec||"");if(!le)continue;const we=le.left-oe.getBoundingClientRect().left;Math.abs(we)<1||(oe.style.transition="none",oe.style.transform=`translateX(${we}px)`,G.push(oe))}G.length&&(J.offsetHeight,requestAnimationFrame(()=>{for(const oe of G){oe.style.transition="transform 200ms var(--curveDecelerateMid, cubic-bezier(0.1, 0.9, 0.2, 1))",oe.style.transform="";const le=()=>{oe.style.transition="",oe.removeEventListener("transitionend",le)};oe.addEventListener("transitionend",le)}}))}function ee(P){var G,oe;if(!r||r.pointerId!==P.pointerId)return;const J=r,ae=l.value??J.from;try{(oe=(G=J.el).releasePointerCapture)==null||oe.call(G,P.pointerId)}catch{}if(r=null,a.value=null,d.value=null,l.value=null,ae===J.from)return;const X=J.baseOrder.filter(le=>le!==J.codec);X.splice(ae,0,J.codec),M(X),N(J.codec)}function Z(P,J){const ae=[...o.modelValue],X=ae.indexOf(P);if(X<0)return;const G=Math.max(0,Math.min(ae.length-1,X+J));X!==G&&(ae.splice(X,1),ae.splice(G,0,P),M(ae),N(P))}function Y(P){if(!r||l.value===null||l.value===r.from)return"";const J=o.modelValue.indexOf(P),ae=o.modelValue.length-1;if(l.value>r.from){if(J===l.value+1)return"drop-before";if(l.value===ae&&J===l.value)return"drop-after"}else if(J===l.value)return"drop-before";return""}return bi(()=>{s&&window.clearTimeout(s)}),(P,J)=>{var ae;return y(),C("div",nx,[u("div",{ref_key:"sortEl",ref:i,class:"codec-sort"},[(y(!0),C($e,null,mo(t.modelValue,X=>(y(),C("div",{key:X,"data-codec":X,class:Qe(["codec-sort-item",{placeholder:a.value===X,dropped:c.value===X,[Y(X)]:!0}]),tabindex:"0","aria-label":`${X.toUpperCase()} 编码，左右方向键调整优先级`,onPointerdown:G=>w(X,G),onPointermove:A,onPointerup:ee,onPointercancel:ee,onKeydown:[oi(kn(G=>Z(X,-1),["prevent"]),["left"]),oi(kn(G=>Z(X,1),["prevent"]),["right"])]},[u("span",sx,z(X.toUpperCase()),1),T(ne,{name:"drag",size:14})],42,rx))),128))],512),d.value?(y(),C("div",{key:0,class:"codec-ghost",style:Ro(p.value),"aria-hidden":"true"},[u("span",ix,z((ae=a.value)==null?void 0:ae.toUpperCase()),1),T(ne,{name:"drag",size:14})],4)):ie("",!0)])}}}),fg=qe(ax,[["__scopeId","data-v-09345555"]]),lx={class:"card batch-card"},cx={class:"batch-body"},dx={class:"toggle-line batch-force"},ux=[".checked"],hx={class:"batch-actions"},fx={class:"path-text"},px={class:"tiny path-value"},gx=We({__name:"BatchCard",setup(t){const{batchQuality:e,codecOrder:o,force:n,downloadDir:r,changeDownloadDir:s,startBatchDownload:i,startListBatchDownload:a,effectiveSelected:l,listInfo:d,listSelected:c}=dt(),p=()=>!!d.value,v=()=>p()?c.value.size:l().length,w=()=>{var N;return p()?((N=d.value)==null?void 0:N.source)==="user"?"投稿":"视频":"个 P"},A=()=>p()?a():i();return(N,M)=>(y(),C("div",lx,[M[8]||(M[8]=u("div",{class:"card-head"},[u("div",null,[u("h2",{class:"section-title"},"批量操作"),u("p",{class:"section-sub tiny"},"拖动编码调整优先级")])],-1)),u("div",cx,[M[5]||(M[5]=u("label",{class:"input-label"},"清晰度",-1)),T(Un,{modelValue:f(e),"onUpdate:modelValue":M[0]||(M[0]=ee=>Ce(e)?e.value=ee:null),options:f(Fp)},null,8,["modelValue","options"]),M[6]||(M[6]=u("label",{class:"input-label"},"编码优先级",-1)),T(fg,{modelValue:f(o),"onUpdate:modelValue":M[1]||(M[1]=ee=>Ce(o)?o.value=ee:null)},null,8,["modelValue"]),u("label",dx,[u("fluent-switch",{".checked":f(n),onChange:M[2]||(M[2]=ee=>n.value=ee.target.checked)},null,40,ux),M[4]||(M[4]=u("span",null,"强制重新下载",-1))]),u("div",hx,[u("fluent-button",{appearance:"primary",onClick:A},[T(ne,{slot:"start",name:"download",size:16}),Ve(" 开始下载（"+z(v())+" "+z(w())+"） ",1)])])]),u("button",{class:"path-card path-block",type:"button",title:"点击更改下载目录",onClick:M[3]||(M[3]=(...ee)=>f(s)&&f(s)(...ee))},[T(ne,{name:"folder",size:20}),u("div",fx,[M[7]||(M[7]=u("div",{class:"tiny muted"},[Ve("下载目录 "),u("span",{class:"path-hint"},"（点击更改）")],-1)),u("div",px,z(f(r)),1)]),T(ne,{class:"path-chevron",name:"chevron",size:14})])]))}}),pg=qe(gx,[["__scopeId","data-v-07516f21"]]),bx={key:0,class:"result-view"},vx={class:"result-grid"},mx={class:"col side result-side"},yx=We({__name:"BvResultView",setup(t){const{videoInfo:e}=dt();return(o,n)=>f(e)?(y(),C("div",bx,[T(OS),u("div",vx,[T(ox),u("div",mx,[T(pg)])])])):ie("",!0)}}),kx=qe(yx,[["__scopeId","data-v-f4d5e478"]]),wx={key:0,class:"card info-card"},$x=["src"],Sx={class:"info-main"},xx={key:0,class:"owner tiny"},_x={class:"tiny muted"},Cx=["disabled"],Bx=We({__name:"ListInfoCard",setup(t){const{listInfo:e,inspecting:o,reparseCurrent:n}=dt(),r=ue(()=>{var i;return((i=e.value)==null?void 0:i.source)==="user"}),s=ue(()=>{var i;return!r.value&&!!((i=e.value)!=null&&i.owner)});return(i,a)=>f(e)?(y(),C("div",wx,[u("div",{class:Qe(["cover",{square:r.value}])},[f(e).cover?(y(),C("img",{key:0,src:f(e).cover,alt:"封面",referrerpolicy:"no-referrer"},null,8,$x)):(y(),Ue(ne,{key:1,name:r.value?"people":f(e).source==="series"?"series":"collection",size:r.value?30:26},null,8,["name","size"]))],2),u("div",Sx,[u("h2",null,z(f(e).name),1),s.value?(y(),C("div",xx,"UP 主："+z(f(e).owner),1)):ie("",!0),u("div",_x,[r.value?(y(),C($e,{key:0},[Ve(" UP 主 · "+z(f(e).items.length)+" 个投稿 ",1)],64)):f(e).source==="series"?(y(),C($e,{key:1},[Ve(" 视频列表 · "+z(f(e).items.length)+" 个视频 ",1)],64)):(y(),C($e,{key:2},[Ve(" 合集 · "+z(f(e).items.length)+" 个视频 ",1)],64))])]),u("button",{class:"text-btn",disabled:f(o),onClick:a[0]||(a[0]=(...l)=>f(n)&&f(n)(...l))},z(f(o)?"解析中…":"重新解析"),9,Cx)])):ie("",!0)}}),Ax=qe(Bx,[["__scopeId","data-v-58f6cde2"]]),Px={class:"item-top"},Ix=[".checked"],Tx={class:"cover"},Nx=["src"],Fx={class:"item-no"},Ex={class:"item-body"},Ox=["title"],zx={class:"item-sub tiny muted"},Mx={class:"item-controls"},Lx={class:"select-sm"},Hx={class:"select-sm"},Dx={key:0,class:"page-menu"},Rx={class:"select-sm page-summary"},Vx={class:"page-popover"},Ux=[".checked"],jx=[".checked","onChange"],Wx={class:"page-opt-label"},qx={key:0,class:"tiny muted page-opt-dur"},Gx=[".disabled"],Kx=We({__name:"ListItemCard",props:{item:{}},setup(t){const e=t,{listSelected:o,itemPages:n,itemQuality:r,itemCodec:s,toggleListItem:i,isItemAllPages:a,toggleItemAllPages:l,toggleItemPage:d,qualityOptionsForItem:c,qualityLabelFor:p,codecOptionsForItem:v,codecLabelFor:w,fmtDuration:A,startItemDownload:N,itemDetailLoading:M,observeItemDetail:ee,unobserveItemDetail:Z}=dt(),Y=H(null);ds(()=>{Y.value&&ee(Y.value,e.item.bvid)}),bi(()=>{Y.value&&Z(Y.value)});const P=ue(()=>o.value.has(e.item.index)),J=ue(()=>n.value[e.item.index]||new Set),ae=ue(()=>a(e.item.index)),X=ue(()=>e.item.pages.length>1),G=ue(()=>{if(!X.value)return"";const F=J.value.size;return F===e.item.pages.length?"全部分 P":`${F} 个分 P`}),oe=ue(()=>c(e.item).map(F=>({value:F,label:p(F)}))),le=ue(()=>{const F=[];if(e.item.owner&&F.push(e.item.owner),e.item.duration||e.item.sizeMB){const re=[];e.item.duration&&re.push(A(e.item.duration)),e.item.sizeMB&&re.push(`${e.item.sizeMB} MB`),F.push(re.join(" · "))}else M.has(e.item.bvid)&&F.push("加载中…");return X.value&&F.push(`${e.item.pages.length} 个分 P`),F.join(" · ")}),we=ue(()=>[{value:"",label:"默认"},...v(e.item).map(F=>({value:F,label:w(F)}))]);return(F,re)=>(y(),C("div",{ref_key:"root",ref:Y,class:"list-item"},[u("div",Px,[u("fluent-checkbox",{class:"item-check",".checked":P.value,onChange:re[0]||(re[0]=be=>f(i)(t.item.index))},null,40,Ix),u("div",Tx,[t.item.pic?(y(),C("img",{key:0,src:t.item.pic,alt:"封面",loading:"lazy",decoding:"async",referrerpolicy:"no-referrer"},null,8,Nx)):(y(),Ue(ne,{key:1,name:"film",size:18}))]),u("div",Fx,z(t.item.index),1),u("div",Ex,[u("div",{class:"item-title",title:t.item.title},z(t.item.title),9,Ox),u("div",zx,z(le.value),1)])]),u("div",Mx,[u("div",Lx,[T(Un,{modelValue:f(r)[t.item.index],"onUpdate:modelValue":re[1]||(re[1]=be=>f(r)[t.item.index]=be),options:oe.value},null,8,["modelValue","options"])]),u("div",Hx,[T(Un,{modelValue:f(s)[t.item.index],"onUpdate:modelValue":re[2]||(re[2]=be=>f(s)[t.item.index]=be),options:we.value},null,8,["modelValue","options"])]),X.value?(y(),C("details",Dx,[u("summary",Rx,[u("span",null,z(G.value),1),T(ne,{name:"chevron",size:11})]),u("div",Vx,[u("label",{class:Qe(["page-option all-option",{checked:ae.value}])},[u("fluent-checkbox",{".checked":ae.value,onChange:re[3]||(re[3]=be=>f(l)(t.item.index))},null,40,Ux),re[5]||(re[5]=u("span",null,"选择全部",-1))],2),re[6]||(re[6]=u("div",{class:"page-divider"},null,-1)),(y(!0),C($e,null,mo(t.item.pages,be=>(y(),C("label",{key:be.page,class:Qe(["page-option",{checked:J.value.has(be.page)}])},[u("fluent-checkbox",{".checked":J.value.has(be.page),onChange:V=>f(d)(t.item.index,be.page)},null,40,jx),u("span",Wx,"P"+z(be.page)+" · "+z(be.part),1),be.duration?(y(),C("span",qx,z(f(A)(be.duration)),1)):ie("",!0)],2))),128))])])):ie("",!0),u("fluent-button",{class:"item-download",size:"small",appearance:"primary",".disabled":!P.value||e.item.pages.length>0&&J.value.size===0,onClick:re[4]||(re[4]=be=>f(N)(t.item.index))},[T(ne,{slot:"start",name:"download",size:14}),re[7]||(re[7]=Ve(" 下载 ",-1))],40,Gx)])],512))}}),Xx=qe(Kx,[["__scopeId","data-v-3d273613"]]),Jx={key:0,class:"result-view"},Yx={class:"result-grid"},Qx={class:"card list-card"},Zx={class:"card-head"},e_={class:"section-title"},t_={class:"head-actions"},o_={class:"select-all"},n_=[".checked"],r_={class:"badge"},s_={class:"list-body"},i_={key:0,class:"empty-state tiny muted"},a_={class:"col side result-side"},l_=We({__name:"ListResultView",setup(t){const{listInfo:e,listSelected:o,isAllListItemsSelected:n,toggleAllListItems:r}=dt(),s=ue(()=>{var a;return((a=e.value)==null?void 0:a.source)==="user"?"投稿列表":"视频列表"}),i=ue(()=>{var a;return((a=e.value)==null?void 0:a.source)==="user"?"投稿":"视频"});return(a,l)=>f(e)?(y(),C("div",Jx,[T(Ax),u("div",Yx,[u("div",Qx,[u("div",Zx,[u("div",null,[u("h2",e_,z(s.value),1),l[1]||(l[1]=u("p",{class:"section-sub tiny"},"勾选条目；多 P 视频在编码右侧选择分 P，默认全选",-1))]),u("div",t_,[u("label",o_,[u("fluent-checkbox",{".checked":f(n)(),onChange:l[0]||(l[0]=(...d)=>f(r)&&f(r)(...d))},null,40,n_),l[2]||(l[2]=u("span",null,"全选",-1))]),u("span",r_,z(f(o).size)+" / "+z(f(e).items.length)+" 选中",1)])]),u("div",s_,[(y(!0),C($e,null,mo(f(e).items,d=>(y(),Ue(Xx,{key:d.bvid,item:d},null,8,["item"]))),128)),f(e).items.length?ie("",!0):(y(),C("div",i_,"没有解析到"+z(i.value),1))])]),u("div",a_,[T(pg)])])])):ie("",!0)}}),c_=qe(l_,[["__scopeId","data-v-21ad724c"]]),d_={class:"page download-page"},u_={key:0,class:"back-bar"},h_=["activeid"],f_={id:"video"},p_={id:"user"},g_={id:"season"},b_={id:"series"},v_={key:"parse",class:"workspace single entry"},m_={class:"col"},y_=We({__name:"DownloadPage",setup(t){const{kind:e,inspectResult:o,showResult:n,switchKind:r,resetInspect:s}=dt();return(i,a)=>(y(),C("section",d_,[a[7]||(a[7]=u("div",{class:"page-head"},[u("div",null,[u("h1",null,"视频下载"),u("p",{class:"section-sub"},"解析后勾选条目与分 P，再批量下载。")])],-1)),f(n)?(y(),C("div",u_,[u("button",{class:"text-btn",onClick:a[0]||(a[0]=(...l)=>f(s)&&f(s)(...l))},[T(ne,{name:"back",size:16}),a[2]||(a[2]=Ve(" 返回 ",-1))])])):(y(),C("fluent-tablist",{key:1,class:"mode-tabs",activeid:f(e),onChange:a[1]||(a[1]=l=>{var d;return f(r)(((d=l.target.activetab)==null?void 0:d.id)??f(e))})},[u("fluent-tab",f_,[T(ne,{slot:"start",name:"film",size:16}),a[3]||(a[3]=Ve(" 视频（BV 号）",-1))]),u("fluent-tab",p_,[T(ne,{slot:"start",name:"people",size:16}),a[4]||(a[4]=Ve(" UP 主",-1))]),u("fluent-tab",g_,[T(ne,{slot:"start",name:"collection",size:16}),a[5]||(a[5]=Ve(" 合集",-1))]),u("fluent-tab",b_,[T(ne,{slot:"start",name:"series",size:16}),a[6]||(a[6]=Ve(" 视频列表",-1))])],40,h_)),T(Dn,{name:"view",mode:"out-in"},{default:Vo(()=>{var l;return[f(n)?((l=f(o))==null?void 0:l.kind)==="video"?(y(),Ue(kx,{key:"video"})):(y(),Ue(c_,{key:"list"})):(y(),C("div",v_,[u("div",m_,[T(xS)])]))]}),_:1})]))}}),k_=qe(y_,[["__scopeId","data-v-009437a1"]]),cr=H({}),Ui=new Set;function w_(t){if(!t)return"";const e=cr.value[t];return e||(Ui.has(t)||(Ui.add(t),ye("cache_cover",{url:t}).then(o=>{cr.value={...cr.value,[t]:o||t},Ui.delete(t)}).catch(()=>{cr.value={...cr.value,[t]:t},Ui.delete(t)})),cr.value[t]||t)}const $_={covers:cr,coverSrc:w_};function S_(){return $_}const x_={class:"page queue-page"},__={class:"page-head"},C_={class:"head-actions"},B_=[".disabled"],A_=[".disabled"],P_=[".disabled"],I_=[".disabled"],T_={class:"card queue-page-card"},N_={class:"list-toolbar"},F_={class:"select-all"},E_=["checked"],O_={class:"tiny muted"},z_={class:"queue-scroll"},M_=["checked","onChange"],L_=["src"],H_={class:"video-info"},D_={class:"video-title"},R_={class:"video-meta tiny muted"},V_={class:"video-owner"},U_={class:"source-tag"},j_={class:"row-actions"},W_=["onClick"],q_=["onClick"],G_=["onClick"],K_=["onClick"],X_=["onClick"],J_=["onClick"],Y_={key:0,class:"progress-row"},Q_={class:"mini-progress"},Z_={key:0,class:"empty-state muted"},e6=We({__name:"QueuePage",setup(t){const{coverSrc:e}=S_(),{tasks:o,clearQueue:n,pauseTask:r,resumeTask:s,redownloadTask:i,openVideoFile:a,showInFolder:l,askDelete:d}=dt(),c=ue(()=>{const V=[];for(const Q of o.value){if(!Q.items.length){V.push({key:`${Q.id}-legacy`,task:Q,item:{bvid:Q.bvid,page:1,title:Q.title,pic:"",file:"",owner:"",source:"video",collectionName:"",collectionKind:"",index:0,taskId:Q.id,status:Q.status}});continue}for(const U of Q.items)V.push({key:`${Q.id}-${U.bvid}-${U.page}-${U.file}`,task:Q,item:U})}return V}),p=H(new Set);function v(V){return V.status==="running"?`下载中 ${A(V)}%`:V.status==="paused"?"已暂停":V.status==="done"?"已下载":V.status==="failed"?"失败":"排队中"}function w(V){return V==="done"?"success":V==="failed"?"warn":V==="paused"?"paused":V==="running"?"running":""}function A(V){return V.status==="done"?100:V.status==="queued"||V.status==="failed"?0:V.progress??0}function N(V){return V.status!=="failed"}function M(V){const Q=V.collectionName;return V.source==="series"?Q?`视频列表 · ${Q}`:"视频列表":V.source==="season"?Q?`合集 · ${Q}`:"合集":""}function ee(V,Q){return V.title||`${Q.title} · P${V.page}`}function Z(V){return V.item.owner?V.item.owner:V.item.collectionName?V.item.collectionName.split(" · ")[0]:(V.item.source==="user"||V.item.source==="season"||V.item.source==="series")&&V.task.title||""}function Y(V){return V.item.relPath?V.item.relPath:V.task.dir?V.task.files.find(U=>U.split(/[\\/]/).pop()===V.item.file)||V.item.file:""}function P(V){p.value.has(V)?p.value.delete(V):p.value.add(V)}function J(){const V=c.value.map(U=>U.key),Q=!V.every(U=>p.value.has(U));for(const U of V)Q?p.value.add(U):p.value.delete(U)}const ae=ue(()=>c.value.length>0&&c.value.every(V=>p.value.has(V.key))),X=ue(()=>c.value.filter(V=>p.value.has(V.key))),G=ue(()=>[...new Set(X.value.map(V=>V.task.id))]),oe=ue(()=>X.value.some(V=>V.item.status==="running"||V.item.status==="queued")),le=ue(()=>X.value.some(V=>V.item.status==="paused")),we=ue(()=>X.value.some(V=>V.item.status!=="running"));mn(c,V=>{const Q=new Set(V.map(U=>U.key));for(const U of[...p.value])Q.has(U)||p.value.delete(U)});function F(){for(const V of G.value)r(V)}function re(){for(const V of G.value)s(V)}function be(){for(const V of G.value)i(V)}return(V,Q)=>(y(),C("section",x_,[u("div",__,[Q[7]||(Q[7]=u("div",null,[u("h1",null,"任务队列"),u("p",{class:"section-sub"},"每个视频独立一行，实时查看分 P 下载与合成状态，支持暂停续传与批量操作。")],-1)),u("div",C_,[u("fluent-button",{".disabled":!oe.value,title:"暂停勾选视频所属的下载任务",onClick:F},[T(ne,{slot:"start",name:"pause",size:15}),Q[2]||(Q[2]=Ve(" 暂停 ",-1))],40,B_),u("fluent-button",{".disabled":!le.value,title:"继续勾选视频所属的下载任务（断点续传）",onClick:re},[T(ne,{slot:"start",name:"play",size:15}),Q[3]||(Q[3]=Ve(" 继续 ",-1))],40,A_),u("fluent-button",{".disabled":!we.value,title:"重新下载勾选视频",onClick:be},[T(ne,{slot:"start",name:"redo",size:15}),Q[4]||(Q[4]=Ve(" 重新下载 ",-1))],40,P_),u("fluent-button",{".disabled":!X.value.length,appearance:"steer",title:"删除勾选视频",onClick:Q[0]||(Q[0]=U=>f(d)(G.value,X.value.length))},[T(ne,{slot:"start",name:"delete",size:15}),Q[5]||(Q[5]=Ve(" 删除 ",-1))],40,I_),u("fluent-button",{title:"清空已完成/失败任务",onClick:Q[1]||(Q[1]=(...U)=>f(n)&&f(n)(...U))},[T(ne,{slot:"start",name:"refresh",size:15}),Q[6]||(Q[6]=Ve(" 清空队列 ",-1))])])]),u("div",T_,[u("div",N_,[u("label",F_,[u("input",{type:"checkbox",checked:ae.value,onChange:J},null,40,E_),u("span",O_,"全选（"+z(X.value.length)+"/"+z(c.value.length)+"）",1)]),Q[8]||(Q[8]=u("span",{class:"tiny muted batch-hint"},"暂停 / 继续作用于同一批下载任务",-1))]),u("div",z_,[(y(!0),C($e,null,mo(c.value,U=>(y(),C("div",{key:U.key,class:Qe(["video-row",{selected:p.value.has(U.key),legacy:!U.item.file}])},[u("input",{class:"row-check",type:"checkbox",checked:p.value.has(U.key),onChange:Se=>P(U.key)},null,40,M_),u("div",{class:Qe(["video-cover",U.item.status])},[U.item.pic?(y(),C("img",{key:0,src:f(e)(U.item.pic),alt:"封面",loading:"lazy",decoding:"async",referrerpolicy:"no-referrer"},null,8,L_)):(y(),Ue(ne,{key:1,name:"film",size:20}))],2),u("div",H_,[u("div",D_,z(ee(U.item,U.task)),1),u("div",R_,[Z(U)?(y(),C($e,{key:0},[u("span",V_,z(Z(U)),1),Q[9]||(Q[9]=u("span",{class:"dot"},"·",-1))],64)):ie("",!0),u("span",null,z(U.item.bvid),1),Q[11]||(Q[11]=u("span",{class:"dot"},"·",-1)),u("span",null,"P"+z(U.item.page),1),M(U.item)?(y(),C($e,{key:1},[Q[10]||(Q[10]=u("span",{class:"dot"},"·",-1)),u("span",U_,z(M(U.item)),1)],64)):ie("",!0)])]),u("span",{class:Qe(["badge",w(U.item.status)])},z(v(U.item)),3),u("div",j_,[U.item.status==="done"?(y(),C($e,{key:0},[u("button",{class:"action-btn",title:"打开视频",onClick:Se=>f(a)(U.task.dir||"",Y(U))},[T(ne,{name:"play",size:16})],8,W_),f(de)?ie("",!0):(y(),C("button",{key:0,class:"action-btn",title:"打开视频所在目录",onClick:Se=>f(l)(U.task.dir||"",Y(U))},[T(ne,{name:"folder",size:16})],8,q_))],64)):ie("",!0),U.item.status==="running"||U.item.status==="queued"?(y(),C("button",{key:1,class:"action-btn",title:"暂停所属下载任务",onClick:Se=>f(r)(U.task.id)},[T(ne,{name:"pause",size:16})],8,G_)):ie("",!0),U.item.status==="paused"?(y(),C("button",{key:2,class:"action-btn",title:"继续（断点续传）",onClick:Se=>f(s)(U.task.id)},[T(ne,{name:"play",size:16})],8,K_)):ie("",!0),U.item.status!=="running"?(y(),C("button",{key:3,class:"action-btn",title:"重新下载",onClick:Se=>f(i)(U.task.id)},[T(ne,{name:"redo",size:16})],8,X_)):ie("",!0),u("button",{class:"action-btn danger",title:"删除",onClick:Se=>f(d)([U.task.id],1)},[T(ne,{name:"delete",size:16})],8,J_)]),N(U.item)?(y(),C("div",Y_,[u("div",Q_,[u("div",{class:Qe(["mini-progress-fill",{done:U.item.status==="done",paused:U.item.status==="paused"}]),style:Ro({width:A(U.item)+"%"})},null,6)])])):ie("",!0)],2))),128)),c.value.length?ie("",!0):(y(),C("div",Z_,"队列为空，去「下载」页添加任务吧。"))])])]))}}),t6=qe(e6,[["__scopeId","data-v-b0849ae7"]]),o6={class:"page settings-page"},n6={class:"page-head"},r6={class:"section-sub"},s6={class:"card settings-shell"},i6={class:"settings-scroll"},a6={class:"settings-columns"},l6={class:"settings-column"},c6={class:"settings-section subtle-card user-card"},d6={class:"user-profile"},u6={class:"user-avatar"},h6=["src"],f6={class:"user-text"},p6={class:"tiny muted"},g6={class:"user-actions"},b6={class:"settings-section subtle-card"},v6={class:"tiny muted"},m6={class:"path-text"},y6={class:"setting-row"},k6={class:"setting-field"},w6={class:"setting-row"},$6={class:"setting-field"},S6={class:"setting-row"},x6={class:"setting-field short"},_6={class:"settings-section subtle-card"},C6={class:"setting-row column"},B6={class:"tiny muted"},A6={class:"setting-field wide"},P6={class:"setting-row column"},I6={class:"tiny muted"},T6={class:"setting-field wide"},N6={class:"setting-row column"},F6={class:"tiny muted"},E6={class:"setting-field wide"},O6={class:"tip subtle-card"},z6={class:"settings-column"},M6={class:"settings-section subtle-card"},L6={class:"setting-row"},H6={class:"setting-field short"},D6={key:0,class:"invalid-text"},R6={class:"setting-row"},V6={class:"setting-field"},U6={key:0,class:"setting-row accent-row"},j6={class:"setting-field current-accent"},W6={class:"setting-field"},q6={key:0,class:"accent-picker"},G6={class:"accent-picker-inner"},K6={class:"accent-picker-content"},X6={key:0,class:"color-group"},J6={class:"color-grid recent"},Y6=["title","onClick"],Q6={class:"color-group"},Z6={class:"color-grid"},e8=["title","onClick"],t8={class:"custom-row"},o8={class:"tiny muted"},n8=["value"],r8={class:"tip subtle-card"},s8={class:"settings-section subtle-card"},i8={key:0,class:"setting-row remote-toggle-row"},a8={class:"remote-toggle",title:"勾选立即开启"},l8={class:"setting-row column"},c8={class:"tiny muted"},d8={class:"setting-field wide"},u8={class:"setting-row column"},h8={class:"tiny muted"},f8={class:"setting-field wide"},p8={key:1,class:"setting-row column"},g8={class:"setting-field wide"},b8={key:2,class:"setting-row"},v8={class:"setting-field short"},m8={class:"setting-row remote-save-row"},y8={class:"tiny muted"},k8={class:"passkey-block"},w8=["aria-expanded"],$8={class:"passkey-head-text"},S8={class:"tiny muted"},x8={key:0,class:"tiny muted passkey-tip"},_8={key:1,class:"tiny passkey-error"},C8={key:0,class:"passkey-details"},B8={key:0,class:"passkey-list"},A8=["title"],P8={class:"tiny muted passkey-label"},I8={class:"tiny muted passkey-time"},T8=["disabled","onClick"],N8={key:1,class:"tiny muted passkey-empty"},F8=["disabled"],E8={class:"card reset-dialog"},O8={class:"dialog-head"},z8={class:"dialog-actions"},M8=["disabled"],L8=["disabled"],H8={class:"dialog-actions"},D8=We({__name:"SettingsPage",setup(t){const{downloadDir:e,namingTemplate:o,multiPageDirTemplate:n,collectionDirTemplate:r,quality:s,codecOrder:i,concurrency:a,cacheMB:l,maxCacheMB:d,cacheInvalid:c,themeMode:p,accentMode:v,customAccent:w,recentAccents:A,effectiveAccent:N,user:M,openUserSpace:ee,logout:Z,openLoginDialog:Y,changeDownloadDir:P,openModal:J,closeModal:ae,setThemeMode:X,setAccentMode:G,chooseAccent:oe,webRemote:le,webRemotePort:we,webRemoteUsername:F,webRemotePassword:re,webRemotePasswordConfirm:be,webRemoteHasPassword:V,saveWebRemote:Q,resetWebRemote:U,toggleWebRemote:Se}=dt(),lt=H(""),Co=H(!1);function tn(O){Se(O.target.checked)}function Dt(){if(!F.value.trim()){lt.value="confirm";return}Q()}async function Pi(){Co.value=!0;const O=await U();Co.value=!1,O&&(de?(lt.value="",window.location.reload()):(await ys(),lt.value="done"))}const er=H([]),co=H(!1),on=H(!1),tr=H(""),Bo=H(!1),Jt=H("");async function ys(){try{const O=await ye("webauthn_list");er.value=O.credentials??[]}catch{er.value=[]}}ds(async()=>{if(await ys(),de){const O=await Zf();on.value=O.usable&&"PublicKeyCredential"in window&&window.isSecureContext,tr.value=O.reason}});function h(O){if(!Number.isFinite(O)||O<=0)return"未知";const b=new Date(O*1e3);if(Number.isNaN(b.getTime()))return"未知";const _=xe=>String(xe).padStart(2,"0");return`${b.getFullYear()}-${_(b.getMonth()+1)}-${_(b.getDate())} ${_(b.getHours())}:${_(b.getMinutes())}`}function g(O,b){const _=b==null?void 0:b.name;return O==="register"?_==="NotAllowedError"?"添加通行密钥已取消或未获授权，请重试":"添加通行密钥失败，请检查浏览器权限后重试":"撤销通行密钥失败，请重试"}async function k(){Bo.value=!0,Jt.value="";try{await lm(),await ys()}catch(O){Jt.value=g("register",O)}finally{Bo.value=!1}}async function I(O){Bo.value=!0,Jt.value="";try{await ye("webauthn_revoke",{id:O}),await ys()}catch(b){Jt.value=g("revoke",b)}finally{Bo.value=!1}}const S=H(null),B=q$;function W(O){X(O)}function j(O){G(O)}function D(O){const b=parseInt(O.slice(1,3),16),_=parseInt(O.slice(3,5),16),xe=parseInt(O.slice(5,7),16);return(b*299+_*587+xe*114)/1e3>165}function x(O){return(de||v.value==="custom")&&w.value===O}function te(){var O;(O=S.value)==null||O.click()}function K(O){oe(O.target.value)}return(O,b)=>(y(),C("section",o6,[u("div",n6,[u("div",null,[b[24]||(b[24]=u("h1",null,"设置",-1)),u("p",r6,z(f(de)?"外观主题与主题色保存在当前浏览器本地存储，其余选项与远程主机共用 data/config.json。":"这些选项与命令行共用同一份 data/config.json，修改后自动保存。"),1)])]),u("div",s6,[u("div",i6,[u("div",a6,[u("div",l6,[u("div",c6,[b[27]||(b[27]=u("h2",{class:"section-title"},"账号",-1)),u("div",d6,[u("div",u6,[f(M).isLogin&&f(M).face?(y(),C("img",{key:0,src:f(M).face,alt:"头像",referrerpolicy:"no-referrer"},null,8,h6)):(y(),Ue(ne,{key:1,name:"people",size:24}))]),u("div",f6,[u("strong",null,z(f(M).isLogin?f(M).uname||"已登录":f(M).hasCredentials?"登录已失效":"未登录"),1),u("div",p6,z(f(M).isLogin?"已登录 B 站，可下载高清与会员内容":f(M).hasCredentials?"凭据已过期或被踢下线，请重新扫码登录":"扫码登录可解锁高清与会员内容"),1)])]),u("div",g6,[f(M).isLogin?(y(),C($e,{key:0},[u("fluent-button",{appearance:"outline",onClick:b[0]||(b[0]=(..._)=>f(ee)&&f(ee)(..._))},[T(ne,{slot:"start",name:"link",size:15}),b[25]||(b[25]=Ve(" 查看个人空间 ",-1))]),u("fluent-button",{class:"logout-button",appearance:"outline",onClick:b[1]||(b[1]=(..._)=>f(Z)&&f(Z)(..._))},[T(ne,{slot:"start",name:"people",size:15}),b[26]||(b[26]=Ve(" 退出登录 ",-1))])],64)):(y(),C("fluent-button",{key:1,appearance:"primary",onClick:b[2]||(b[2]=(..._)=>f(Y)&&f(Y)(..._))},[T(ne,{slot:"start",name:"people",size:15}),Ve(" "+z(f(M).hasCredentials?"重新登录":"扫码登录"),1)]))])]),u("div",b6,[b[32]||(b[32]=u("h2",{class:"section-title"},"下载",-1)),u("div",{class:Qe(["setting-row",{column:f(de)}])},[u("div",null,[b[28]||(b[28]=u("strong",null,"下载目录",-1)),u("div",v6,z(f(de)?"远程主机上的绝对路径，输入后自动保存":"点击选择成品 MP4 的保存位置"),1)]),f(de)?(y(),Ue(ho,{key:0,modelValue:f(e),"onUpdate:modelValue":b[3]||(b[3]=_=>Ce(e)?e.value=_:null),class:"path-input",type:"text"},null,8,["modelValue"])):(y(),C("button",{key:1,class:"path-field",title:"点击更改下载目录",onClick:b[4]||(b[4]=(..._)=>f(P)&&f(P)(..._))},[T(ne,{name:"folder",size:15}),u("span",m6,z(f(e)),1),T(ne,{name:"chevron",size:13})]))],2),u("div",y6,[b[29]||(b[29]=u("div",null,[u("strong",null,"默认清晰度"),u("div",{class:"tiny muted"},"缺档时自动升一级，帧率取最高")],-1)),u("div",k6,[T(Un,{modelValue:f(s),"onUpdate:modelValue":b[5]||(b[5]=_=>Ce(s)?s.value=_:null),options:f(Fp)},null,8,["modelValue","options"])])]),u("div",w6,[b[30]||(b[30]=u("div",null,[u("strong",null,"编码优先级"),u("div",{class:"tiny muted"},"从左到右尝试，AVC 始终兜底")],-1)),u("div",$6,[T(fg,{modelValue:f(i),"onUpdate:modelValue":b[6]||(b[6]=_=>Ce(i)?i.value=_:null)},null,8,["modelValue"])])]),u("div",S6,[b[31]||(b[31]=u("div",null,[u("strong",null,"并发数"),u("div",{class:"tiny muted"},"同时下载的分 P 数量")],-1)),u("div",x6,[T(ho,{modelValue:f(a),"onUpdate:modelValue":b[7]||(b[7]=_=>Ce(a)?a.value=_:null),type:"number",min:1,max:32},null,8,["modelValue"])])])]),u("div",_6,[b[37]||(b[37]=u("h2",{class:"section-title"},"文件名格式",-1)),u("div",C6,[u("div",null,[b[33]||(b[33]=u("strong",null,"成品文件名",-1)),u("div",B6,"可用变量："+z(f(V$)),1)]),u("div",A6,[T(ho,{modelValue:f(o),"onUpdate:modelValue":b[8]||(b[8]=_=>Ce(o)?o.value=_:null),type:"text"},null,8,["modelValue"])])]),u("div",P6,[u("div",null,[b[34]||(b[34]=u("strong",null,"多 P 视频文件夹",-1)),u("div",I6,"可用变量："+z(f(Bh)),1)]),u("div",T6,[T(ho,{modelValue:f(n),"onUpdate:modelValue":b[9]||(b[9]=_=>Ce(n)?n.value=_:null),type:"text"},null,8,["modelValue"])])]),u("div",N6,[u("div",null,[b[35]||(b[35]=u("strong",null,"合集 / UP 主文件夹",-1)),u("div",F6,"可用变量："+z(f(Bh)),1)]),u("div",E6,[T(ho,{modelValue:f(r),"onUpdate:modelValue":b[10]||(b[10]=_=>Ce(r)?r.value=_:null),type:"text"},null,8,["modelValue"])])]),u("div",O6,[T(ne,{name:"info",size:18}),b[36]||(b[36]=u("span",{class:"tiny muted"},"留空将恢复默认。文件名无需手写 .mp4；非法字符会被自动替换，过长自动截断。修改后自动保存，仅对新下载生效。",-1))])])]),u("div",z6,[u("div",M6,[b[45]||(b[45]=u("h2",{class:"section-title"},"性能与外观",-1)),u("div",L6,[b[38]||(b[38]=u("div",null,[u("strong",null,"内存下载缓存")],-1)),u("div",H6,[T(ho,{modelValue:f(l),"onUpdate:modelValue":b[11]||(b[11]=_=>Ce(l)?l.value=_:null),type:"number",min:0,max:f(d)},null,8,["modelValue","max"]),f(c)?(y(),C("div",D6,"数值无效")):ie("",!0)])]),u("div",R6,[b[39]||(b[39]=u("div",null,[u("strong",null,"外观主题")],-1)),u("div",V6,[T(Un,{"model-value":f(p),options:f(W$),"onUpdate:modelValue":W},null,8,["model-value","options"])])]),f(de)?(y(),C("div",U6,[b[40]||(b[40]=u("div",null,[u("strong",null,"主题色"),u("div",{class:"tiny muted"},"从下方色板选择，或用「查看颜色」自定义；仅保存在当前浏览器")],-1)),u("div",j6,[u("span",{class:"accent-dot",style:Ro({background:f(N)})},null,4),Ve(" "+z(f(N).toUpperCase()),1)])])):(y(),C("div",{key:1,class:Qe(["setting-row accent-row",{collapsed:f(v)!=="custom"}])},[b[41]||(b[41]=u("div",null,[u("strong",null,"主题色")],-1)),u("div",W6,[T(Un,{"model-value":f(v),options:f(B),"onUpdate:modelValue":j},null,8,["model-value","options"])])],2)),T(Dn,{name:"accent-collapse"},{default:Vo(()=>[f(de)||f(v)==="custom"?(y(),C("div",q6,[u("div",G6,[u("div",K6,[f(A).length?(y(),C("div",X6,[b[42]||(b[42]=u("div",{class:"group-label"},"最近使用的颜色",-1)),u("div",J6,[(y(!0),C($e,null,mo(f(A),_=>(y(),C("button",{key:_,class:Qe(["color-swatch",{selected:x(_),"dark-check":D(_)}]),style:Ro({background:_}),title:_,onClick:xe=>f(oe)(_)},[x(_)?(y(),Ue(ne,{key:0,name:"check",size:14})):ie("",!0)],14,Y6))),128))])])):ie("",!0),u("div",Q6,[u("div",Z6,[(y(!0),C($e,null,mo(f(G$),_=>(y(),C("button",{key:_,class:Qe(["color-swatch",{selected:x(_),"dark-check":D(_)}]),style:Ro({background:_}),title:_,onClick:xe=>f(oe)(_)},[x(_)?(y(),Ue(ne,{key:0,name:"check",size:14})):ie("",!0)],14,e8))),128))])]),u("div",t8,[u("div",null,[b[43]||(b[43]=u("strong",null,"自定义颜色",-1)),u("div",o8,"当前 "+z(f(N).toUpperCase()),1)]),u("fluent-button",{class:"color-button",appearance:"outline",onClick:te},"查看颜色"),u("input",{ref_key:"colorPicker",ref:S,class:"native-color",type:"color",value:f(w),onInput:K},null,40,n8)])])])])):ie("",!0)]),_:1}),b[46]||(b[46]=u("div",{class:"divider"},null,-1)),u("div",r8,[T(ne,{name:"info",size:18}),b[44]||(b[44]=u("span",{class:"tiny muted"},"缓存只在进程内复用相同 CDN 流；写盘采用双缓冲流式写入，不会等缓存占满才落盘。",-1))])]),u("div",s8,[b[53]||(b[53]=u("h2",{class:"section-title"},"Web 远程",-1)),f(de)?ie("",!0):(y(),C("div",i8,[b[47]||(b[47]=u("div",null,[u("strong",null,"开启 Web 远程"),u("div",{class:"tiny muted"},"勾选后立即在本机后台启动或停止远程服务")],-1)),u("label",a8,[Os(u("input",{"onUpdate:modelValue":b[12]||(b[12]=_=>Ce(le)?le.value=_:null),type:"checkbox",onChange:tn},null,544),[[qf,f(le)]])])])),u("div",l8,[u("div",null,[b[48]||(b[48]=u("strong",null,"远程用户名",-1)),u("div",c8,z(f(de)?"首次访问设置的账户名；留空并保存将重置远程账户":"手机浏览器访问时使用的账户名；留空并保存将删除登录用户与全部通行密钥"),1)]),u("div",d8,[T(ho,{modelValue:f(F),"onUpdate:modelValue":b[13]||(b[13]=_=>Ce(F)?F.value=_:null),type:"text",autocomplete:"username"},null,8,["modelValue"])])]),u("div",u8,[u("div",null,[b[49]||(b[49]=u("strong",null,"远程密码",-1)),u("div",h8,z(f(V)?"留空表示不修改当前密码":"至少 6 位，且不能全是数字"),1)]),u("div",f8,[T(ho,{modelValue:f(re),"onUpdate:modelValue":b[14]||(b[14]=_=>Ce(re)?re.value=_:null),type:"password",autocomplete:"new-password",placeholder:"留空不修改"},null,8,["modelValue"])])]),f(re)?(y(),C("div",p8,[b[50]||(b[50]=u("div",null,[u("strong",null,"确认远程密码"),u("div",{class:"tiny muted"},"再次输入新密码以确认")],-1)),u("div",g8,[T(ho,{modelValue:f(be),"onUpdate:modelValue":b[15]||(b[15]=_=>Ce(be)?be.value=_:null),type:"password",autocomplete:"new-password",placeholder:"再次输入新密码"},null,8,["modelValue"])])])):ie("",!0),f(de)?ie("",!0):(y(),C("div",b8,[b[51]||(b[51]=u("div",null,[u("strong",null,"端口"),u("div",{class:"tiny muted"},"默认 2636，手机访问需用同一局域网 IP")],-1)),u("div",v8,[T(ho,{modelValue:f(we),"onUpdate:modelValue":b[16]||(b[16]=_=>Ce(we)?we.value=_:null),type:"number",min:1,max:65535},null,8,["modelValue"])])])),u("div",m8,[u("span",y8,z(f(de)?"修改后立即对下次登录生效":"仅保存账户与端口，不影响远程开关"),1),u("fluent-button",{appearance:"primary",onClick:Dt},"保存远程设置")]),u("div",k8,[u("div",{class:"passkey-head",role:"button",tabindex:"0","aria-expanded":co.value,onClick:b[17]||(b[17]=_=>co.value=!co.value),onKeydown:[b[18]||(b[18]=oi(kn(_=>co.value=!co.value,["prevent"]),["enter"])),b[19]||(b[19]=oi(kn(_=>co.value=!co.value,["prevent"]),["space"]))]},[u("div",$8,[b[52]||(b[52]=u("strong",null,"通行密钥（WebAuthn）",-1)),u("div",S8,z(f(de)?"无密码登录；浏览器需 localhost 或 HTTPS 域名":"可在此撤销已注册的登录令牌"),1)]),u("span",{class:Qe(["passkey-chevron",{expanded:co.value}]),"aria-hidden":"true"},[T(ne,{name:"chevron",size:16})],2)],40,w8),f(de)&&!on.value?(y(),C("div",x8,z(tr.value||"当前环境不支持通行密钥"),1)):ie("",!0),Jt.value?(y(),C("div",_8,z(Jt.value),1)):ie("",!0),T(Dn,{name:"accent-collapse"},{default:Vo(()=>[co.value?(y(),C("div",C8,[er.value.length?(y(),C("div",B8,[(y(!0),C($e,null,mo(er.value,_=>(y(),C("div",{key:_.id,class:"passkey-row"},[u("span",{class:"passkey-id",title:_.id},z(_.id.slice(0,18))+"…",9,A8),u("span",P8,z(_.label),1),u("span",I8,"添加时间："+z(h(_.createdAt)),1),u("fluent-button",{class:"passkey-revoke",appearance:"secondary",disabled:Bo.value,onClick:xe=>I(_.id)}," 撤销 ",8,T8)]))),128))])):(y(),C("div",N8,"尚未注册通行密钥")),f(de)&&on.value?(y(),C("fluent-button",{key:2,class:"passkey-register",appearance:"secondary",disabled:Bo.value,onClick:k},z(Bo.value?"添加中…":"添加通行密钥"),9,F8)):ie("",!0)])):ie("",!0)]),_:1})])])])])])]),T(Dn,{name:"reset-fade",onBeforeEnter:f(J),onAfterLeave:f(ae)},{default:Vo(()=>[lt.value?(y(),C("div",{key:0,class:"reset-overlay",onClick:b[23]||(b[23]=kn(_=>lt.value="",["self"]))},[u("div",E8,[u("div",O8,[u("strong",null,z(lt.value==="done"?"重置完成":"重置 Web 远程账户？"),1),u("button",{class:"dialog-close",title:"关闭",onClick:b[20]||(b[20]=_=>lt.value="")},[T(ne,{name:"close",size:16})])]),lt.value==="confirm"?(y(),C($e,{key:0},[b[54]||(b[54]=u("p",{class:"confirm-text"}," 将删除 Web 登录用户和全部通行密钥，远程服务一并停止；下次访问时需重新设置用户名和密码。此操作不可撤销。 ",-1)),u("div",z8,[u("fluent-button",{disabled:Co.value,onClick:b[21]||(b[21]=_=>lt.value="")},"取消",8,M8),u("fluent-button",{appearance:"primary",disabled:Co.value,onClick:Pi},z(Co.value?"重置中…":"确认重置"),9,L8)])],64)):(y(),C($e,{key:1},[b[55]||(b[55]=u("p",{class:"confirm-text"},"已删除 Web 登录用户与全部通行密钥，恢复到未设置用户名密码状态。",-1)),u("div",H8,[u("fluent-button",{appearance:"primary",onClick:b[22]||(b[22]=_=>lt.value="")},"知道了")])],64))])])):ie("",!0)]),_:1},8,["onBeforeEnter","onAfterLeave"])]))}}),R8=qe(D8,[["__scopeId","data-v-c177cb30"]]),V8={key:0,class:"toast card"},U8=We({__name:"ToastMessage",setup(t){const{toast:e}=dt();return(o,n)=>(y(),Ue(Dn,{name:"toast"},{default:Vo(()=>[f(e)?(y(),C("div",V8,z(f(e)),1)):ie("",!0)]),_:1}))}}),j8=qe(U8,[["__scopeId","data-v-8f58c10c"]]),W8={class:"card login-dialog"},q8={class:"dialog-head"},G8=["src"],K8={key:1,class:"qr-placeholder"},X8={key:2,class:"qr-invalid-mask"},J8={class:"dialog-actions"},Y8=We({__name:"LoginDialog",setup(t){const{loginDialogOpen:e,qr:o,closeLoginDialog:n,refreshQr:r,openModal:s,closeModal:i}=dt(),a=ue(()=>o.value.status==="expired"||o.value.status==="failed");return(l,d)=>(y(),Ue(Dn,{name:"login-fade",onBeforeEnter:f(s),onLeave:f(i)},{default:Vo(()=>[f(e)?(y(),C("div",{key:0,class:"login-overlay",onClick:d[3]||(d[3]=kn((...c)=>f(n)&&f(n)(...c),["self"]))},[u("div",W8,[u("div",q8,[d[4]||(d[4]=u("h2",{class:"section-title"},"扫码登录 B 站",-1)),u("fluent-button",{class:"dialog-close",size:"small",appearance:"subtle","icon-only":"",title:"关闭",onClick:d[0]||(d[0]=(...c)=>f(n)&&f(n)(...c))},[T(ne,{name:"close",size:14})])]),u("div",{class:Qe(["qr-wrap",{"is-invalid":a.value}])},[f(o).image?(y(),C("img",{key:0,src:f(o).image,alt:"登录二维码"},null,8,G8)):(y(),C("div",K8,[T(ne,{name:"mica",size:46})])),a.value?(y(),C("div",X8,[u("span",null,z(f(o).status==="expired"?"二维码失效":"二维码获取失败"),1)])):ie("",!0)],2),u("p",{class:Qe(["qr-message",{"is-error":f(o).status==="failed"||f(o).status==="expired"}])},z(f(o).message),3),d[5]||(d[5]=u("p",{class:"section-sub"},"使用手机 B 站 App 扫描二维码，并在手机上确认登录。",-1)),u("div",J8,[u("fluent-button",{onClick:d[1]||(d[1]=(...c)=>f(r)&&f(r)(...c))},"刷新二维码"),u("fluent-button",{appearance:"primary",onClick:d[2]||(d[2]=(...c)=>f(n)&&f(n)(...c))},"关闭")])])])):ie("",!0)]),_:1},8,["onBeforeEnter","onLeave"]))}}),Q8=qe(Y8,[["__scopeId","data-v-6f1f2328"]]),Z8={class:"card confirm-dialog"},eC={class:"dialog-head"},tC={class:"confirm-text"},oC={class:"confirm-check"},nC={class:"dialog-actions"},rC=We({__name:"ConfirmDialog",setup(t){const{confirmOpen:e,confirmTaskIds:o,confirmRowCount:n,alsoDeleteFiles:r,confirmDelete:s,openModal:i,closeModal:a}=dt();return(l,d)=>(y(),Ue(Dn,{name:"confirm-fade",onBeforeEnter:f(i),onLeave:f(a)},{default:Vo(()=>[f(e)?(y(),C("div",{key:0,class:"confirm-overlay",onClick:d[4]||(d[4]=kn(c=>e.value=!1,["self"]))},[u("div",Z8,[u("div",eC,[d[5]||(d[5]=u("strong",null,"删除任务",-1)),u("button",{class:"dialog-close",title:"关闭",onClick:d[0]||(d[0]=c=>e.value=!1)},[T(ne,{name:"close",size:15})])]),u("p",tC," 确定删除选中的 "+z(f(n))+" 个视频（属于 "+z(f(o).length)+" 个下载任务）吗？此操作不可撤销。 ",1),u("label",oC,[Os(u("input",{"onUpdate:modelValue":d[1]||(d[1]=c=>Ce(r)?r.value=c:null),type:"checkbox"},null,512),[[qf,f(r)]]),d[6]||(d[6]=u("span",null,"同时删除已下载的文件",-1))]),d[7]||(d[7]=u("p",{class:"tiny muted confirm-hint"},"未勾选时保留已下载文件；未完成的分片文件一律清理。",-1)),u("div",nC,[u("fluent-button",{onClick:d[2]||(d[2]=c=>e.value=!1)},"取消"),u("fluent-button",{appearance:"primary",onClick:d[3]||(d[3]=(...c)=>f(s)&&f(s)(...c))},"删除")])])])):ie("",!0)]),_:1},8,["onBeforeEnter","onLeave"]))}}),sC=qe(rC,[["__scopeId","data-v-1b502a95"]]),iC={class:"card close-dialog"},aC={class:"dialog-head"},lC={class:"dialog-actions"},cC=We({__name:"CloseDialog",setup(t){const{closeConfirmOpen:e,doShutdown:o,openModal:n,closeModal:r}=dt();return(s,i)=>(y(),Ue(Dn,{name:"close-fade",onBeforeEnter:f(n),onLeave:f(r)},{default:Vo(()=>[f(e)?(y(),C("div",{key:0,class:"close-overlay",onClick:i[3]||(i[3]=kn(a=>e.value=!1,["self"]))},[u("div",iC,[u("div",aC,[i[4]||(i[4]=u("strong",null,"关闭程序",-1)),u("button",{class:"dialog-close",title:"关闭",onClick:i[0]||(i[0]=a=>e.value=!1)},[T(ne,{name:"close",size:15})])]),i[5]||(i[5]=u("p",{class:"confirm-text"}," 还有任务正在下载。关闭后下载会停止，合成到一半的文件会清理；已下载的分片会保留，下次打开可点「继续」从断点接着下。 ",-1)),u("div",lC,[u("fluent-button",{onClick:i[1]||(i[1]=a=>e.value=!1)},"取消"),u("fluent-button",{appearance:"primary",onClick:i[2]||(i[2]=(...a)=>f(o)&&f(o)(...a))},"关闭并退出")])])])):ie("",!0)]),_:1},8,["onBeforeEnter","onLeave"]))}}),dC=qe(cC,[["__scopeId","data-v-a71fd250"]]),uC={class:"gate"},hC={class:"gate-card card"},fC={class:"gate-icon"},pC={class:"muted"},gC={key:0},bC={key:1,class:"gate-error"},vC=["disabled"],mC=["disabled"],yC="至少 6 位，且不能全是数字",kC=We({__name:"WebGate",props:{session:{}},emits:["done"],setup(t,{emit:e}){const o=t,n=e,r=H(""),s=H(""),i=H(""),a=H(!1),l=H(!1),d=H(""),c=H(!1);ds(async()=>{if(!o.session.firstRun&&!(!("PublicKeyCredential"in window)||!window.isSecureContext))try{const N=await Zf();c.value=N.usable&&N.registered>0}catch{c.value=!1}});function p(){return r.value.trim()?s.value.length<6?`密码${yC}`:/^\d+$/.test(s.value)?"密码不能全是数字":o.session.firstRun&&s.value!==i.value?"两次输入的密码不一致":"":"用户名不能为空"}async function v(){const N=p();if(N){d.value=N;return}a.value=!0,d.value="";try{o.session.firstRun?await hm(r.value.trim(),s.value):await fm(r.value.trim(),s.value),n("done")}catch(M){d.value=String(M)}finally{a.value=!1}}function w(N){return(N==null?void 0:N.name)==="NotAllowedError"?"通行密钥登录已取消或未获授权，请重试或使用密码登录":"通行密钥登录失败，请重试或使用密码登录"}async function A(){l.value=!0,d.value="";try{await cm(),n("done")}catch(N){d.value=w(N)}finally{l.value=!1}}return(N,M)=>(y(),C("div",uC,[u("div",hC,[u("div",fC,[T(ne,{name:"people",size:28})]),u("h1",null,z(t.session.firstRun?"设置 Web 远程账户":"登录 Web 远程"),1),u("p",pC,z(t.session.firstRun?"首次访问请设置用户名和密码，之后在手机或浏览器中用同一账户登录。":"请输入远程用户名和密码以继续。"),1),u("form",{onSubmit:kn(v,["prevent"])},[u("label",null,[M[3]||(M[3]=u("span",null,"用户名",-1)),Os(u("input",{"onUpdate:modelValue":M[0]||(M[0]=ee=>r.value=ee),type:"text",autocomplete:"username",placeholder:"请输入用户名"},null,512),[[Cl,r.value]])]),u("label",null,[M[4]||(M[4]=u("span",null,"密码",-1)),Os(u("input",{"onUpdate:modelValue":M[1]||(M[1]=ee=>s.value=ee),type:"password",autocomplete:"current-password",placeholder:"请输入密码"},null,512),[[Cl,s.value]])]),t.session.firstRun?(y(),C("label",gC,[M[5]||(M[5]=u("span",null,"确认密码",-1)),Os(u("input",{"onUpdate:modelValue":M[2]||(M[2]=ee=>i.value=ee),type:"password",autocomplete:"new-password",placeholder:"再次输入密码"},null,512),[[Cl,i.value]])])):ie("",!0),d.value?(y(),C("div",bC,z(d.value),1)):ie("",!0),u("button",{class:"gate-submit",type:"submit",disabled:a.value},z(a.value?"请稍候…":t.session.firstRun?"创建并进入":"登录"),9,vC),c.value&&!t.session.firstRun?(y(),C($e,{key:2},[M[6]||(M[6]=u("div",{class:"gate-divider"},"或",-1)),u("button",{class:"gate-passkey",type:"button",disabled:l.value||a.value,onClick:A},[T(ne,{name:"people",size:17}),Ve(" "+z(l.value?"正在验证…":"使用通行密钥登录"),1)],8,mC)],64)):ie("",!0)],32)])]))}}),wC=qe(kC,[["__scopeId","data-v-35d55578"]]),$C={key:0,class:"web-logout-wrap"},SC={class:"body"},xC=We({__name:"App",setup(t){const{nav:e,modalOpen:o,init:n,dispose:r}=dt(),s=H(null);mn(e,async()=>{await Vc(),s.value&&(s.value.scrollTop=0)});const i=H(null),a=H(!1);let l=null;async function d(){a.value||(a.value=!0,await n())}async function c(){i.value=await Mi(),i.value.authenticated&&await d()}async function p(){if(!(!de||!a.value))try{const w=await Mi();w.authenticated||(a.value=!1,i.value=w,r())}catch{}}async function v(){await pm(),i.value=await Mi(),a.value=!1,r()}return ds(async()=>{de&&(i.value=await Mi(),!i.value.authenticated)||(await d(),de&&(l=setInterval(p,6e4)))}),bi(()=>{l&&clearInterval(l),a.value&&r()}),(w,A)=>f(de)&&i.value&&!i.value.authenticated?(y(),Ue(wC,{key:0,session:i.value,onDone:c},null,8,["session"])):a.value?(y(),C("div",{key:1,class:Qe(["app-shell",{"modal-open":f(o),"web-mode":f(de)}])},[f(de)?(y(),C("div",$C,[u("fluent-button",{class:"web-logout",appearance:"outline",title:"退出 Web 登录（不影响 B 站登录）",onClick:v}," 退出登录 ")])):ie("",!0),f(de)?ie("",!0):(y(),Ue(L4,{key:1})),u("div",SC,[T(tS,{"web-logout-action":f(de)?v:void 0},null,8,["web-logout-action"]),u("main",{ref_key:"contentEl",ref:s,class:"content"},[f(e)==="download"?(y(),Ue(k_,{key:0})):f(e)==="queue"?(y(),Ue(t6,{key:1})):(y(),Ue(R8,{key:2}))],512)]),T(j8),T(Q8),T(sC),f(de)?ie("",!0):(y(),Ue(dC,{key:2}))],2)):ie("",!0)}}),_C=qe(xC,[["__scopeId","data-v-e1feb625"]]);Gv(_C).mount("#app");
