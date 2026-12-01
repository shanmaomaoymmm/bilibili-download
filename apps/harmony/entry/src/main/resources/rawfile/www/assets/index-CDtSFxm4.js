var Xd=t=>{throw TypeError(t)};var fl=(t,e,o)=>e.has(t)||Xd("Cannot "+o);var q=(t,e,o)=>(fl(t,e,"read from private field"),o?o.call(t):e.get(t)),At=(t,e,o)=>e.has(t)?Xd("Cannot add the same private member more than once"):e instanceof WeakSet?e.add(t):e.set(t,o),et=(t,e,o,n)=>(fl(t,e,"write to private field"),n?n.call(t,o):e.set(t,o),o),rt=(t,e,o)=>(fl(t,e,"access private method"),o);(function(){const e=document.createElement("link").relList;if(e&&e.supports&&e.supports("modulepreload"))return;for(const r of document.querySelectorAll('link[rel="modulepreload"]'))n(r);new MutationObserver(r=>{for(const s of r)if(s.type==="childList")for(const i of s.addedNodes)i.tagName==="LINK"&&i.rel==="modulepreload"&&n(i)}).observe(document,{childList:!0,subtree:!0});function o(r){const s={};return r.integrity&&(s.integrity=r.integrity),r.referrerPolicy&&(s.referrerPolicy=r.referrerPolicy),r.crossOrigin==="use-credentials"?s.credentials="include":r.crossOrigin==="anonymous"?s.credentials="omit":s.credentials="same-origin",s}function n(r){if(r.ep)return;r.ep=!0;const s=o(r);fetch(r.href,s)}})();/**
* @vue/shared v3.5.46
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/function Nc(t){const e=Object.create(null);for(const o of t.split(","))e[o]=1;return o=>o in e}const Le={},ur=[],Do=()=>{},Oh=()=>!1,Ma=t=>t.charCodeAt(0)===111&&t.charCodeAt(1)===110&&(t.charCodeAt(2)>122||t.charCodeAt(2)<97),La=t=>t.startsWith("onUpdate:"),nt=Object.assign,Fc=(t,e)=>{const o=t.indexOf(e);o>-1&&t.splice(o,1)},bg=Object.prototype.hasOwnProperty,Ce=(t,e)=>bg.call(t,e),ae=Array.isArray,Mn=t=>cs(t)==="[object Map]",Zr=t=>cs(t)==="[object Set]",Jd=t=>cs(t)==="[object Date]",ve=t=>typeof t=="function",Xe=t=>typeof t=="string",$o=t=>typeof t=="symbol",Fe=t=>t!==null&&typeof t=="object",Eh=t=>(Fe(t)||ve(t))&&ve(t.then)&&ve(t.catch),zh=Object.prototype.toString,cs=t=>zh.call(t),mg=t=>cs(t).slice(8,-1),Mh=t=>cs(t)==="[object Object]",Oc=t=>Xe(t)&&t!=="NaN"&&t[0]!=="-"&&""+parseInt(t,10)===t,Os=Nc(",key,ref,ref_for,ref_key,onVnodeBeforeMount,onVnodeMounted,onVnodeBeforeUpdate,onVnodeUpdated,onVnodeBeforeUnmount,onVnodeUnmounted"),yg=1e4,Ha=t=>{let e=Object.create(null),o=0;return(n=>{const r=e[n];return r!==void 0?r:(++o>yg&&(e=Object.create(null),o=1),e[n]=t(n))})},wg=/-\w/g,bo=Ha(t=>t.replace(wg,e=>e.slice(1).toUpperCase())),kg=/\B([A-Z])/g,Jn=Ha(t=>t.replace(kg,"-$1").toLowerCase()),Lh=Ha(t=>t.charAt(0).toUpperCase()+t.slice(1)),pl=Ha(t=>t?`on${Lh(t)}`:""),Mo=(t,e)=>!Object.is(t,e),qi=(t,...e)=>{for(let o=0;o<t.length;o++)t[o](...e)},Hh=(t,e,o,n=!1)=>{Object.defineProperty(t,e,{configurable:!0,enumerable:!1,writable:n,value:o})},Ec=t=>{const e=parseFloat(t);return isNaN(e)?t:e},$g=t=>{const e=Xe(t)?Number(t):NaN;return isNaN(e)?t:e};let Yd;const Da=()=>Yd||(Yd=typeof globalThis<"u"?globalThis:typeof self<"u"?self:typeof window<"u"?window:typeof global<"u"?global:{});function Ro(t){if(ae(t)){const e={};for(let o=0;o<t.length;o++){const n=t[o],r=Xe(n)?Cg(n):Ro(n);if(r)for(const s in r)e[s]=r[s]}return e}else if(Xe(t)||Fe(t))return t}const Sg=/;(?![^(]*\))/g,xg=/:([^]+)/,_g=/"(?:[^"\\]|\\[^])*"|'(?:[^'\\]|\\[^])*'|\\[^]|\/\*[^]*?\*\//g;function Cg(t){const e={};return t.replace(_g,o=>o.startsWith("/*")?"":o).split(Sg).forEach(o=>{if(o){const n=o.split(xg);n.length>1&&(e[n[0].trim()]=n[1].trim())}}),e}function Ze(t){let e="";if(Xe(t))e=t;else if(ae(t))for(let o=0;o<t.length;o++){const n=Ze(t[o]);n&&(e+=n+" ")}else if(Fe(t))for(const o in t)t[o]&&(e+=o+" ");return e.trim()}const Bg="itemscope,allowfullscreen,disablepictureinpicture,disableremoteplayback,formnovalidate,ismap,nomodule,novalidate,playsinline,readonly",Ag=Nc(Bg);function Dh(t){return!!t||t===""}function Pg(t,e,o){if(t.length!==e.length)return!1;let n=!0;for(let r=0;n&&r<t.length;r++)n=ds(t[r],e[r],o);return n}function Qd(t,e,o){if(t.size!==e.size)return!1;const n=Array.from(e),r=new Uint8Array(n.length);for(const s of t){let i=-1;for(let a=0;a<n.length;a++)if(!r[a]&&ds(s,n[a],o)){i=a;break}if(i<0)return!1;r[i]=1}return!0}function Ig(t,e,o){let n=Mn(t),r=Mn(e);if(n||r||(n=Zr(t),r=Zr(e),n||r))return n&&r?Qd(t,e,o):!1;const s=Object.keys(t).length,i=Object.keys(e).length;if(s!==i)return!1;for(const a in t){const l=Ce(t,a),d=Ce(e,a);if(l&&!d||!l&&d||!ds(t[a],e[a],o))return!1}return eu(t)===eu(e)}function Zd(t,e,o,n){o||(o=[new Map,new Map]);const[r,s]=o;if(r.has(t)||s.has(e))return r.get(t)===e&&s.get(e)===t;r.set(t,e),s.set(e,t);const i=n(t,e,o);return r.delete(t),s.delete(e),i}function ds(t,e,o){if(t===e)return!0;let n=Jd(t),r=Jd(e);return n||r?n&&r?t.getTime()===e.getTime():!1:(n=$o(t),r=$o(e),n||r?t===e:(n=ae(t),r=ae(e),n||r?n&&r?Zd(t,e,o,Pg):!1:(n=Fe(t),r=Fe(e),n||r?!n||!r?!1:Zd(t,e,o,Ig):String(t)===String(e))))}function Rh(t,e){return t.findIndex(o=>ds(o,e))}function eu(t){return Object.getPrototypeOf(t)===null&&t[Symbol.toPrimitive]==null&&typeof t.toString!="function"&&typeof t.valueOf!="function"?cs(t):String(t)}const Vh=t=>!!(t&&t.__v_isRef===!0),E=t=>Xe(t)?t:t==null?"":ae(t)||Fe(t)&&(t.toString===zh||!ve(t.toString))?Vh(t)?E(t.value):JSON.stringify(t,Uh,2):String(t),Uh=(t,e)=>Vh(e)?Uh(t,e.value):Mn(e)?{[`Map(${e.size})`]:[...e.entries()].reduce((o,[n,r],s)=>(o[gl(n,s)+" =>"]=r,o),{})}:Zr(e)?{[`Set(${e.size})`]:[...e.values()].map(o=>gl(o))}:$o(e)?gl(e):Fe(e)&&!ae(e)&&!Mh(e)?String(e):e,gl=(t,e="")=>{var o;return $o(t)?`Symbol(${(o=t.description)!=null?o:e})`:t};/**
* @vue/reactivity v3.5.46
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/let ut;class Tg{constructor(e=!1){this.detached=e,this._active=!0,this._on=0,this.effects=[],this.cleanups=[],this._isPaused=!1,this._warnOnRun=!0,this.__v_skip=!0,!e&&ut&&(ut.active?(this.parent=ut,this.index=(ut.scopes||(ut.scopes=[])).push(this)-1):(this._active=!1,this._warnOnRun=!1))}get active(){return this._active}pause(){if(this._active){this._isPaused=!0;let e,o;if(this.scopes){const n=this.scopes.slice();for(e=0,o=n.length;e<o;e++)n[e].pause()}for(e=0,o=this.effects.length;e<o;e++)this.effects[e].pause()}}resume(){if(this._active&&this._isPaused){this._isPaused=!1;let e,o;if(this.scopes){const r=this.scopes.slice();for(e=0,o=r.length;e<o;e++)r[e].resume()}const n=this.effects.slice();for(e=0,o=n.length;e<o;e++)n[e].resume()}}run(e){if(this._active){const o=ut;try{return ut=this,e()}finally{ut=o}}}on(){++this._on===1&&(this.prevScope=ut,ut=this)}off(){if(this._on>0&&--this._on===0){if(ut===this)ut=this.prevScope;else{let e=ut;for(;e;){if(e.prevScope===this){e.prevScope=this.prevScope;break}e=e.prevScope}}this.prevScope=void 0}}stop(e){if(this._active){this._active=!1;let o,n;for(o=0,n=this.effects.length;o<n;o++)this.effects[o].stop();for(this.effects.length=0,o=0,n=this.cleanups.length;o<n;o++)this.cleanups[o]();if(this.cleanups.length=0,this.scopes){const r=this.scopes.slice();for(o=0,n=r.length;o<n;o++)r[o].stop(!0);this.scopes.length=0}if(!this.detached&&this.parent&&!e){const r=this.parent.scopes.pop();r&&r!==this&&(this.parent.scopes[this.index]=r,r.index=this.index)}this.parent=void 0}}}function Ng(){return ut}let Re;const vl=new WeakSet;class jh{constructor(e){this.fn=e,this.deps=void 0,this.depsTail=void 0,this.flags=5,this.next=void 0,this.cleanup=void 0,this.scheduler=void 0,ut&&(ut.active?ut.effects.push(this):this.flags&=-2)}pause(){this.flags|=64}resume(){this.flags&64&&(this.flags&=-65,vl.has(this)&&(vl.delete(this),this.trigger()))}notify(){this.flags&2&&!(this.flags&32)||this.flags&8||qh(this)}run(){if(!(this.flags&1))return this.fn();this.flags|=2,tu(this),Gh(this);const e=Re,o=mo;Re=this,mo=!0;try{return this.fn()}finally{Kh(this),Re=e,mo=o,this.flags&=-3}}stop(){if(this.flags&1){for(let e=this.deps;e;e=e.nextDep)Lc(e);this.deps=this.depsTail=void 0,tu(this),this.onStop&&this.onStop(),this.flags&=-2}}trigger(){this.flags&64?vl.add(this):this.scheduler?this.scheduler():this.runIfDirty()}runIfDirty(){Yl(this)&&this.run()}get dirty(){return Yl(this)}}let Wh=0,Es,zs;function qh(t,e=!1){if(t.flags|=8,e){t.next=zs,zs=t;return}t.next=Es,Es=t}function zc(){Wh++}function Mc(){if(--Wh>0)return;if(zs){let e=zs;for(zs=void 0;e;){const o=e.next;e.next=void 0,e.flags&=-9,e=o}}let t;for(;Es;){let e=Es;for(Es=void 0;e;){const o=e.next;if(e.next=void 0,e.flags&=-9,e.flags&1)try{e.trigger()}catch(n){t||(t=n)}e=o}}if(t)throw t}function Gh(t){for(let e=t.deps;e;e=e.nextDep)e.version=-1,e.prevActiveLink=e.dep.activeLink,e.dep.activeLink=e}function Kh(t){let e,o=t.depsTail,n=o;for(;n;){const r=n.prevDep;n.version===-1?(n===o&&(o=r),Lc(n),Fg(n)):e=n,n.dep.activeLink=n.prevActiveLink,n.prevActiveLink=void 0,n=r}t.deps=e,t.depsTail=o}function Yl(t){for(let e=t.deps;e;e=e.nextDep)if(e.dep.version!==e.version||e.dep.computed&&(Xh(e.dep.computed)||e.dep.version!==e.version))return!0;return!!t._dirty}function Xh(t){if(t.flags&4&&!(t.flags&16)||(t.flags&=-17,t.globalVersion===Xs)||(t.globalVersion=Xs,!t.isSSR&&t.flags&128&&(!t.deps&&!t._dirty||!Yl(t))))return;t.flags|=2;const e=t.dep,o=Re,n=mo;Re=t,mo=!0;try{Gh(t);const r=t.fn(t._value);(e.version===0||Mo(r,t._value))&&(t.flags|=128,t._value=r,e.version++)}catch(r){throw e.version++,r}finally{Re=o,mo=n,Kh(t),t.flags&=-3}}function Lc(t,e=!1){const{dep:o,prevSub:n,nextSub:r}=t;if(n&&(n.nextSub=r,t.prevSub=void 0),r&&(r.prevSub=n,t.nextSub=void 0),o.subs===t&&(o.subs=n,!n&&o.computed)){o.computed.flags&=-5;for(let s=o.computed.deps;s;s=s.nextDep)Lc(s,!0)}!e&&!--o.sc&&o.map&&o.map.delete(o.key)}function Fg(t){const{prevDep:e,nextDep:o}=t;e&&(e.nextDep=o,t.prevDep=void 0),o&&(o.prevDep=e,t.nextDep=void 0)}let mo=!0;const Jh=[];function jo(){Jh.push(mo),mo=!1}function Wo(){const t=Jh.pop();mo=t===void 0?!0:t}function tu(t){const{cleanup:e}=t;if(t.cleanup=void 0,e){const o=Re;Re=void 0;try{e()}finally{Re=o}}}let Xs=0,Og=class{constructor(e,o){this.sub=e,this.dep=o,this.version=o.version,this.nextDep=this.prevDep=this.nextSub=this.prevSub=this.prevActiveLink=void 0}};class Hc{constructor(e){this.computed=e,this.version=0,this.activeLink=void 0,this.subs=void 0,this.map=void 0,this.key=void 0,this.sc=0,this.__v_skip=!0}track(e){if(!Re||!mo||Re===this.computed)return;let o=this.activeLink;if(o===void 0||o.sub!==Re)o=this.activeLink=new Og(Re,this),Re.deps?(o.prevDep=Re.depsTail,Re.depsTail.nextDep=o,Re.depsTail=o):Re.deps=Re.depsTail=o,Yh(o);else if(o.version===-1&&(o.version=this.version,o.nextDep)){const n=o.nextDep;n.prevDep=o.prevDep,o.prevDep&&(o.prevDep.nextDep=n),o.prevDep=Re.depsTail,o.nextDep=void 0,Re.depsTail.nextDep=o,Re.depsTail=o,Re.deps===o&&(Re.deps=n)}return o}trigger(e){this.version++,Xs++,this.notify(e)}notify(e){zc();try{for(let o=this.subs;o;o=o.prevSub)o.sub.notify()&&o.sub.dep.notify()}finally{Mc()}}}function Yh(t){if(t.dep.sc++,t.sub.flags&4){const e=t.dep.computed;if(e&&!t.dep.subs){e.flags|=20;for(let n=e.deps;n;n=n.nextDep)Yh(n)}const o=t.dep.subs;o!==t&&(t.prevSub=o,o&&(o.nextSub=t)),t.dep.subs=t}}const Ql=new WeakMap,br=Symbol(""),Zl=Symbol(""),Js=Symbol("");function yt(t,e,o){if(mo&&Re){let n=Ql.get(t);n||Ql.set(t,n=new Map);let r=n.get(o);r||(n.set(o,r=new Hc),r.map=n,r.key=o),r.track()}}function un(t,e,o,n,r,s){const i=Ql.get(t);if(!i){Xs++;return}const a=l=>{l&&l.trigger()};if(zc(),e==="clear")i.forEach(a);else{const l=ae(t),d=l&&Oc(o);if(l&&o==="length"){const c=Number(n);i.forEach((p,v)=>{(v==="length"||v===Js||!$o(v)&&v>=c)&&a(p)})}else switch((o!==void 0||i.has(void 0))&&a(i.get(o)),d&&a(i.get(Js)),e){case"add":l?d&&a(i.get("length")):(a(i.get(br)),Mn(t)&&a(i.get(Zl)));break;case"delete":l||(a(i.get(br)),Mn(t)&&a(i.get(Zl)));break;case"set":Mn(t)&&a(i.get(br));break}}Mc()}function zr(t){const e=Pe(t);return e===t||(yt(e,"iterate",Js),no(t))?e:qo(t)?Ln(t)?e.map(o=>jn(io(o))):e.map(jn):e.map(io)}function Ra(t){return yt(t=Pe(t),"iterate",Js),t}function Fo(t,e){return qo(t)?jn(Ln(t)?io(e):e):io(e)}const Eg={__proto__:null,[Symbol.iterator](){return bl(this,Symbol.iterator,t=>Fo(this,t))},concat(...t){return zr(this).concat(...t.map(e=>ae(e)?zr(e):e))},entries(){return bl(this,"entries",t=>(t[1]=Fo(this,t[1]),t))},every(t,e){return nn(this,"every",t,e,void 0,arguments)},filter(t,e){return nn(this,"filter",t,e,o=>o.map(n=>Fo(this,n)),arguments)},find(t,e){return nn(this,"find",t,e,o=>Fo(this,o),arguments)},findIndex(t,e){return nn(this,"findIndex",t,e,void 0,arguments)},findLast(t,e){return nn(this,"findLast",t,e,o=>Fo(this,o),arguments)},findLastIndex(t,e){return nn(this,"findLastIndex",t,e,void 0,arguments)},forEach(t,e){return nn(this,"forEach",t,e,void 0,arguments)},includes(...t){return ml(this,"includes",t)},indexOf(...t){return ml(this,"indexOf",t)},join(t){return zr(this).join(t)},lastIndexOf(...t){return ml(this,"lastIndexOf",t)},map(t,e){return nn(this,"map",t,e,void 0,arguments)},pop(){return $s(this,"pop")},push(...t){return $s(this,"push",t)},reduce(t,...e){return nu(this,"reduce",t,e)},reduceRight(t,...e){return nu(this,"reduceRight",t,e)},shift(){return $s(this,"shift")},some(t,e){return nn(this,"some",t,e,void 0,arguments)},splice(...t){return $s(this,"splice",t)},toReversed(){return zr(this).toReversed()},toSorted(t){return zr(this).toSorted(t)},toSpliced(...t){return zr(this).toSpliced(...t)},unshift(...t){return $s(this,"unshift",t)},values(){return bl(this,"values",t=>Fo(this,t))}};function bl(t,e,o){const n=Ra(t),r=n[e],s=r.call(n);if(n!==t&&!no(t)){if(s[Symbol.toStringTag]==="Array Iterator"){const i=Object.create(Object.getPrototypeOf(s));return i.next=()=>ou(s.next(),o),r!==Qh[e]&&Object.defineProperties(i,{return:{get(){const a=s.return;return typeof a=="function"?a.bind(s):a}},throw:{get(){const a=s.throw;return typeof a=="function"?a.bind(s):a}}}),i}s._next=s.next,s.next=()=>ou(s._next(),o)}return s}function ou(t,e){return t.done||(t.value=e(t.value)),t}const Qh=Array.prototype;function nn(t,e,o,n,r,s){const i=Ra(t),a=i!==t&&!no(t),l=i[e];if(l!==Qh[e]){const p=l.apply(t,s);return a?io(p):p}let d=o;i!==t&&(a?d=function(p,v){return o.call(this,Fo(t,p),v,t)}:o.length>2&&(d=function(p,v){return o.call(this,p,v,t)}));const c=l.call(i,d,n);return a&&r?r(c):c}function nu(t,e,o,n){const r=Ra(t),s=r!==t&&!no(t);let i=o,a=!1;r!==t&&(s?(a=n.length===0,i=function(d,c,p){return a&&(a=!1,d=Fo(t,d)),o.call(this,d,Fo(t,c),p,t)}):o.length>3&&(i=function(d,c,p){return o.call(this,d,c,p,t)}));const l=r[e](i,...n);return a?Fo(t,l):l}function ml(t,e,o){const n=Pe(t);yt(n,"iterate",Js);const r=n[e](...o);return(r===-1||r===!1)&&Uc(o[0])?(o[0]=Pe(o[0]),n[e](...o)):r}function $s(t,e,o=[]){jo(),zc();const n=Pe(t)[e].apply(t,o);return Mc(),Wo(),n}const zg=Nc("__proto__,__v_isRef,__isVue"),Zh=new Set(Object.getOwnPropertyNames(Symbol).filter(t=>t!=="arguments"&&t!=="caller").map(t=>Symbol[t]).filter($o));function Mg(t){$o(t)||(t=String(t));const e=Pe(this);return yt(e,"has",t),e.hasOwnProperty(t)}class ef{constructor(e=!1,o=!1){this._isReadonly=e,this._isShallow=o}get(e,o,n){if(o==="__v_skip")return e.__v_skip;const r=this._isReadonly,s=this._isShallow;if(o==="__v_isReactive")return!r;if(o==="__v_isReadonly")return r;if(o==="__v_isShallow")return s;if(o==="__v_raw")return n===(r?s?Gg:rf:s?nf:of).get(e)||Object.getPrototypeOf(e)===Object.getPrototypeOf(n)?e:void 0;const i=ae(e);if(!r){let l;if(i&&(l=Eg[o]))return l;if(o==="hasOwnProperty")return Mg}const a=Reflect.get(e,o,Be(e)?e:n);if(($o(o)?Zh.has(o):zg(o))||(r||yt(e,"get",o),s))return a;if(Be(a)){const l=i&&Oc(o)?a:a.value;return r&&Fe(l)?tc(l):l}return Fe(a)?r?tc(a):Rc(a):a}}class tf extends ef{constructor(e=!1){super(!1,e)}set(e,o,n,r){let s=e[o];const i=ae(e)&&Oc(o);if(!this._isShallow){const d=qo(s);if(!no(n)&&!qo(n)&&(s=Pe(s),n=Pe(n)),!i&&Be(s)&&!Be(n))return d||(s.value=n),!0}const a=i?Number(o)<e.length:Ce(e,o),l=Reflect.set(e,o,n,Be(e)?e:r);return e===Pe(r)&&l&&(a?Mo(n,s)&&un(e,"set",o,n):un(e,"add",o,n)),l}deleteProperty(e,o){const n=Ce(e,o);e[o];const r=Reflect.deleteProperty(e,o);return r&&n&&un(e,"delete",o,void 0),r}has(e,o){const n=Reflect.has(e,o);return(!$o(o)||!Zh.has(o))&&yt(e,"has",o),n}ownKeys(e){return yt(e,"iterate",ae(e)?"length":br),Reflect.ownKeys(e)}}class Lg extends ef{constructor(e=!1){super(!0,e)}set(e,o){return!0}deleteProperty(e,o){return!0}}const Hg=new tf,Dg=new Lg,Rg=new tf(!0);const ec=t=>t,Ni=t=>Reflect.getPrototypeOf(t);function Vg(t,e,o){return function(...n){const r=this.__v_raw,s=Pe(r),i=Mn(s),a=t==="entries"||t===Symbol.iterator&&i,l=t==="keys"&&i,d=r[t](...n),c=o?ec:e?jn:io;return!e&&yt(s,"iterate",l?Zl:br),nt(Object.create(d),{next(){const{value:p,done:v}=d.next();return v?{value:p,done:v}:{value:a?[c(p[0]),c(p[1])]:c(p),done:v}}})}}function Fi(t){return function(...e){return t==="delete"?!1:t==="clear"?void 0:this}}function Ug(t,e){const o={get(r){const s=this.__v_raw,i=Pe(s),a=Pe(r);t||(Mo(r,a)&&yt(i,"get",r),yt(i,"get",a));const{has:l}=Ni(i),d=e?ec:t?jn:io;if(l.call(i,r))return d(s.get(r));if(l.call(i,a))return d(s.get(a));s!==i&&s.get(r)},get size(){const r=this.__v_raw;return!t&&yt(Pe(r),"iterate",br),r.size},has(r){const s=this.__v_raw,i=Pe(s),a=Pe(r);return t||(Mo(r,a)&&yt(i,"has",r),yt(i,"has",a)),r===a?s.has(r):s.has(r)||s.has(a)},forEach(r,s){const i=this,a=i.__v_raw,l=Pe(a),d=e?ec:t?jn:io;return!t&&yt(l,"iterate",br),a.forEach((c,p)=>r.call(s,d(c),d(p),i))}};return nt(o,t?{add:Fi("add"),set:Fi("set"),delete:Fi("delete"),clear:Fi("clear")}:{add(r){const s=Pe(this),i=Ni(s),a=Pe(r),l=!e&&!no(r)&&!qo(r)?a:r;return i.has.call(s,l)||Mo(r,l)&&i.has.call(s,r)||Mo(a,l)&&i.has.call(s,a)||(s.add(l),un(s,"add",l,l)),this},set(r,s){!e&&!no(s)&&!qo(s)&&(s=Pe(s));const i=Pe(this),{has:a,get:l}=Ni(i);let d=a.call(i,r);d||(r=Pe(r),d=a.call(i,r));const c=l.call(i,r);return i.set(r,s),d?Mo(s,c)&&un(i,"set",r,s):un(i,"add",r,s),this},delete(r){const s=Pe(this),{has:i,get:a}=Ni(s);let l=i.call(s,r);l||(r=Pe(r),l=i.call(s,r)),a&&a.call(s,r);const d=s.delete(r);return l&&un(s,"delete",r,void 0),d},clear(){const r=Pe(this),s=r.size!==0,i=r.clear();return s&&un(r,"clear",void 0,void 0),i}}),["keys","values","entries",Symbol.iterator].forEach(r=>{o[r]=Vg(r,t,e)}),o}function Dc(t,e){const o=Ug(t,e);return(n,r,s)=>r==="__v_isReactive"?!t:r==="__v_isReadonly"?t:r==="__v_isShallow"?e:r==="__v_raw"?n:Reflect.get(Ce(o,r)&&r in n?o:n,r,s)}const jg={get:Dc(!1,!1)},Wg={get:Dc(!1,!0)},qg={get:Dc(!0,!1)};const of=new WeakMap,nf=new WeakMap,rf=new WeakMap,Gg=new WeakMap;function Kg(t){switch(t){case"Object":case"Array":return 1;case"Map":case"Set":case"WeakMap":case"WeakSet":return 2;default:return 0}}function Rc(t){return qo(t)?t:Vc(t,!1,Hg,jg,of)}function Xg(t){return Vc(t,!1,Rg,Wg,nf)}function tc(t){return Vc(t,!0,Dg,qg,rf)}function Vc(t,e,o,n,r){if(!Fe(t)||t.__v_raw&&!(e&&t.__v_isReactive)||t.__v_skip||!Object.isExtensible(t))return t;const s=r.get(t);if(s)return s;const i=Kg(mg(t));if(i===0)return t;const a=new Proxy(t,i===2?n:o);return r.set(t,a),a}function Ln(t){return qo(t)?Ln(t.__v_raw):!!(t&&t.__v_isReactive)}function qo(t){return!!(t&&t.__v_isReadonly)}function no(t){return!!(t&&t.__v_isShallow)}function Uc(t){return t?!!t.__v_raw:!1}function Pe(t){const e=t&&t.__v_raw;return e?Pe(e):t}function Jg(t){return!Ce(t,"__v_skip")&&Object.isExtensible(t)&&Hh(t,"__v_skip",!0),t}const io=t=>Fe(t)?Rc(t):t,jn=t=>Fe(t)?tc(t):t;function Be(t){return t?t.__v_isRef===!0:!1}function z(t){return Yg(t,!1)}function Yg(t,e){return Be(t)?t:new Qg(t,e)}class Qg{constructor(e,o){this.dep=new Hc,this.__v_isRef=!0,this.__v_isShallow=!1,this._rawValue=o?e:Pe(e),this._value=o?e:io(e),this.__v_isShallow=o}get value(){return this.dep.track(),this._value}set value(e){const o=this._rawValue,n=this.__v_isShallow||no(e)||qo(e);e=n?e:Pe(e),Mo(e,o)&&(this._rawValue=e,this._value=n?e:io(e),this.dep.trigger())}}function f(t){return Be(t)?t.value:t}const Zg={get:(t,e,o)=>e==="__v_raw"?t:f(Reflect.get(t,e,o)),set:(t,e,o,n)=>{const r=t[e];return Be(r)&&!Be(o)?(r.value=o,!0):Reflect.set(t,e,o,n)}};function sf(t){return Ln(t)?t:new Proxy(t,Zg)}class ev{constructor(e,o,n){this.fn=e,this.setter=o,this._value=void 0,this.dep=new Hc(this),this.__v_isRef=!0,this.deps=void 0,this.depsTail=void 0,this.flags=16,this.globalVersion=Xs-1,this.next=void 0,this.effect=this,this.__v_isReadonly=!o,this.isSSR=n}notify(){if(this.flags|=16,!(this.flags&8)&&Re!==this)return qh(this,!0),!0}get value(){const e=this.dep.track();return Xh(this),e&&(e.version=this.dep.version),this._value}set value(e){this.setter&&this.setter(e)}}function tv(t,e,o=!1){let n,r;return ve(t)?n=t:(n=t.get,r=t.set),new ev(n,r,o)}const Oi={},oa=new WeakMap;let ir;function ov(t,e=!1,o=ir){if(o){let n=oa.get(o);n||oa.set(o,n=[]),n.push(t)}}function nv(t,e,o=Le){const{immediate:n,deep:r,once:s,scheduler:i,augmentJob:a,call:l}=o,d=A=>r?A:no(A)||r===!1||r===0?hn(A,1):hn(A);let c,p,v,k,B=!1,N=!1;if(Be(t)?(p=()=>t.value,B=no(t)):Ln(t)?(p=()=>d(t),B=!0):ae(t)?(N=!0,B=t.some(A=>Ln(A)||no(A)),p=()=>t.map(A=>{if(Be(A))return A.value;if(Ln(A))return d(A);if(ve(A))return l?l(A,2):A()})):ve(t)?e?p=l?()=>l(t,2):t:p=()=>{if(v){jo();try{v()}finally{Wo()}}const A=ir;ir=c;try{return l?l(t,3,[k]):t(k)}finally{ir=A}}:p=Do,e&&r){const A=p,X=r===!0?1/0:r;p=()=>hn(A(),X)}const j=Ng(),G=()=>{c.stop(),j&&j.active&&Fc(j.effects,c)};if(s&&e){const A=e;e=(...X)=>{try{return A(...X)}finally{G()}}}let Z=N?new Array(t.length).fill(Oi):Oi;const Y=A=>{if(!(!(c.flags&1)||!c.dirty&&!A))if(e){const X=c.run();if(A||r||B||(N?X.some((ce,J)=>Mo(ce,Z[J])):Mo(X,Z))){const ce=ir;jo();try{v&&v(),ir=c;const J=[X,Z===Oi?void 0:N&&Z[0]===Oi?[]:Z,k];Z=X,l?l(e,3,J):e(...J)}finally{ir=ce,Wo()}}}else c.run()};return a&&a(Y),c=new jh(p),c.scheduler=i?()=>i(Y,!1):Y,k=A=>ov(A,!1,c),v=c.onStop=()=>{const A=oa.get(c);if(A){if(l)l(A,4);else for(const X of A)X();oa.delete(c)}},e?n?Y(!0):Z=c.run():i?i(Y.bind(null,!0),!0):c.run(),G.pause=c.pause.bind(c),G.resume=c.resume.bind(c),G.stop=G,G}function hn(t,e=1/0,o){if(e<=0||!Fe(t)||t.__v_skip||(o=o||new Map,(o.get(t)||0)>=e))return t;if(o.set(t,e),e--,Be(t))hn(t.value,e,o);else if(ae(t))for(let n=0;n<t.length;n++)hn(t[n],e,o);else if(Zr(t)||Mn(t))t.forEach(n=>{hn(n,e,o)});else if(Mh(t)){for(const n in t)hn(t[n],e,o);for(const n of Object.getOwnPropertySymbols(t))Object.prototype.propertyIsEnumerable.call(t,n)&&hn(t[n],e,o)}return t}/**
* @vue/runtime-core v3.5.46
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/function vi(t,e,o,n){try{return n?t(...n):t()}catch(r){Va(r,e,o)}}function ao(t,e,o,n){if(ve(t)){const r=vi(t,e,o,n);return r&&Eh(r)&&r.catch(s=>{Va(s,e,o,void 0,!0)}),r}if(ae(t)){const r=[];for(let s=0;s<t.length;s++)r.push(ao(t[s],e,o,n));return r}}function Va(t,e,o,n=!0,r=!1){const s=e?e.vnode:null,{errorHandler:i,throwUnhandledErrorInProduction:a}=e&&e.appContext.config||Le;if(e){let l=e.parent;const d=e.proxy,c=`https://vuejs.org/error-reference/#runtime-${o}`;for(;l;){const p=l.ec;if(p&&!l.isUnmounted&&(!r||l.scope.active)){for(let v=0;v<p.length;v++)if(p[v](t,d,c)===!1)return}l=l.parent}if(i){jo(),vi(i,null,10,[t,d,c]),Wo();return}}rv(t,o,s,n,a)}function rv(t,e,o,n=!0,r=!1){if(r)throw t;console.error(t)}const Tt=[];let po=-1;const Oo=[];let Fn=null,Hr=0;const af=Promise.resolve();let na=null;function jc(t){const e=na||af;return t?e.then(this?t.bind(this):t):e}function sv(t){let e=po+1,o=Tt.length;for(;e<o;){const n=e+o>>>1,r=Tt[n],s=Ys(r);s<t||s===t&&r.flags&2?e=n+1:o=n}return e}function Ua(t){if(!(t.flags&1)){const e=Ys(t),o=Tt[Tt.length-1];!o||!(t.flags&2)&&e>=Ys(o)?Tt.push(t):Tt.splice(sv(e),0,t),t.flags|=1,lf()}}function lf(){na||(na=af.then(uf))}function iv(t){if(!ae(t))Fn&&t.id===-1?Fn.splice(Hr+1,0,t):t.flags&1||(Oo.push(t),t.flags|=1);else for(let e=0;e<t.length;e++)Oo.push(t[e]);lf()}function cf(t,e,o,n=po+1){for(;n<Tt.length;n++){const r=Tt[n];if(r&&r.flags&2){if(t&&r.id!==t.uid||e!==void 0&&!(r.id>=e))continue;Tt.splice(n,1),n=t?n-1:po,r.flags&4&&(r.flags&=-2),r(),r.flags&4||(r.flags&=-2)}}}function df(t,e,o=0){if(Oo.length){let n=Oo,r=0;if(e){n=[];for(let i=0;i<Oo.length;i++){const a=Oo[i];(a.i!==void 0?!a.i||a.i.uid<o:e.has(a))?Oo[r++]=a:n.push(a)}}const s=[...new Set(n)].sort((i,a)=>Ys(i)-Ys(a));if(Oo.length=r,Fn){for(let i=0;i<s.length;i++)Fn.push(s[i]);return}for(Fn=s,Hr=0;Hr<Fn.length;Hr++){const i=Fn[Hr];i.flags&4&&(i.flags&=-2),i.flags&8||i(),i.flags&=-2}Fn=null,Hr=0}}let yl=!1;function av(t,e){if(yl){t();return}const o=e===void 0?void 0:new Set(Oo);t(),yl=!0;try{cf(void 0,e),df(void 0,o,e)}finally{yl=!1}}const Ys=t=>t.id==null?t.flags&2?-1:1/0:t.id;function uf(t){try{for(po=0;po<Tt.length;po++){const e=Tt[po];e&&!(e.flags&8)&&(e.flags&4&&(e.flags&=-2),vi(e,e.i,e.i?15:14),e.flags&4||(e.flags&=-2))}}finally{for(;po<Tt.length;po++){const e=Tt[po];e&&(e.flags&=-2)}po=-1,Tt.length=0,df(),na=null,(Tt.length||Oo.length)&&uf()}}let wt=null,hf=null;function ra(t){const e=wt;return wt=t,hf=t&&t.type.__scopeId||null,e}function Vo(t,e=wt,o){if(!e||t._n)return t;const n=(...r)=>{n._d&&la(-1);const s=ra(e),i=mn.length;let a;try{a=t(...r)}finally{for(let l=mn.length;l>i;l--)Gc();ra(s),n._d&&la(1)}return a};return n._n=!0,n._c=!0,n._d=!0,n}function Ms(t,e){if(wt===null)return t;const o=Ka(wt),n=t.dirs||(t.dirs=[]);for(let r=0;r<e.length;r++){let[s,i,a,l=Le]=e[r];s&&(ve(s)&&(s={mounted:s,updated:s}),s.deep&&hn(i),n.push({dir:s,instance:o,value:i,oldValue:void 0,arg:a,modifiers:l}))}return t}function tr(t,e,o,n){let r=t;if(n==="beforeMount")t._mount=t;else if(n==="beforeUpdate"){const a=e&&e._mount;a&&(a._latest=t,t._mount=a)}else if(n==="mounted"){const a=t._latest;t._mount=t._latest=void 0,a&&(r=a,a._mount=void 0)}const s=r.dirs,i=e&&e.dirs;for(let a=0;a<s.length;a++){let l=s[a];i?l.oldValue=i[a].value:n==="mounted"&&l.oldValue!==void 0&&(l=nt({},l,{oldValue:void 0}));let d=l.dir[n];d&&(jo(),ao(d,o,8,[t.el,l,r,e]),Wo())}}function lv(t,e){if(Nt){let o=Nt.provides;const n=Nt.parent&&Nt.parent.provides;n===o&&(o=Nt.provides=Object.create(n)),o[t]=e}}function Gi(t,e,o=!1){const n=Vf();if(n||Wr){let r=Wr?Wr._context.provides:n?n.parent==null||n.ce?n.vnode.appContext&&n.vnode.appContext.provides:n.parent.provides:void 0;if(r&&t in r)return r[t];if(arguments.length>1)return o&&ve(e)?e.call(n&&n.proxy):e}}const cv=Symbol.for("v-scx"),dv=()=>Gi(cv);function bn(t,e,o){return ff(t,e,o)}function ff(t,e,o=Le){const{immediate:n,deep:r,flush:s,once:i}=o,a=nt({},o),l=e&&n||!e&&s!=="post";let d;if(oi){if(s==="sync"){const k=dv();d=k.__watcherHandles||(k.__watcherHandles=[])}else if(!l){const k=()=>{};return k.stop=Do,k.resume=Do,k.pause=Do,k}}const c=Nt;a.call=(k,B,N)=>ao(k,c,B,N);let p=!1;s==="post"?a.scheduler=k=>{k.i=c,It(k,c&&c.suspense)}:s!=="sync"&&(p=!0,a.scheduler=(k,B)=>{B?k():Ua(k)}),a.augmentJob=k=>{e&&(k.flags|=4),p&&(k.flags|=2,c&&(k.id=c.uid,k.i=c))};const v=nv(t,e,a);return oi&&(d?d.push(v):l&&v()),v}function uv(t,e,o){const n=this.proxy,r=Xe(t)?t.includes(".")?pf(n,t):()=>n[t]:t.bind(n,n);let s;ve(e)?s=e:(s=e.handler,o=e);const i=mi(this),a=ff(r,s.bind(n),o);return i(),a}function pf(t,e){const o=e.split(".");return()=>{let n=t;for(let r=0;r<o.length&&n;r++)n=n[o[r]];return n}}const hv=Symbol("_vte"),ja=t=>t.__isTeleport,qt=Symbol("_leaveCb"),Ss=Symbol("_enterCb");function fv(){const t={isMounted:!1,isLeaving:!1,isUnmounting:!1,leavingVNodes:new Map};return us(()=>{t.isMounted=!0}),bi(()=>{t.isUnmounting=!0}),t}const Zt=[Function,Array],gf={mode:String,appear:Boolean,persisted:Boolean,onBeforeEnter:Zt,onEnter:Zt,onAfterEnter:Zt,onEnterCancelled:Zt,onBeforeLeave:Zt,onLeave:Zt,onAfterLeave:Zt,onLeaveCancelled:Zt,onBeforeAppear:Zt,onAppear:Zt,onAfterAppear:Zt,onAppearCancelled:Zt},pv={name:"BaseTransition",props:gf,setup(t,{slots:e}){const o=Vf(),n=fv();return()=>{const r=e.default&&mf(e.default(),!0),s=r&&r.length?vf(r):o.subTree?ie():void 0;if(!s)return;const i=Pe(t),{mode:a}=i;if(n.isLeaving)return wl(s);const l=sa(s);if(!l)return wl(s);const d=oc(l,i,n,o);l.type!==ft&&mr(l,d);let c=o.subTree&&sa(o.subTree);if(c&&c.type!==ft&&!cr(c,l)&&Qs(o.subTree)){let p=oc(c,i,n,o);if(mr(c,p),a==="out-in"&&l.type!==ft)return n.isLeaving=!0,p.afterLeave=()=>{if(n.isLeaving=!1,!(o.job.flags&8))if(o.effect.flags&2){const v=()=>{o.job.flags&8||o.update()};v.i=o,Ua(v)}else o.update();delete p.afterLeave,c=void 0},wl(s);a==="in-out"&&l.type!==ft?p.delayLeave=(v,k,B)=>{const N=bf(n,c);N[String(c.key)]=c,v[qt]=()=>{k(),v[qt]=void 0,delete d.delayedLeave,c=void 0},d.delayedLeave=()=>{B(),delete d.delayedLeave,c=void 0}}:c=void 0}else c&&(c=void 0);return s}}};function vf(t){let e=t[0];if(t.length>1){for(const o of t)if(o.type!==ft){e=o;break}}return e}const gv=pv;function bf(t,e){const{leavingVNodes:o}=t;let n=o.get(e.type);return n||(n=Object.create(null),o.set(e.type,n)),n}function oc(t,e,o,n){const{appear:r,mode:s,persisted:i=!1,onBeforeEnter:a,onEnter:l,onAfterEnter:d,onEnterCancelled:c,onBeforeLeave:p,onLeave:v,onAfterLeave:k,onLeaveCancelled:B,onBeforeAppear:N,onAppear:j,onAfterAppear:G,onAppearCancelled:Z}=e,Y=String(t.key),A=bf(o,t),X=(K,re)=>{K&&ao(K,n,9,re)},ce=(K,re)=>{const de=re[1];X(K,re),ae(K)?K.every(Se=>Se.length<=1)&&de():K.length<=1&&de()},J={mode:s,persisted:i,beforeEnter(K){let re=a;if(!o.isMounted)if(r)re=N||a;else return;K[qt]&&K[qt](!0);const de=A[Y];if(de&&cr(t,de)){let Se=de.el[qt];if(!Se){const F=Qs(de);Se=F&&F.el[qt]}Se&&Se()}X(re,[K])},enter(K){if(K[qt]){J.delayedLeave&&J.delayedLeave();return}let re=l,de=d,Se=c;if(!o.isMounted)if(r)re=j||l,de=G||d,Se=Z||c;else return;let F=!1;K[Ss]=me=>{F||(F=!0,me?X(Se,[K]):X(de,[K]),J.delayedLeave&&J.delayedLeave(),K[Ss]=void 0)};const se=K[Ss].bind(null,!1);re?ce(re,[K,se]):se()},leave(K,re){const de=String(t.key);if(K[Ss]&&K[Ss](!0),o.isUnmounting)return re();X(p,[K]);let Se=!1;K[qt]=se=>{Se||(Se=!0,re(),se?X(B,[K]):X(k,[K]),K[qt]=void 0,A[de]===t&&delete A[de])};const F=K[qt].bind(null,!1);A[de]=t,v?ce(v,[K,F]):F()},clone(K){const re=oc(K,e,o,n);return re.afterLeave=()=>{J.afterLeave&&J.afterLeave()},re.delayLeave=(de,Se,F)=>{J.delayLeave?J.delayLeave(de,Se,F):F()},re.delayedLeave=()=>{J.delayedLeave&&J.delayedLeave()},re}};return J}function wl(t){if(Wa(t))return t=Wn(t),t.children=null,t}function sa(t){if(!Wa(t))return ja(t.type)&&t.children?vf(t.children):t;if(t.component)return t.component.subTree;const{shapeFlag:e,children:o}=t;if(o){if(e&16)return o[0];if(e&32&&ve(o.default))return o.default()}}function mr(t,e){if(t.shapeFlag&6&&t.component){t.transition=e;const o=t.component.subTree;mr(ja(o.type)&&sa(o)||o,e)}else if(t.shapeFlag&128){const o=t.suspense;if(o){const n=o.isHydrating?o.pendingBranch:o.activeBranch;n&&mr(n,e.clone(n))}else t.ssContent.transition=e.clone(t.ssContent),t.ssFallback.transition=e.clone(t.ssFallback)}else if(t.transition=e,t.type===xe&&ae(t.children)){const o=Cf(t.children,!1);o&&mr(o,e)}}function mf(t,e=!1,o){let n=[],r=0;for(let s=0;s<t.length;s++){let i=t[s];const a=o==null?i.key:String(o)+String(i.key!=null?i.key:s);i.type===xe?(i.patchFlag&128&&r++,n=n.concat(mf(i.children,e,a))):(e||i.type!==ft)&&n.push(a!=null?Wn(i,{key:a}):i)}if(r>1)for(let s=0;s<n.length;s++)n[s].patchFlag=-2;return n}function Qs(t){if(t.component)return Qs(t.component.subTree);if(t.type===xe){const e=ae(t.children)&&Cf(t.children,!1);return e?Qs(e):void 0}if(t.type!==ft)return t}function qe(t,e){return ve(t)?nt({name:t.name},e,{setup:t}):t}function yf(t){t.ids=[t.ids[0]+t.ids[2]+++"-",0,0]}function ru(t,e){let o;return!!((o=Object.getOwnPropertyDescriptor(t,e))&&!o.configurable)}const ia=new WeakMap;function Ls(t,e,o,n,r=!1){if(ae(t)){t.forEach((N,j)=>Ls(N,e&&(ae(e)?e[j]:e),o,n,r));return}if(jr(n)&&!r){n.shapeFlag&512&&n.type.__asyncResolved&&n.component.subTree.component&&Ls(t,e,o,n.component.subTree);return}const s=n.shapeFlag&4?Ka(n.component):n.el,i=r?null:s,{i:a,r:l}=t,d=e&&e.r,c=a.refs===Le?a.refs={}:a.refs,p=a.setupState,v=Pe(p),k=p===Le?Oh:N=>ru(c,N)?!1:Ce(v,N),B=(N,j)=>!(j&&ru(c,j));if(d!=null&&d!==l){if(su(e),Xe(d))c[d]=null,k(d)&&(p[d]=null);else if(Be(d)){const N=e;B(d,N.k)&&(d.value=null),N.k&&(c[N.k]=null)}}if(ve(l))vi(l,a,12,[i,c]);else{const N=Xe(l),j=Be(l);if(N||j){const G=()=>{if(t.f){const Z=N?k(l)?p[l]:c[l]:B()||!t.k?l.value:c[t.k];if(r)ae(Z)&&Fc(Z,s);else if(ae(Z))Z.includes(s)||Z.push(s);else if(N)c[l]=[s],k(l)&&(p[l]=c[l]);else{const Y=[s];B(l,t.k)&&(l.value=Y),t.k&&(c[t.k]=Y)}}else N?(c[l]=i,k(l)&&(p[l]=i)):j&&(B(l,t.k)&&(l.value=i),t.k&&(c[t.k]=i))};if(i){const Z=()=>{G(),ia.delete(t)};Z.id=-1,ia.set(t,Z),It(Z,o)}else su(t),G()}}}function su(t){const e=ia.get(t);e&&(e.flags|=8,ia.delete(t))}Da().requestIdleCallback;Da().cancelIdleCallback;const jr=t=>!!t.type.__asyncLoader,Wa=t=>t.type.__isKeepAlive;function vv(t,e){wf(t,"a",e)}function bv(t,e){wf(t,"da",e)}function wf(t,e,o=Nt){const n=t.__wdc||(t.__wdc=()=>{let r=o;for(;r;){if(r.isDeactivated)return;r=r.parent}return t()});if(Zs(e,n,o),o){let r=o.parent;for(;r&&r.parent;)Wa(r.parent.vnode)&&mv(n,e,o,r),r=r.parent}}function mv(t,e,o,n){const r=Zs(e,t,n,!0),s=Zs("um",()=>Fc(n[e],r),o);s.flags=16}function Zs(t,e,o=Nt,n=!1){if(o){const r=o[t]||(o[t]=[]),s=e.__weh||(e.__weh=(...i)=>{jo();const a=mi(o),l=ao(e,o,t,i);return a(),Wo(),l});return n?r.unshift(s):r.push(s),s}}const Bn=t=>(e,o=Nt)=>{(!oi||t==="sp")&&Zs(t,(...n)=>e(...n),o)},yv=Bn("bm"),us=Bn("m"),wv=Bn("bu"),kv=Bn("u"),bi=Bn("bum"),$v=Bn("um"),Sv=Bn("sp"),xv=Bn("rtg"),_v=Bn("rtc");function Cv(t,e=Nt){Zs("ec",t,e)}const Bv=Symbol.for("v-ndc");function yo(t,e,o,n){let r;const s=o,i=ae(t);if(i||Xe(t)){const a=i&&Ln(t);let l=!1,d=!1;a&&(l=!no(t),d=qo(t),t=Ra(t)),r=new Array(t.length);for(let c=0,p=t.length;c<p;c++)r[c]=e(l?d?jn(io(t[c])):io(t[c]):t[c],c,void 0,s)}else if(typeof t=="number")if(!Number.isInteger(t)||t<0)r=[];else{r=new Array(t);for(let a=0;a<t;a++)r[a]=e(a+1,a,void 0,s)}else if(Fe(t))if(t[Symbol.iterator])r=Array.from(t,(a,l)=>e(a,l,void 0,s));else{const a=Object.keys(t);r=new Array(a.length);for(let l=0,d=a.length;l<d;l++){const c=a[l];r[l]=e(t[c],c,l,s)}}else r=[];return r}function Av(t,e,o,n,r,s){if(o==null&&(o={}),wt.ce||wt.parent&&jr(wt.parent)&&wt.parent.ce){const d=o,c=Object.keys(d).length>0;return y(),je(xe,null,[T("slot",d,n)],c?-2:64)}let i=t[e];i&&i._c&&(i._d=!1);const a=mn.length;y();let l;try{const d=i&&kf(i(o)),c=o.key||s||d&&d.key;l=je(xe,{key:(c&&!$o(c)?c:`_${e}`)+(!d&&n?"_fb":"")},d||(n?n():[]),d&&t._===1?64:-2)}catch(d){for(let c=mn.length;c>a;c--)Gc();throw d}finally{i&&i._c&&(i._d=!0)}return l}function kf(t){return t.some(e=>es(e)?!(e.type===ft||e.type===xe&&!kf(e.children)):!0)?t:null}const nc=t=>t?Uf(t)?Ka(t):nc(t.parent):null,Hs=nt(Object.create(null),{$:t=>t,$el:t=>t.vnode.el,$data:t=>t.data,$props:t=>t.props,$attrs:t=>t.attrs,$slots:t=>t.slots,$refs:t=>t.refs,$parent:t=>nc(t.parent),$root:t=>nc(t.root),$host:t=>t.ce,$emit:t=>t.emit,$options:t=>Sf(t),$forceUpdate:t=>t.f||(t.f=()=>{Ua(t.update)}),$nextTick:t=>t.n||(t.n=jc.bind(t.proxy)),$watch:t=>uv.bind(t)}),kl=(t,e)=>t!==Le&&!t.__isScriptSetup&&Ce(t,e),Pv={get({_:t},e){if(e==="__v_skip")return!0;const{ctx:o,setupState:n,data:r,props:s,accessCache:i,type:a,appContext:l}=t;if(e[0]!=="$"){const v=i[e];if(v!==void 0)switch(v){case 1:return n[e];case 2:return r[e];case 4:return o[e];case 3:return s[e]}else{if(kl(n,e))return i[e]=1,n[e];if(r!==Le&&Ce(r,e))return i[e]=2,r[e];if(Ce(s,e))return i[e]=3,s[e];if(o!==Le&&Ce(o,e))return i[e]=4,o[e];rc&&(i[e]=0)}}const d=Hs[e];let c,p;if(d)return e==="$attrs"&&yt(t.attrs,"get",""),d(t);if((c=a.__cssModules)&&(c=c[e]))return c;if(o!==Le&&Ce(o,e))return i[e]=4,o[e];if(p=l.config.globalProperties,Ce(p,e))return p[e]},set({_:t},e,o){const{data:n,setupState:r,ctx:s}=t;return kl(r,e)?(r[e]=o,!0):n!==Le&&Ce(n,e)?(n[e]=o,!0):Ce(t.props,e)||e[0]==="$"&&e.slice(1)in t?!1:(s[e]=o,!0)},has({_:{data:t,setupState:e,accessCache:o,ctx:n,appContext:r,props:s,type:i}},a){let l;return!!(o[a]||t!==Le&&a[0]!=="$"&&Ce(t,a)||kl(e,a)||Ce(s,a)||Ce(n,a)||Ce(Hs,a)||Ce(r.config.globalProperties,a)||(l=i.__cssModules)&&l[a])},defineProperty(t,e,o){return o.get!=null?t._.accessCache[e]=0:Ce(o,"value")&&this.set(t,e,o.value,null),Reflect.defineProperty(t,e,o)}};function iu(t){return ae(t)?t.reduce((e,o)=>(e[o]=null,e),{}):t}let rc=!0;function Iv(t){const e=Sf(t),o=t.proxy,n=t.ctx;rc=!1,e.beforeCreate&&au(e.beforeCreate,t,"bc");const{data:r,computed:s,methods:i,watch:a,provide:l,inject:d,created:c,beforeMount:p,mounted:v,beforeUpdate:k,updated:B,activated:N,deactivated:j,beforeDestroy:G,beforeUnmount:Z,destroyed:Y,unmounted:A,render:X,renderTracked:ce,renderTriggered:J,errorCaptured:K,serverPrefetch:re,expose:de,inheritAttrs:Se,components:F,directives:se,filters:me}=e;if(d&&Tv(d,n,null),i)for(const V in i){const _e=i[V];ve(_e)&&(n[V]=_e.bind(o))}if(r){const V=r.call(o,o);Fe(V)&&(t.data=Rc(V))}if(rc=!0,s)for(const V in s){const _e=s[V],tn=ve(_e)?_e.bind(o,o):ve(_e.get)?_e.get.bind(o,o):Do,Ct=!ve(_e)&&ve(_e.set)?_e.set.bind(o):Do,Rt=fe({get:tn,set:Ct});Object.defineProperty(n,V,{enumerable:!0,configurable:!0,get:()=>Rt.value,set:Vt=>Rt.value=Vt})}if(a)for(const V in a)$f(a[V],n,o,V);if(l){const V=ve(l)?l.call(o):l;Reflect.ownKeys(V).forEach(_e=>{lv(_e,V[_e])})}c&&au(c,t,"c");function Q(V,_e){ae(_e)?_e.forEach(tn=>V(tn.bind(o))):_e&&V(_e.bind(o))}if(Q(yv,p),Q(us,v),Q(wv,k),Q(kv,B),Q(vv,N),Q(bv,j),Q(Cv,K),Q(_v,ce),Q(xv,J),Q(bi,Z),Q($v,A),Q(Sv,re),ae(de))if(de.length){const V=t.exposed||(t.exposed={});de.forEach(_e=>{Object.defineProperty(V,_e,{get:()=>o[_e],set:tn=>o[_e]=tn,enumerable:!0})})}else t.exposed||(t.exposed={});X&&t.render===Do&&(t.render=X),Se!=null&&(t.inheritAttrs=Se),F&&(t.components=F),se&&(t.directives=se),re&&yf(t)}function Tv(t,e,o=Do){ae(t)&&(t=sc(t));for(const n in t){const r=t[n];let s;Fe(r)?"default"in r?s=Gi(r.from||n,r.default,!0):s=Gi(r.from||n):s=Gi(r),Be(s)?Object.defineProperty(e,n,{enumerable:!0,configurable:!0,get:()=>s.value,set:i=>s.value=i}):e[n]=s}}function au(t,e,o){ao(ae(t)?t.map(n=>n.bind(e.proxy)):t.bind(e.proxy),e,o)}function $f(t,e,o,n){let r=n.includes(".")?pf(o,n):()=>o[n];if(Xe(t)){const s=e[t];ve(s)&&bn(r,s)}else if(ve(t))bn(r,t.bind(o));else if(Fe(t))if(ae(t))t.forEach(s=>$f(s,e,o,n));else{const s=ve(t.handler)?t.handler.bind(o):e[t.handler];ve(s)&&bn(r,s,t)}}function Sf(t){const e=t.type,{mixins:o,extends:n}=e,{mixins:r,optionsCache:s,config:{optionMergeStrategies:i}}=t.appContext,a=s.get(e);let l;return a?l=a:!r.length&&!o&&!n?l=e:(l={},r.length&&r.forEach(d=>aa(l,d,i,!0)),aa(l,e,i)),Fe(e)&&s.set(e,l),l}function aa(t,e,o,n=!1){const{mixins:r,extends:s}=e;s&&aa(t,s,o,!0),r&&r.forEach(i=>aa(t,i,o,!0));for(const i in e)if(!(n&&i==="expose")){const a=Nv[i]||o&&o[i];t[i]=a?a(t[i],e[i]):e[i]}return t}const Nv={data:lu,props:cu,emits:cu,methods:Is,computed:Is,beforeCreate:Pt,created:Pt,beforeMount:Pt,mounted:Pt,beforeUpdate:Pt,updated:Pt,beforeDestroy:Pt,beforeUnmount:Pt,destroyed:Pt,unmounted:Pt,activated:Pt,deactivated:Pt,errorCaptured:Pt,serverPrefetch:Pt,components:Is,directives:Is,watch:Ov,provide:lu,inject:Fv};function lu(t,e){return e?t?function(){return nt(ve(t)?t.call(this,this):t,ve(e)?e.call(this,this):e)}:e:t}function Fv(t,e){return Is(sc(t),sc(e))}function sc(t){if(ae(t)){const e={};for(let o=0;o<t.length;o++)e[t[o]]=t[o];return e}return t}function Pt(t,e){return t?[...new Set([].concat(t,e))]:e}function Is(t,e){return t?nt(Object.create(null),t,e):e}function cu(t,e){return t?ae(t)&&ae(e)?[...new Set([...t,...e])]:nt(Object.create(null),iu(t),iu(e??{})):e}function Ov(t,e){if(!t)return e;if(!e)return t;const o=nt(Object.create(null),t);for(const n in e)o[n]=Pt(t[n],e[n]);return o}function xf(){return{app:null,config:{isNativeTag:Oh,performance:!1,globalProperties:{},optionMergeStrategies:{},errorHandler:void 0,warnHandler:void 0,compilerOptions:{}},mixins:[],components:{},directives:{},provides:Object.create(null),optionsCache:new WeakMap,propsCache:new WeakMap,emitsCache:new WeakMap}}let Ev=0;function zv(t,e){return function(n,r=null){ve(n)||(n=nt({},n)),r!=null&&!Fe(r)&&(r=null);const s=xf(),i=new WeakSet,a=[];let l=!1;const d=s.app={_uid:Ev++,_component:n,_props:r,_container:null,_context:s,_instance:null,version:pb,get config(){return s.config},set config(c){},use(c,...p){return i.has(c)||(c&&ve(c.install)?(i.add(c),c.install(d,...p)):ve(c)&&(i.add(c),c(d,...p))),d},mixin(c){return s.mixins.includes(c)||s.mixins.push(c),d},component(c,p){return p?(s.components[c]=p,d):s.components[c]},directive(c,p){return p?(s.directives[c]=p,d):s.directives[c]},mount(c,p,v){if(!l){const k=d._ceVNode||T(n,r);return k.appContext=s,v===!0?v="svg":v===!1&&(v=void 0),t(k,c,v),l=!0,d._container=c,c.__vue_app__=d,Ka(k.component)}},onUnmount(c){a.push(c)},unmount(){l&&(ao(a,d._instance,16),t(null,d._container),delete d._container.__vue_app__)},provide(c,p){return s.provides[c]=p,d},runWithContext(c){const p=Wr;Wr=d;try{return c()}finally{Wr=p}}};return d}}let Wr=null;const Mv=(t,e)=>e==="modelValue"||e==="model-value"?t.modelModifiers:t[`${e}Modifiers`]||t[`${bo(e)}Modifiers`]||t[`${Jn(e)}Modifiers`];function Lv(t,e,...o){if(t.isUnmounted)return;const n=t.vnode.props||Le;let r=o;const s=e.startsWith("update:"),i=s&&Mv(n,e.slice(7));i&&(i.trim&&(r=o.map(c=>Xe(c)?c.trim():c)),i.number&&(r=r.map(Ec)));let a,l=n[a=pl(e)]||n[a=pl(bo(e))];!l&&s&&(l=n[a=pl(Jn(e))]),l&&ao(l,t,6,r);const d=n[a+"Once"];if(d){if(!t.emitted)t.emitted={};else if(t.emitted[a])return;t.emitted[a]=!0,ao(d,t,6,r)}}const Hv=new WeakMap;function _f(t,e,o=!1){const n=o?Hv:e.emitsCache,r=n.get(t);if(r!==void 0)return r;const s=t.emits;let i={},a=!1;if(!ve(t)){const l=d=>{const c=_f(d,e,!0);c&&(a=!0,nt(i,c))};!o&&e.mixins.length&&e.mixins.forEach(l),t.extends&&l(t.extends),t.mixins&&t.mixins.forEach(l)}return!s&&!a?(Fe(t)&&n.set(t,null),null):(ae(s)?s.forEach(l=>i[l]=null):nt(i,s),Fe(t)&&n.set(t,i),i)}function qa(t,e){return!t||!Ma(e)?!1:(e=e.slice(2),e=e==="Once"?e:e.replace(/Once$/,""),Ce(t,e[0].toLowerCase()+e.slice(1))||Ce(t,Jn(e))||Ce(t,e))}function du(t){const{type:e,vnode:o,proxy:n,withProxy:r,propsOptions:[s],slots:i,attrs:a,emit:l,render:d,renderCache:c,props:p,data:v,setupState:k,ctx:B,inheritAttrs:N}=t,j=ra(t);let G,Z;try{if(o.shapeFlag&4){const A=r||n,X=A;G=Eo(d.call(X,A,c,p,k,v,B)),Z=a}else{const A=e;G=Eo(A.length>1?A(p,{attrs:a,slots:i,emit:l}):A(p,null)),Z=e.props?a:Dv(a)}}catch(A){mn.length=0,Va(A,t,1),G=T(ft)}let Y=G;if(Z&&N!==!1){const A=Object.keys(Z),{shapeFlag:X}=Y;A.length&&X&7&&(s&&A.some(La)&&(Z=Rv(Z,s)),Y=Wn(Y,Z,!1,!0))}if(o.dirs&&(Y=Wn(Y,null,!1,!0),Y.dirs=Y.dirs?Y.dirs.concat(o.dirs):o.dirs),o.transition){const A=ja(Y.type)&&sa(Y)||Y;mr(A,o.transition)}return G=Y,ra(j),G}function Cf(t,e=!0){let o;for(let n=0;n<t.length;n++){const r=t[n];if(es(r)){if(r.type!==ft||r.children==="v-if"){if(o)return;o=r}}else return}return o}const Dv=t=>{let e;for(const o in t)(o==="class"||o==="style"||Ma(o))&&((e||(e={}))[o]=t[o]);return e},Rv=(t,e)=>{const o={};for(const n in t)(!La(n)||!(n.slice(9)in e))&&(o[n]=t[n]);return o};function Vv(t,e,o){const{props:n,children:r,component:s}=t,{props:i,children:a,patchFlag:l}=e,d=s.emitsOptions;if(e.dirs||e.transition)return!0;if(o&&l>=0){if(l&1024)return!0;if(l&16)return n?uu(n,i,d):!!i;if(l&8){const c=e.dynamicProps;for(let p=0;p<c.length;p++){const v=c[p];if(Bf(i,n,v)&&!qa(d,v))return!0}}}else return(r||a)&&(!a||!a.$stable)?!0:n===i?!1:n?i?uu(n,i,d):!0:!!i;return!1}function uu(t,e,o){const n=Object.keys(e);if(n.length!==Object.keys(t).length)return!0;for(let r=0;r<n.length;r++){const s=n[r];if(!Ce(t,s)||Bf(e,t,s)&&!qa(o,s))return!0}return!1}function Bf(t,e,o){const n=t[o],r=e[o];return o==="style"&&Fe(n)&&Fe(r)?!ds(n,r):n!==r}function Uv({vnode:t,parent:e,suspense:o},n){for(;e;){const r=e.subTree;if(r.suspense&&r.suspense.activeBranch===t&&(r.suspense.vnode.el=r.el=n,t=r),r===t)(t=e.vnode).el=n,e=e.parent;else break}o&&o.activeBranch===t&&(o.vnode.el=n)}const Af={},Pf=()=>Object.create(Af),If=t=>Object.getPrototypeOf(t)===Af;function jv(t,e,o,n=!1){const r={},s=Pf();t.propsDefaults=Object.create(null),Tf(t,e,r,s);for(const i in t.propsOptions[0])i in r||(r[i]=void 0);o?t.props=n?r:Xg(r):t.type.props?t.props=r:t.props=s,t.attrs=s}function Wv(t,e,o,n){const{props:r,attrs:s,vnode:{patchFlag:i}}=t,a=Pe(r),[l]=t.propsOptions;let d=!1;if((n||i>0)&&!(i&16)){if(i&8){const c=t.vnode.dynamicProps;for(let p=0;p<c.length;p++){let v=c[p];if(qa(t.emitsOptions,v))continue;const k=e[v];if(l)if(Ce(s,v))k!==s[v]&&(s[v]=k,d=!0);else{const B=bo(v);r[B]=ic(l,a,B,k,t,!1)}else k!==s[v]&&(s[v]=k,d=!0)}}}else{Tf(t,e,r,s)&&(d=!0);let c;for(const p in a)(!e||!Ce(e,p)&&((c=Jn(p))===p||!Ce(e,c)))&&(l?o&&(o[p]!==void 0||o[c]!==void 0)&&(r[p]=ic(l,a,p,void 0,t,!0)):delete r[p]);if(s!==a)for(const p in s)(!e||!Ce(e,p))&&(delete s[p],d=!0)}d&&un(t.attrs,"set","")}function Tf(t,e,o,n){const[r,s]=t.propsOptions;let i=!1,a;if(e)for(let l in e){if(Os(l))continue;const d=e[l];let c;r&&Ce(r,c=bo(l))?!s||!s.includes(c)?o[c]=d:(a||(a={}))[c]=d:qa(t.emitsOptions,l)||(!(l in n)||d!==n[l])&&(n[l]=d,i=!0)}if(s){const l=Pe(o),d=a||Le;for(let c=0;c<s.length;c++){const p=s[c];o[p]=ic(r,l,p,d[p],t,!Ce(d,p))}}return i}function ic(t,e,o,n,r,s){const i=t[o];if(i!=null){const a=Ce(i,"default");if(a&&n===void 0){const l=i.default;if(i.type!==Function&&!i.skipFactory&&ve(l)){const{propsDefaults:d}=r;if(o in d)n=d[o];else{const c=mi(r);n=d[o]=l.call(null,e),c()}}else n=l;r.ce&&r.ce._setProp(o,n)}i[0]&&(s&&!a?n=!1:i[1]&&(n===""||n===Jn(o))&&(n=!0))}return n}const qv=new WeakMap;function Nf(t,e,o=!1){const n=o?qv:e.propsCache,r=n.get(t);if(r)return r;const s=t.props,i={},a=[];let l=!1;if(!ve(t)){const c=p=>{l=!0;const[v,k]=Nf(p,e,!0);nt(i,v),k&&a.push(...k)};!o&&e.mixins.length&&e.mixins.forEach(c),t.extends&&c(t.extends),t.mixins&&t.mixins.forEach(c)}if(!s&&!l)return Fe(t)&&n.set(t,ur),ur;if(ae(s))for(let c=0;c<s.length;c++){const p=bo(s[c]);hu(p)&&(i[p]=Le)}else if(s)for(const c in s){const p=bo(c);if(hu(p)){const v=s[c],k=i[p]=ae(v)||ve(v)?{type:v}:nt({},v),B=k.type;let N=!1,j=!0;if(ae(B))for(let G=0;G<B.length;++G){const Z=B[G],Y=ve(Z)&&Z.name;if(Y==="Boolean"){N=!0;break}else Y==="String"&&(j=!1)}else N=ve(B)&&B.name==="Boolean";k[0]=N,k[1]=j,(N||Ce(k,"default"))&&a.push(p)}}const d=[i,a];return Fe(t)&&n.set(t,d),d}function hu(t){return t[0]!=="$"&&!Os(t)}const Wc=t=>t==="_"||t==="_ctx"||t==="$stable",qc=t=>ae(t)?t.map(Eo):[Eo(t)],Gv=(t,e,o)=>{if(e._n)return e;const n=Vo((...r)=>qc(e(...r)),o);return n._c=!1,n},Ff=(t,e,o)=>{const n=t._ctx;for(const r in t){if(Wc(r))continue;const s=t[r];if(ve(s))e[r]=Gv(r,s,n);else if(s!=null){const i=qc(s);e[r]=()=>i}}},Of=(t,e)=>{const o=qc(e);t.slots.default=()=>o},Ef=(t,e,o)=>{for(const n in e)(o||!Wc(n))&&(t[n]=e[n])},Kv=(t,e,o)=>{const n=t.slots=Pf();if(t.vnode.shapeFlag&32){const r=e._;r?(Ef(n,e,o),o&&Hh(n,"_",r,!0)):Ff(e,n)}else e&&Of(t,e)},Xv=(t,e,o)=>{const{vnode:n,slots:r}=t;let s=!0,i=Le;if(n.shapeFlag&32){const a=e._;a?o&&a===1?s=!1:Ef(r,e,o):(s=!e.$stable,Ff(e,r)),i=e}else e&&(Of(t,e),i={default:1});if(s)for(const a in r)!Wc(a)&&i[a]==null&&delete r[a]},It=tb;function Jv(t){return Yv(t)}function Yv(t,e){const o=Da();o.__VUE__=!0;const{insert:n,remove:r,patchProp:s,createElement:i,createText:a,createComment:l,setText:d,setElementText:c,parentNode:p,nextSibling:v,setScopeId:k=Do,insertStaticContent:B}=t,N=(h,g,w,I=null,S=null,C=null,U=void 0,D=null,R=!!g.dynamicChildren)=>{if(h===g)return;h&&!cr(h,g)&&(I=In(h),Vt(h,S,C,!0),h=null),g.patchFlag===-2&&(R=!1,g.dynamicChildren=null),g.dynamicChildren&&h&&h.dynamicChildren&&h.dynamicChildren.hasOnce&&(g.dynamicChildren===ur&&(g.dynamicChildren=[]),g.dynamicChildren.hasOnce=!0);const{type:x,ref:te,shapeFlag:W}=g;switch(x){case Ga:j(h,g,w,I);break;case ft:G(h,g,w,I);break;case Sl:h==null&&Z(g,w,I,U);break;case xe:F(h,g,w,I,S,C,U,D,R);break;default:W&1?X(h,g,w,I,S,C,U,D,R):W&6?se(h,g,w,I,S,C,U,D,R):(W&64||W&128)&&x.process(h,g,w,I,S,C,U,D,R,Ut)}te!=null&&S?Ls(te,h&&h.ref,C,g||h,!g):te==null&&h&&h.ref!=null&&Ls(h.ref,null,C,h,!0)},j=(h,g,w,I)=>{if(h==null)n(g.el=a(g.children),w,I);else{const S=g.el=h.el;g.children!==h.children&&d(S,g.children)}},G=(h,g,w,I)=>{h==null?n(g.el=l(g.children||""),w,I):g.el=h.el},Z=(h,g,w,I)=>{[h.el,h.anchor]=B(h.children,g,w,I,h.el,h.anchor)},Y=({el:h,anchor:g},w,I)=>{let S;for(;h&&h!==g;)S=v(h),n(h,w,I),h=S;n(g,w,I)},A=({el:h,anchor:g})=>{let w;for(;h&&h!==g;)w=v(h),r(h),h=w;r(g)},X=(h,g,w,I,S,C,U,D,R)=>{if(g.type==="svg"?U="svg":g.type==="math"&&(U="mathml"),h==null)ce(g,w,I,S,C,U,D,R);else{const x=h.el&&h.el._isVueCE?h.el:null;try{x&&x._beginPatch(),re(h,g,S,C,U,D,R)}finally{x&&x._endPatch()}}},ce=(h,g,w,I,S,C,U,D)=>{let R,x;const{props:te,shapeFlag:W,transition:oe,dirs:ue}=h;if(R=h.el=i(h.type,C,te&&te.is,te),W&8?c(R,h.children):W&16&&K(h.children,R,null,I,S,$l(h,C),U,D),ue&&tr(h,null,I,"created"),J(R,h,h.scopeId,U,I),te){for(const b in te)b!=="value"&&!Os(b)&&s(R,b,null,te[b],C,I);"value"in te&&s(R,"value",null,te.value,C),(x=te.onVnodeBeforeMount)&&Io(x,I,h)}ue&&tr(h,null,I,"beforeMount");const ee=Qv(S,oe);ee?oe.beforeEnter(R):oe&&!oe.persisted&&(R[eb]=!0),n(R,g,w),((x=te&&te.onVnodeMounted)||ee||ue)&&It(()=>{try{x&&Io(x,I,h),ee&&oe.enter(R),ue&&tr(h,null,I,"mounted")}finally{}},S)},J=(h,g,w,I,S)=>{if(w&&k(h,w),I)for(let C=0;C<I.length;C++)k(h,I[C]);if(S){let C=S.subTree;if(g===C||Lf(C.type)&&(C.ssContent===g||C.ssFallback===g)){const U=S.vnode;J(h,U,U.scopeId,U.slotScopeIds,S.parent)}}},K=(h,g,w,I,S,C,U,D,R=0)=>{for(let x=R;x<h.length;x++){const te=h[x]=D?ln(h[x]):Eo(h[x]);N(null,te,g,w,I,S,C,U,D)}},re=(h,g,w,I,S,C,U)=>{const D=g.el=h.el;let{patchFlag:R,dynamicChildren:x,dirs:te}=g;R|=h.patchFlag&16;const W=h.props||Le,oe=g.props||Le;let ue;if(w&&or(w,!1),(ue=oe.onVnodeBeforeUpdate)&&Io(ue,w,g,h),te&&tr(g,h,w,"beforeUpdate"),w&&or(w,!0),x&&(!h.dynamicChildren||h.dynamicChildren.length!==x.length)&&(R=0,U=!1,x=null),(W.innerHTML&&oe.innerHTML==null||W.textContent&&oe.textContent==null)&&c(D,""),x?de(h.dynamicChildren,x,D,w,I,$l(g,S),C):U||_e(h,g,D,null,w,I,$l(g,S),C,!1),R>0){if(R&16)Se(D,W,oe,w,S);else if(R&2&&W.class!==oe.class&&s(D,"class",null,oe.class,S),R&4&&s(D,"style",W.style,oe.style,S),R&8){const ee=g.dynamicProps;for(let b=0;b<ee.length;b++){const P=ee[b],Me=W[P],dt=oe[P];(dt!==Me||P==="value")&&s(D,P,Me,dt,S,w)}}R&1&&h.children!==g.children&&c(D,g.children)}else!U&&x==null&&Se(D,W,oe,w,S);((ue=oe.onVnodeUpdated)||te)&&It(()=>{ue&&Io(ue,w,g,h),te&&tr(g,h,w,"updated")},I)},de=(h,g,w,I,S,C,U)=>{for(let D=0;D<g.length;D++){const R=h[D],x=g[D],te=R.el||Ds(R),W=te&&(R.type===xe||!cr(R,x)||R.shapeFlag&198)?p(te):w;N(R,x,W,null,I,S,C,U,!0)}},Se=(h,g,w,I,S)=>{if(g!==w){if(g!==Le)for(const C in g)!Os(C)&&!(C in w)&&s(h,C,g[C],null,S,I);for(const C in w){if(Os(C))continue;const U=w[C],D=g[C];U!==D&&C!=="value"&&s(h,C,D,U,S,I)}"value"in w&&s(h,"value",g.value,w.value,S)}},F=(h,g,w,I,S,C,U,D,R)=>{const x=g.el=h?h.el:a(""),te=g.anchor=h?h.anchor:a("");let{patchFlag:W,dynamicChildren:oe,slotScopeIds:ue}=g;ue&&(D=D?D.concat(ue):ue),h==null?(n(x,w,I),n(te,w,I),K(g.children||[],w,te,S,C,U,D,R)):W>0&&W&64&&oe&&h.dynamicChildren&&h.dynamicChildren.length===oe.length?(de(h.dynamicChildren,oe,w,S,C,U,D),(g.key!=null||S&&g===S.subTree)&&zf(h,g,!0)):_e(h,g,w,te,S,C,U,D,R)},se=(h,g,w,I,S,C,U,D,R)=>{g.slotScopeIds=D,h==null?g.shapeFlag&512?S.ctx.activate(g,w,I,U,R):me(g,w,I,S,C,U,R):M(h,g,R)},me=(h,g,w,I,S,C,U)=>{const D=h.component=ab(h,I,S);if(Wa(h)&&(D.ctx.renderer=Ut),lb(D,!1,U),D.asyncDep){if(S&&S.registerDep(D,Q,U,C),!h.el){const R=D.subTree=T(ft);G(null,R,g,w),h.placeholder=R.el}}else Q(D,h,g,w,S,C,U)},M=(h,g,w)=>{const I=g.component=h.component;if(Vv(h,g,w))if(I.asyncDep&&!I.asyncResolved){g.el=h.el,g.placeholder=h.placeholder,V(I,g,w);return}else I.next=g,I.update();else g.el=h.el,g.placeholder=h.placeholder,I.vnode=g},Q=(h,g,w,I,S,C,U)=>{const D=()=>{if(h.isMounted){let{next:W,bu:oe,u:ue,parent:ee,vnode:b}=h;{const Ao=Mf(h);if(Ao){W&&(W.el=b.el,V(h,W,U)),Ao.asyncDep.then(()=>{const on=()=>{h.job.flags&8||(S&&S.pendingBranch?It(on,S):x())};on.flags=48,It(on,S)});return}}let P=W,Me;or(h,!1),W?(W.el=b.el,V(h,W,U)):W=b,oe&&qi(oe),(Me=W.props&&W.props.onVnodeBeforeUpdate)&&Io(Me,ee,W,b),or(h,!0);const dt=du(h),ho=h.subTree;h.subTree=dt,N(ho,dt,p(ho.el||Ds(ho)),In(ho),h,S,C),W.el=dt.el,P===null&&Uv(h,dt.el),ue&&It(ue,S),(Me=W.props&&W.props.onVnodeUpdated)&&It(()=>Io(Me,ee,W,b),S)}else{let W;const{el:oe,props:ue}=g,{bm:ee,m:b,parent:P,root:Me,type:dt}=h,ho=jr(g);or(h,!1),ee&&qi(ee),!ho&&(W=ue&&ue.onVnodeBeforeMount)&&Io(W,P,g),or(h,!0);{Me.ce&&Me.ce._hasShadowRoot()&&Me.ce._injectChildStyle(dt,h.parent?h.parent.type:void 0);const Ao=h.subTree=du(h);N(null,Ao,w,I,h,S,C),g.el=Ao.el}if(b&&It(b,S),!ho&&(W=ue&&ue.onVnodeMounted)){const Ao=g;It(()=>Io(W,P,Ao),S)}(g.shapeFlag&256||P&&jr(P.vnode)&&P.vnode.shapeFlag&256)&&h.a&&It(h.a,S),h.isMounted=!0,g=w=I=null}};h.scope.on();const R=h.effect=new jh(D);h.scope.off();const x=h.update=R.run.bind(R),te=h.job=R.runIfDirty.bind(R);te.i=h,te.id=h.uid,R.scheduler=()=>Ua(te),or(h,!0),x()},V=(h,g,w)=>{g.component=h;const I=h.vnode.props;h.vnode=g,h.next=null,Wv(h,g.props,I,w),Xv(h,g.children,w),jo(),cf(h),Wo()},_e=(h,g,w,I,S,C,U,D,R=!1)=>{const x=h&&h.children,te=h?h.shapeFlag:0,W=g.children,{patchFlag:oe,shapeFlag:ue}=g;if(oe>0){if(oe&128){Ct(x,W,w,I,S,C,U,D,R);return}else if(oe&256){tn(x,W,w,I,S,C,U,D,R);return}}ue&8?(te&16&&Bt(x,S,C),W!==x&&c(w,W)):te&16?ue&16?Ct(x,W,w,I,S,C,U,D,R):Bt(x,S,C,!0):(te&8&&c(w,""),ue&16&&K(W,w,I,S,C,U,D,R))},tn=(h,g,w,I,S,C,U,D,R)=>{h=h||ur,g=g||ur;const x=h.length,te=g.length,W=Math.min(x,te);let oe;for(oe=0;oe<W;oe++){const ue=g[oe]=R?ln(g[oe]):Eo(g[oe]);N(h[oe],ue,w,null,S,C,U,D,R)}x>te?Bt(h,S,C,!0,!1,W):K(g,w,I,S,C,U,D,R,W)},Ct=(h,g,w,I,S,C,U,D,R)=>{let x=0;const te=g.length;let W=h.length-1,oe=te-1;for(;x<=W&&x<=oe;){const ue=h[x],ee=g[x]=R?ln(g[x]):Eo(g[x]);if(cr(ue,ee))N(ue,ee,w,null,S,C,U,D,R);else break;x++}for(;x<=W&&x<=oe;){const ue=h[W],ee=g[oe]=R?ln(g[oe]):Eo(g[oe]);if(cr(ue,ee))N(ue,ee,w,null,S,C,U,D,R);else break;W--,oe--}if(x>W){if(x<=oe){const ue=oe+1,ee=ue<te?g[ue].el:I;for(;x<=oe;)N(null,g[x]=R?ln(g[x]):Eo(g[x]),w,ee,S,C,U,D,R),x++}}else if(x>oe)for(;x<=W;)Vt(h[x],S,C,!0),x++;else{const ue=x,ee=x,b=new Map;for(x=ee;x<=oe;x++){const jt=g[x]=R?ln(g[x]):Eo(g[x]);jt.key!=null&&b.set(jt.key,x)}let P,Me=0;const dt=oe-ee+1;let ho=!1,Ao=0;const on=new Array(dt);for(x=0;x<dt;x++)on[x]=0;for(x=ue;x<=W;x++){const jt=h[x];if(Me>=dt){Vt(jt,S,C,!0);continue}let Po;if(jt.key!=null)Po=b.get(jt.key);else for(P=ee;P<=oe;P++)if(on[P-ee]===0&&cr(jt,g[P])){Po=P;break}Po===void 0?Vt(jt,S,C,!0):(on[Po-ee]=x+1,Po>=Ao?Ao=Po:ho=!0,N(jt,g[Po],w,null,S,C,U,D,R),Me++)}const qd=ho?Zv(on):ur;for(P=qd.length-1,x=dt-1;x>=0;x--){const jt=ee+x,Po=g[jt],Gd=g[jt+1],Kd=jt+1<te?Gd.el||Ds(Gd):I;on[x]===0?N(null,Po,w,Kd,S,C,U,D,R):ho&&(P<0||x!==qd[P]?Rt(Po,w,Kd,2):P--)}}},Rt=(h,g,w,I,S=null)=>{const{el:C,type:U,transition:D,children:R,shapeFlag:x}=h;if(x&6){Rt(h.component.subTree,g,w,I);return}if(x&128){h.suspense.move(g,w,I);return}if(x&64){U.move(h,g,w,Ut);return}if(U===xe){n(C,g,w);for(let W=0;W<R.length;W++)Rt(R[W],g,w,I);n(h.anchor,g,w);return}if(U===Sl){Y(h,g,w);return}if(I!==2&&x&1&&D)if(I===0)D.persisted&&!C[qt]?n(C,g,w):(D.beforeEnter(C),n(C,g,w),It(()=>D.enter(C),S));else{const{leave:W,delayLeave:oe,afterLeave:ue}=D,ee=()=>{h.ctx.isUnmounted?r(C):n(C,g,w)},b=()=>{const P=C._isLeaving||!!C[qt];C._isLeaving&&C[qt](!0),D.persisted&&!P?ee():W(C,()=>{ee(),ue&&ue()})};oe?oe(C,ee,b):b()}else n(C,g,w)},Vt=(h,g,w,I=!1,S=!1)=>{const{type:C,props:U,ref:D,children:R,dynamicChildren:x,shapeFlag:te,patchFlag:W,dirs:oe,cacheIndex:ue,memo:ee}=h;if((W===-2||x&&x.hasOnce)&&(S=!1),D!=null&&(jo(),Ls(D,null,w,h,!0),Wo()),ue!=null&&(!h.ctx||h.ctx===g)&&(g.renderCache[ue]=void 0),te&256&&g.ctx.deactivate(h))return;const b=te&1&&oe,P=!jr(h);let Me;if(P&&(Me=U&&U.onVnodeBeforeUnmount)&&Io(Me,g,h),te&6)Er(h.component,w,I);else{if(te&128){h.suspense.unmount(w,I);return}b&&tr(h,null,g,"beforeUnmount"),te&64?h.type.remove(h,g,w,Ut,I):x&&!x.hasOnce&&(C!==xe||W>0&&W&64)?Bt(x,g,w,!1,!0):(C===xe&&W&384||!S&&te&16)&&Bt(R,g,w),I&&Ii(h)}const dt=ee!=null&&ue==null;(P&&(Me=U&&U.onVnodeUnmounted)||b||dt)&&It(()=>{Me&&Io(Me,g,h),b&&tr(h,null,g,"unmounted"),dt&&(h.el=null)},w)},Ii=h=>{const{type:g,el:w,anchor:I,transition:S}=h,C=g===xe;if(C&&!S){Ti(w,I);return}if(g===Sl){A(h),S&&!S.persisted&&S.afterLeave&&S.afterLeave();return}const U=C?Qs(h):h,D=()=>{C?p(w)&&Ti(w,I):r(w),S&&!S.persisted&&S.afterLeave&&S.afterLeave()};if(U&&U.shapeFlag&1&&S&&!S.persisted){const{leave:R,delayLeave:x}=S,te=U.el,W=()=>R(te,D);x?x(te,D,W):W()}else D()},Ti=(h,g)=>{let w;for(;h!==g;)w=v(h),r(h),h=w;r(g)},Er=(h,g,w)=>{const{bum:I,scope:S,job:C,subTree:U,um:D,m:R,a:x}=h;fu(R),fu(x),I&&qi(I),S.stop(),C?(C.flags|=8,Vt(U,h,g,w)):U&&(U.transition=h.vnode.transition,Vt(U,h,g,w)),D&&It(D,g);const te=()=>{h.isUnmounted=!0};te.flags=16,It(te,g)},Bt=(h,g,w,I=!1,S=!1,C=0)=>{for(let U=C;U<h.length;U++)Vt(h[U],g,w,I,S)},In=h=>{if(h.shapeFlag&6)return In(h.component.subTree);if(h.shapeFlag&128)return h.suspense.next();const g=v(h.anchor||h.el),w=g&&g[hv];return w?v(w):g},ks=(h,g,w)=>{const I=h&&g._vnode?void 0:h&&h.component?h.component.uid:ib();av(()=>{h==null?g._vnode&&Vt(g._vnode,null,null,!0):N(g._vnode||null,h,g,null,null,null,w),g._vnode=h},I)},Ut={p:N,um:Vt,m:Rt,r:Ii,mt:me,mc:K,pc:_e,pbc:de,n:In,o:t};return{render:ks,hydrate:void 0,createApp:zv(ks)}}function $l({type:t,props:e},o){return o==="svg"&&t==="foreignObject"||o==="mathml"&&t==="annotation-xml"&&e&&e.encoding&&e.encoding.includes("html")?void 0:o}function or({effect:t,job:e},o){o?(t.flags|=32,e.flags|=4):(t.flags&=-33,e.flags&=-5)}function Qv(t,e){return(!t||t&&!t.pendingBranch)&&e&&!e.persisted}function zf(t,e,o=!1){const n=t.children,r=e.children;if(ae(n)&&ae(r))for(let s=0;s<n.length;s++){const i=n[s];let a=r[s];a.shapeFlag&1&&!a.dynamicChildren&&((a.patchFlag<=0||a.patchFlag===32)&&(a=r[s]=ln(r[s]),a.el=i.el),!o&&a.patchFlag!==-2&&zf(i,a)),a.type===Ga&&(a.patchFlag===-1&&(a=r[s]=ln(a)),a.el=i.el),a.type===ft&&!a.el&&(a.el=i.el)}}function Zv(t){const e=t.slice(),o=[0];let n,r,s,i,a;const l=t.length;for(n=0;n<l;n++){const d=t[n];if(d!==0){if(r=o[o.length-1],t[r]<d){e[n]=r,o.push(n);continue}for(s=0,i=o.length-1;s<i;)a=s+i>>1,t[o[a]]<d?s=a+1:i=a;d<t[o[s]]&&(s>0&&(e[n]=o[s-1]),o[s]=n)}}for(s=o.length,i=o[s-1];s-- >0;)o[s]=i,i=e[i];return o}function Mf(t){const e=t.subTree.component;if(e)return e.asyncDep&&!e.asyncResolved?e:Mf(e)}function fu(t){if(t)for(let e=0;e<t.length;e++)t[e].flags|=8}function Ds(t){if(t.placeholder)return t.placeholder;const e=t.component;if(e)return Ds(e.subTree);const o=t.suspense;return o&&o.activeBranch?Ds(o.activeBranch):null}const Lf=t=>t.__isSuspense,eb=Symbol("_deferredEnter");function tb(t,e){e&&e.pendingBranch?ae(t)?e.effects.push(...t):e.effects.push(t):iv(t)}const xe=Symbol.for("v-fgt"),Ga=Symbol.for("v-txt"),ft=Symbol.for("v-cmt"),Sl=Symbol.for("v-stc"),mn=[];let Kt=null;function y(t=!1){mn.push(Kt=t?null:[])}function Gc(){mn.pop(),Kt=mn[mn.length-1]||null}let ei=1;function la(t,e=!1){ei+=t,t<0&&Kt&&e&&(Kt.hasOnce=!0)}function Hf(t){return t.dynamicChildren=ei>0?Kt||ur:null,Gc(),ei>0&&Kt&&Kt.push(t),t}function _(t,e,o,n,r,s){return Hf(u(t,e,o,n,r,s,!0))}function je(t,e,o,n,r){return Hf(T(t,e,o,n,r,!0))}function es(t){return t?t.__v_isVNode===!0:!1}function cr(t,e){return t.type===e.type&&t.key===e.key}const Df=({key:t})=>t??null,Ki=({ref:t,ref_key:e,ref_for:o})=>(typeof t=="number"&&(t=""+t),t!=null?Xe(t)||Be(t)||ve(t)?{i:wt,r:t,k:e,f:!!o}:t:null);function u(t,e=null,o=null,n=0,r=null,s=t===xe?0:1,i=!1,a=!1){const l={__v_isVNode:!0,__v_skip:!0,type:t,props:e,key:e&&Df(e),ref:e&&Ki(e),scopeId:hf,slotScopeIds:null,children:o,component:null,suspense:null,ssContent:null,ssFallback:null,dirs:null,transition:null,el:null,anchor:null,target:null,targetStart:null,targetAnchor:null,staticCount:0,shapeFlag:s,patchFlag:n,dynamicProps:r,dynamicChildren:null,appContext:null,ctx:wt};return a?(ca(l,o),s&128&&t.normalize(l)):o&&(l.shapeFlag|=Xe(o)?8:16),ei>0&&!i&&Kt&&(l.patchFlag>0||s&6)&&l.patchFlag!==32&&Kt.push(l),l}const T=ob;function ob(t,e=null,o=null,n=0,r=null,s=!1){if((!t||t===Bv)&&(t=ft),es(t)){const a=Wn(t,e,!0);return o&&ca(a,o),ei>0&&!s&&Kt&&(a.shapeFlag&6?Kt[Kt.indexOf(t)]=a:Kt.push(a)),a.patchFlag=-2,a}if(hb(t)&&(t=t.__vccOpts),e){e=nb(e);let{class:a,style:l}=e;a&&!Xe(a)&&(e.class=Ze(a)),Fe(l)&&(Uc(l)&&!ae(l)&&(l=nt({},l)),e.style=Ro(l))}const i=Xe(t)?1:Lf(t)?128:ja(t)?64:Fe(t)?4:ve(t)?2:0;return u(t,e,o,n,r,i,s,!0)}function nb(t){return t?Uc(t)?nt({},t):If(t)?nt({},t[Wf]||t):t:null}function Wn(t,e,o=!1,n=!1){const{props:r,ref:s,patchFlag:i,children:a,transition:l}=t,d=e?rb(r||{},e):r,c={__v_isVNode:!0,__v_skip:!0,type:t.type,props:d,key:d&&Df(d),ref:e&&e.ref?o&&s?ae(s)?s.concat(Ki(e)):[s,Ki(e)]:Ki(e):s,scopeId:t.scopeId,slotScopeIds:t.slotScopeIds,children:a,target:t.target,targetStart:t.targetStart,targetAnchor:t.targetAnchor,staticCount:t.staticCount,shapeFlag:t.shapeFlag,patchFlag:e&&t.type!==xe?i===-1?16:i|16:i,dynamicProps:t.dynamicProps,dynamicChildren:t.dynamicChildren,appContext:t.appContext,dirs:t.dirs,transition:l,component:t.component,suspense:t.suspense,ssContent:t.ssContent&&Wn(t.ssContent),ssFallback:t.ssFallback&&Wn(t.ssFallback),placeholder:t.placeholder,el:t.el,anchor:t.anchor,ctx:t.ctx,ce:t.ce,cacheIndex:t.cacheIndex};return l&&n&&mr(c,l.clone(c)),c}function Ue(t=" ",e=0){return T(Ga,null,t,e)}function ie(t="",e=!1){return e?(y(),je(ft,null,t)):T(ft,null,t)}function Eo(t){return t==null||typeof t=="boolean"?T(ft):ae(t)?T(xe,null,t.slice()):es(t)?ln(t):T(Ga,null,String(t))}function ln(t){return t.el===null&&t.patchFlag!==-1||t.memo?t:Wn(t)}function ca(t,e){let o=0;const{shapeFlag:n}=t;if(e==null)e=null;else if(ae(e))o=16;else if(typeof e=="object")if(n&65){const r=e.default;r&&(r._c&&(r._d=!1),ca(t,r()),r._c&&(r._d=!0));return}else{o=32;const r=e._;!r&&!If(e)?e._ctx=wt:r===3&&wt&&(wt.slots._===1?e._=1:(e._=2,t.patchFlag|=1024))}else if(ve(e)){if(n&65){ca(t,{default:e});return}e={default:e,_ctx:wt},o=32}else e=String(e),n&64?(o=16,e=[Ue(e)]):o=8;t.children=e,t.shapeFlag|=o}function rb(...t){const e={};for(let o=0;o<t.length;o++){const n=t[o];for(const r in n)if(r==="class")e.class!==n.class&&(e.class=Ze([e.class,n.class]));else if(r==="style")e.style=Ro([e.style,n.style]);else if(Ma(r)){const s=e[r],i=n[r];i&&s!==i&&!(ae(s)&&s.includes(i))?e[r]=s?[].concat(s,i):i:i==null&&s==null&&!La(r)&&(e[r]=i)}else r!==""&&(e[r]=n[r])}return e}function Io(t,e,o,n=null){ao(t,e,7,[o,n])}const sb=xf();let Rf=0;function ib(){return Rf}function ab(t,e,o){const n=t.type,r=(e?e.appContext:t.appContext)||sb,s={uid:Rf++,vnode:t,type:n,parent:e,appContext:r,root:null,next:null,subTree:null,effect:null,update:null,job:null,scope:new Tg(!0),render:null,proxy:null,exposed:null,exposeProxy:null,withProxy:null,provides:e?e.provides:Object.create(r.provides),ids:e?e.ids:["",0,0],accessCache:null,renderCache:[],components:null,directives:null,propsOptions:Nf(n,r),emitsOptions:_f(n,r),emit:null,emitted:null,propsDefaults:Le,inheritAttrs:n.inheritAttrs,ctx:Le,data:Le,props:Le,attrs:Le,slots:Le,refs:Le,setupState:Le,setupContext:null,suspense:o,suspenseId:o?o.pendingId:0,asyncDep:null,asyncResolved:!1,isMounted:!1,isUnmounted:!1,isDeactivated:!1,bc:null,c:null,bm:null,m:null,bu:null,u:null,um:null,bum:null,da:null,a:null,rtg:null,rtc:null,ec:null,sp:null};return s.ctx={_:s},s.root=e?e.root:s,s.emit=Lv.bind(null,s),t.ce&&t.ce(s),s}let Nt=null;const Vf=()=>Nt||wt;let da,ti;{const t=Da(),e=(o,n)=>{let r;return(r=t[o])||(r=t[o]=[]),r.push(n),s=>{r.length>1?r.forEach(i=>i(s)):r[0](s)}};da=e("__VUE_INSTANCE_SETTERS__",o=>Nt=o),ti=e("__VUE_SSR_SETTERS__",o=>oi=o)}const mi=t=>{const e=Nt;return da(t),t.scope.on(),()=>{t.scope.off(),da(e)}},pu=()=>{Nt&&Nt.scope.off(),da(null)};function Uf(t){return t.vnode.shapeFlag&4}let oi=!1;function lb(t,e=!1,o=!1){e&&ti(e);const{props:n,children:r}=t.vnode,s=Uf(t);jv(t,n,s,e),Kv(t,r,o||e);const i=s?cb(t,e):void 0;return e&&ti(!1),i}function cb(t,e){const o=t.type;t.accessCache=Object.create(null),t.proxy=new Proxy(t.ctx,Pv);const{setup:n}=o;if(n){jo();const r=t.setupContext=n.length>1?ub(t):null,s=mi(t),i=vi(n,t,0,[t.props,r]),a=Eh(i);if(Wo(),s(),(a||t.sp)&&!jr(t)&&yf(t),a){if(i.then(pu,pu),e)return i.then(l=>{ti(!0);try{gu(t,l,e)}finally{ti(!1)}}).catch(l=>{Va(l,t,0,void 0,!0),t.ssrRender=(d,c)=>c("<!---->")});t.asyncDep=i}else gu(t,i)}else jf(t)}function gu(t,e,o){ve(e)?t.type.__ssrInlineRender?t.ssrRender=e:t.render=e:Fe(e)&&(t.setupState=sf(e)),jf(t)}function jf(t,e,o){const n=t.type;t.render||(t.render=n.render||Do);{const r=mi(t);jo();try{Iv(t)}finally{Wo(),r()}}}const Wf=Symbol(),db={get(t,e){return yt(t,"get",""),e===Wf?t:t[e]}};function ub(t){const e=o=>{t.exposed=o||{}};return{attrs:new Proxy(t.attrs,db),slots:t.slots,emit:t.emit,expose:e}}function Ka(t){return t.exposed?t.exposeProxy||(t.exposeProxy=new Proxy(sf(Jg(t.exposed)),{get(e,o){if(o in e)return e[o];if(o in Hs)return Hs[o](t)},has(e,o){return o in e||o in Hs}})):t.proxy}function hb(t){return ve(t)&&"__vccOpts"in t}const fe=(t,e)=>tv(t,e,oi);function fb(t,e,o){try{la(-1);const n=arguments.length;return n===2?Fe(e)&&!ae(e)?es(e)?T(t,null,[e]):T(t,e):T(t,null,e):(n>3?o=Array.prototype.slice.call(arguments,2):n===3&&es(o)&&(o=[o]),T(t,e,o))}finally{la(1)}}const pb="3.5.46";/**
* @vue/runtime-dom v3.5.46
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/let ac;const vu=typeof window<"u"&&window.trustedTypes;if(vu)try{ac=vu.createPolicy("vue",{createHTML:t=>t})}catch{}const qf=ac?t=>ac.createHTML(t):t=>t,gb="http://www.w3.org/2000/svg",vb="http://www.w3.org/1998/Math/MathML",sn=typeof document<"u"?document:null,bu=sn&&sn.createElement("template"),bb={insert:(t,e,o)=>{e.insertBefore(t,o||null)},remove:t=>{const e=t.parentNode;e&&e.removeChild(t)},createElement:(t,e,o,n)=>{const r=e==="svg"?sn.createElementNS(gb,t):e==="mathml"?sn.createElementNS(vb,t):o?sn.createElement(t,{is:o}):sn.createElement(t);return t==="select"&&n&&n.multiple!=null&&r.setAttribute("multiple",n.multiple),r},createText:t=>sn.createTextNode(t),createComment:t=>sn.createComment(t),setText:(t,e)=>{t.nodeValue=e},setElementText:(t,e)=>{t.textContent=e},parentNode:t=>t.parentNode,nextSibling:t=>t.nextSibling,querySelector:t=>sn.querySelector(t),setScopeId(t,e){t.setAttribute(e,"")},insertStaticContent(t,e,o,n,r,s){const i=o?o.previousSibling:e.lastChild;if(r&&(r===s||r.nextSibling))for(;e.insertBefore(r.cloneNode(!0),o),!(r===s||!(r=r.nextSibling)););else{bu.innerHTML=qf(n==="svg"?`<svg>${t}</svg>`:n==="mathml"?`<math>${t}</math>`:t);const a=bu.content;if(n==="svg"||n==="mathml"){const l=a.firstChild;for(;l.firstChild;)a.appendChild(l.firstChild);a.removeChild(l)}e.insertBefore(a,o)}return[i?i.nextSibling:e.firstChild,o?o.previousSibling:e.lastChild]}},Tn="transition",xs="animation",ni=Symbol("_vtc"),Gf={name:String,type:String,css:{type:Boolean,default:!0},duration:[String,Number,Object],enterFromClass:String,enterActiveClass:String,enterToClass:String,appearFromClass:String,appearActiveClass:String,appearToClass:String,leaveFromClass:String,leaveActiveClass:String,leaveToClass:String},mb=nt({},gf,Gf),yb=t=>(t.displayName="Transition",t.props=mb,t),Hn=yb((t,{slots:e})=>fb(gv,wb(t),e)),nr=(t,e=[])=>{ae(t)?t.forEach(o=>o(...e)):t&&t(...e)},mu=t=>t?ae(t)?t.some(e=>e.length>1):t.length>1:!1;function wb(t){const e={};for(const F in t)F in Gf||(e[F]=t[F]);if(t.css===!1)return e;const{name:o="v",type:n,duration:r,enterFromClass:s=`${o}-enter-from`,enterActiveClass:i=`${o}-enter-active`,enterToClass:a=`${o}-enter-to`,appearFromClass:l=s,appearActiveClass:d=i,appearToClass:c=a,leaveFromClass:p=`${o}-leave-from`,leaveActiveClass:v=`${o}-leave-active`,leaveToClass:k=`${o}-leave-to`}=t,B=kb(r),N=B&&B[0],j=B&&B[1],{onBeforeEnter:G,onEnter:Z,onEnterCancelled:Y,onLeave:A,onLeaveCancelled:X,onBeforeAppear:ce=G,onAppear:J=Z,onAppearCancelled:K=Y}=e,re=(F,se,me,M)=>{F._enterResolve=void 0,F._enterCancelled=M,rr(F,se?c:a),rr(F,se?d:i),me&&me()},de=(F,se)=>{F._leaveResolve=void 0,F._isLeaving=!1,rr(F,p),rr(F,k),rr(F,v),se&&se()},Se=F=>(se,me)=>{const M=F?J:Z,Q=()=>{se._enterResolve===Q&&re(se,F,me)};se._enterResolve=Q,nr(M,[se,Q]),yu(()=>{rr(se,F?l:s),se._enterResolve===Q&&(rn(se,F?c:a),mu(M)||wu(se,n,N,Q))})};return nt(e,{onBeforeEnter(F){nr(G,[F]),rn(F,s),rn(F,i)},onBeforeAppear(F){nr(ce,[F]),rn(F,l),rn(F,d)},onEnter:Se(!1),onAppear:Se(!0),onLeave(F,se){F._isLeaving=!0;const me=()=>{F._leaveResolve===me&&de(F,se)};F._leaveResolve=me,rn(F,p),F._enterCancelled?(rn(F,v),Su(F)):(Su(F),rn(F,v)),yu(()=>{F._leaveResolve===me&&(rr(F,p),rn(F,k),mu(A)||wu(F,n,j,me))}),nr(A,[F,me])},onEnterCancelled(F){re(F,!1,void 0,!0),nr(Y,[F])},onAppearCancelled(F){re(F,!0,void 0,!0),nr(K,[F])},onLeaveCancelled(F){de(F),nr(X,[F])}})}function kb(t){if(t==null)return null;if(Fe(t))return[xl(t.enter),xl(t.leave)];{const e=xl(t);return[e,e]}}function xl(t){return $g(t)}function rn(t,e){e.split(/\s+/).forEach(o=>o&&t.classList.add(o)),(t[ni]||(t[ni]=new Set)).add(e)}function rr(t,e){e.split(/\s+/).forEach(n=>n&&t.classList.remove(n));const o=t[ni];o&&(o.delete(e),o.size||(t[ni]=void 0))}function yu(t){requestAnimationFrame(()=>{requestAnimationFrame(t)})}let $b=0;function wu(t,e,o,n){const r=t._endId=++$b,s=()=>{r===t._endId&&n()};if(o!=null)return setTimeout(s,o);const{type:i,timeout:a,propCount:l}=Sb(t,e);if(!i)return n();const d=i+"end";let c=0;const p=()=>{t.removeEventListener(d,v),s()},v=k=>{k.target===t&&++c>=l&&p()};setTimeout(()=>{c<l&&p()},a+1),t.addEventListener(d,v)}function Sb(t,e){const o=window.getComputedStyle(t),n=B=>(o[B]||"").split(", "),r=n(`${Tn}Delay`),s=n(`${Tn}Duration`),i=ku(r,s),a=n(`${xs}Delay`),l=n(`${xs}Duration`),d=ku(a,l);let c=null,p=0,v=0;e===Tn?i>0&&(c=Tn,p=i,v=s.length):e===xs?d>0&&(c=xs,p=d,v=l.length):(p=Math.max(i,d),c=p>0?i>d?Tn:xs:null,v=c?c===Tn?s.length:l.length:0);const k=c===Tn&&/\b(?:transform|all)(?:,|$)/.test(n(`${Tn}Property`).toString());return{type:c,timeout:p,propCount:v,hasTransform:k}}function ku(t,e){for(;t.length<e.length;)t=t.concat(t);return Math.max(...e.map((o,n)=>$u(o)+$u(t[n])))}function $u(t){return t==="auto"?0:Number(t.slice(0,-1).replace(",","."))*1e3}function Su(t){return(t?t.ownerDocument:document).body.offsetHeight}function xb(t,e,o){const n=t[ni];n&&(e=(e?[e,...n]:[...n]).join(" ")),e==null?t.removeAttribute("class"):o?t.setAttribute("class",e):t.className=e}const xu=Symbol("_vod"),_b=Symbol("_vsh"),Cb=Symbol(""),Bb=/(?:^|;)\s*display\s*:/;function Ab(t,e,o){const n=t.style,r=Xe(o);let s=!1;if(o&&!r){if(e)if(Xe(e))for(const i of e.split(";")){const a=i.slice(0,i.indexOf(":")).trim();o[a]==null&&Ts(n,a,"")}else for(const i in e)o[i]==null&&Ts(n,i,"");for(const i in o){i==="display"&&(s=!0);const a=o[i];a!=null?Ib(t,i,!Xe(e)&&e?e[i]:void 0,a)||Ts(n,i,a):Ts(n,i,"")}}else if(r){if(e!==o){const i=n[Cb];i&&(o+=";"+i),n.cssText=o,s=Bb.test(o)}}else e&&t.removeAttribute("style");xu in t&&((!r||e!==o)&&(t[xu]=s?n.display:""),t[_b]&&(n.display="none"))}const Ei=/\s*!important$/;function Ts(t,e,o){if(ae(o))o.forEach(n=>Ts(t,e,n));else if(o==null&&(o=""),e.startsWith("--"))Ei.test(o)?t.setProperty(e,o.replace(Ei,""),"important"):t.setProperty(e,o);else{const n=Pb(t,e);Ei.test(o)?t.setProperty(Jn(n),o.replace(Ei,""),"important"):t[n]=o}}const _u=["Webkit","Moz","ms"],_l={};function Pb(t,e){const o=_l[e];if(o)return o;let n=bo(e);if(n!=="filter"&&n in t)return _l[e]=n;n=Lh(n);for(let r=0;r<_u.length;r++){const s=_u[r]+n;if(s in t)return _l[e]=s}return e}function Ib(t,e,o,n){return t.tagName==="TEXTAREA"&&(e==="width"||e==="height")&&Xe(n)&&o===n}const Cu="http://www.w3.org/1999/xlink";function Bu(t,e,o,n,r,s=Ag(e)){n&&e.startsWith("xlink:")?o==null?t.removeAttributeNS(Cu,e.slice(6,e.length)):t.setAttributeNS(Cu,e,o):o==null||s&&!Dh(o)?t.removeAttribute(e):t.setAttribute(e,s?"":$o(o)?String(o):o)}function Au(t,e,o,n,r){if(e==="innerHTML"||e==="textContent"){o!=null&&(t[e]=e==="innerHTML"?qf(o):o);return}const s=t.tagName;if(e==="value"&&s!=="PROGRESS"&&!s.includes("-")){const a=s==="OPTION"?t.getAttribute("value")||"":t.value,l=o==null?t.type==="checkbox"?"on":"":String(o);(a!==l||!("_value"in t))&&(t.value=l),o==null&&t.removeAttribute(e),t._value=o;return}let i=!1;if(o===""||o==null){const a=typeof t[e];a==="boolean"?o=Dh(o):o==null&&a==="string"?(o="",i=!0):a==="number"&&(o=0,i=!0)}try{t[e]=o}catch{}i&&t.removeAttribute(r||e)}function dr(t,e,o,n){t.addEventListener(e,o,n)}function Tb(t,e,o,n){t.removeEventListener(e,o,n)}const Pu=Symbol("_vei");function Nb(t,e,o,n,r=null){const s=t[Pu]||(t[Pu]={}),i=s[e];if(n&&i)i.value=n;else{const[a,l]=Eb(e);if(n){const d=s[e]=Lb(n,r);dr(t,a,d,l)}else i&&(Tb(t,a,i,l),s[e]=void 0)}}const Fb=/(Once|Passive|Capture)$/,Ob=/^on:?(?:Once|Passive|Capture)$/;function Eb(t){let e,o;for(;(o=t.match(Fb))&&!Ob.test(t);)e||(e={}),t=t.slice(0,t.length-o[1].length),e[o[1].toLowerCase()]=!0;return[t[2]===":"?t.slice(3):Jn(t.slice(2)),e]}let Cl=0;const zb=Promise.resolve(),Mb=()=>Cl||(zb.then(()=>Cl=0),Cl=Date.now());function Lb(t,e){const o=n=>{if(!n._vts)n._vts=Date.now();else if(n._vts<=o.attached)return;const r=o.value;if(ae(r)){const s=n.stopImmediatePropagation;n.stopImmediatePropagation=()=>{s.call(n),n._stopped=!0};const i=r.slice(),a=[n];for(let l=0;l<i.length&&!n._stopped;l++){const d=i[l];d&&ao(d,e,5,a)}}else ao(r,e,5,[n])};return o.value=t,o.attached=Mb(),o}const Iu=t=>t.charCodeAt(0)===111&&t.charCodeAt(1)===110&&t.charCodeAt(2)>96&&t.charCodeAt(2)<123,Hb=(t,e,o,n,r,s)=>{const i=r==="svg";e==="class"?xb(t,n,i):e==="style"?Ab(t,o,n):Ma(e)?La(e)||Nb(t,e,o,n,s):(e[0]==="."?(e=e.slice(1),!0):e[0]==="^"?(e=e.slice(1),!1):Db(t,e,n,i))?(Au(t,e,n),!t.tagName.includes("-")&&(e==="value"||e==="checked"||e==="selected")&&Bu(t,e,n,i,s,e!=="value")):t._isVueCE&&(Rb(t,e)||t._def.__asyncLoader&&(/[A-Z]/.test(e)||!Xe(n)))?Au(t,bo(e),n,s,e):(e==="true-value"?t._trueValue=n:e==="false-value"&&(t._falseValue=n),Bu(t,e,n,i))};function Db(t,e,o,n){if(n)return!!(e==="innerHTML"||e==="textContent"||e in t&&Iu(e)&&ve(o));if(e==="spellcheck"||e==="draggable"||e==="translate"||e==="autocorrect"||e==="sandbox"&&t.tagName==="IFRAME"||e==="form"||e==="list"&&t.tagName==="INPUT"||e==="type"&&t.tagName==="TEXTAREA")return!1;if(e==="width"||e==="height"){const r=t.tagName;if(r==="IMG"||r==="VIDEO"||r==="CANVAS"||r==="SOURCE")return!1}return Iu(e)&&Xe(o)?!1:e in t}function Rb(t,e){const o=t._def.props;if(!o)return!1;const n=bo(e);return Array.isArray(o)?o.some(r=>bo(r)===n):Object.keys(o).some(r=>bo(r)===n)}const ua=t=>{const e=t.props["onUpdate:modelValue"]||!1;return ae(e)?o=>qi(e,o):e};function Vb(t){t.target.composing=!0}function Tu(t){const e=t.target;e.composing&&(e.composing=!1,e.dispatchEvent(new Event("input")))}const hr=Symbol("_assign"),zi=Symbol("_initialValue");function Bl(t,e,o){return e&&(t=t.trim()),o&&(t=Ec(t)),t}const Al={created(t,{modifiers:{lazy:e,trim:o,number:n}},r){t.parentNode&&(t.type==="text"?t[zi]=t.defaultValue.replace(/[\r\n]/g,""):t.type==="textarea"&&(t[zi]=t.defaultValue.replace(/\r\n?/g,`
`))),t[hr]=ua(r);const s=n||r.props&&r.props.type==="number";dr(t,e?"change":"input",i=>{i.target.composing||t[hr](Bl(t.value,o,s))}),(o||s)&&dr(t,"change",()=>{t.value=Bl(t.value,o,s)}),e||(dr(t,"compositionstart",Vb),dr(t,"compositionend",Tu),dr(t,"change",Tu))},mounted(t,{value:e,modifiers:{trim:o,number:n}}){const r=e??"",s=t[zi];delete t[zi],s!==void 0&&(t.type==="text"||t.type==="textarea")&&t.value!==s?t[hr](Bl(t.value,o,n)):t.value=r},beforeUpdate(t,{value:e,oldValue:o,modifiers:{lazy:n,trim:r,number:s}},i){if(t[hr]=ua(i),t.composing)return;const a=(s||t.type==="number")&&!/^0\d/.test(t.value)?Ec(t.value):t.value,l=e??"";if(a===l)return;const d=t.getRootNode();(d instanceof Document||d instanceof ShadowRoot)&&d.activeElement===t&&t.type!=="range"&&(n&&e===o||r&&t.value.trim()===l)||(t.value=l)}},Kf={deep:!0,created(t,e,o){t[hr]=ua(o),dr(t,"change",()=>{const n=t._modelValue,r=Ub(t),s=t.checked,i=t[hr];if(ae(n)){const a=Rh(n,r),l=a!==-1;if(s&&!l)i(n.concat(r));else if(!s&&l){const d=[...n];d.splice(a,1),i(d)}}else if(Zr(n)){const a=new Set(n);s?a.add(r):a.delete(r),i(a)}else i(Xf(t,s))})},mounted:Nu,beforeUpdate(t,e,o){t[hr]=ua(o),Nu(t,e,o)}};function Nu(t,{value:e,oldValue:o},n){t._modelValue=e;let r;if(ae(e))r=Rh(e,n.props.value)>-1;else if(Zr(e))r=e.has(n.props.value);else{if(e===o)return;r=ds(e,Xf(t,!0))}t.checked!==r&&(t.checked=r)}function Ub(t){return"_value"in t?t._value:t.value}function Xf(t,e){const o=e?"_trueValue":"_falseValue";return o in t?t[o]:e}const jb=["ctrl","shift","alt","meta"],Wb={stop:t=>t.stopPropagation(),prevent:t=>t.preventDefault(),self:t=>t.target!==t.currentTarget,ctrl:t=>!t.ctrlKey,shift:t=>!t.shiftKey,alt:t=>!t.altKey,meta:t=>!t.metaKey,left:t=>"button"in t&&t.button!==0,middle:t=>"button"in t&&t.button!==1,right:t=>"button"in t&&t.button!==2,exact:(t,e)=>jb.some(o=>t[`${o}Key`]&&!e.includes(o))},yn=(t,e)=>{if(!t)return t;const o=t._withMods||(t._withMods={}),n=e.join(".");return o[n]||(o[n]=((r,...s)=>{for(let i=0;i<e.length;i++){const a=Wb[e[i]];if(a&&a(r,e))return}return t(r,...s)}))},qb={esc:"escape",space:" ",up:"arrow-up",left:"arrow-left",right:"arrow-right",down:"arrow-down",delete:"backspace"},ri=(t,e)=>{const o=t._withKeys||(t._withKeys={}),n=e.join(".");return o[n]||(o[n]=(r=>{if(!("key"in r))return;const s=Jn(r.key);if(e.some(i=>i===s||qb[i]===s))return t(r)}))},Gb=nt({patchProp:Hb},bb);let Fu;function Kb(){return Fu||(Fu=Jv(Gb))}const Xb=((...t)=>{const e=Kb().createApp(...t),{mount:o}=e;return e.mount=n=>{const r=Yb(n);if(!r)return;const s=e._component;!ve(s)&&!s.render&&!s.template&&(s.template=r.innerHTML),r.nodeType===1&&(r.textContent="");const i=o(r,!1,Jb(r));return r instanceof Element&&(r.removeAttribute("v-cloak"),r.setAttribute("data-v-app","")),i},e});function Jb(t){if(t instanceof SVGElement)return"svg";if(typeof MathMLElement=="function"&&t instanceof MathMLElement)return"mathml"}function Yb(t){return Xe(t)?document.querySelector(t):t}function Qb(t,e,o,n){if(typeof e=="function"?t!==e||!n:!e.has(t))throw new TypeError("Cannot read private member from an object whose class did not declare it");return o==="m"?n:o==="a"?n.call(t):n?n.value:e.get(t)}function Zb(t,e,o,n,r){if(typeof e=="function"?t!==e||!0:!e.has(t))throw new TypeError("Cannot write private member to an object whose class did not declare it");return e.set(t,o),o}var Mi;const lo="__TAURI_TO_IPC_KEY__";function em(t,e=!1){return window.__TAURI_INTERNALS__.transformCallback(t,e)}async function H(t,e={},o){return window.__TAURI_INTERNALS__.invoke(t,e,o)}class tm{get rid(){return Qb(this,Mi,"f")}constructor(e){Mi.set(this,void 0),Zb(this,Mi,e)}async close(){return H("plugin:resources|close",{rid:this.rid})}async[(Mi=new WeakMap,Symbol.asyncDispose)](){await this.close()}}var Wt;(function(t){t.WINDOW_RESIZED="tauri://resize",t.WINDOW_MOVED="tauri://move",t.WINDOW_CLOSE_REQUESTED="tauri://close-requested",t.WINDOW_DESTROYED="tauri://destroyed",t.WINDOW_FOCUS="tauri://focus",t.WINDOW_BLUR="tauri://blur",t.WINDOW_SCALE_FACTOR_CHANGED="tauri://scale-change",t.WINDOW_THEME_CHANGED="tauri://theme-changed",t.WINDOW_CREATED="tauri://window-created",t.WINDOW_SUSPENDED="tauri://suspended",t.WINDOW_RESUMED="tauri://resumed",t.WEBVIEW_CREATED="tauri://webview-created",t.DRAG_ENTER="tauri://drag-enter",t.DRAG_OVER="tauri://drag-over",t.DRAG_DROP="tauri://drag-drop",t.DRAG_LEAVE="tauri://drag-leave"})(Wt||(Wt={}));async function Jf(t,e){window.__TAURI_EVENT_PLUGIN_INTERNALS__.unregisterListener(t,e),await H("plugin:event|unlisten",{event:t,eventId:e})}async function Kc(t,e,o){var n;const r=typeof(o==null?void 0:o.target)=="string"?{kind:"AnyLabel",label:o.target}:(n=o==null?void 0:o.target)!==null&&n!==void 0?n:{kind:"Any"};return H("plugin:event|listen",{event:t,target:r,handler:em(e)}).then(s=>async()=>Jf(t,s))}async function om(t,e,o){return Kc(t,n=>{Jf(t,n.id),e(n)},o)}async function nm(t,e){await H("plugin:event|emit",{event:t,payload:e})}async function rm(t,e,o){await H("plugin:event|emit_to",{target:typeof t=="string"?{kind:"AnyLabel",label:t}:t,event:e,payload:o})}class Yf{constructor(...e){this.type="Logical",e.length===1?"Logical"in e[0]?(this.width=e[0].Logical.width,this.height=e[0].Logical.height):(this.width=e[0].width,this.height=e[0].height):(this.width=e[0],this.height=e[1])}toPhysical(e){return new Dr(this.width*e,this.height*e)}[lo](){return{width:this.width,height:this.height}}toJSON(){return this[lo]()}}class Dr{constructor(...e){this.type="Physical",e.length===1?"Physical"in e[0]?(this.width=e[0].Physical.width,this.height=e[0].Physical.height):(this.width=e[0].width,this.height=e[0].height):(this.width=e[0],this.height=e[1])}toLogical(e){return new Yf(this.width/e,this.height/e)}[lo](){return{width:this.width,height:this.height}}toJSON(){return this[lo]()}}class Mr{constructor(e){this.size=e}toLogical(e){return this.size instanceof Yf?this.size:this.size.toLogical(e)}toPhysical(e){return this.size instanceof Dr?this.size:this.size.toPhysical(e)}[lo](){return{[`${this.size.type}`]:{width:this.size.width,height:this.size.height}}}toJSON(){return this[lo]()}}class Qf{constructor(...e){this.type="Logical",e.length===1?"Logical"in e[0]?(this.x=e[0].Logical.x,this.y=e[0].Logical.y):(this.x=e[0].x,this.y=e[0].y):(this.x=e[0],this.y=e[1])}toPhysical(e){return new On(this.x*e,this.y*e)}[lo](){return{x:this.x,y:this.y}}toJSON(){return this[lo]()}}class On{constructor(...e){this.type="Physical",e.length===1?"Physical"in e[0]?(this.x=e[0].Physical.x,this.y=e[0].Physical.y):(this.x=e[0].x,this.y=e[0].y):(this.x=e[0],this.y=e[1])}toLogical(e){return new Qf(this.x/e,this.y/e)}[lo](){return{x:this.x,y:this.y}}toJSON(){return this[lo]()}}class Li{constructor(e){this.position=e}toLogical(e){return this.position instanceof Qf?this.position:this.position.toLogical(e)}toPhysical(e){return this.position instanceof On?this.position:this.position.toPhysical(e)}[lo](){return{[`${this.position.type}`]:{x:this.position.x,y:this.position.y}}}toJSON(){return this[lo]()}}class Rs extends tm{constructor(e){super(e)}static async new(e,o,n){return H("plugin:image|new",{rgba:e,width:o,height:n}).then(r=>new Rs(r))}static async fromBytes(e){return H("plugin:image|from_bytes",{bytes:e}).then(o=>new Rs(o))}static async fromPath(e){return H("plugin:image|from_path",{path:e}).then(o=>new Rs(o))}async rgba(){return H("plugin:image|rgba",{rid:this.rid}).then(e=>new Uint8Array(e))}async size(){return H("plugin:image|size",{rid:this.rid})}}function Ou(t){return t==null?null:typeof t=="string"?t:t instanceof Rs?t.rid:t}var lc;(function(t){t[t.Critical=1]="Critical",t[t.Informational=2]="Informational"})(lc||(lc={}));class sm{constructor(e){this._preventDefault=!1,this.event=e.event,this.id=e.id}preventDefault(){this._preventDefault=!0}isPreventDefault(){return this._preventDefault}}var Eu;(function(t){t.None="none",t.Normal="normal",t.Indeterminate="indeterminate",t.Paused="paused",t.Error="error"})(Eu||(Eu={}));function Zf(){return new e0(window.__TAURI_INTERNALS__.metadata.currentWindow.label,{skip:!0})}async function Pl(){return H("plugin:window|get_all_windows").then(t=>t.map(e=>new e0(e,{skip:!0})))}const Il=["tauri://created","tauri://error"];class e0{constructor(e,o={}){var n;this.label=e,this.listeners=Object.create(null),o!=null&&o.skip||H("plugin:window|create",{options:{...o,parent:typeof o.parent=="string"?o.parent:(n=o.parent)===null||n===void 0?void 0:n.label,label:e}}).then(async()=>this.emit("tauri://created")).catch(async r=>this.emit("tauri://error",r))}static async getByLabel(e){var o;return(o=(await Pl()).find(n=>n.label===e))!==null&&o!==void 0?o:null}static getCurrent(){return Zf()}static async getAll(){return Pl()}static async getFocusedWindow(){for(const e of await Pl())if(await e.isFocused())return e;return null}async listen(e,o){return this._handleTauriEvent(e,o)?()=>{const n=this.listeners[e];n.splice(n.indexOf(o),1)}:Kc(e,o,{target:{kind:"Window",label:this.label}})}async once(e,o){return this._handleTauriEvent(e,o)?()=>{const n=this.listeners[e];n.splice(n.indexOf(o),1)}:om(e,o,{target:{kind:"Window",label:this.label}})}async emit(e,o){if(Il.includes(e)){for(const n of this.listeners[e]||[])n({event:e,id:-1,payload:o});return}return nm(e,o)}async emitTo(e,o,n){if(Il.includes(o)){for(const r of this.listeners[o]||[])r({event:o,id:-1,payload:n});return}return rm(e,o,n)}_handleTauriEvent(e,o){return Il.includes(e)?(e in this.listeners?this.listeners[e].push(o):this.listeners[e]=[o],!0):!1}async scaleFactor(){return H("plugin:window|scale_factor",{label:this.label})}async innerPosition(){return H("plugin:window|inner_position",{label:this.label}).then(e=>new On(e))}async outerPosition(){return H("plugin:window|outer_position",{label:this.label}).then(e=>new On(e))}async innerSize(){return H("plugin:window|inner_size",{label:this.label}).then(e=>new Dr(e))}async outerSize(){return H("plugin:window|outer_size",{label:this.label}).then(e=>new Dr(e))}async isFullscreen(){return H("plugin:window|is_fullscreen",{label:this.label})}async isMinimized(){return H("plugin:window|is_minimized",{label:this.label})}async isMaximized(){return H("plugin:window|is_maximized",{label:this.label})}async isFocused(){return H("plugin:window|is_focused",{label:this.label})}async isDecorated(){return H("plugin:window|is_decorated",{label:this.label})}async isResizable(){return H("plugin:window|is_resizable",{label:this.label})}async isMaximizable(){return H("plugin:window|is_maximizable",{label:this.label})}async isMinimizable(){return H("plugin:window|is_minimizable",{label:this.label})}async isClosable(){return H("plugin:window|is_closable",{label:this.label})}async isVisible(){return H("plugin:window|is_visible",{label:this.label})}async title(){return H("plugin:window|title",{label:this.label})}async theme(){return H("plugin:window|theme",{label:this.label})}async isAlwaysOnTop(){return H("plugin:window|is_always_on_top",{label:this.label})}async activityName(){return H("plugin:window|activity_name",{label:this.label})}async sceneIdentifier(){return H("plugin:window|scene_identifier",{label:this.label})}async center(){return H("plugin:window|center",{label:this.label})}async requestUserAttention(e){let o=null;return e&&(e===lc.Critical?o={type:"Critical"}:o={type:"Informational"}),H("plugin:window|request_user_attention",{label:this.label,value:o})}async setResizable(e){return H("plugin:window|set_resizable",{label:this.label,value:e})}async setEnabled(e){return H("plugin:window|set_enabled",{label:this.label,value:e})}async isEnabled(){return H("plugin:window|is_enabled",{label:this.label})}async setMaximizable(e){return H("plugin:window|set_maximizable",{label:this.label,value:e})}async setMinimizable(e){return H("plugin:window|set_minimizable",{label:this.label,value:e})}async setClosable(e){return H("plugin:window|set_closable",{label:this.label,value:e})}async setTitle(e){return H("plugin:window|set_title",{label:this.label,value:e})}async maximize(){return H("plugin:window|maximize",{label:this.label})}async unmaximize(){return H("plugin:window|unmaximize",{label:this.label})}async toggleMaximize(){return H("plugin:window|toggle_maximize",{label:this.label})}async minimize(){return H("plugin:window|minimize",{label:this.label})}async unminimize(){return H("plugin:window|unminimize",{label:this.label})}async show(){return H("plugin:window|show",{label:this.label})}async hide(){return H("plugin:window|hide",{label:this.label})}async close(){return H("plugin:window|close",{label:this.label})}async destroy(){return H("plugin:window|destroy",{label:this.label})}async setDecorations(e){return H("plugin:window|set_decorations",{label:this.label,value:e})}async setShadow(e){return H("plugin:window|set_shadow",{label:this.label,value:e})}async setEffects(e){return H("plugin:window|set_effects",{label:this.label,value:e})}async clearEffects(){return H("plugin:window|set_effects",{label:this.label,value:null})}async setAlwaysOnTop(e){return H("plugin:window|set_always_on_top",{label:this.label,value:e})}async setAlwaysOnBottom(e){return H("plugin:window|set_always_on_bottom",{label:this.label,value:e})}async setContentProtected(e){return H("plugin:window|set_content_protected",{label:this.label,value:e})}async setSize(e){return H("plugin:window|set_size",{label:this.label,value:e instanceof Mr?e:new Mr(e)})}async setMinSize(e){return H("plugin:window|set_min_size",{label:this.label,value:e instanceof Mr?e:e?new Mr(e):null})}async setMaxSize(e){return H("plugin:window|set_max_size",{label:this.label,value:e instanceof Mr?e:e?new Mr(e):null})}async setSizeConstraints(e){function o(n){return n?{Logical:n}:null}return H("plugin:window|set_size_constraints",{label:this.label,value:{minWidth:o(e==null?void 0:e.minWidth),minHeight:o(e==null?void 0:e.minHeight),maxWidth:o(e==null?void 0:e.maxWidth),maxHeight:o(e==null?void 0:e.maxHeight)}})}async setPosition(e){return H("plugin:window|set_position",{label:this.label,value:e instanceof Li?e:new Li(e)})}async setFullscreen(e){return H("plugin:window|set_fullscreen",{label:this.label,value:e})}async setFullscreenOnMonitor(e){return H("plugin:window|set_fullscreen_on_monitor",{label:this.label,value:e})}async setSimpleFullscreen(e){return H("plugin:window|set_simple_fullscreen",{label:this.label,value:e})}async setFocus(){return H("plugin:window|set_focus",{label:this.label})}async setFocusable(e){return H("plugin:window|set_focusable",{label:this.label,value:e})}async setIcon(e){return H("plugin:window|set_icon",{label:this.label,value:Ou(e)})}async setSkipTaskbar(e){return H("plugin:window|set_skip_taskbar",{label:this.label,value:e})}async setCursorGrab(e){return H("plugin:window|set_cursor_grab",{label:this.label,value:e})}async setCursorVisible(e){return H("plugin:window|set_cursor_visible",{label:this.label,value:e})}async setCursorIcon(e){return H("plugin:window|set_cursor_icon",{label:this.label,value:e})}async setBackgroundColor(e){return H("plugin:window|set_background_color",{label:this.label,value:e})}async setCursorPosition(e){return H("plugin:window|set_cursor_position",{label:this.label,value:e instanceof Li?e:new Li(e)})}async setIgnoreCursorEvents(e){return H("plugin:window|set_ignore_cursor_events",{label:this.label,value:e})}async startDragging(){return H("plugin:window|start_dragging",{label:this.label})}async startResizeDragging(e){return H("plugin:window|start_resize_dragging",{label:this.label,value:e})}async setBadgeCount(e){return H("plugin:window|set_badge_count",{label:this.label,value:e})}async setBadgeLabel(e){return H("plugin:window|set_badge_label",{label:this.label,value:e})}async setOverlayIcon(e){return H("plugin:window|set_overlay_icon",{label:this.label,value:e?Ou(e):void 0})}async setProgressBar(e){return H("plugin:window|set_progress_bar",{label:this.label,value:e})}async setVisibleOnAllWorkspaces(e){return H("plugin:window|set_visible_on_all_workspaces",{label:this.label,value:e})}async setTitleBarStyle(e){return H("plugin:window|set_title_bar_style",{label:this.label,value:e})}async setTheme(e){return H("plugin:window|set_theme",{label:this.label,value:e})}async onResized(e){return this.listen(Wt.WINDOW_RESIZED,o=>{o.payload=new Dr(o.payload),e(o)})}async onMoved(e){return this.listen(Wt.WINDOW_MOVED,o=>{o.payload=new On(o.payload),e(o)})}async onCloseRequested(e){return this.listen(Wt.WINDOW_CLOSE_REQUESTED,async o=>{const n=new sm(o);await e(n),n.isPreventDefault()||await this.destroy()})}async onDragDropEvent(e){const o=await this.listen(Wt.DRAG_ENTER,i=>{e({...i,payload:{type:"enter",paths:i.payload.paths,position:new On(i.payload.position)}})}),n=await this.listen(Wt.DRAG_OVER,i=>{e({...i,payload:{type:"over",position:new On(i.payload.position)}})}),r=await this.listen(Wt.DRAG_DROP,i=>{e({...i,payload:{type:"drop",paths:i.payload.paths,position:new On(i.payload.position)}})}),s=await this.listen(Wt.DRAG_LEAVE,i=>{e({...i,payload:{type:"leave"}})});return async()=>{await Promise.all([o(),r(),n(),s()])}}async onFocusChanged(e){const o=await this.listen(Wt.WINDOW_FOCUS,r=>{e({...r,payload:!0})}),n=await this.listen(Wt.WINDOW_BLUR,r=>{e({...r,payload:!1})});return async()=>{await Promise.all([o(),n()])}}async onScaleChanged(e){return this.listen(Wt.WINDOW_SCALE_FACTOR_CHANGED,o=>{o.payload.size=new Dr(o.payload.size),e(o)})}async onThemeChanged(e){return this.listen(Wt.WINDOW_THEME_CHANGED,e)}}var zu;(function(t){t.Disabled="disabled",t.Throttle="throttle",t.Suspend="suspend"})(zu||(zu={}));var Mu;(function(t){t.Default="default",t.FluentOverlay="fluentOverlay"})(Mu||(Mu={}));var Lu;(function(t){t.AppearanceBased="appearanceBased",t.Light="light",t.Dark="dark",t.MediumLight="mediumLight",t.UltraDark="ultraDark",t.Titlebar="titlebar",t.Selection="selection",t.Menu="menu",t.Popover="popover",t.Sidebar="sidebar",t.HeaderView="headerView",t.Sheet="sheet",t.WindowBackground="windowBackground",t.HudWindow="hudWindow",t.FullScreenUI="fullScreenUI",t.Tooltip="tooltip",t.ContentBackground="contentBackground",t.UnderWindowBackground="underWindowBackground",t.UnderPageBackground="underPageBackground",t.LiquidGlassRegular="liquidGlassRegular",t.LiquidGlassClear="liquidGlassClear",t.Mica="mica",t.Blur="blur",t.Acrylic="acrylic",t.Tabbed="tabbed",t.TabbedDark="tabbedDark",t.TabbedLight="tabbedLight"})(Lu||(Lu={}));var Hu;(function(t){t.FollowsWindowActiveState="followsWindowActiveState",t.Active="active",t.Inactive="inactive"})(Hu||(Hu={}));const le=!("__TAURI_INTERNALS__"in window)&&!("__TAURI__"in window),im=!le&&typeof window.__BiliNative<"u",$n=im?"harmony":le?"web":/Mac/i.test(navigator.userAgent)?"macos":/Win/i.test(navigator.userAgent)?"windows":"linux",am=$n==="linux"||$n==="harmony";async function t0(){const t=await fetch("/api/webauthn/capability");return Go(t)}function Vs(t){const e=t.replace(/-/g,"+").replace(/_/g,"/"),o=e+"=".repeat((4-e.length%4)%4),n=atob(o),r=new Uint8Array(n.length);for(let s=0;s<n.length;s++)r[s]=n.charCodeAt(s);return r}function zn(t){const e=new Uint8Array(t);let o="";for(let n=0;n<e.length;n++)o+=String.fromCharCode(e[n]);return btoa(o).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}function lm(t){const e=t==null?void 0:t.publicKey;if(!e)throw new Error("注册挑战缺少 publicKey");return e.challenge=Vs(e.challenge),e.user.id=Vs(e.user.id),Array.isArray(e.excludeCredentials)&&(e.excludeCredentials=e.excludeCredentials.map(o=>({...o,id:Vs(o.id)}))),e}function cm(t){const e=t==null?void 0:t.publicKey;if(!e)throw new Error("认证挑战缺少 publicKey");return e.challenge=Vs(e.challenge),Array.isArray(e.allowCredentials)&&(e.allowCredentials=e.allowCredentials.map(o=>({...o,id:Vs(o.id)}))),e}function dm(t){const e=t.response,o=typeof e.getTransports=="function"?e.getTransports():void 0;return{id:t.id,rawId:zn(t.rawId),type:t.type,response:{attestationObject:zn(e.attestationObject),clientDataJSON:zn(e.clientDataJSON),...o!=null&&o.length?{transports:o}:{}}}}function um(t){const e=t.response;return{id:t.id,rawId:zn(t.rawId),type:t.type,response:{authenticatorData:zn(e.authenticatorData),clientDataJSON:zn(e.clientDataJSON),signature:zn(e.signature),userHandle:e.userHandle?zn(e.userHandle):null}}}async function hm(){const t=await Go(await fetch("/api/webauthn/register/begin",{method:"POST"})),e=await navigator.credentials.create({publicKey:lm(t.challenge)});if(!e)throw new Error("未生成通行密钥");const o=await Go(await fetch("/api/webauthn/register/finish",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({state:t.state,credential:dm(e)})}));return{id:o.id,label:o.label,createdAt:Math.floor(Date.now()/1e3)}}async function fm(){const t=await Go(await fetch("/api/webauthn/login/begin",{method:"POST"})),e=await navigator.credentials.get({publicKey:cm(t.challenge)});if(!e)throw new Error("未读取到通行密钥");await Go(await fetch("/api/webauthn/login/finish",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({state:t.state,credential:um(e)})}))}async function Go(t){const e=await t.json().catch(()=>({}));if(!t.ok||e.error)throw new Error(String(e.error||`HTTP ${t.status}`));return e}async function ye(t,e={}){if(!le)return H(t,e);const o=await fetch("/api/invoke",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({cmd:t,args:e})});return(await Go(o)).result}async function Tl(t,e){if(!le)return Kc(t,e);if(t!=="cli-line"&&t!=="cli-done")return()=>{};const o=new EventSource("/api/events"),n=r=>{try{const s=JSON.parse(r.data);s.event===t&&e({payload:s.payload})}catch{}};return o.addEventListener("message",n),()=>{o.removeEventListener("message",n),o.close()}}const pm={setTheme:async()=>{},minimize:async()=>{},toggleMaximize:async()=>{},close:async()=>{},isMaximized:async()=>!1},gm=le?pm:Zf();async function Hi(){return le?Go(await fetch("/api/session")):{firstRun:!1,authenticated:!0}}async function vm(t,e){await Go(await fetch("/api/setup",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:t,password:e})}))}async function bm(t,e){await Go(await fetch("/api/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({username:t,password:e})}))}async function mm(){await Go(await fetch("/api/logout",{method:"POST"}))}function $(t,e,o,n){var r=arguments.length,s=r<3?e:n===null?n=Object.getOwnPropertyDescriptor(e,o):n,i;if(typeof Reflect=="object"&&typeof Reflect.decorate=="function")s=Reflect.decorate(t,e,o,n);else for(var a=t.length-1;a>=0;a--)(i=t[a])&&(s=(r<3?i(s):r>3?i(e,o,s):i(e,o))||s);return r>3&&s&&Object.defineProperty(e,o,s),s}class Xc{constructor(e,o,n=!1){this.evaluate=e,this.policy=o,this.isVolatile=n}}var Qt;(function(t){t[t.needsArrayObservation=1101]="needsArrayObservation",t[t.onlySetDOMPolicyOnce=1201]="onlySetDOMPolicyOnce",t[t.bindingInnerHTMLRequiresTrustedTypes=1202]="bindingInnerHTMLRequiresTrustedTypes",t[t.twoWayBindingRequiresObservables=1203]="twoWayBindingRequiresObservables",t[t.hostBindingWithoutHost=1204]="hostBindingWithoutHost",t[t.unsupportedBindingBehavior=1205]="unsupportedBindingBehavior",t[t.directCallToHTMLTagNotAllowed=1206]="directCallToHTMLTagNotAllowed",t[t.onlySetTemplatePolicyOnce=1207]="onlySetTemplatePolicyOnce",t[t.cannotSetTemplatePolicyAfterCompilation=1208]="cannotSetTemplatePolicyAfterCompilation",t[t.blockedByDOMPolicy=1209]="blockedByDOMPolicy",t[t.invalidHydrationAttributeMarker=1210]="invalidHydrationAttributeMarker",t[t.duplicateRenderInstruction=1211]="duplicateRenderInstruction",t[t.missingElementDefinition=1401]="missingElementDefinition",t[t.noRegistrationForContext=1501]="noRegistrationForContext",t[t.noFactoryForResolver=1502]="noFactoryForResolver",t[t.invalidResolverStrategy=1503]="invalidResolverStrategy",t[t.cannotAutoregisterDependency=1504]="cannotAutoregisterDependency",t[t.cannotResolveKey=1505]="cannotResolveKey",t[t.cannotConstructNativeFunction=1506]="cannotConstructNativeFunction",t[t.cannotJITRegisterNonConstructor=1507]="cannotJITRegisterNonConstructor",t[t.cannotJITRegisterIntrinsic=1508]="cannotJITRegisterIntrinsic",t[t.cannotJITRegisterInterface=1509]="cannotJITRegisterInterface",t[t.invalidResolver=1510]="invalidResolver",t[t.invalidKey=1511]="invalidKey",t[t.noDefaultResolver=1512]="noDefaultResolver",t[t.cyclicDependency=1513]="cyclicDependency",t[t.connectUpdateRequiresController=1514]="connectUpdateRequiresController"})(Qt||(Qt={}));const yi=t=>typeof t=="function",Sn=t=>typeof t=="string",ym=()=>{},wm=Object.create(null),So={warn(t,e){},error(t,e){return new Error(`Error ${t}`)},addMessages(t){Object.assign(wm,t)}},km=Object.freeze([]);function Jc(){const t=new Map;return Object.freeze({register(e){return t.has(e.type)?!1:(t.set(e.type,e),!0)},getByType(e){return t.get(e)},getForInstance(e){if(e!=null)return t.get(e.constructor)}})}function o0(){const t=new WeakMap;return function(e){let o=t.get(e);if(o===void 0){let n=Reflect.getPrototypeOf(e);for(;o===void 0&&n!==null;)o=t.get(n),n=Reflect.getPrototypeOf(n);o=o===void 0?[]:o.slice(0),t.set(e,o)}return o}}function Fr(t){t.prototype.toJSON=ym}class n0 extends Xc{createObserver(){return this}bind(e){return this.evaluate(e.source,e.context)}}Fr(n0);function r0(t,e){return new n0(t,e)}class cc{constructor(e,o){this.sub1=void 0,this.sub2=void 0,this.spillover=void 0,this.subject=e,this.sub1=o}has(e){return this.spillover===void 0?this.sub1===e||this.sub2===e:this.spillover.indexOf(e)!==-1}subscribe(e){const o=this.spillover;if(o===void 0){if(this.has(e))return;if(this.sub1===void 0){this.sub1=e;return}if(this.sub2===void 0){this.sub2=e;return}this.spillover=[this.sub1,this.sub2,e],this.sub1=void 0,this.sub2=void 0}else o.indexOf(e)===-1&&o.push(e)}unsubscribe(e){const o=this.spillover;if(o===void 0)this.sub1===e?this.sub1=void 0:this.sub2===e&&(this.sub2=void 0);else{const n=o.indexOf(e);n!==-1&&o.splice(n,1)}}notify(e){const o=this.spillover,n=this.subject;if(o===void 0){const r=this.sub1,s=this.sub2;r!==void 0&&r.handleChange(n,e),s!==void 0&&s.handleChange(n,e)}else for(let r=0,s=o.length;r<s;++r)o[r].handleChange(n,e)}}class s0{constructor(e){this.subscribers={},this.subjectSubscribers=null,this.subject=e}notify(e){var o,n;(o=this.subscribers[e])===null||o===void 0||o.notify(e),(n=this.subjectSubscribers)===null||n===void 0||n.notify(e)}subscribe(e,o){var n,r;let s;o?s=(n=this.subscribers[o])!==null&&n!==void 0?n:this.subscribers[o]=new cc(this.subject):s=(r=this.subjectSubscribers)!==null&&r!==void 0?r:this.subjectSubscribers=new cc(this.subject),s.subscribe(e)}unsubscribe(e,o){var n,r;o?(n=this.subscribers[o])===null||n===void 0||n.unsubscribe(e):(r=this.subjectSubscribers)===null||r===void 0||r.unsubscribe(e)}}const To=[],dc=[],$m=globalThis.requestAnimationFrame;let Yc=!0;function Sm(){if(dc.length)throw dc.shift()}function xm(t){try{t.call()}catch(e){if(Yc)dc.push(e),setTimeout(Sm,0);else throw To.length=0,e}}function uc(){let e=0;for(;e<To.length;)if(xm(To[e]),e++,e>1024){for(let o=0,n=To.length-e;o<n;o++)To[o]=To[o+e];To.length-=e,e=0}To.length=0}function Du(t){To.push(t),To.length<2&&(Yc?$m(uc):uc())}const kt=Object.freeze({enqueue:Du,next:()=>new Promise(Du),process:uc,setMode:t=>Yc=t}),Xa=Object.freeze({unknown:void 0,coupled:1}),we=(()=>{const t=kt.enqueue,e=/(:|&&|\|\||if|\?\.)/,o=new WeakMap;let n,r=d=>{throw So.error(Qt.needsArrayObservation)};function s(d){var c;let p=(c=d.$fastController)!==null&&c!==void 0?c:o.get(d);return p===void 0&&(Array.isArray(d)?p=r(d):o.set(d,p=new s0(d))),p}const i=o0();class a{constructor(c){this.name=c,this.field=`_${c}`,this.callback=`${c}Changed`}getValue(c){return n!==void 0&&n.watch(c,this.name),c[this.field]}setValue(c,p){const v=this.field,k=c[v];if(k!==p){c[v]=p;const B=c[this.callback];yi(B)&&B.call(c,k,p),s(c).notify(this.name)}}}class l extends cc{constructor(c,p,v=!1){super(c,p),this.expression=c,this.isVolatileBinding=v,this.needsRefresh=!0,this.needsQueue=!0,this.isAsync=!0,this.first=this,this.last=null,this.propertySource=void 0,this.propertyName=void 0,this.notifier=void 0,this.next=void 0}setMode(c){this.isAsync=this.needsQueue=c}bind(c){const p=this.observe(c.source,c.context);return!c.isBound&&this.requiresUnbind(c)&&c.onUnbind(this),p}requiresUnbind(c){return c.sourceLifetime!==Xa.coupled||this.first!==this.last||this.first.propertySource!==c.source}unbind(c){this.dispose()}observe(c,p){this.needsRefresh&&this.last!==null&&this.dispose();const v=n;n=this.needsRefresh?this:void 0,this.needsRefresh=this.isVolatileBinding;let k;try{k=this.expression(c,p)}finally{n=v}return k}disconnect(){this.dispose()}dispose(){if(this.last!==null){let c=this.first;for(;c!==void 0;)c.notifier.unsubscribe(this,c.propertyName),c=c.next;this.last=null,this.needsRefresh=this.needsQueue=this.isAsync}}watch(c,p){const v=this.last,k=s(c),B=v===null?this.first:{};if(B.propertySource=c,B.propertyName=p,B.notifier=k,k.subscribe(this,p),v!==null){if(!this.needsRefresh){let N;n=void 0,N=v.propertySource[v.propertyName],n=this,c===N&&(this.needsRefresh=!0)}v.next=B}this.last=B}handleChange(){this.needsQueue?(this.needsQueue=!1,t(this)):this.isAsync||this.call()}call(){this.last!==null&&(this.needsQueue=this.isAsync,this.notify(this))}*records(){let c=this.first;for(;c!==void 0;)yield c,c=c.next}}return Fr(l),Object.freeze({setArrayObserverFactory(d){r=d},getNotifier:s,track(d,c){n&&n.watch(d,c)},trackVolatile(){n&&(n.needsRefresh=!0)},notify(d,c){s(d).notify(c)},defineProperty(d,c){Sn(c)&&(c=new a(c)),i(d).push(c),Reflect.defineProperty(d,c.name,{enumerable:!0,get(){return c.getValue(this)},set(p){c.setValue(this,p)}})},getAccessors:i,binding(d,c,p=this.isVolatileBinding(d)){return new l(d,c,p)},isVolatileBinding(d){return e.test(d.toString())}})})();function Oe(t,e){we.defineProperty(t,e)}const Ru=(()=>{let t=null;return{get(){return t},set(e){t=e}}})(),si=Object.freeze({default:{index:0,length:0,get event(){return si.getEvent()},eventDetail(){return this.event.detail},eventTarget(){return this.event.target}},getEvent(){return Ru.get()},setEvent(t){Ru.set(t)}});class _m extends Xc{createObserver(e){return we.binding(this.evaluate,e,this.isVolatile)}}function i0(t,e,o=we.isVolatileBinding(t)){return new _m(t,e,o)}const Ke=Object.freeze({none:0,attribute:1,booleanAttribute:2,property:3,content:4,tokenList:5,event:6}),Cm=/^[\u0000-\u0020\u007F]+|[\u0000-\u0020\u007F]+$/g,Bm=/[\u0000-\u0020\u007F]+/g,Am=/^(?:javascript|vbscript|data):/;function hc(t){return t.replace(Cm,"")}function Pm(t){try{return decodeURIComponent(t)}catch{return t}}function Im(t){let e=hc(t);for(let o=0;o<3;++o){const n=Pm(e);if(n===e)break;e=hc(n)}return e=e.replace(Bm,"").toLowerCase(),Am.test(e)}function Tm(t){const e=hc(t);return Im(e)?"":e}function fn(t,e,o,n){return(r,s,i,...a)=>{i!=null&&(i=Tm(`${i}`)),n(r,s,i,...a)}}function L(t,e,o,n){throw So.error(Qt.blockedByDOMPolicy)}const Nm={"a.href":fn,"area.href":fn,"embed.src":L,"form.action":fn,"frame.src":fn,"iframe.src":fn,"iframe.srcdoc":L,"link.href":L,"object.data":L,"script.src":L,"script.text":L},Fm={"button.formaction":fn,"input.formaction":fn,"object.codebase":L},Om={"button.formAction":fn,"input.formAction":fn,"object.codeBase":L,"script.innerText":L,"script.textContent":L,"style.innerText":L,"style.textContent":L};function Em(t,e,o){var n;const r=e===Ke.attribute?Fm:e===Ke.property?Om:void 0;if(r){const s=`${t}.${o}`;return(n=r[s])!==null&&n!==void 0?n:Nm[s]}}const zm={onabort:L,onauxclick:L,onbeforeinput:L,onbeforematch:L,onblur:L,oncancel:L,oncanplay:L,oncanplaythrough:L,onchange:L,onclick:L,onclose:L,oncontextlost:L,oncontextmenu:L,oncontextrestored:L,oncopy:L,oncuechange:L,oncut:L,ondblclick:L,ondrag:L,ondragend:L,ondragenter:L,ondragleave:L,ondragover:L,ondragstart:L,ondrop:L,ondurationchange:L,onemptied:L,onended:L,onerror:L,onfocus:L,onformdata:L,oninput:L,oninvalid:L,onkeydown:L,onkeypress:L,onkeyup:L,onload:L,onloadeddata:L,onloadedmetadata:L,onloadstart:L,onmousedown:L,onmouseenter:L,onmouseleave:L,onmousemove:L,onmouseout:L,onmouseover:L,onmouseup:L,onpaste:L,onpause:L,onplay:L,onplaying:L,onprogress:L,onratechange:L,onreset:L,onresize:L,onscroll:L,onsecuritypolicyviolation:L,onseeked:L,onseeking:L,onselect:L,onslotchange:L,onstalled:L,onsubmit:L,onsuspend:L,ontimeupdate:L,ontoggle:L,onvolumechange:L,onwaiting:L,onwebkitanimationend:L,onwebkitanimationiteration:L,onwebkitanimationstart:L,onwebkittransitionend:L,onwheel:L};function Mm(t,e){if(t===Ke.property&&e==="innerHTML")return L;if(t===Ke.attribute||t===Ke.property||t===Ke.event)return zm[e]}function Lm(t,e,o,n){var r;const s=(r=Em((t??"").toLowerCase(),e,o))!==null&&r!==void 0?r:Mm(e,o);return s?s(t,e,o,n):n}const Vu=t=>t,Hm=globalThis.trustedTypes?globalThis.trustedTypes.createPolicy("fast-html",{createHTML:Vu}):{createHTML:Vu},a0=Object.freeze({createHTML(t){return Hm.createHTML(t)},protect:Lm});let Nl=a0;const ts=Object.freeze({get policy(){return Nl},setPolicy(t){if(Nl!==a0)throw So.error(Qt.onlySetDOMPolicyOnce);Nl=t},setAttribute(t,e,o){o==null?t.removeAttribute(e):t.setAttribute(e,o)},setBooleanAttribute(t,e,o){o?t.setAttribute(e,""):t.removeAttribute(e)}}),Fl="boolean",Uu="reflect",ha=Object.freeze({locate:o0()}),Dm={toView(t){return t?"":null},fromView(t){return!!t}};function ju(t){if(t==null)return null;const e=t*1;return isNaN(e)?null:e}const Zo={toView(t){const e=ju(t);return e&&e.toString()},fromView:ju};class fa{constructor(e,o,n=o.toLowerCase(),r=Uu,s){this.guards=new Set,this.Owner=e,this.name=o,this.attribute=n,this.mode=r,this.converter=s,this.fieldName=`_${o}`,this.callbackName=`${o}Changed`,this.hasCallback=this.callbackName in e.prototype,r===Fl&&s===void 0&&(this.converter=Dm)}setValue(e,o){const n=e[this.fieldName],r=this.converter;r!==void 0&&(o=r.fromView(o)),n!==o&&(e[this.fieldName]=o,this.tryReflectToAttribute(e),this.hasCallback&&e[this.callbackName](n,o),e.$fastController.notify(this.name))}getValue(e){return we.track(e,this.name),e[this.fieldName]}onAttributeChangedCallback(e,o){this.guards.has(e)||(this.guards.add(e),this.mode===Fl?this.setValue(e,o!==null):this.setValue(e,o),this.guards.delete(e))}tryReflectToAttribute(e){const o=this.mode,n=this.guards;n.has(e)||o==="fromView"||kt.enqueue(()=>{n.add(e);const r=e[this.fieldName];switch(o){case Uu:{const s=this.converter;ts.setAttribute(e,this.attribute,s!==void 0?s.toView(r):r);break}case Fl:ts.setBooleanAttribute(e,this.attribute,r);break}n.delete(e)})}static collect(e,...o){const n=[];o.push(ha.locate(e));for(let r=0,s=o.length;r<s;++r){const i=o[r];if(i!==void 0)for(let a=0,l=i.length;a<l;++a){const d=i[a];Sn(d)?n.push(new fa(e,d)):n.push(new fa(e,d.property,d.attribute,d.mode,d.converter))}}return n}}function O(t,e){let o;function n(r,s){arguments.length>1&&(o.property=s),ha.locate(r.constructor).push(o)}if(arguments.length>1){o={},n(t,e);return}return o=t===void 0?{}:t,n}let Ol;function l0(t){return t.reduce((e,o)=>(o instanceof Ft?e.push(...l0(o.styles)):e.push(o),e),[])}class Ft{get strategy(){return this._strategy===null&&(Ol||Ft.setDefaultStrategy(Ft.supportsAdoptedStyleSheets?Rm():Um()),this.withStrategy(Ol)),this._strategy}constructor(e){this.styles=e,this.targets=new WeakSet,this._strategy=null}addStylesTo(e){this.strategy.addStylesTo(e),this.targets.add(e)}removeStylesFrom(e){this.strategy.removeStylesFrom(e),this.targets.delete(e)}isAttachedTo(e){return this.targets.has(e)}withStrategy(e){return this._strategy=new e(l0(this.styles)),this}static setDefaultStrategy(e){Ol=e}static normalize(e){return e===void 0?void 0:Array.isArray(e)?new Ft(e):e instanceof Ft?e:new Ft([e])}}Ft.supportsAdoptedStyleSheets=Array.isArray(document.adoptedStyleSheets)&&"replace"in CSSStyleSheet.prototype;function Rm(){const t=new Map;return class{constructor(o){this.sheets=o.map(n=>{if(n instanceof CSSStyleSheet)return n;let r=t.get(n);return r===void 0&&(r=new CSSStyleSheet,r.replaceSync(n),t.set(n,r)),r})}addStylesTo(o){const n=o;n.adoptedStyleSheets=[...n.adoptedStyleSheets,...this.sheets]}removeStylesFrom(o){const n=o;n.adoptedStyleSheets=n.adoptedStyleSheets.filter(r=>this.sheets.indexOf(r)===-1)}}}let Vm=0;function Um(){return class{constructor(e){this.styles=e,this.styleClass=`fast-${++Vm}`}addStylesTo(e){const o=e===document?document.body:e;for(let n=0;n<this.styles.length;n++){const r=document.createElement("style");r.innerHTML=this.styles[n],r.className=this.styleClass,o.append(r)}}removeStylesFrom(e){const o=e===document?document.body:e,n=o.querySelectorAll(`.${this.styleClass}`);for(let r=0,s=n.length;r<s;++r)o.removeChild(n[r])}}}const Wu={define(t,e,o,n,r){n.define(t,e,o)}},jm={},qu=new WeakMap,El=Jc(),pa=new WeakMap,Gu=new WeakMap,ii=Object.freeze({register(t){if(!El.register(t))return!1;const e=c0(t.registry);return Object.prototype.hasOwnProperty.call(e,t.name)||we.defineProperty(e,t.name),e[t.name]=t.type,!0},getByType:El.getByType,getForInstance:El.getForInstance,whenRegistered:Wm});function c0(t=customElements){if(t===customElements)return jm;let e=qu.get(t);return e||(e={},qu.set(t,e)),e}function Ku(t){return t===void 0?void 0:ii.getByType(t)}function Wm(t,e=customElements){const o=c0(e);Object.prototype.hasOwnProperty.call(o,t)||we.defineProperty(o,t);const n=Ku(o[t]);return n!==void 0?Promise.resolve(n):new Promise(r=>{const s=we.getNotifier(o),i={handleChange:()=>{const a=Ku(o[t]);a!==void 0&&(s.unsubscribe(i,t),r(a))}};s.subscribe(i,t)})}function qm(t,e){if(Gu.has(e))return!1;let o=pa.get(t);const n=o===void 0;o===void 0&&(o=new Set,pa.set(t,o));const r=new WeakRef(e);return o.add(r),Gu.set(e,r),n}function Gm(t,e){const o=pa.get(t);if(o!==void 0){pa.delete(t);for(const n of o){const r=n.deref();r!==void 0&&e(r)}}}const Xu={mode:"open"},Ju={},Yu=new Set,ga=new WeakMap,Xi=new WeakMap,fr=new WeakMap,Qu=new WeakMap,Km=new WeakMap;function Xm(t){return yi(t)}function Jm(t){return typeof(t==null?void 0:t.then)=="function"}function Zu(t,e){if(Xi.delete(t),t.template===void 0&&e!==void 0&&(t.template=e),t.template!==void 0)return fr.delete(t),ga.delete(t),t.template}function d0(t,e=t.registry,o){if(!(o!=null&&o.length))return;const n=t;let r=Qu.get(n);if(!(r!=null&&r.has(e))){r===void 0&&(r=new WeakSet,Qu.set(n,r)),r.add(e);for(const s of o)s(t)}}function zl(t){var e;return(e=Km.get(t))!==null&&e!==void 0?e:null}function u0(t){if(t.template!==void 0)return fr.delete(t),t.template;const e=Xi.get(t);if(e)return e;const o=ga.get(t);if(!o)return;fr.delete(t);let n;try{n=o(t)}catch(r){throw fr.set(t,r),r}if(Jm(n)){const r=Promise.resolve(n).then(s=>Zu(t,s)).catch(s=>{throw Xi.delete(t),fr.set(t,s),s});return Xi.set(t,r),r}return Zu(t,n)}function Ym(t,e){const o=t;if(e===void 0){fr.delete(o);return}fr.set(o,e)}class Ko{get isDefined(){return this.platformDefined}constructor(e,o=e.definition){var n;this.platformDefined=!1,Sn(o)&&(o={name:o}),this.type=e,this.name=o.name,this.registry=(n=o.registry)!==null&&n!==void 0?n:customElements,Xm(o.template)?ga.set(this,o.template):this.template=o.template;const r=e.prototype,s=fa.collect(e,o.attributes),i=new Array(s.length),a={},l={};for(let d=0,c=s.length;d<c;++d){const p=s[d];i[d]=p.attribute,a[p.name]=p,l[p.attribute]=p,we.defineProperty(r,p)}Reflect.defineProperty(e,"observedAttributes",{value:i,enumerable:!0}),this.attributes=s,this.propertyLookup=a,this.attributeLookup=l,this.shadowOptions=o.shadowOptions===void 0?Xu:o.shadowOptions===null?void 0:Object.assign(Object.assign({},Xu),o.shadowOptions),this.elementOptions=o.elementOptions===void 0?Ju:Object.assign(Object.assign({},Ju),o.elementOptions),this.styles=Ft.normalize(o.styles),this.schema=o.schema,ii.register(this)}define(e=this.registry,o){const n=this.type;if(!e.get(this.name)){if(d0(this,e,o),this.template===void 0&&ga.has(this))return Promise.resolve().then(()=>u0(this)).then(r=>{r!==void 0&&!e.get(this.name)&&(this.platformDefined,this.platformDefined=!0,Wu.define(this.name,n,this.elementOptions,e))}).catch(r=>{Ym(this,r),we.notify(this,"template")}),this;this.platformDefined,this.platformDefined=!0,Wu.define(this.name,n,this.elementOptions,e)}return this}static compose(e,o){const n=Yu.has(e)||ii.getByType(e)?new Ko(class extends e{},o):new Ko(e,o);return Promise.resolve(n)}static registerBaseType(e){Yu.add(e)}}Ko.getByType=ii.getByType;Ko.getForInstance=ii.getForInstance;we.defineProperty(Ko.prototype,"template");const Qm={bubbles:!0,composed:!0,cancelable:!0},Ml="isConnected",h0=new WeakMap,Ll=Symbol("fast-late-attribute-observer");function Ji(t){var e,o;return(o=(e=t.shadowRoot)!==null&&e!==void 0?e:h0.get(t))!==null&&o!==void 0?o:null}let eh;var Lt;(function(t){t[t.connecting=0]="connecting",t[t.connected=1]="connected",t[t.disconnecting=2]="disconnecting",t[t.disconnected=3]="disconnected"})(Lt||(Lt={}));class Lo{get isConnected(){return we.track(this,Ml),this.stage===Lt.connected}get context(){var e,o;return(o=(e=this.view)===null||e===void 0?void 0:e.context)!==null&&o!==void 0?o:si.default}get isBound(){var e,o;return(o=(e=this.view)===null||e===void 0?void 0:e.isBound)!==null&&o!==void 0?o:!1}get sourceLifetime(){var e;return(e=this.view)===null||e===void 0?void 0:e.sourceLifetime}get template(){var e;if(this._template===null){const o=this.definition;this.source.resolveTemplate?this._template=this.source.resolveTemplate():o.template&&(this._template=(e=o.template)!==null&&e!==void 0?e:null)}return this._template}set template(e){this._template!==e&&(this._template=e,this.needsInitialization||this.renderTemplate(e))}get shadowOptions(){return this._shadowRootOptions}set shadowOptions(e){if(this._shadowRootOptions===void 0&&e!==void 0){this._shadowRootOptions=e;let o=this.source.shadowRoot;o?this.hasExistingShadowRoot=!0:(o=this.source.attachShadow(e),e.mode==="closed"&&h0.set(this.source,o))}}get mainStyles(){var e;if(this._mainStyles===null){const o=this.definition;this.source.resolveStyles?this._mainStyles=this.source.resolveStyles():o.styles&&(this._mainStyles=(e=o.styles)!==null&&e!==void 0?e:null)}return this._mainStyles}set mainStyles(e){this._mainStyles!==e&&(this._mainStyles!==null&&this.removeStyles(this._mainStyles),this._mainStyles=e,this.needsInitialization||this.addStyles(e))}constructor(e,o){this.boundObservables=null,this.needsInitialization=!0,this.hasExistingShadowRoot=!1,this.isPrerendered=new Promise(s=>{this._resolvePrerendered=s}),this.isHydrated=new Promise(s=>{this._resolveHydrated=s}),this._template=null,this.stage=Lt.disconnected,this.guardBehaviorConnection=!1,this.behaviors=null,this.behaviorsConnected=!1,this._mainStyles=null,this.$fastController=this,this.view=null,this._notifier=new s0(e),this.source=e,this.definition=o,this.shadowOptions=o.shadowOptions;const n=Reflect.getPrototypeOf(e),r=n===null?[]:we.getAccessors(n);if(r.length>0){const s=this.boundObservables=Object.create(null);for(let i=0,a=r.length;i<a;++i){const l=r[i].name,d=e[l];d!==void 0&&(delete e[l],s[l]=d)}Object.keys(s).length===0&&(this.boundObservables=null)}this.captureBoundObservables()}get subject(){return this._notifier.subject}notify(e){this._notifier.notify(e)}subscribe(e,o){this._notifier.subscribe(e,o)}unsubscribe(e,o){this._notifier.unsubscribe(e,o)}onUnbind(e){var o;(o=this.view)===null||o===void 0||o.onUnbind(e)}addBehavior(e){var o,n;const r=(o=this.behaviors)!==null&&o!==void 0?o:this.behaviors=new Map,s=(n=r.get(e))!==null&&n!==void 0?n:0;s===0?(r.set(e,1),e.addedCallback&&e.addedCallback(this),e.connectedCallback&&!this.guardBehaviorConnection&&(this.stage===Lt.connected||this.stage===Lt.connecting)&&e.connectedCallback(this)):r.set(e,s+1)}removeBehavior(e,o=!1){const n=this.behaviors;if(n===null)return;const r=n.get(e);r!==void 0&&(r===1||o?(n.delete(e),e.disconnectedCallback&&this.stage!==Lt.disconnected&&e.disconnectedCallback(this),e.removedCallback&&e.removedCallback(this)):n.set(e,r-1))}addStyles(e){var o;if(!e)return;const n=this.source;e instanceof HTMLElement?((o=Ji(n))!==null&&o!==void 0?o:this.source).append(e):e.isAttachedTo(n)||e.addStylesTo(n)}removeStyles(e){var o;if(!e)return;const n=this.source;e instanceof HTMLElement?((o=Ji(n))!==null&&o!==void 0?o:n).removeChild(e):e.isAttachedTo(n)&&e.removeStylesFrom(n)}connect(){this.stage===Lt.disconnected&&(this.stage=Lt.connecting,this.captureBoundObservables(),this.syncLateAttributes(),this.observeLateAttributes(),this.bindObservables(),this.connectBehaviors(),this.needsInitialization?(this.renderTemplate(this.template),this.addStyles(this.mainStyles),this.needsInitialization=!1):this.view!==null&&this.view.bind(this.source),this.stage=Lt.connected,we.notify(this,Ml))}bindObservables(){if(this.boundObservables!==null){const e=this.source,o=this.boundObservables,n=Object.keys(o);for(let r=0,s=n.length;r<s;++r){const i=n[r];e[i]=o[i]}this.boundObservables=null}}captureBoundObservables(){const e=this.source,o=Object.getOwnPropertyNames(e),n=s=>{let i=Reflect.getPrototypeOf(e);for(;i!==null;){const a=Reflect.getOwnPropertyDescriptor(i,s);if(a!=null&&a.get||a!=null&&a.set)return!0;i=Reflect.getPrototypeOf(i)}return!1};let r=this.boundObservables;for(let s=0,i=o.length;s<i;++s){const l=o[s];if(!n(l))continue;const d=e[l];if(d===void 0){delete e[l];continue}delete e[l],(r??(r=this.boundObservables=Object.create(null)))[l]=d}}syncLateAttributes(){const e=zl(this.definition);if(e!==null)for(const o of Object.keys(e))this.source.hasAttribute(o)&&this.onAttributeChangedCallback(o,null,this.source.getAttribute(o))}observeLateAttributes(){const e=zl(this.definition);if(e===null)return;const o=this.source;o[Ll]===void 0&&(o[Ll]=new MutationObserver(n=>{const r=o.$fastController,s=zl(r.definition);if(s!==null)for(let i=0,a=n.length;i<a;++i){const l=n[i].attributeName;l===null||s[l]===void 0||r.onAttributeChangedCallback(l,null,o.getAttribute(l))}}),o[Ll].observe(o,{attributes:!0,attributeFilter:Object.keys(e)}))}connectBehaviors(){if(this.behaviorsConnected===!1){const e=this.behaviors;if(e!==null){this.guardBehaviorConnection=!0;for(const o of e.keys())o.connectedCallback&&o.connectedCallback(this);this.guardBehaviorConnection=!1}this.behaviorsConnected=!0}}disconnectBehaviors(){if(this.behaviorsConnected===!0){const e=this.behaviors;if(e!==null)for(const o of e.keys())o.disconnectedCallback&&o.disconnectedCallback(this);this.behaviorsConnected=!1}}disconnect(){this.stage===Lt.connected&&(this.stage=Lt.disconnecting,we.notify(this,Ml),this.view!==null&&this.view.unbind(),this.disconnectBehaviors(),this.stage=Lt.disconnected)}onAttributeChangedCallback(e,o,n){const r=this.definition.attributeLookup[e];r!==void 0&&r.onAttributeChangedCallback(this.source,n)}emit(e,o,n){return this.stage===Lt.connected?this.source.dispatchEvent(new CustomEvent(e,Object.assign(Object.assign({detail:o},Qm),n))):!1}renderTemplate(e){var o;const n=this.source,r=(o=Ji(n))!==null&&o!==void 0?o:n;if(this.view!==null)this.view.dispose(),this.view=null;else if((!this.needsInitialization||this.hasExistingShadowRoot)&&(!this.hasExistingShadowRoot||!this.needsInitialization))for(let s=r.firstChild;s!==null;s=r.firstChild)r.removeChild(s);if(e){const s=this.hasExistingShadowRoot&&this.needsInitialization;let i=!1;s&&Lo.hydrationHook&&(i=Lo.hydrationHook(this,e,n,r)),i||this.renderClientSide(e,n,r),this._resolvePrerendered(s),this._resolveHydrated(i)}else this.needsInitialization&&(this._resolvePrerendered(!1),this._resolveHydrated(!1))}renderClientSide(e,o,n){if(this.hasExistingShadowRoot){for(let r=n.firstChild;r!==null;r=n.firstChild)n.removeChild(r);this.hasExistingShadowRoot=!1}this.view=e.render(o,n,o),this.view.sourceLifetime=Xa.coupled}static forCustomElement(e,o=!1){const n=e.$fastController;if(n!==void 0&&!o)return n;const r=Ko.getForInstance(e);if(r===void 0)throw So.error(Qt.missingElementDefinition);if(r.template===void 0&&qm(r,e)){const s=we.getNotifier(r),i={handleChange:()=>{s.unsubscribe(i,"template"),Gm(r,a=>{const l=a;Lo.forCustomElement(l,!0),l.isConnected&&l.$fastController.connect()})}};s.subscribe(i,"template")}return e.$fastController=new eh(e,r)}static setStrategy(e){eh=e}static installHydrationHook(e){Lo.hydrationHook=e}}Lo.hydrationHook=null;Fr(Lo);Lo.setStrategy(Lo);function va(t){var e;return"adoptedStyleSheets"in t?t:(e=Ji(t))!==null&&e!==void 0?e:t.getRootNode()}class Ja{constructor(e){const o=Ja.styleSheetCache;this.sheets=e.map(n=>{if(n instanceof CSSStyleSheet)return n;let r=o.get(n);return r===void 0&&(r=new CSSStyleSheet,r.replaceSync(n),o.set(n,r)),r})}addStylesTo(e){f0(va(e),this.sheets)}removeStylesFrom(e){p0(va(e),this.sheets)}}Ja.styleSheetCache=new Map;let Zm=0;const e1=()=>`fast-${++Zm}`;function th(t){return t===document?document.body:t}class t1{constructor(e){this.styles=e,this.styleClass=e1()}addStylesTo(e){e=th(va(e));const o=this.styles,n=this.styleClass;for(let r=0;r<o.length;r++){const s=document.createElement("style");s.innerHTML=o[r],s.className=n,e.append(s)}}removeStylesFrom(e){e=th(va(e));const o=e.querySelectorAll(`.${this.styleClass}`);for(let n=0,r=o.length;n<r;++n)e.removeChild(o[n])}}let f0=(t,e)=>{t.adoptedStyleSheets=[...t.adoptedStyleSheets,...e]},p0=(t,e)=>{t.adoptedStyleSheets=t.adoptedStyleSheets.filter(o=>e.indexOf(o)===-1)};if(Ft.supportsAdoptedStyleSheets){try{document.adoptedStyleSheets.push(),document.adoptedStyleSheets.splice(),f0=(t,e)=>{t.adoptedStyleSheets.push(...e)},p0=(t,e)=>{for(const o of e){const n=t.adoptedStyleSheets.indexOf(o);n!==-1&&t.adoptedStyleSheets.splice(n,1)}}}catch{}Ft.setDefaultStrategy(Ja)}else Ft.setDefaultStrategy(t1);function g0(t){const e=class extends t{constructor(){super(),Lo.forCustomElement(this)}$emit(o,n,r){return this.$fastController.emit(o,n,r)}connectedCallback(){this.$fastController.connect()}disconnectedCallback(){this.$fastController.disconnect()}attributeChangedCallback(o,n,r){this.$fastController.onAttributeChangedCallback(o,n,r)}};return Ko.registerBaseType(e),e}function o1(t){return typeof(t==null?void 0:t.then)=="function"}function n1(t,e,o){return Array.isArray(e)&&(o=e,e=void 0),(yi(t)?Ko.compose(t,e):Ko.compose(this,t)).then(r=>{d0(r,r.registry,o);const s=u0(r);return o1(s)?s.then(()=>r.define().type):r.define().type})}function r1(t){return g0(t)}const _t=Object.assign(g0(HTMLElement),{from:r1,define:n1});function v0(t,e,o){return Object.assign({},o,{get(){return we.trackVolatile(),o.get.apply(this)}})}const Hl=Jc(),b0=Object.freeze({getForInstance:Hl.getForInstance,getByType:Hl.getByType,define(t){return Hl.register({type:t}),t}});function m0(t,e){const o=[];let n="";for(let r=0,s=t.length-1;r<s;++r){n+=t[r];let i=e[r];b0.getForInstance(i)!==void 0&&(i=i.createCSS()),i instanceof Ft||i instanceof CSSStyleSheet?(n.trim()!==""&&(o.push(n),n=""),o.push(i)):n+=i}return n+=t[t.length-1],n.trim()!==""&&o.push(n),o}const ge=((t,...e)=>new Ft(m0(t,e)));class y0{constructor(e){this.value=e.length===0?"":e.length===1?e[0]:new Ft(e)}createCSS(){return this.value}}b0.define(y0);ge.partial=(t,...e)=>new y0(m0(t,e));const Qc=`fast-${Math.random().toString(36).substring(2,8)}`,Yi=`${Qc}{`,Us=`}${Qc}`,s1=Us.length;let i1=0;const Zc=()=>`${Qc}-${++i1}`,w0=Object.freeze({interpolation:t=>`${Yi}${t}${Us}`,attribute:t=>`${Zc()}="${Yi}${t}${Us}"`,comment:t=>`<!--${Yi}${t}${Us}-->`}),Ya=Object.freeze({parse(t,e){const o=t.split(Yi);if(o.length===1)return null;const n=[];for(let r=0,s=o.length;r<s;++r){const i=o[r],a=i.indexOf(Us);let l;if(a===-1)l=i;else{const d=i.substring(0,a);n.push(e[d]),l=i.substring(a+s1)}l!==""&&n.push(l)}return n}}),Dl=Jc(),Xo=Object.freeze({getForInstance:Dl.getForInstance,getByType:Dl.getByType,define(t,e){return e=e||{},e.type=t,Dl.register(e),t},assignAspect(t,e){if(!e){t.aspectType=Ke.content;return}switch(t.sourceAspect=e,e[0]){case":":t.targetAspect=e.substring(1),t.aspectType=t.targetAspect==="classList"?Ke.tokenList:Ke.property;break;case"?":t.targetAspect=e.substring(1),t.aspectType=Ke.booleanAttribute;break;case"@":t.targetAspect=e.substring(1),t.aspectType=Ke.event;break;default:t.targetAspect=e,t.aspectType=Ke.attribute;break}}});class ed{constructor(e){this.options=e}createHTML(e){return w0.attribute(e(this))}createBehavior(){return this}}Fr(ed);const a1=t=>t.nodeType===1,l1=t=>t?e=>e.nodeType===1&&e.matches(t):a1;class c1 extends ed{get id(){return this._id}set id(e){this._id=e,this._controllerProperty=`${e}-c`}bind(e){const o=e.targets[this.targetNodeId];o[this._controllerProperty]=e,this.updateTarget(e.source,this.computeNodes(o)),this.observe(o),e.onUnbind(this)}unbind(e){const o=e.targets[this.targetNodeId];this.updateTarget(e.source,km),this.disconnect(o),o[this._controllerProperty]=null}getSource(e){return e[this._controllerProperty].source}updateTarget(e,o){e[this.options.property]=o}computeNodes(e){let o=this.getNodes(e);return"filter"in this.options&&(o=o.filter(this.options.filter)),o}}const d1=Symbol(),k0=new WeakMap;function u1(t){const e=Object.freeze(Object.assign(Object.assign({},t),{[d1]:!0}));return k0.set(e,e),e}function oh(t){return t.nodeType===Node.COMMENT_NODE}function nh(t){const e=t.getAttribute("data-fe");if(e===null)return null;const o=e.trim();if(!/^\d+$/.test(o))throw So.error(Qt.invalidHydrationAttributeMarker);const n=parseInt(o,10);if(n<1)throw So.error(Qt.invalidHydrationAttributeMarker);return n}const Ns=u1({attributeMarkerName:"data-fe",contentBindingStartMarker(){return"fe:b"},contentBindingEndMarker(){return"fe:/b"},repeatStartMarker(){return"fe:r"},repeatEndMarker(){return"fe:/r"},elementBoundaryStartMarker(){return"fe:e"},elementBoundaryEndMarker(){return"fe:/e"},parseAttributeBindingCount:nh,resolveAttributeBindings(t,e,o){const n=nh(t);return n!==null?{factoryIndices:Array.from({length:n},(s,i)=>e+i),nextFactoryPointer:e+n,cleanup:()=>t.removeAttribute("data-fe")}:null},resolveContentBinding(t,e,o){return t==="fe:b"?{factoryIndices:[e],nextFactoryPointer:e+1}:null},isContentBindingStartMarker(t){return t==="fe:b"},isContentBindingEndMarker(t){return t==="fe:/b"},isRepeatViewStartMarker(t){return t==="fe:r"},isRepeatViewEndMarker(t){return t==="fe:/r"},isElementBoundaryStartMarker(t){return oh(t)&&t.data==="fe:e"},isElementBoundaryEndMarker(t){return oh(t)&&t.data==="fe:/e"}});let h1=k0.get(Ns);function f1(){return h1}const ba=Symbol.for("fe-hydration");function Rl(t){return t[ba]===ba}const p1="unknown",g1="content following `<!--fe:b-->` content binding marker",v1="matching `<!--fe:/b-->` content binding close marker",b1="matching `<!--fe:/e-->` element boundary close marker";function m1(t,e){const o=e?`: ${e}`:"";return`Hydration mismatch in <${t}>${o}. Install hydrationDebugger() from "@microsoft/fast-element/hydration.js" and pass it as enableHydration({ debugger: hydrationDebugger() }) for an "Expected / Received" report including the SSR HTML snippet.`}function rh(t){return`no more attribute bindings (template defines ${t})`}function y1(t){return`no more content bindings (template defines ${t})`}function sh(t,e){const o=(t??p1).toLowerCase();return m1(o,e)}const w1={formatBindingMismatch(t,e,o,n){return{message:sh(n,void 0)}},formatStructuralError(t,e,o){return{message:sh(e,o)}}};let k1=w1;function $0(){return k1}function S0(t){var e;return t?(e=t.getRootNode().host)===null||e===void 0?void 0:e.nodeName:void 0}var Vl,Ul;(Vl=Object.getOwnPropertyDescriptor(Object.getPrototypeOf(customElements),"define"))===null||Vl===void 0||Vl.value;(Ul=Object.getOwnPropertyDescriptor(Array.prototype,Symbol.iterator))===null||Ul===void 0||Ul.value;const $1=new WeakMap;function S1(t){return $1.get(Object.getPrototypeOf(t))===!0}function td(t){return t.nodeType===8}function x1(t){return t.nodeType===3}function x0(t){return td(t)||x1(t)?t.data.length:t.childNodes.length}const _0=133;function C0(t,e){const o=document.createRange();return o.setStart(t,0),o.setEnd(e,x0(e)),o}function ih(t,e,o=t){const n=C0(t,e);let r=n.startContainer===t?document.createTreeWalker(n.commonAncestorContainer,_0):null,s=e.contains(o),i=!1;r!==null&&(r.currentNode=o);function a(l){if(r===null||!i&&l&&r.currentNode.contains(e))return null;const d=r.currentNode,c=l?r.nextSibling():r.nextNode();return i||!s||e.contains(c)?(c===e&&(s=!0),c):(r.currentNode=d,null)}return[a,()=>{if(r!==null&&!i&&(n.startContainer!==t||n.endContainer!==e||n.endOffset!==x0(e)||r.currentNode!==t&&r.currentNode!==e&&!n.intersectsNode(r.currentNode))){const l=r.currentNode;r=document.createTreeWalker(r.root,r.whatToShow,{acceptNode:d=>n.comparePoint(d,0)===0?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT}),r.currentNode=l,i=!0}}]}function _1(t,e){const o=t.parentNode;if(o===null||o!==e.parentNode||t!==e&&!(t.compareDocumentPosition(e)&Node.DOCUMENT_POSITION_FOLLOWING)){const[i,a]=ih(t,e);return[i,a,()=>{}]}let n=t,r=null;function s(i=!1){if(r!==null)return r[0](i);if(i&&n===e)return null;let a=n;do if(i){if(a===e)return null;a=a.nextSibling}else{let l=a;for(a=a.firstChild;a===null;){if(l===e)return null;if(a=l.nextSibling,l=l.parentNode,l===o||l===null)break}}while(a!==null&&!(_0&1<<a.nodeType-1));return a!==null&&(n=a),a}return[s,()=>r==null?void 0:r[1](),()=>{r??(r=ih(t,e,n))}]}class B0 extends Error{constructor(e,o,n,r,s){super(e),this.factories=o,this.node=n,this.expected=r,this.received=s}}const ah=Element.prototype.removeAttribute,lh=Element.prototype.getAttribute,C1=Element.prototype.hasAttribute;function A0(t,e,o){let n=t;for(;n!==null;){const r=Object.getOwnPropertyDescriptor(n,e);if(r!==void 0)return r.value===o;n=Object.getPrototypeOf(n)}return!1}function ch(t,e){return e?C1.call(t,"is")||!A0(t,"removeAttribute",ah):t.localName.includes("-")||t.hasAttribute("is")||"attributeChangedCallback"in t||t.removeAttribute!==ah}function qr(t,e,o){const n=$0().formatStructuralError(t,S0(t),o);throw new B0(n.message,e,t,n.expected,n.received)}function B1(t,e,o){var n;const[r,s,i]=_1(t,e),a={},l={},d=f1(),c=d===Ns;d!==Ns&&i();const p=I1(o);let v=p,k=t;for(;k!==null;){switch(k.nodeType){case Node.ELEMENT_NODE:{const B=k,N=c&&B.localName.includes("-"),j=N&&S1(B);if((N?!A0(B,"getAttribute",lh):B.getAttribute!==lh)&&i(),c){const Z=Ns.parseAttributeBindingCount(B);if(Z!==null){Z>4294967295&&Ns.resolveAttributeBindings(B,v,p);for(let Y=0;Y<Z;Y++){const A=o[v++];A||qr(k,o,rh(o.length)),ma(A,k,a)}ch(B,j)&&i(),B.removeAttribute("data-fe"),s()}break}const G=d.resolveAttributeBindings(B,v,p);if(G!==null){v=G.nextFactoryPointer;for(const Z of G.factoryIndices){const Y=o[Z];Y||qr(k,o,rh(o.length)),ma(Y,k,a)}ch(B,!1)&&i(),(n=G.cleanup)===null||n===void 0||n.call(G),s()}break}case 8:{const B=k.data;if(c?B==="fe:e":d.isElementBoundaryStartMarker(k))k.data="",P1(r,o,k,d,c);else{let N;if(c){if(B!=="fe:b")break;N=v++}else{const G=d.resolveContentBinding(B,v,p);if(G===null)break;v=G.nextFactoryPointer,N=G.factoryIndices[0]}const j=o[N];j||qr(k,o,y1(o.length)),A1(k,r,j,o,a,l,d,c)}break}}k=r()}return{targets:a,boundaries:l}}function A1(t,e,o,n,r,s,i,a){let l=e(!0);t.data="",l===null&&qr(t,n,g1);const d=l;let c=0;for(;l!==null;){if(td(l)){if(a?l.data==="fe:b":i.isContentBindingStartMarker(l.data))c++;else if(a?l.data==="fe:/b":i.isContentBindingEndMarker(l.data)){if(c===0)break;c--}}l=e(!0)}l===null&&qr(t,n,v1),l.data="",l!==d&&l.previousSibling!==null&&(s[o.targetNodeId]={first:d,last:l.previousSibling}),ma(o,l,r)}function P1(t,e,o,n,r){let s=0,i=t(!0);for(;i!==null;){if(td(i)){if(r?i.data==="fe:e":n.isElementBoundaryStartMarker(i))i.data="",s++;else if((r?i.data==="fe:/e":n.isElementBoundaryEndMarker(i))&&(i.data="",s--===0))return}i=t(!0)}qr(o,e,b1)}function I1(t){let e=0;for(;e<t.length&&t[e].targetNodeId==="h";)e++;return e}function ma(t,e,o){const n=t.targetNodeId;if(n===void 0)throw new Error("Factory could not be target to the node");o[n]=e}function ya(t,e){const o=t.parentNode;let n=t,r;for(;n!==e;){if(r=n.nextSibling,!r)throw new Error(`Unmatched first/last child inside "${e.getRootNode().host.nodeName}".`);o.removeChild(n),n=r}o.removeChild(e)}class P0{constructor(){this.index=0,this.length=0}get event(){return si.getEvent()}get isEven(){return this.index%2===0}get isOdd(){return this.index%2!==0}get isFirst(){return this.index===0}get isInMiddle(){return!this.isFirst&&!this.isLast}get isLast(){return this.index===this.length-1}eventDetail(){return this.event.detail}eventTarget(){return this.event.target}}class Qa extends P0{constructor(e,o,n){super(),this.fragment=e,this.factories=o,this.targets=n,this.behaviors=null,this.unbindables=[],this.source=null,this.isBound=!1,this.sourceLifetime=Xa.unknown,this._skipAttrUpdates=!1,this.isPrerendered=Promise.resolve(!1),this.isHydrated=Promise.resolve(!1),this.context=this,this.firstChild=e.firstChild,this.lastChild=e.lastChild}appendTo(e){e.appendChild(this.fragment)}insertBefore(e){if(this.fragment.hasChildNodes())e.parentNode.insertBefore(this.fragment,e);else{const o=this.lastChild;if(e.previousSibling===o)return;const n=e.parentNode;let r=this.firstChild,s;for(;r!==o;)s=r.nextSibling,n.insertBefore(r,e),r=s;n.insertBefore(o,e)}}remove(){const e=this.fragment,o=this.lastChild;let n=this.firstChild,r;for(;n!==o;)r=n.nextSibling,e.appendChild(n),n=r;e.appendChild(o)}dispose(){ya(this.firstChild,this.lastChild),this.unbind()}onUnbind(e){this.unbindables.push(e)}bind(e,o=this){if(this.source===e&&this.context===o)return;let n=this.behaviors;if(n===null){this.source=e,this.context=o,this.behaviors=n=new Array(this.factories.length);const r=this.factories;for(let s=0,i=r.length;s<i;++s){const a=r[s].createBehavior();a.bind(this),n[s]=a}}else{this.source!==null&&this.evaluateUnbindables(),this.isBound=!1,this.source=e,this.context=o;for(let r=0,s=n.length;r<s;++r)n[r].bind(this)}this.isBound=!0}unbind(){!this.isBound||this.source===null||(this.evaluateUnbindables(),this.source=null,this.context=this,this.isBound=!1)}evaluateUnbindables(){const e=this.unbindables;for(let o=0,n=e.length;o<n;++o)e[o].unbind(this);e.length=0}static disposeContiguousBatch(e){if(e.length!==0){ya(e[0].firstChild,e[e.length-1].lastChild);for(let o=0,n=e.length;o<n;++o)e[o].unbind()}}}Fr(Qa);we.defineProperty(Qa.prototype,"index");we.defineProperty(Qa.prototype,"length");var I0;const Rr={unhydrated:"unhydrated",hydrating:"hydrating",hydrated:"hydrated"};class T1 extends Error{constructor(e,o,n,r,s,i){super(e),this.factory=o,this.fragment=n,this.templateString=r,this.expected=s,this.received=i}}class N1 extends P0{get hydrationStage(){return this._hydrationStage}get targets(){return this._targets}get bindingViewBoundaries(){return this._bindingViewBoundaries}constructor(e,o,n,r){super(),this.firstChild=e,this.lastChild=o,this.sourceTemplate=n,this.hostBindingTarget=r,this[I0]=ba,this.context=this,this.source=null,this.isBound=!1,this.sourceLifetime=Xa.unknown,this.unbindables=[],this.fragment=null,this.behaviors=null,this._hydrationStage=Rr.unhydrated,this._bindingViewBoundaries={},this._targets={},this.factories=n.compile().factories}insertBefore(e){if(this.fragment!==null)if(this.fragment.hasChildNodes())e.parentNode.insertBefore(this.fragment,e);else{const o=this.lastChild;if(e.previousSibling===o)return;const n=e.parentNode;let r=this.firstChild,s;for(;r!==o;)s=r.nextSibling,n.insertBefore(r,e),r=s;n.insertBefore(o,e)}}appendTo(e){this.fragment!==null&&e.appendChild(this.fragment)}remove(){const e=this.fragment||(this.fragment=document.createDocumentFragment()),o=this.lastChild;let n=this.firstChild,r;for(;n!==o;){if(r=n.nextSibling,!r)throw new Error(`Unmatched first/last child inside "${o.getRootNode().host.nodeName}".`);e.appendChild(n),n=r}e.appendChild(o)}bind(e,o=this){if(this.source===e&&this.context===o)return;this.hydrationStage!==Rr.hydrated&&(this._hydrationStage=Rr.hydrating);let n=this.behaviors;if(n===null){this.source=e,this.context=o;try{const{targets:s,boundaries:i}=B1(this.firstChild,this.lastChild,this.factories);this._targets=s,this._bindingViewBoundaries=i}catch(s){if(s instanceof B0){let i=this.sourceTemplate.html;typeof i!="string"&&(i=i.innerHTML),s.templateString=i}throw s}this.behaviors=n=new Array(this.factories.length);const r=this.factories;for(let s=0,i=r.length;s<i;++s){const a=r[s];if(a.targetNodeId==="h"&&this.hostBindingTarget&&ma(a,this.hostBindingTarget,this._targets),a.targetNodeId in this.targets){const l=a.createBehavior();l.bind(this),n[s]=l}else{let l=this.sourceTemplate.html;typeof l!="string"&&(l=l.innerHTML);const d=C0(this.firstChild,this.lastChild).cloneContents(),c=$0().formatBindingMismatch(a,this.firstChild,this.lastChild,S0(this.firstChild));throw new T1(c.message,a,d,l,c.expected,c.received)}}}else{this.source!==null&&this.evaluateUnbindables(),this.isBound=!1,this.source=e,this.context=o;for(let r=0,s=n.length;r<s;++r)n[r].bind(this)}this.isBound=!0,this._hydrationStage=Rr.hydrated}unbind(){!this.isBound||this.source===null||(this.evaluateUnbindables(),this.source=null,this.context=this,this.isBound=!1)}dispose(){ya(this.firstChild,this.lastChild),this.unbind()}onUnbind(e){this.unbindables.push(e)}evaluateUnbindables(){const e=this.unbindables;for(let o=0,n=e.length;o<n;++o)e[o].unbind(this);e.length=0}}I0=ba;Fr(N1);function F1(t){return t.create!==void 0}function dh(t,e){if(t.nodeType!==8){t.textContent=e;return}let o=t.$fastText;o!==void 0&&(o.textContent=e),e===""?o==null||o.remove():(o===void 0&&(t.$fastText=o=document.createTextNode(e)),o.parentNode!==t.parentNode&&t.parentNode.insertBefore(o,t))}function O1(t,e,o,n){if(o==null&&(o=""),F1(o)){dh(t,"");let r=t.$fastView;if(r===void 0)if(Rl(n)&&Rl(o)&&n.bindingViewBoundaries[this.targetNodeId]!==void 0&&n.hydrationStage!==Rr.hydrated){const s=n.bindingViewBoundaries[this.targetNodeId];r=o.hydrate(s.first,s.last)}else r=o.create();else t.$fastTemplate!==o&&(r.isComposed&&(r.remove(),r.unbind()),r=o.create());r.isComposed?r.needsBindOnly&&(r.needsBindOnly=!1,r.bind(n.source,n.context)):(r.isComposed=!0,r.bind(n.source,n.context),r.insertBefore(t),t.$fastView=r,t.$fastTemplate=o)}else{const r=t.$fastView;if(r!==void 0&&r.isComposed&&(r.isComposed=!1,r.remove(),r.needsBindOnly?r.needsBindOnly=!1:r.unbind()),r===void 0&&Rl(n)&&n.hydrationStage!==Rr.hydrated){const s=n.bindingViewBoundaries[this.targetNodeId];s!==void 0&&(t.nodeType===8&&s.first===s.last&&s.first.nodeType===3?t.$fastText=s.first:ya(s.first,s.last),delete n.bindingViewBoundaries[this.targetNodeId])}dh(t,o)}}function E1(t,e,o){var n;const r=`${this.id}-t`,s=(n=t[r])!==null&&n!==void 0?n:t[r]={v:0,cv:Object.create(null)},i=s.cv;let a=s.v;const l=t[e];if(o!=null&&o.length){const d=o.split(/\s+/);for(let c=0,p=d.length;c<p;++c){const v=d[c];v!==""&&(i[v]=a,l.add(v))}}if(s.v=a+1,a!==0){a-=1;for(const d in i)i[d]===a&&l.remove(d)}}const z1={[Ke.attribute]:ts.setAttribute,[Ke.booleanAttribute]:ts.setBooleanAttribute,[Ke.property]:(t,e,o)=>t[e]=o,[Ke.content]:O1,[Ke.tokenList]:E1,[Ke.event]:()=>{}};class yr{constructor(e){this.updateTarget=null,this.aspectType=Ke.content,this.dataBinding=e}createHTML(e){return w0.interpolation(e(this))}createBehavior(){var e;if(this.updateTarget===null){const o=z1[this.aspectType],n=(e=this.dataBinding.policy)!==null&&e!==void 0?e:this.policy;if(!o)throw So.error(Qt.unsupportedBindingBehavior);this.data=`${this.id}-d`,this.updateTarget=n.protect(this.targetTagName,this.aspectType,this.targetAspect,o)}return this}bind(e){var o;const n=e.targets[this.targetNodeId];switch(this.aspectType){case Ke.event:n[this.data]=e,n.addEventListener(this.targetAspect,this,this.dataBinding.options);break;case Ke.content:e.onUnbind(this);default:{const r=(o=n[this.data])!==null&&o!==void 0?o:n[this.data]=this.dataBinding.createObserver(this,this);r.target=n,r.controller=e;const s=r.bind(e);if(e._skipAttrUpdates&&(this.aspectType===Ke.attribute||this.aspectType===Ke.booleanAttribute))break;this.updateTarget(n,this.targetAspect,s,e);break}}}unbind(e){const n=e.targets[this.targetNodeId].$fastView;n!==void 0&&n.isComposed&&(n.unbind(),n.needsBindOnly=!0)}handleEvent(e){const o=e.currentTarget[this.data];if(o.isBound){si.setEvent(e);const n=this.dataBinding.evaluate(o.source,o.context);si.setEvent(null),n!==!0&&e.preventDefault()}}handleChange(e,o){const n=o.controller;if(!n.isBound)return;const r=o.target;this.updateTarget(r,this.targetAspect,o.bind(n),n)}}Xo.define(yr,{aspected:!0});const T0=(t,e)=>`${t}.${e}`,uh={},zo={index:0,node:null};function hh(t){t.startsWith("fast-")||So.warn(Qt.hostBindingWithoutHost)}const M1=new Proxy(document.createElement("div"),{get(t,e){hh(e);const o=Reflect.get(t,e);return yi(o)?o.bind(t):o},set(t,e,o){return hh(e),Reflect.set(t,e,o)}});class L1{constructor(e,o,n){this.fragment=e,this.directives=o,this.policy=n,this.proto=null,this.nodeIds=new Set,this.descriptors={},this.factories=[]}addFactory(e,o,n,r,s){var i,a;this.nodeIds.has(n)||(this.nodeIds.add(n),this.addTargetDescriptor(o,n,r)),e.id=(i=e.id)!==null&&i!==void 0?i:Zc(),e.targetNodeId=n,e.targetTagName=s,e.policy=(a=e.policy)!==null&&a!==void 0?a:this.policy,this.factories.push(e)}freeze(){return this.proto=Object.create(null,this.descriptors),this}addTargetDescriptor(e,o,n){const r=this.descriptors;if(o==="r"||o==="h"||r[o])return;if(!r[e]){const i=e.lastIndexOf("."),a=e.substring(0,i),l=parseInt(e.substring(i+1),10);this.addTargetDescriptor(a,e,l)}let s=uh[o];if(!s){const i=`_${o}`;uh[o]=s={get(){var a;return(a=this[i])!==null&&a!==void 0?a:this[i]=this[e].childNodes[n]}}}r[o]=s}createView(e){const o=this.fragment.cloneNode(!0),n=Object.create(this.proto);n.r=o,n.h=e??M1;for(const r of this.nodeIds)Reflect.get(n,r);return new Qa(o,this.factories,n)}}function N0(t,e,o,n,r,s=!1){const i=o.attributes,a=t.directives;for(let l=0,d=i.length;l<d;++l){const c=i[l],p=c.value,v=Ya.parse(p,a);let k=null;v===null?s&&(k=new yr(r0(()=>p,t.policy)),Xo.assignAspect(k,c.name)):k=od.aggregate(v,t.policy),k!==null&&(o.removeAttributeNode(c),l--,d--,t.addFactory(k,e,n,r,o.tagName))}}function H1(t,e,o,n,r){const s=Ya.parse(e.textContent,t.directives);if(s===null)return zo.node=e.nextSibling,zo.index=r+1,zo;let i,a=i=e;for(let l=0,d=s.length;l<d;++l){const c=s[l];if(l!==0&&(r++,n=T0(o,r),i=a.parentNode.insertBefore(document.createTextNode(""),a.nextSibling)),Sn(c))i.textContent=c;else{if(Xo.assignAspect(c),c instanceof yr){const p=document.createComment("");i.parentNode.replaceChild(p,i),i=p}else i.textContent=" ";t.addFactory(c,o,n,r,null)}a=i}return zo.index=r+1,zo.node=a.nextSibling,zo}function F0(t,e,o){let n=0,r=e.firstChild;for(;r;){const s=D1(t,o,r,n);r=s.node,n=s.index}}function D1(t,e,o,n){const r=T0(e,n);switch(o.nodeType){case 1:N0(t,e,o,r,n),F0(t,o,r);break;case 3:return H1(t,o,e,r,n);case 8:{const s=Ya.parse(o.data,t.directives);s!==null&&t.addFactory(od.aggregate(s),e,r,n,null);break}}return zo.index=n+1,zo.node=o.nextSibling,zo}function R1(t,e){if(!t||t.nodeType!==8&&t.nodeType!==3)return!1;const o=Ya.parse(t.data,e);return o!==null&&(t.nodeType===8||!Sn(o[0]))}const fh="TEMPLATE",od={compile(t,e,o=ts.policy){let n;if(Sn(t)){n=document.createElement(fh),n.innerHTML=o.createHTML(t);const i=n.content.firstElementChild;i!==null&&i.tagName===fh&&(n=i)}else n=t;!n.content.firstChild&&!n.content.lastChild&&n.content.appendChild(document.createComment(""));const r=document.adoptNode(n.content),s=new L1(r,e,o);return N0(s,"",n,"h",0,!0),(R1(r.firstChild,e)||r.childNodes.length===1&&Object.keys(e).length>0)&&r.insertBefore(document.createComment(""),r.firstChild),F0(s,r,"r"),zo.node=null,s.freeze()},setDefaultStrategy(t){this.compile=t},aggregate(t,e=ts.policy){if(t.length===1)return t[0];let o,n=!1,r;const s=t.length,i=t.map(d=>Sn(d)?()=>d:(o=d.sourceAspect||o,n=n||d.dataBinding.isVolatile,r=r||d.dataBinding.policy,d.dataBinding.evaluate)),a=(d,c)=>{let p="";for(let v=0;v<s;++v)p+=i[v](d,c);return p},l=new yr(i0(a,r??e,n));return Xo.assignAspect(l,o),l}};class O0 extends ed{bind(e){e.source[this.options]=e.targets[this.targetNodeId]}}Xo.define(O0);const $t=t=>new O0(t),V1=/([ \x09\x0a\x0c\x0d])([^\0-\x1F\x7F-\x9F "'>=/]+)([ \x09\x0a\x0c\x0d]*=[ \x09\x0a\x0c\x0d]*(?:[^ \x09\x0a\x0c\x0d"'`<>=]*|"[^"]*|'[^']*))$/,U1=Object.create(null);class _r{constructor(e,o=U1){this.html=e,this.factories=o}createHTML(e){const o=this.factories;for(const n in o)e(o[n]);return this.html}}_r.empty=new _r("");Xo.define(_r);function j1(t,e,o,n=Xo.getForInstance(t)){if(n.aspected){const r=V1.exec(e);r!==null&&Xo.assignAspect(t,r[2])}return t.createHTML(o)}class Za{constructor(e,o={},n){this.policy=n,this.result=null,this.html=e,this.factories=o}compile(){return this.result===null&&(this.result=od.compile(this.html,this.factories,this.policy)),this.result}inline(){return new _r(Sn(this.html)?this.html:this.html.innerHTML,this.factories)}withPolicy(e){if(this.result)throw So.error(Qt.cannotSetTemplatePolicyAfterCompilation);if(this.policy)throw So.error(Qt.onlySetTemplatePolicyOnce);return this.policy=e,this}render(e,o,n){const r=this.create(n);return r.bind(e),r.appendTo(o),r}create(e){return this.compile().createView(e)}static create(e,o,n){let r="";const s=Object.create(null),i=a=>{var l;const d=(l=a.id)!==null&&l!==void 0?l:a.id=Zc();return s[d]=a,d};for(let a=0,l=e.length-1;a<l;++a){const d=e[a];let c=o[a],p;if(r+=d,yi(c))c=new yr(i0(c));else if(c instanceof Xc)c=new yr(c);else if(!(p=Xo.getForInstance(c))){const v=c;c=new yr(r0(()=>v))}r+=j1(c,d,i,p)}return new Za(r+e[e.length-1],s,n)}}Fr(Za);const De=((t,...e)=>{if(Array.isArray(t)&&Array.isArray(t.raw))return Za.create(t,e);throw So.error(Qt.directCallToHTMLTagNotAllowed)});De.partial=t=>new _r(t);const ph="slotchange";class E0 extends c1{observe(e){e.addEventListener(ph,this)}disconnect(e){e.removeEventListener(ph,this)}getNodes(e){return e.assignedNodes(this.options)}handleEvent(e){const o=e.currentTarget;this.updateTarget(this.getSource(o),this.computeNodes(o))}}Xo.define(E0);function qn(t){return Sn(t)&&(t={property:t}),new E0(t)}function Gn(t){return t?typeof t=="string"?new _r(t):"inline"in t?t.inline():t:_r.empty}class el{}function tl(t){return De` <slot name="end" ${$t("end")}>${Gn(t.end)}</slot> `.inline()}function wi(t){return De` <slot name="start" ${$t("start")}>${Gn(t.start)}</slot> `.inline()}function ol(t,...e){const o=ha.locate(t);e.forEach(n=>{Object.getOwnPropertyNames(n.prototype).forEach(s=>{s!=="constructor"&&Object.defineProperty(t.prototype,s,Object.getOwnPropertyDescriptor(n.prototype,s))}),ha.locate(n).forEach(s=>o.push(s))})}const $e=Object.freeze({prefix:"fluent",shadowRootMode:"open",registry:globalThis.customElements}),W1=":host([hidden]){display:none}";function vt(t){return`${W1}:host{display:${t}}`}const Ht="var(--colorNeutralForeground1)",z0="var(--colorNeutralForeground1Hover)",q1="var(--colorNeutralForeground1Pressed)",os="var(--colorNeutralForeground2)",nd="var(--colorNeutralForeground2Hover)",rd="var(--colorNeutralForeground2Pressed)",G1="var(--colorNeutralForeground2Selected)",fc="var(--colorNeutralForeground2BrandHover)",pc="var(--colorNeutralForeground2BrandPressed)",K1="var(--colorNeutralForeground2BrandSelected)",Jt="var(--colorNeutralForeground3)",X1="var(--colorNeutralForeground3Hover)",J1="var(--colorNeutralForeground3Pressed)",sd="var(--colorNeutralForeground4)",ht="var(--colorNeutralForegroundDisabled)",Y1="var(--colorBrandForegroundLink)",Q1="var(--colorBrandForegroundLinkHover)",Z1="var(--colorBrandForegroundLinkPressed)",e2="var(--colorNeutralForeground2Link)",t2="var(--colorNeutralForeground2LinkHover)",o2="var(--colorNeutralForeground2LinkPressed)",n2="var(--colorCompoundBrandForeground1Hover)",Dn="var(--colorNeutralForegroundOnBrand)",hs="var(--colorNeutralForegroundInverted)",r2="var(--colorNeutralForegroundInvertedHover)",s2="var(--colorNeutralForegroundInvertedPressed)",M0="var(--colorNeutralForegroundStaticInverted)",id="var(--colorBrandForeground1)",i2="var(--colorBrandForeground2)",a2="var(--colorNeutralForeground1Static)",pt="var(--colorNeutralBackground1)",ad="var(--colorNeutralBackground1Hover)",ld="var(--colorNeutralBackground1Pressed)",l2="var(--colorNeutralBackground1Selected)",wa="var(--colorNeutralBackground3)",c2="var(--colorNeutralBackground4)",d2="var(--colorNeutralBackground5)",Qi="var(--colorNeutralBackground6)",L0="var(--colorNeutralBackgroundInverted)",u2="var(--colorSubtleBackground)",cd="var(--colorSubtleBackgroundHover)",ka="var(--colorSubtleBackgroundPressed)",h2="var(--colorSubtleBackgroundSelected)",ro="var(--colorTransparentBackground)",gc="var(--colorTransparentBackgroundHover)",vc="var(--colorTransparentBackgroundPressed)",f2="var(--colorTransparentBackgroundSelected)",ki="var(--colorNeutralBackgroundDisabled)",H0="var(--colorBrandBackground)",D0="var(--colorBrandBackgroundHover)",R0="var(--colorBrandBackgroundPressed)",p2="var(--colorBrandBackgroundSelected)",ai="var(--colorCompoundBrandBackground)",$a="var(--colorCompoundBrandBackgroundHover)",Sa="var(--colorCompoundBrandBackgroundPressed)",gh="var(--colorBrandBackgroundStatic)",g2="var(--colorBrandBackground2)",Kn="var(--colorNeutralStrokeAccessible)",ns="var(--colorNeutralStrokeAccessibleHover)",rs="var(--colorNeutralStrokeAccessiblePressed)",Cr="var(--colorNeutralStroke1)",Br="var(--colorNeutralStroke1Hover)",$i="var(--colorNeutralStroke1Pressed)",xa="var(--colorNeutralStroke2)",v2="var(--colorNeutralStroke3)",b2="var(--colorNeutralStrokeOnBrand2)",V0="var(--colorBrandStroke1)",U0="var(--colorBrandStroke2)",wn="var(--colorCompoundBrandStroke)",m2="var(--colorCompoundBrandStrokeHover)",j0="var(--colorCompoundBrandStrokePressed)",wo="var(--colorNeutralStrokeDisabled)",Yt="var(--colorTransparentStroke)",_a="var(--colorTransparentStrokeInteractive)",W0="var(--colorStrokeFocus1)",Xn="var(--colorStrokeFocus2)",y2="var(--colorNeutralShadowAmbient)",w2="var(--colorNeutralShadowKey)",k2="var(--colorPaletteRedBackground1)",$2="var(--colorPaletteRedBackground2)",q0="var(--colorPaletteRedBackground3)",S2="var(--colorPaletteRedBorder1)",bc="var(--colorPaletteRedBorder2)",x2="var(--colorPaletteRedForeground1)",_2="var(--colorPaletteRedForeground2)",G0="var(--colorPaletteRedForeground3)",C2="var(--colorPaletteGreenBackground1)",K0="var(--colorPaletteGreenBackground3)",B2="var(--colorPaletteGreenBorder2)",A2="var(--colorPaletteGreenForeground1)",P2="var(--colorPaletteGreenForeground2)",I2="var(--colorPaletteGreenForeground3)",T2="var(--colorPaletteDarkOrangeBackground1)",X0="var(--colorPaletteDarkOrangeBackground3)",N2="var(--colorPaletteDarkOrangeBorder1)",F2="var(--colorPaletteDarkOrangeForeground1)",J0="var(--colorPaletteDarkOrangeForeground3)",O2="var(--colorPaletteYellowBackground1)",E2="var(--colorPaletteYellowBackground3)",z2="var(--colorPaletteYellowBorder1)",dd="var(--colorPaletteYellowForeground2)",M2="var(--colorPaletteMarigoldBackground2)",L2="var(--colorPaletteMarigoldForeground2)",H2="var(--colorPaletteAnchorBackground2)",D2="var(--colorPaletteAnchorForeground2)",R2="var(--colorPaletteBeigeBackground2)",V2="var(--colorPaletteBeigeForeground2)",U2="var(--colorPaletteBlueBackground2)",j2="var(--colorPaletteBlueForeground2)",W2="var(--colorPaletteBrassBackground2)",q2="var(--colorPaletteBrassForeground2)",G2="var(--colorPaletteBrownBackground2)",K2="var(--colorPaletteBrownForeground2)",X2="var(--colorPaletteCornflowerBackground2)",J2="var(--colorPaletteCornflowerForeground2)",Y2="var(--colorPaletteCranberryBackground2)",Q2="var(--colorPaletteCranberryForeground2)",Z2="var(--colorPaletteDarkGreenBackground2)",ey="var(--colorPaletteDarkGreenForeground2)",ty="var(--colorPaletteDarkRedBackground2)",oy="var(--colorPaletteDarkRedForeground2)",ny="var(--colorPaletteForestBackground2)",ry="var(--colorPaletteForestForeground2)",sy="var(--colorPaletteGoldBackground2)",iy="var(--colorPaletteGoldForeground2)",ay="var(--colorPaletteGrapeBackground2)",ly="var(--colorPaletteGrapeForeground2)",cy="var(--colorPaletteLavenderBackground2)",dy="var(--colorPaletteLavenderForeground2)",uy="var(--colorPaletteLightTealBackground2)",hy="var(--colorPaletteLightTealForeground2)",fy="var(--colorPaletteLilacBackground2)",py="var(--colorPaletteLilacForeground2)",gy="var(--colorPaletteMagentaBackground2)",vy="var(--colorPaletteMagentaForeground2)",by="var(--colorPaletteMinkBackground2)",my="var(--colorPaletteMinkForeground2)",yy="var(--colorPaletteNavyBackground2)",wy="var(--colorPaletteNavyForeground2)",ky="var(--colorPalettePeachBackground2)",$y="var(--colorPalettePeachForeground2)",Sy="var(--colorPalettePinkBackground2)",xy="var(--colorPalettePinkForeground2)",_y="var(--colorPalettePlatinumBackground2)",Cy="var(--colorPalettePlatinumForeground2)",By="var(--colorPalettePlumBackground2)",Ay="var(--colorPalettePlumForeground2)",Py="var(--colorPalettePumpkinBackground2)",Iy="var(--colorPalettePumpkinForeground2)",Ty="var(--colorPalettePurpleBackground2)",Ny="var(--colorPalettePurpleForeground2)",Fy="var(--colorPaletteRoyalBlueBackground2)",Oy="var(--colorPaletteRoyalBlueForeground2)",Ey="var(--colorPaletteSeafoamBackground2)",zy="var(--colorPaletteSeafoamForeground2)",My="var(--colorPaletteSteelBackground2)",Ly="var(--colorPaletteSteelForeground2)",Hy="var(--colorPaletteTealBackground2)",Dy="var(--colorPaletteTealForeground2)",nl="var(--borderRadiusNone)",Ar="var(--borderRadiusSmall)",it="var(--borderRadiusMedium)",Y0="var(--borderRadiusLarge)",Ry="var(--borderRadiusXLarge)",Jo="var(--borderRadiusCircular)",He="var(--fontFamilyBase)",rl="var(--fontSizeBase100)",co="var(--fontSizeBase200)",xo="var(--fontSizeBase300)",xn="var(--fontSizeBase400)",ud="var(--fontSizeBase500)",hd="var(--fontSizeBase600)",Vy="var(--fontSizeHero700)",Uy="var(--fontSizeHero800)",jy="var(--fontSizeHero900)",Wy="var(--fontSizeHero1000)",Xt="var(--fontWeightRegular)",Et="var(--fontWeightSemibold)",fd="var(--fontWeightBold)",pd="var(--lineHeightBase100)",_o="var(--lineHeightBase200)",Yo="var(--lineHeightBase300)",Yn="var(--lineHeightBase400)",qy="var(--lineHeightBase500)",Gy="var(--lineHeightBase600)",Ky="var(--lineHeightHero700)",Xy="var(--lineHeightHero800)",Jy="var(--lineHeightHero900)",Yy="var(--lineHeightHero1000)",gd="var(--shadow2)",vd="var(--shadow4)",Qy="var(--shadow8)",Q0="var(--shadow16)",Zy="var(--shadow28)",Qe="var(--strokeWidthThin)",so="var(--strokeWidthThick)",oo="var(--strokeWidthThicker)",mc="var(--strokeWidthThickest)",Ot="var(--spacingHorizontalXXS)",_n="var(--spacingHorizontalXS)",Uo="var(--spacingHorizontalSNudge)",bd="var(--spacingHorizontalS)",pn="var(--spacingHorizontalMNudge)",fs="var(--spacingHorizontalM)",e5="var(--spacingHorizontalL)",t5="var(--spacingVerticalXXS)",ss="var(--spacingVerticalXS)",li="var(--spacingVerticalSNudge)",Gr="var(--spacingVerticalS)",o5="var(--spacingVerticalMNudge)",n5="var(--spacingVerticalL)",md="var(--durationUltraFast)",yc="var(--durationFaster)",sl="var(--durationNormal)",r5="var(--durationSlow)",vh="var(--durationSlower)",Di="var(--durationUltraSlow)",yd="var(--curveAccelerateMid)",s5="var(--curveDecelerateMax)",wd="var(--curveDecelerateMid)",i5="var(--curveDecelerateMin)",a5="var(--curveEasyEaseMax)",kd="var(--curveEasyEase)",l5="var(--curveLinear)";function bh(t,e){if("requestIdleCallback"in globalThis)return globalThis.requestIdleCallback(t,e);const o=Date.now();return setTimeout(()=>{t({didTimeout:e!=null&&e.timeout?Date.now()-o>=e.timeout:!1,timeRemaining:()=>0})},(e==null?void 0:e.timeout)??1)}function Ca(t,e,o){const n=(o==null?void 0:o.shallow)??!1,r=(o==null?void 0:o.timeout)??50,s=(o==null?void 0:o.idleCallback)??!1,i=`${n?":scope > ":""}:not(:defined)`,a=l=>{if(t.querySelector(i)===null||l&&l.timeRemaining()<=0){s?bh(e,{timeout:r}):e();return}bh(a,{timeout:r})};a()}const Ri={submit:"submit",reset:"reset"},c5=`${$e.prefix}-button`,d5={download:"download",href:"href",hreflang:"hreflang",ping:"ping",referrerpolicy:"referrerpolicy",rel:"rel",target:"target",type:"type"};`${$e.prefix}`;const u5=`${$e.prefix}-link`,h5=ge`
  ${vt("inline")}

  :host {
    position: relative;
    box-sizing: border-box;
    background-color: transparent;
    color: ${Y1};
    cursor: pointer;
    font-family: ${He};
    font-size: ${xo};
    font-weight: ${Xt};
    overflow: inherit;
    text-align: start;
    text-decoration: none;
    text-decoration-thickness: ${Qe};
    text-overflow: inherit;
    user-select: text;
  }

  :host(:hover) {
    outline: none;
    text-decoration-line: underline;
  }

  @media (hover: hover) {
    :host(:hover) {
      color: ${Q1};
    }

    :host(:active) {
      color: ${Z1};
    }

    :host([appearance='subtle']:hover) {
      color: ${t2};
    }

    :host([appearance='subtle']:active) {
      color: ${o2};
    }
  }

  :host([appearance='subtle']) {
    color: ${e2};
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
`;function f5(){return De`
    <template
      @click="${(t,e)=>t.clickHandler(e.event)}"
      @keydown="${(t,e)=>t.keydownHandler(e.event)}"
    >
      <slot></slot>
    </template>
  `}const p5=f5(),g5={name:u5,registry:$e.registry,styles:h5,template:p5};class An extends _t{constructor(){super(),this.isMac=navigator.userAgent.includes("Mac"),this.elementInternals=this.attachInternals(),this.internalProxyAnchor=this.createProxyElement(),this.elementInternals.role="link"}connectedCallback(){super.connectedCallback(),this.tabIndex=Number(this.getAttribute("tabindex")??0)<0?-1:0,we.getNotifier(this).subscribe(this),Object.keys(this.$fastController.definition.attributeLookup).forEach(e=>{this.handleChange(this,e)}),this.append(this.internalProxyAnchor)}disconnectedCallback(){super.disconnectedCallback(),we.getNotifier(this).unsubscribe(this)}handleChange(e,o){var n;if(o in d5){const r=(n=this.$fastController.definition.attributeLookup[o])==null?void 0:n.attribute;r&&this.handleProxyAttributeChange(r,this[o])}}clickHandler(e){if(e.composedPath()[0]===this.internalProxyAnchor)return e.stopImmediatePropagation(),!0;if(this.href){const o=e.ctrlKey||e.metaKey;this.handleNavigation(o)}return!0}keydownHandler(e){if(this.href&&e.key==="Enter"){const o=this.isMac&&e.metaKey||e.ctrlKey;this.handleNavigation(o);return}return!0}handleNavigation(e){e?window.open(this.href,"_blank"):this.internalProxyAnchor.click()}handleProxyAttributeChange(e,o){o?this.internalProxyAnchor.setAttribute(e,o):this.internalProxyAnchor.removeAttribute(e)}createProxyElement(){const e=this.internalProxyAnchor??document.createElement("a");return e.inert=!0,e}}$([O],An.prototype,"download",void 0);$([O],An.prototype,"href",void 0);$([O],An.prototype,"hreflang",void 0);$([O],An.prototype,"ping",void 0);$([O],An.prototype,"referrerpolicy",void 0);$([O],An.prototype,"rel",void 0);$([O],An.prototype,"target",void 0);$([O],An.prototype,"type",void 0);class v5 extends An{}const b5=/[\(\[\{][^\)\]\}]*[\)\]\}]/g,m5=/[\0-\u001F\!-/:-@\[-`\{-\u00BF\u0250-\u036F\uD800-\uFFFF]/g,y5=/^(?:\d[\d\s]*\d|\d[\d\s]*(?:ext|x)\s*\d+)$/i,w5=/\s+/g,k5=/[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\u1100-\u11FF\u3130-\u318F\uA960-\uA97F\uAC00-\uD7AF\uD7B0-\uD7FF\u3040-\u309F\u30A0-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]|[\uD840-\uD869][\uDC00-\uDED6]/;function $5(t,e,o){let n="";const r=t.split(" ");return r.length!==0&&(n+=r[0].charAt(0).toUpperCase()),o||(r.length===2?n+=r[1].charAt(0).toUpperCase():r.length===3&&(n+=r[2].charAt(0).toUpperCase())),e&&n.length>1?n.charAt(1)+n.charAt(0):n}function S5(t){return t=t.replace(b5,""),t=t.replace(m5,""),t=t.replace(w5," "),t=t.trim(),t}function Z0(t,e,o){return!t||(t=S5(t),k5.test(t)||!(o!=null&&o.allowPhoneInitials)&&y5.test(t))?"":$5(t,e,o==null?void 0:o.firstInitialOnly)}class ps extends _t{defaultSlotChanged(){if(!CSS.supports("selector(:has-slotted)")){const e=this.defaultSlot.assignedElements();this.defaultSlot.classList.toggle("has-slotted",e.length>0)}kt.enqueue(()=>{this.cleanupSlottedContent()})}monogramChanged(){this.updateMonogram()}slottedDefaultsChanged(){this.defaultSlot&&this.cleanupSlottedContent()}nameChanged(){this.updateMonogram()}initialsChanged(){this.updateMonogram()}constructor(){super(),this.slottedDefaults=[],this.elementInternals=this.attachInternals(),this.elementInternals.role="img"}generateInitials(){return this.initials||Z0(this.name,window.getComputedStyle(this).direction==="rtl")}updateMonogram(){this.monogram&&(this.monogram.textContent=this.generateInitials()??"")}cleanupSlottedContent(){this.normalize(),CSS.supports("selector(:has-slotted)")||this.defaultSlot.classList.toggle("has-slotted",!!this.slottedDefaults.length),this.innerText.trim()||this.slottedDefaults.forEach(e=>{e.nodeType===Node.TEXT_NODE&&e.remove()})}}$([Oe],ps.prototype,"defaultSlot",void 0);$([Oe],ps.prototype,"monogram",void 0);$([Oe],ps.prototype,"slottedDefaults",void 0);$([O],ps.prototype,"name",void 0);$([O],ps.prototype,"initials",void 0);const ep={darkRed:"dark-red",cranberry:"cranberry",red:"red",pumpkin:"pumpkin",peach:"peach",marigold:"marigold",gold:"gold",brass:"brass",brown:"brown",forest:"forest",seafoam:"seafoam",darkGreen:"dark-green",lightTeal:"light-teal",teal:"teal",steel:"steel",blue:"blue",royalBlue:"royal-blue",cornflower:"cornflower",navy:"navy",lavender:"lavender",purple:"purple",grape:"grape",lilac:"lilac",pink:"pink",magenta:"magenta",plum:"plum",beige:"beige",mink:"mink",platinum:"platinum",anchor:"anchor"},mh={neutral:"neutral",colorful:"colorful",...ep},x5=`${$e.prefix}-avatar`,Ks=class Ks extends ps{handleChange(e,o){switch(o){case"color":case"colorId":this.generateColor();break}}generateInitials(){if(!this.name&&!this.initials)return;const e=this.size??32;return this.initials||Z0(this.name,window.getComputedStyle(this).direction==="rtl",{firstInitialOnly:e<=16})}generateColor(){const e=this.color===mh.colorful;this.currentColor,this.currentColor=e&&this.colorId?this.colorId:e?Ks.colors[_5(this.name??"")%Ks.colors.length]:this.color??mh.neutral,this.setAttribute("data-color",this.currentColor)}connectedCallback(){super.connectedCallback(),we.getNotifier(this).subscribe(this),this.generateColor()}disconnectedCallback(){super.disconnectedCallback(),we.getNotifier(this).unsubscribe(this)}};Ks.colors=Object.values(ep);let is=Ks;$([O({converter:Zo})],is.prototype,"size",void 0);$([O],is.prototype,"color",void 0);$([O({attribute:"color-id"})],is.prototype,"colorId",void 0);const _5=t=>{let e=0;for(let o=t.length-1;o>=0;o--){const n=t.charCodeAt(o),r=o%8;e^=(n<<r)+(n>>8-r)}return e},C5=De`<svg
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
</svg>`;function B5(){return De`
    <slot class="default-slot" ${qn("slottedDefaults")} ${$t("defaultSlot")}></slot>
    <span class="monogram" ${$t("monogram")}>${t=>t.initials}</span>
    ${C5}
    <slot name="badge"></slot>
  `}const A5=B5(),Nn={fastOutSlowInMin:i5,fastEase:a5,nullEasing:l5},P5=ge`
  ${vt("inline-grid")} :host {
    position: relative;
    place-items: center;
    place-content: center;
    grid-template: 1fr / 1fr;
    flex-shrink: 0;
    width: 32px;
    height: 32px;
    font-family: ${He};
    font-weight: ${Et};
    font-size: ${xo};
    border-radius: ${Jo};
    color: ${Jt};
    background-color: ${Qi};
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
    box-shadow: 0 0 0 ${Qe} ${pt};
  }

  :host([size='64']) ::slotted([slot='badge']),
  :host([size='72']) ::slotted([slot='badge']),
  :host([size='96']) ::slotted([slot='badge']),
  :host([size='120']) ::slotted([slot='badge']),
  :host([size='128']) ::slotted([slot='badge']) {
    box-shadow: 0 0 0 ${so} ${pt};
  }

  :host([size='16']),
  :host([size='20']),
  :host([size='24']) {
    font-size: ${rl};
    font-weight: ${Xt};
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
    font-size: ${co};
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
    font-size: ${xn};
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
    font-size: ${ud};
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
    font-size: ${hd};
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
    border-radius: ${Y0};
  }
  :host([shape='square'][size='96']),
  :host([shape='square'][size='120']),
  :host([shape='square'][size='128']) {
    border-radius: ${Ry};
  }

  :host([data-color='brand']) {
    color: ${M0};
    background-color: ${gh};
  }

  :host([data-color='dark-red']) {
    color: ${oy};
    background-color: ${ty};
  }

  :host([data-color='cranberry']) {
    color: ${Q2};
    background-color: ${Y2};
  }

  :host([data-color='red']) {
    color: ${_2};
    background-color: ${$2};
  }

  :host([data-color='pumpkin']) {
    color: ${Iy};
    background-color: ${Py};
  }

  :host([data-color='peach']) {
    color: ${$y};
    background-color: ${ky};
  }

  :host([data-color='marigold']) {
    color: ${L2};
    background-color: ${M2};
  }

  :host([data-color='gold']) {
    color: ${iy};
    background-color: ${sy};
  }

  :host([data-color='brass']) {
    color: ${q2};
    background-color: ${W2};
  }

  :host([data-color='brown']) {
    color: ${K2};
    background-color: ${G2};
  }

  :host([data-color='forest']) {
    color: ${ry};
    background-color: ${ny};
  }

  :host([data-color='seafoam']) {
    color: ${zy};
    background-color: ${Ey};
  }

  :host([data-color='dark-green']) {
    color: ${ey};
    background-color: ${Z2};
  }

  :host([data-color='light-teal']) {
    color: ${hy};
    background-color: ${uy};
  }

  :host([data-color='teal']) {
    color: ${Dy};
    background-color: ${Hy};
  }

  :host([data-color='steel']) {
    color: ${Ly};
    background-color: ${My};
  }

  :host([data-color='blue']) {
    color: ${j2};
    background-color: ${U2};
  }

  :host([data-color='royal-blue']) {
    color: ${Oy};
    background-color: ${Fy};
  }

  :host([data-color='cornflower']) {
    color: ${J2};
    background-color: ${X2};
  }

  :host([data-color='navy']) {
    color: ${wy};
    background-color: ${yy};
  }

  :host([data-color='lavender']) {
    color: ${dy};
    background-color: ${cy};
  }

  :host([data-color='purple']) {
    color: ${Ny};
    background-color: ${Ty};
  }

  :host([data-color='grape']) {
    color: ${ly};
    background-color: ${ay};
  }

  :host([data-color='lilac']) {
    color: ${py};
    background-color: ${fy};
  }

  :host([data-color='pink']) {
    color: ${xy};
    background-color: ${Sy};
  }

  :host([data-color='magenta']) {
    color: ${vy};
    background-color: ${gy};
  }

  :host([data-color='plum']) {
    color: ${Ay};
    background-color: ${By};
  }

  :host([data-color='beige']) {
    color: ${V2};
    background-color: ${R2};
  }

  :host([data-color='mink']) {
    color: ${my};
    background-color: ${by};
  }

  :host([data-color='platinum']) {
    color: ${Cy};
    background-color: ${_y};
  }

  :host([data-color='anchor']) {
    color: ${D2};
    background-color: ${H2};
  }

  :host([active]) {
    /* Work-around for text pixel snapping at the end of the animation */
    transform: perspective(1px);
    transition-property: transform, opacity;
    transition-duration: ${Di}, ${yc};
    transition-delay: ${Nn.fastEase}, ${Nn.nullEasing};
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
    transition-duration: ${Di}, ${vh};
    transition-delay: ${Nn.fastEase}, ${Nn.nullEasing};
  }
  :host([active])::before {
    box-shadow: ${Qy};
    border-style: solid;
    border-color: ${gh};
  }

  :host([active][appearance='shadow'])::before {
    border-style: none;
    border-color: none;
  }

  :host([active]:not([appearance='shadow']))::before {
    margin: calc(-2 * ${so});
    border-width: ${so};
  }

  :host([size='56'][active]:not([appearance='shadow']))::before,
  :host([size='64'][active]:not([appearance='shadow']))::before {
    margin: calc(-2 * ${oo});
    border-width: ${oo};
  }

  :host([size='72'][active]:not([appearance='shadow']))::before,
  :host([size='96'][active]:not([appearance='shadow']))::before,
  :host([size='120'][active]:not([appearance='shadow']))::before,
  :host([size='128'][active]:not([appearance='shadow']))::before {
    margin: calc(-2 * ${mc});
    border-width: ${mc};
  }

  :host([size='20'][active][appearance])::before,
  :host([size='24'][active][appearance])::before,
  :host([size='28'][active][appearance])::before {
    box-shadow: ${vd};
  }

  :host([size='56'][active][appearance])::before,
  :host([size='64'][active][appearance])::before {
    box-shadow: ${Q0};
  }

  :host([size='72'][active][appearance])::before,
  :host([size='96'][active][appearance])::before,
  :host([size='120'][active][appearance])::before,
  :host([size='128'][active][appearance])::before {
    box-shadow: ${Zy};
  }

  :host([active][appearance='ring'])::before {
    box-shadow: none;
  }

  :host([active='inactive']) {
    opacity: 0.8;
    transform: scale(0.875);
    transition-property: transform, opacity;
    transition-duration: ${Di}, ${yc};
    transition-delay: ${Nn.fastOutSlowInMin}, ${Nn.nullEasing};
  }

  :host([active='inactive'])::before {
    margin: 0;
    opacity: 0;
    transition-property: margin, opacity;
    transition-duration: ${Di}, ${vh};
    transition-delay: ${Nn.fastOutSlowInMin}, ${Nn.nullEasing};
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
`,I5={name:x5,registry:$e.registry,styles:P5,template:A5},T5=`${$e.prefix}-badge`,N5=ge.partial`
  ${vt("inline-flex")} :host {
    position: relative;
    box-sizing: border-box;
    align-items: center;
    justify-content: center;
    font-family: ${He};
    font-weight: ${Et};
    font-size: ${co};
    line-height: ${_o};
    min-width: 20px;
    height: 20px;
    padding-inline: calc(${_n} + ${Ot});
    border-radius: ${Jo};
    border-color: ${Yt};
    background-color: ${H0};
    color: ${Dn};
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
    border-width: ${Qe};
    border-color: inherit;
    border-radius: inherit;
  }
`,F5=ge.partial`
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
    font-size: ${rl};
    line-height: ${pd};
    padding-inline: calc(${Ot} + ${Ot});
  }
  :host([size='small']) ::slotted(svg) {
    font-size: 12px;
  }
  :host([size='large']) {
    min-width: 24px;
    height: 24px;
    font-size: ${co};
    line-height: ${_o};
    padding-inline: calc(${_n} + ${Ot});
  }
  :host([size='large']) ::slotted(svg) {
    font-size: 16px;
  }
  :host([size='extra-large']) {
    min-width: 32px;
    height: 32px;
    font-size: ${co};
    line-height: ${_o};
    padding-inline: calc(${Uo} + ${Ot});
  }
  :host([size='extra-large']) ::slotted(svg) {
    font-size: 20px;
  }
`,O5=ge.partial`
  :host([color='danger']) {
    background-color: ${q0};
    color: ${Dn};
  }

  :host([color='important']) {
    background-color: ${Ht};
    color: ${pt};
  }

  :host([color='informative']) {
    background-color: ${d2};
    color: ${Jt};
  }

  :host([color='severe']) {
    background-color: ${X0};
    color: ${Dn};
  }

  :host([color='subtle']) {
    background-color: ${pt};
    color: ${Ht};
  }

  :host([color='success']) {
    background-color: ${K0};
    color: ${Dn};
  }

  :host([color='warning']) {
    background-color: ${E2};
    color: ${a2};
  }
`,E5=ge.partial`
  :host([appearance='ghost']) {
    color: ${id};
    background-color: initial;
  }

  :host([appearance='ghost'][color='danger']) {
    color: ${G0};
  }

  :host([appearance='ghost'][color='important']) {
    color: ${Ht};
  }

  :host([appearance='ghost'][color='informative']) {
    color: ${Jt};
  }

  :host([appearance='ghost'][color='severe']) {
    color: ${J0};
  }

  :host([appearance='ghost'][color='subtle']) {
    color: ${hs};
  }

  :host([appearance='ghost'][color='success']) {
    color: ${I2};
  }

  :host([appearance='ghost'][color='warning']) {
    color: ${dd};
  }
`,z5=ge.partial`
  :host([appearance='outline']) {
    border-color: currentColor;
    color: ${id};
    background-color: initial;
  }

  :host([appearance='outline'][color='danger']) {
    color: ${G0};
  }

  :host([appearance='outline'][color='important']) {
    color: ${Jt};
    border-color: ${Kn};
  }

  :host([appearance='outline'][color='informative']) {
    color: ${Jt};
    border-color: ${xa};
  }

  :host([appearance='outline'][color='severe']) {
    color: ${J0};
  }

  :host([appearance='outline'][color='subtle']) {
    color: ${M0};
  }

  :host([appearance='outline'][color='success']) {
    color: ${P2};
  }

  :host([appearance='outline'][color='warning']) {
    color: ${dd};
  }
`,M5=ge.partial`
  :host([appearance='tint']) {
    background-color: ${g2};
    color: ${i2};
    border-color: ${U0};
  }

  :host([appearance='tint'][color='danger']) {
    background-color: ${k2};
    color: ${x2};
    border-color: ${S2};
  }

  :host([appearance='tint'][color='important']) {
    background-color: ${Jt};
    color: ${pt};
    border-color: ${Yt};
  }

  :host([appearance='tint'][color='informative']) {
    background-color: ${c2};
    color: ${Jt};
    border-color: ${xa};
  }

  :host([appearance='tint'][color='severe']) {
    background-color: ${T2};
    color: ${F2};
    border-color: ${N2};
  }

  :host([appearance='tint'][color='subtle']) {
    background-color: ${pt};
    color: ${Jt};
    border-color: ${xa};
  }

  :host([appearance='tint'][color='success']) {
    background-color: ${C2};
    color: ${A2};
    border-color: ${B2};
  }

  :host([appearance='tint'][color='warning']) {
    background-color: ${O2};
    color: ${dd};
    border-color: ${z2};
  }
`,L5=ge`
  :host([shape='square']) {
    border-radius: ${nl};
  }

  :host([shape='rounded']) {
    border-radius: ${it};
  }

  :host([shape='rounded']:is([size='tiny'], [size='extra-small'], [size='small'])) {
    border-radius: ${Ar};
  }

  ${M5}
  ${z5}
  ${E5}
  ${O5}
  ${F5}
  ${N5}

  @media (forced-colors: active) {
    :host,
    :host([appearance='outline']),
    :host([appearance='tint']) {
      border-color: CanvasText;
    }
  }
`;function H5(t={}){return De`
    ${wi(t)}
    <slot>${Gn(t.defaultContent)}</slot>
    ${tl(t)}
  `}const D5=H5(),R5={name:T5,registry:$e.registry,styles:L5,template:D5};class tp extends _t{}ol(tp,el);const V5=ge`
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
    background-color: ${pt};
    color: ${Ht};
    border: ${Qe} solid ${Cr};
    padding: 0 ${fs};
    min-width: 96px;
    border-radius: ${it};
    font-size: ${xo};
    font-family: ${He};
    font-weight: ${Et};
    line-height: ${Yo};
    transition-duration: ${yc};
    transition-property: background, border, color;
    transition-timing-function: ${kd};
    cursor: pointer;
    user-select: none;
  }

  .content {
    display: inherit;
  }

  :host(:hover) {
    background-color: ${ad};
    color: ${z0};
    border-color: ${Br};
  }

  :host(:hover:active) {
    background-color: ${ld};
    border-color: ${$i};
    color: ${q1};
    outline-style: none;
  }

  :host(:focus-visible) {
    border-color: ${Yt};
    outline: ${so} solid ${Yt};
    box-shadow: ${vd}, 0 0 0 2px ${Xn};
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
    --icon-spacing: ${_n};
    min-height: 24px;
    min-width: 64px;
    padding: 0 ${bd};
    border-radius: ${Ar};
    font-size: ${co};
    line-height: ${_o};
    font-weight: ${Xt};
  }

  :host([size='small'][icon-only]) {
    min-width: 24px;
    max-width: 24px;
  }

  :host([size='large']) {
    min-height: 40px;
    border-radius: ${Y0};
    padding: 0 ${e5};
    font-size: ${xn};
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
    border-radius: ${nl};
  }

  :host([appearance='primary']) {
    background-color: ${H0};
    color: ${Dn};
    border-color: transparent;
  }

  :host([appearance='primary']:hover) {
    background-color: ${D0};
  }

  :host([appearance='primary']:is(:hover, :hover:active):not(:focus-visible)) {
    border-color: transparent;
  }

  :host([appearance='primary']:is(:hover, :hover:active)) {
    color: ${Dn};
  }

  :host([appearance='primary']:hover:active) {
    background-color: ${R0};
  }

  :host([appearance='primary']:focus-visible) {
    border-color: ${Dn};
    box-shadow: ${gd}, 0 0 0 2px ${Xn};
  }

  :host([appearance='outline']) {
    background-color: ${ro};
  }

  :host([appearance='outline']:hover) {
    background-color: ${gc};
  }

  :host([appearance='outline']:hover:active) {
    background-color: ${vc};
  }

  :host([appearance='subtle']) {
    background-color: ${u2};
    color: ${os};
    border-color: transparent;
  }

  :host([appearance='subtle']:hover) {
    background-color: ${cd};
    color: ${nd};
    border-color: transparent;
  }

  :host([appearance='subtle']:hover:active) {
    background-color: ${ka};
    color: ${rd};
    border-color: transparent;
  }

  :host([appearance='subtle']:hover) ::slotted(svg) {
    fill: ${fc};
  }

  :host([appearance='subtle']:hover:active) ::slotted(svg) {
    fill: ${pc};
  }

  :host([appearance='transparent']) {
    background-color: ${ro};
    color: ${os};
  }

  :host([appearance='transparent']:hover) {
    background-color: ${gc};
    color: ${fc};
  }

  :host([appearance='transparent']:hover:active) {
    background-color: ${vc};
    color: ${pc};
  }

  :host(:is([appearance='transparent'], [appearance='transparent']:is(:hover, :active))) {
    border-color: transparent;
  }
`,op=ge`
  ${V5}

  :host(:is(:disabled, [disabled], [disabled-focusable], [appearance]:disabled, [appearance][disabled], [appearance][disabled-focusable])),
  :host(:is(:disabled, [disabled], [disabled-focusable], [appearance]:disabled, [appearance][disabled], [appearance][disabled-focusable]):hover),
  :host(:is(:disabled, [disabled], [disabled-focusable], [appearance]:disabled, [appearance][disabled], [appearance][disabled-focusable]):hover:active) {
    background-color: ${ki};
    border-color: ${wo};
    color: ${ht};
    cursor: not-allowed;
  }

  :host([appearance='primary']:is(:disabled, [disabled], [disabled-focusable])),
  :host([appearance='primary']:is(:disabled, [disabled], [disabled-focusable]):is(:hover, :hover:active)) {
    border-color: transparent;
  }

  :host([appearance='outline']:is(:disabled, [disabled], [disabled-focusable])),
  :host([appearance='outline']:is(:disabled, [disabled], [disabled-focusable]):is(:hover, :hover:active)) {
    background-color: ${ro};
  }

  :host([appearance='subtle']:is(:disabled, [disabled], [disabled-focusable])),
  :host([appearance='subtle']:is(:disabled, [disabled], [disabled-focusable]):is(:hover, :hover:active)) {
    background-color: ${ro};
    border-color: transparent;
  }

  :host([appearance='transparent']:is(:disabled, [disabled], [disabled-focusable])),
  :host([appearance='transparent']:is(:disabled, [disabled], [disabled-focusable]):is(:hover, :hover:active)) {
    border-color: transparent;
    background-color: ${ro};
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
`;function np(t={}){return De`
    <template
      @click="${(e,o)=>e.clickHandler(o.event)}"
      @keypress="${(e,o)=>e.keypressHandler(o.event)}"
    >
      ${wi(t)}
      <span class="content" part="content">
        <slot ${qn("defaultSlottedContent")}></slot>
      </span>
      ${tl(t)}
    </template>
  `}const U5=np(),j5={name:c5,registry:$e.registry,styles:op,template:U5};function gs(t){var o;const e=t.ownerDocument;t!=null&&t.isConnected&&(t!=null&&t.hasAttribute("autofocus"))&&((o=t==null?void 0:t.checkVisibility)!=null&&o.call(t,{contentVisibilityAuto:!0,visibilityProperty:!0}))&&[null,t,e.body,e.documentElement].includes(e.activeElement)&&kt.enqueue(()=>{t.focus()})}const Rd=class Rd extends _t{disabledChanged(){this.setTabIndex()}disabledFocusableChanged(e,o){this.elementInternals&&(this.elementInternals.ariaDisabled=`${!!o}`)}get form(){return this.elementInternals.form}get labels(){return Object.freeze(Array.from(this.elementInternals.labels))}typeChanged(e,o){var n,r,s;o!==Ri.submit&&((n=this.formSubmissionFallbackControl)==null||n.remove(),(s=(r=this.shadowRoot)==null?void 0:r.querySelector('slot[name="internal"]'))==null||s.remove())}clickHandler(e){if(e&&this.disabledFocusable){e.stopImmediatePropagation();return}return this.press(),!0}connectedCallback(){super.connectedCallback(),this.elementInternals.ariaDisabled=`${!!this.disabledFocusable}`,this.setTabIndex(),gs(this)}constructor(){super(),this.disabledFocusable=!1,this.elementInternals=this.attachInternals(),this.elementInternals.role="button"}createAndInsertFormSubmissionFallbackControl(){var n,r;const e=this.formSubmissionFallbackControlSlot??document.createElement("slot");e.setAttribute("name","internal"),(n=this.shadowRoot)==null||n.appendChild(e),this.formSubmissionFallbackControlSlot=e;const o=this.formSubmissionFallbackControl??document.createElement("button");o.style.display="none",o.setAttribute("type","submit"),o.setAttribute("slot","internal"),this.formNoValidate&&o.toggleAttribute("formnovalidate",!0),(r=this.elementInternals.form)!=null&&r.id&&o.setAttribute("form",this.elementInternals.form.id),this.name&&o.setAttribute("name",this.name),this.value&&o.setAttribute("value",this.value),this.formAction&&o.setAttribute("formaction",this.formAction??""),this.formEnctype&&o.setAttribute("formenctype",this.formEnctype??""),this.formMethod&&o.setAttribute("formmethod",this.formMethod??""),this.formTarget&&o.setAttribute("formtarget",this.formTarget??""),this.append(o),this.formSubmissionFallbackControl=o}formDisabledCallback(e){this.disabled=e}keypressHandler(e){if(e&&this.disabledFocusable){e.stopImmediatePropagation();return}if(e.key==="Enter"||e.key===" "){this.click();return}return!0}press(){switch(this.type){case Ri.reset:{this.resetForm();break}case Ri.submit:{this.submitForm();break}}}resetForm(){var e;(e=this.elementInternals.form)==null||e.reset()}setTabIndex(){if(this.disabled){this.removeAttribute("tabindex");return}this.tabIndex=Number(this.getAttribute("tabindex")??0)<0?-1:0}submitForm(){if(!(!this.elementInternals.form||this.disabled||this.type!==Ri.submit)){if(!this.name&&!this.formAction&&!this.formEnctype&&!this.formAttribute&&!this.formMethod&&!this.formNoValidate&&!this.formTarget){this.elementInternals.form.requestSubmit();return}try{this.elementInternals.setFormValue(this.value??""),this.elementInternals.form.requestSubmit(this)}catch{this.createAndInsertFormSubmissionFallbackControl(),this.elementInternals.setFormValue(null),this.elementInternals.form.requestSubmit(this.formSubmissionFallbackControl)}}}};Rd.formAssociated=!0;let zt=Rd;$([Oe],zt.prototype,"defaultSlottedContent",void 0);$([O({mode:"boolean"})],zt.prototype,"disabled",void 0);$([O({attribute:"disabled-focusable",mode:"boolean"})],zt.prototype,"disabledFocusable",void 0);$([O({attribute:"formaction"})],zt.prototype,"formAction",void 0);$([O({attribute:"form"})],zt.prototype,"formAttribute",void 0);$([O({attribute:"formenctype"})],zt.prototype,"formEnctype",void 0);$([O({attribute:"formmethod"})],zt.prototype,"formMethod",void 0);$([O({attribute:"formnovalidate",mode:"boolean"})],zt.prototype,"formNoValidate",void 0);$([O({attribute:"formtarget"})],zt.prototype,"formTarget",void 0);$([O],zt.prototype,"name",void 0);$([O],zt.prototype,"type",void 0);$([O],zt.prototype,"value",void 0);class $d extends zt{}ol($d,el);const W5=`${$e.prefix}-checkbox`,Ba=CSS.supports("anchor-name: --a"),q5="anchor"in HTMLElement.prototype,rp=CSS.supports("selector(:state(g))"),yh=new Map;function ze(t){return yh.get(t)??yh.set(t,rp?`:state(${t})`:`[state--${t}]`).get(t)}function ot(t,e,o){if(!(!e||!t)){if(!rp){t.shadowRoot.host.toggleAttribute(`state--${e}`,o);return}if(o??!t.states.has(e)){t.states.add(e);return}t.states.delete(e)}}const jl=new WeakMap;function G5(t,e){if(!t||!e)return!1;if(jl.has(t))return jl.get(t).has(e);const o=new Set(Object.values(t));return jl.set(t,o),o.has(e)}function sp(t,e="",o="",n,r=""){ot(t,`${r}${e}`,!1),(!n||G5(n,o))&&ot(t,`${r}${o}`,!0)}ze("active");ze("bad-input");const Ve=ze("checked");ze("custom-error");const K5=ze("description");ze("disabled");const be=":is([disabled], :disabled)";ze("error");const X5=ze("flip-block");ze("focus-visible");ze("has-message");const sr=ze("indeterminate"),Lr=ze("multiple"),J5=ze("open");ze("pattern-mismatch");const Y5=ze("placeholder-shown"),Je=ze("pressed");ze("range-overflow");ze("range-underflow");ze("required");const Wl=ze("selected");ze("step-mismatch");ze("submenu");ze("too-long");ze("too-short");ze("type-mismatch");const Q5=ze("user-invalid");ze("valid");ze("value-missing");const Z5=ge`
  ${vt("inline-flex")}

  :host {
    --size: 16px;
    background-color: ${pt};
    border-radius: ${Ar};
    border: ${Qe} solid ${Kn};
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
    border-color: ${ns};
  }

  :host(:active) {
    border-color: ${rs};
  }

  :host(${Ve}:hover) {
    background-color: ${$a};
    border-color: ${m2};
  }

  :host(${Ve}:active) {
    background-color: ${Sa};
    border-color: ${j0};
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
    border: ${so} solid ${Yt};
    border-radius: ${it};
  }

  :host(:not([slot='input']):focus-visible)::after {
    border-color: ${Xn};
  }

  .indeterminate-indicator,
  .checked-indicator {
    color: ${hs};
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

  :host(:not(${Ve})) *:is(::slotted([slot='checked-indicator']), .checked-indicator) {
    display: none;
  }

  :host(${Ve}),
  :host(${sr}) {
    border-color: ${wn};
  }

  :host(${Ve}),
  :host(${sr}) .indeterminate-indicator {
    background-color: ${ai};
  }

  :host(${sr}) .indeterminate-indicator {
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

  :host(${be}),
  :host(${be}${Ve}) {
    background-color: ${ki};
    border-color: ${wo};
  }

  :host(${be}) {
    cursor: unset;
  }

  :host(${be}${sr}) .indeterminate-indicator {
    background-color: ${wo};
  }

  :host(${be}${Ve}) .checked-indicator {
    color: ${wo};
  }

  @media (forced-colors: active) {
    :host {
      border-color: FieldText;
    }

    :host(:not([slot='input']:focus-visible))::after {
      border-color: Canvas;
    }

    :host(:not(${be}):hover),
    :host(${Ve}:not(${be}):hover),
    :host(:not([slot='input']):focus-visible)::after {
      border-color: Highlight;
    }

    .indeterminate-indicator,
    .checked-indicator {
      color: HighlightText;
    }

    :host(${Ve}),
    :host(${sr}) .indeterminate-indicator {
      background-color: FieldText;
    }

    :host(${Ve}:not(${be}):hover),
    :host(${sr}:not(${be}):hover) .indeterminate-indicator {
      background-color: Highlight;
    }

    :host(${be}) {
      border-color: GrayText;
    }

    :host(${be}${sr}) .indeterminate-indicator {
      background-color: GrayText;
    }

    :host(${be}),
    :host(${be}${Ve}) .checked-indicator {
      color: GrayText;
    }
  }
`,ew=De.partial(`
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
`),tw=De.partial(`
    <span class="indeterminate-indicator"></span>
`);function ow(t={}){return De`
    <template
      @click="${(e,o)=>e.clickHandler(o.event)}"
      @input="${(e,o)=>e.inputHandler(o.event)}"
      @keydown="${(e,o)=>e.keydownHandler(o.event)}"
      @keyup="${(e,o)=>e.keyupHandler(o.event)}"
    >
      <slot name="checked-indicator">${Gn(t.checkedIndicator)}</slot>
      <slot name="indeterminate-indicator">${Gn(t.indeterminateIndicator)}</slot>
    </template>
  `}const nw=ow({checkedIndicator:ew,indeterminateIndicator:tw}),rw={name:W5,registry:$e.registry,styles:Z5,template:nw},Vd=class Vd extends _t{constructor(){super(...arguments),this.initialValue="on",this._keydownPressed=!1,this.dirtyChecked=!1,this.elementInternals=this.attachInternals(),this._validationFallbackMessage="",this._value=this.initialValue}get checked(){return we.track(this,"checked"),!!this._checked}set checked(e){this._checked=e,this.setFormValue(e?this.value:null),this.setValidity(),this.setAriaChecked(),ot(this.elementInternals,"checked",e),we.notify(this,"checked")}disabledChanged(e,o){this.disabled?this.removeAttribute("tabindex"):this.tabIndex=Number(this.getAttribute("tabindex")??0)<0?-1:0,this.elementInternals.ariaDisabled=this.disabled?"true":"false",ot(this.elementInternals,"disabled",this.disabled)}disabledAttributeChanged(e,o){this.disabled=!!o}initialCheckedChanged(e,o){this.dirtyChecked||(this.checked=!!o)}initialValueChanged(e,o){this._value=o}requiredChanged(e,o){this.elementInternals&&(this.setValidity(),this.elementInternals.ariaRequired=this.required?"true":"false")}get form(){return this.elementInternals.form}get labels(){return Object.freeze(Array.from(this.elementInternals.labels))}get validationMessage(){var e;if((e=this.elementInternals)!=null&&e.validationMessage)return this.elementInternals.validationMessage;if(!this._validationFallbackMessage){const o=document.createElement("input");o.type="checkbox",o.required=!0,o.checked=!1,this._validationFallbackMessage=o.validationMessage}return this._validationFallbackMessage}get validity(){return this.elementInternals.validity}get value(){return we.track(this,"value"),this._value}set value(e){this._value=e,this.elementInternals&&(this.setFormValue(e),this.setValidity()),we.notify(this,"value")}get willValidate(){return this.elementInternals.willValidate}checkValidity(){return this.elementInternals.checkValidity()}clickHandler(e){if(this.disabled)return;this.dirtyChecked=!0;const o=this.checked;return this.toggleChecked(),o!==this.checked&&(this.$emit("change"),this.$emit("input")),!0}connectedCallback(){super.connectedCallback(),this.disabled=!!this.disabledAttribute,this.setAriaChecked(),this.setValidity(),gs(this)}inputHandler(e){return this.setFormValue(this.value),this.setValidity(),!0}keydownHandler(e){if(e.key!==" ")return!0;this._keydownPressed=!0}keyupHandler(e){if(!this._keydownPressed||e.key!==" ")return!0;this._keydownPressed=!1,this.click()}formResetCallback(){this.checked=this.initialChecked??!1,this.dirtyChecked=!1,this.setValidity()}reportValidity(){return this.elementInternals.reportValidity()}setAriaChecked(e=this.checked){this.elementInternals&&(this.elementInternals.ariaChecked=e?"true":"false")}setFormValue(e,o){var n;(n=this.elementInternals)==null||n.setFormValue(e,e??o)}setCustomValidity(e){this.elementInternals.setValidity({customError:!0},e),this.setValidity()}setValidity(e,o,n){if(this.elementInternals){if(this.disabled||!this.required){this.elementInternals.setValidity({});return}this.elementInternals.setValidity({valueMissing:!!this.required&&!this.checked,...e},o??this.validationMessage,n)}}toggleChecked(e=!this.checked){this.checked=e}};Vd.formAssociated=!0;let Co=Vd;$([Oe],Co.prototype,"disabled",void 0);$([O({attribute:"disabled",mode:"boolean"})],Co.prototype,"disabledAttribute",void 0);$([O({attribute:"form"})],Co.prototype,"formAttribute",void 0);$([O({attribute:"checked",mode:"boolean"})],Co.prototype,"initialChecked",void 0);$([O({attribute:"value",mode:"fromView"})],Co.prototype,"initialValue",void 0);$([O],Co.prototype,"name",void 0);$([O({mode:"boolean"})],Co.prototype,"required",void 0);class ip extends Co{indeterminateChanged(e,o){this.setAriaChecked(),ot(this.elementInternals,"indeterminate",o)}constructor(){super(),this.elementInternals.role="checkbox"}setAriaChecked(e=this.checked){if(this.indeterminate){this.elementInternals.ariaChecked="mixed";return}super.setAriaChecked(e)}toggleChecked(e=!this.checked){this.indeterminate=!1,super.toggleChecked(e)}}$([Oe],ip.prototype,"indeterminate",void 0);const ap={horizontal:"horizontal",vertical:"vertical"},_s={separator:"separator",presentation:"presentation"},wh=ap,sw=`${$e.prefix}-divider`;class Sd extends _t{constructor(){super(...arguments),this.elementInternals=this.attachInternals()}connectedCallback(){super.connectedCallback(),this.elementInternals.role=this.role??_s.separator,this.role!==_s.presentation&&(this.elementInternals.ariaOrientation=this.orientation??wh.horizontal)}roleChanged(e,o){this.$fastController.isConnected&&(this.elementInternals.role=`${o??_s.separator}`),o===_s.presentation&&(this.elementInternals.ariaOrientation=null)}orientationChanged(e,o){this.elementInternals.ariaOrientation=this.role!==_s.presentation?o??null:null,sp(this.elementInternals,e,o,wh)}}$([O],Sd.prototype,"role",void 0);$([O],Sd.prototype,"orientation",void 0);class iw extends Sd{}const aw=ge`
  ${vt("flex")}

  :host {
    --_vertical-min-height: 10px;

    contain: content;
  }

  :host::after,
  :host::before {
    align-self: center;
    background: ${xa};
    box-sizing: border-box;
    content: '';
    display: flex;
    flex-grow: 1;
    height: ${Qe};
  }

  :host([inset]) {
    padding: 0 12px;
  }

  :host ::slotted(*) {
    color: ${os};
    font-family: ${He};
    font-size: ${co};
    font-weight: ${Xt};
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
    width: ${Qe};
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
    color: ${Ht};
  }
  :host([appearance='brand'])::before,
  :host([appearance='brand'])::after {
    background: ${V0};
  }
  :host([appearance='brand']) ::slotted(*) {
    color: ${id};
  }
  :host([appearance='subtle'])::before,
  :host([appearance='subtle'])::after {
    background: ${v2};
  }
  :host([appearance='subtle']) ::slotted(*) {
    color: ${Jt};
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
`;function lw(){return De`<slot></slot>`}const cw=lw(),dw={name:sw,registry:$e.registry,styles:aw,template:cw},lp=ge.partial`
  font-family: ${He};
  font-size: ${xo};
  line-height: ${Yo};
  font-weight: ${Xt};
`;ge.partial`
  font-family: ${He};
  font-size: ${xo};
  line-height: ${Yo};
  font-weight: ${Et};
`;ge.partial`
  font-family: ${He};
  font-size: ${xo};
  line-height: ${Yo};
  font-weight: ${fd};
`;const uw=ge.partial`
  font-family: ${He};
  font-size: ${xn};
  line-height: ${Yn};
  font-weight: ${Xt};
`,cp=ge.partial`
  font-family: ${He};
  font-size: ${co};
  line-height: ${_o};
  font-weight: ${Xt};
`;ge.partial`
  font-family: ${He};
  font-size: ${co};
  line-height: ${_o};
  font-weight: ${Et};
`;ge.partial`
  font-family: ${He};
  font-size: ${co};
  line-height: ${_o};
  font-weight: ${fd};
`;ge.partial`
  font-family: ${He};
  font-size: ${rl};
  line-height: ${pd};
  font-weight: ${Xt};
`;ge.partial`
  font-family: ${He};
  font-size: ${rl};
  line-height: ${pd};
  font-weight: ${Et};
`;ge.partial`
  font-family: ${He};
  font-size: ${ud};
  line-height: ${qy};
  font-weight: ${Et};
`;ge.partial`
  font-family: ${He};
  font-size: ${xn};
  line-height: ${Yn};
  font-weight: ${Et};
`;ge.partial`
  font-family: ${He};
  font-size: ${xn};
  line-height: ${Yn};
  font-weight: ${fd};
`;ge.partial`
  font-family: ${He};
  font-size: ${Uy};
  line-height: ${Xy};
  font-weight: ${Et};
`;ge.partial`
  font-family: ${He};
  font-size: ${Vy};
  line-height: ${Ky};
  font-weight: ${Et};
`;ge.partial`
  font-family: ${He};
  font-size: ${hd};
  line-height: ${Gy};
  font-weight: ${Et};
`;ge.partial`
  font-family: ${He};
  font-size: ${jy};
  line-height: ${Jy};
  font-weight: ${Et};
`;ge.partial`
  font-family: ${He};
  font-size: ${Wy};
  line-height: ${Yy};
  font-weight: ${Et};
`;const ql={combobox:"combobox",dropdown:"dropdown"},hw=`${$e.prefix}-dropdown`,fw=ge`
  ${vt("inline-flex")}

  :host {
    --_indicator-size: 20px;
    --_placeholder-color: ${sd};
    --_initial-display: attr(initial-display raw-string, attr(placeholder raw-string, none));

    box-sizing: border-box;
    color: ${Ht};
    cursor: pointer;
  }

  :host(${Y5}) {
    color: var(--_placeholder-color);
  }

  .control {
    --control-border-color: ${Cr};
    appearance: none;
    background-color: ${pt};
    border-radius: ${it};
    border: ${Qe} solid ${Yt};
    box-shadow: inset 0 0 0 ${Qe} var(--control-border-color);
    box-sizing: border-box;
    color: inherit;
    column-gap: ${Ot};
    display: inline-grid;
    grid-template-columns: 1fr var(--_indicator-size);
    justify-content: space-between;
    min-width: 160px;
    overflow: hidden;
    padding: ${li} ${pn};
    white-space: normal;
    position: relative;
    text-align: start;
    width: 100%;
    z-index: 1;
    ${lp}
  }

  :host([size='small']) .control {
    column-gap: ${Ot};
    padding: ${ss} ${Uo};
    ${cp}
  }

  :host([size='large']) .control {
    column-gap: ${bd};
    padding: ${Gr} ${fs};
    ${uw}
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
    color: ${Jt};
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
    height: ${Qe};
  }

  .control::after {
    background-color: ${wn};
    height: ${so};
    scale: 0 1;
    transition: scale ${md} ${wd};
  }

  /**
  * focus-ring style uses lingering :focus-within selector due to platform limitations
  * TODO: Convert selector to \`:host(:has(:focus-visible)) .control\` when browser support increases
  * ISSUE: https://issues.chromium.org/issues/40062355
  */
  :host(:where(:focus-within)) .control {
    border-radius: ${it};
    box-shadow: inset 0 0 0 1px ${W0};
    outline: ${so} solid ${Xn};
  }

  :host(:where(${J5}, :focus-within)) .control::after {
    scale: 1 1;
    transition-duration: ${sl};
    transition-timing-function: ${yd};
  }

  :host([appearance='transparent']) .control {
    --control-border-color: ${_a};
    background-color: ${ro};
    border-radius: ${nl};
  }

  .control:hover {
    --control-border-color: ${Br};
  }

  .control:hover::before {
    background-color: ${ns};
  }

  .control:hover::after {
    background-color: ${$a};
  }

  .control:active {
    --control-border-color: ${$i};
  }

  .control:active::before {
    background-color: ${rs};
  }

  .control:active::after {
    background-color: ${Sa};
  }

  :host([appearance='transparent']) .control:is(:hover, :active) {
    --control-border-color: ${_a};
  }

  :host([appearance='transparent']) .control:hover::after {
    background-color: ${wn};
  }

  :host([appearance='filled-darker']) .control {
    background-color: ${wa};
  }

  :host(:where([appearance='filled-lighter'], [appearance='filled-darker'])) .control {
    --control-border-color: ${Yt};
  }

  :host(:where([appearance='filled-lighter'], [appearance='filled-darker'])) .control:is(:hover, :active) {
    --control-border-color: ${Yt};
  }

  :host(:where([appearance='filled-lighter'], [appearance='filled-darker'])) .control::before {
    background-color: initial;
  }

  :host(:where([appearance='filled-lighter'], [appearance='filled-darker'])) .control:is(:hover, :active)::after {
    background-color: ${wn};
  }

  :host(${be}),
  :host(${be}) ::slotted(:where(button, input)) {
    cursor: not-allowed;
  }

  :host(${be}) .control::before,
  :host(${be}) .control::after {
    content: none;
  }

  :host(${be}) .control:is(*, :active, :hover),
  :host(${be}) :where(slot[name='indicator'] > *, ::slotted([slot='indicator'])) {
    --control-border-color: ${wo};
    background-color: ${ki};
    color: ${ht};
  }

  ::slotted(:not([slot]):not([popover])),
  ::slotted([popover]:not(:popover-open)) {
    display: none;
  }

  @supports not (anchor-name: --anchor) {
    :host {
      --listbox-max-height: 50vh;
      --margin-offset: calc(${Yo} + (${li} * 2) + ${Qe});
    }

    :host([size='small']) {
      --margin-offset: calc(${_o} + (${ss} * 2) + ${Qe});
    }

    :host([size='large']) {
      --margin-offset: calc(${Yn} + (${Gr} * 2) + ${Qe});
    }
  }

  @media (forced-colors: active) {
    :host(${be}) .control {
      border-color: GrayText;
    }
    :host(${be}) :where(slot[name='indicator'] > *, ::slotted([slot='indicator'])) {
      color: GrayText;
    }
  }
`,pw=De`
  <svg class="chevron-down-20-regular" aria-hidden="true" slot="indicator" viewBox="0 0 20 20" ${$t("indicator")}>
    <path
      d="M15.85 7.65a.5.5 0 0 1 0 .7l-5.46 5.49a.55.55 0 0 1-.78 0L4.15 8.35a.5.5 0 1 1 .7-.7L10 12.8l5.15-5.16a.5.5 0 0 1 .7 0"
      fill="currentColor"
    />
  </svg>
`,gw=De`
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
    ${$t("control")}
  />
`,vw=De`
  <button
    aria-activedescendant="${t=>t.activeDescendant}"
    aria-controls="${t=>{var e;return((e=t.listbox)==null?void 0:e.id)??null}}"
    aria-expanded="${t=>t.open}"
    aria-haspopup="listbox"
    role="combobox"
    ?disabled="${t=>t.disabled}"
    type="button"
    slot="control"
    ${$t("control")}
  >
    ${t=>t.displayValue}
  </button>
`;function bw(t={}){return De`
    <template
      @click="${(e,o)=>e.clickHandler(o.event)}"
      @focusout="${(e,o)=>e.focusoutHandler(o.event)}"
      @keydown="${(e,o)=>e.keydownHandler(o.event)}"
      @mousedown="${(e,o)=>e.mousedownHandler(o.event)}"
    >
      <div class="control">
        <slot name="control" ${$t("controlSlot")}></slot>
        <slot name="indicator" ${$t("indicatorSlot")}>${Gn(t.indicator)}</slot>
      </div>
      <slot @slotchange="${(e,o)=>e.slotchangeHandler(o.event)}"></slot>
    </template>
  `}const mw=bw({indicator:pw}),yw={name:hw,registry:$e.registry,styles:fw,template:mw};function kh(t,e="-listbox"){return(t==null?void 0:t.nodeType)!==Node.ELEMENT_NODE?!1:t.tagName.toLowerCase().endsWith(e)}const ww=`${$e.prefix}-listbox`;function pr(t,e="-option"){return(t==null?void 0:t.nodeType)!==Node.ELEMENT_NODE?!1:t.tagName.toLowerCase().endsWith(e)}const kw=`${$e.prefix}-option`,$h={ltr:"ltr",rtl:"rtl"},$w=t=>{var e;return((e=t.closest("[dir]"))==null?void 0:e.dir)==="rtl"?$h.rtl:$h.ltr};function Sh(t){var e;return((e=t.closest("[lang]"))==null?void 0:e.lang)??"en"}let Sw=0;function kn(t="id-"){const e=`${t}${Sw++}`;return document.getElementById(e)?kn(t):e}const an=class an extends _t{get activeDescendant(){var e;if(this.open)return(e=this.enabledOptions[this.activeIndex])==null?void 0:e.id}activeIndexChanged(e,o){var n;if(typeof o=="number"){const r=this.matches(":has(:focus-visible)")?o:-1;this.enabledOptions.forEach((s,i)=>{s.toggleAttribute("active",i===r)}),this.open&&((n=this.enabledOptions[r])==null||n.scrollIntoView({block:"nearest"}))}}controlChanged(e,o){o&&(o.id=o.id||kn("input-"))}disabledChanged(e,o){this.listbox&&kt.enqueue(()=>{this.options.forEach(n=>{n.disabled=n.disabledAttribute||this.disabled})})}get displayValue(){if(!this.$fastController.isConnected||!this.control||this.isCombobox&&this.multiple)return ot(this.elementInternals,"placeholder-shown",!1),"";this.listFormatter=this.listFormatter??new Intl.ListFormat(Sh(this),{type:"conjunction",style:"narrow"});const e=this.listFormatter.format(this.selectedOptions.map(o=>o.text));return ot(this.elementInternals,"placeholder-shown",!e),this.isCombobox?e:e||this.placeholder}listboxChanged(e,o){if(e&&we.getNotifier(this).unsubscribe(e),o){o.dropdown=this,o.popover="manual",o.tabIndex=-1;const n=we.getNotifier(this);if(n.subscribe(o),n.notify("multiple"),kt.enqueue(()=>{this.options.forEach(r=>{r.disabled=r.disabledAttribute||this.disabled,r.name=this.name}),this.enabledOptions.filter(r=>r.defaultSelected).forEach((r,s)=>{r.selected=this.multiple||s===0}),this.setValidity()}),Ba){const r=this.style.getPropertyValue("anchor-name")||kn("--dropdown-anchor-");this.style.setProperty("anchor-name",r),this.listbox.style.setProperty("position-anchor",r)}}}multipleChanged(e,o){this.elementInternals.ariaMultiSelectable=o?"true":"false",ot(this.elementInternals,"multiple",o),this.value=null}nameChanged(e,o){this.listbox&&kt.enqueue(()=>{this.options.forEach(n=>{n.name=o})})}openChanged(e,o){ot(this.elementInternals,"open",o),this.elementInternals.ariaExpanded=o?"true":"false",this.activeIndex=this.selectedIndex??-1,Ba||this.anchorPositionFallback(o)}typeChanged(e,o){this.$fastController.isConnected&&this.insertControl()}get enabledOptions(){var e;return((e=this.listbox)==null?void 0:e.enabledOptions)??Array.from(this.querySelectorAll("*")).filter(o=>pr(o)&&!o.disabled)}get freeformOption(){return this.enabledOptions.find(e=>e.freeform)}get isCombobox(){return this.type===ql.combobox}get labels(){return Object.freeze(Array.from(this.elementInternals.labels))}get options(){var e;return((e=this.listbox)==null?void 0:e.options)??Array.from(this.querySelectorAll("*")).filter(o=>pr(o))}get selectedIndex(){return this.enabledOptions.findIndex(e=>e.selected)??-1}get selectedOptions(){var e;return((e=this.listbox)==null?void 0:e.selectedOptions)??[]}get validationMessage(){if(this.elementInternals.validationMessage)return this.elementInternals.validationMessage;if(!this._validationFallbackMessage){const e=document.createElement("input");e.type="radio",e.name="validation-message-fallback",e.required=!0,e.checked=!1,this._validationFallbackMessage=e.validationMessage}return!this.disabled&&this.required&&this.listbox.selectedOptions.length===0?this._validationFallbackMessage:""}get validity(){return this.elementInternals.validity}get value(){var e;return we.notify(this,"value"),((e=this.enabledOptions.find(o=>o.selected))==null?void 0:e.value)??null}set value(e){this.multiple||(this.selectOption(this.enabledOptions.findIndex(o=>o.value===e)),we.track(this,"value"))}get willValidate(){return this.elementInternals.willValidate}changeHandler(e){if(this===e.target)return!0;const o=this.isCombobox?this.enabledOptions.findIndex(n=>n.text===this.control.value):this.enabledOptions.indexOf(e.target);return this.selectOption(o,!0),!0}checkValidity(){return this.elementInternals.checkValidity()}clickHandler(e){if(this.disabled)return;const o=e.target;if(this.focus(),(o===this.control||e.composedPath().includes(this.indicator))&&!this.isCombobox)return this.listbox.togglePopover(),!0;if(!this.open)return this.listbox.showPopover(),!0;if(pr(o)){if(o.disabled)return;this.selectOption(this.enabledOptions.indexOf(o),!0),this.multiple||(this.isCombobox&&(this.control.value=o.text,this.updateFreeformOption()),this.listbox.hidePopover())}return!0}constructor(){super(),this.activeIndex=0,this.id=kn("dropdown-"),this.required=!1,this.type=ql.dropdown,this.repositionListbox=()=>{this.frameId&&cancelAnimationFrame(this.frameId),this.frameId=requestAnimationFrame(()=>{const e=this.getBoundingClientRect(),o=window.innerWidth-e.right,n=e.left;this.listbox.style.minWidth=`${e.width}px`,this.listbox.style.top=`${e.top}px`,n+e.width>window.innerWidth||$w(this)==="rtl"&&o-e.width>0?(this.listbox.style.right=`${o}px`,this.listbox.style.left="unset"):(this.listbox.style.left=`${n}px`,this.listbox.style.right="unset")})},this.elementInternals=this.attachInternals(),this._insertingControl=!1,this.searchTimeoutMs=500,this.searchString="",this.elementInternals.role="presentation"}filterOptions(e,o=this.enabledOptions){return this.listCollator||(this.listCollator=new Intl.Collator(Sh(this),{usage:"search",sensitivity:"base"})),o.filter(n=>this.listCollator.compare(n.text.substring(0,Math.min(n.text.length,e.length)),e)===0)}focus(e){this.disabled||this.control.focus(e)}focusoutHandler(e){const o=e.relatedTarget;return this.open&&!this.contains(o)&&this.listbox.togglePopover(),!0}formResetCallback(){this.enabledOptions.forEach((e,o)=>{if(this.multiple){e.selected=!!e.defaultSelected;return}if(!e.defaultSelected){e.selected=!1;return}this.selectOption(o)}),this.setValidity()}getEnabledIndexInBounds(e,o=this.enabledOptions.length||0){return o===0?-1:(e+o)%o}inputHandler(e){this.open||this.listbox.showPopover(),this.updateFreeformOption();const o=this.control.value,n=this.enabledOptions.indexOf(this.filterOptions(o)[0]??null);return this.activeIndex=n,!0}insertControl(){var e;if(!this._insertingControl){if(this._insertingControl=!0,(e=this.controlSlot)==null||e.assignedNodes().forEach(o=>this.removeChild(o)),this.type===ql.combobox){gw.render(this,this);return}vw.render(this,this),this._insertingControl=!1}}handleSearchCharacter(e){const o=this.searchString===e.repeat(this.searchString.length);this.searchString+=e;let n=this.searchString.length>1?this.filterOptions(this.searchString):[],r=!1;if(!n.length&&o&&(n=this.filterOptions(e),r=!0),n.length){const s=this.enabledOptions[this.activeIndex],i=n.indexOf(s),a=r?n[this.getEnabledIndexInBounds(i+1,n.length)]:i>=0?s:n[0];this.activeIndex=this.enabledOptions.indexOf(a)}clearTimeout(this.searchTimeout),this.searchTimeout=setTimeout(()=>{this.searchString="",this.searchTimeout=void 0},this.searchTimeoutMs)}keydownHandler(e){var s;let o=0;switch(e.key){case"ArrowUp":{e.preventDefault(),o=-1;break}case"ArrowDown":{e.preventDefault(),o=1;break}case" ":case"Enter":case"Tab":{if(e.key===" "){if(this.isCombobox)break;e.preventDefault()}if(this.open){if(this.selectOption(this.activeIndex,!0),this.multiple)break;return this.listbox.hidePopover(),e.key==="Tab"}this.listbox.showPopover();break}case"Escape":{this.activeIndex=this.multiple?0:this.selectedIndex,this.listbox.hidePopover();break}}if(!o)return!this.isCombobox&&e.key.length===1&&e.key!==" "&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&(this.open||this.listbox.showPopover(),this.handleSearchCharacter(e.key)),!0;if(!this.open){this.listbox.showPopover();return}let n=this.activeIndex;n+=o;let r=this.getEnabledIndexInBounds(n);return r===0&&((s=this.freeformOption)!=null&&s.hidden)&&(r=this.getEnabledIndexInBounds(n+o)),this.activeIndex=r,!0}mousedownHandler(e){if(!(this.disabled||e.target===this.control&&!this.isCombobox))return!pr(e.target)}reportValidity(){return this.elementInternals.reportValidity()}selectOption(e=this.selectedIndex,o=!1){this.listbox.selectOption(e),this.control&&(this.control.value=this.displayValue),this.setValidity(),this.updateFreeformOption(),o&&this.$emit("change")}setValidity(e,o,n){if(!this.elementInternals)return;if(this.disabled||!this.required){this.elementInternals.setValidity({});return}const r=this.required&&this.listbox.selectedOptions.length===0;this.elementInternals.setValidity({valueMissing:r,...e},o??this.validationMessage,n??this.control)}slotchangeHandler(e){const o=e.target;Ca(this,()=>{const n=o.assignedElements().find(r=>kh(r));n&&(this.listbox=n)})}updateFreeformOption(e=this.control.value){if(this.freeformOption){if(e===""||this.filterOptions(e,this.enabledOptions.filter(o=>!o.freeform)).length){this.freeformOption.value="",this.freeformOption.selected=!1,this.freeformOption.hidden=!0;return}this.freeformOption.value=e,this.freeformOption.hidden=!1}}connectedCallback(){super.connectedCallback(),kt.enqueue(()=>{this.insertControl()}),gs(this)}disconnectedCallback(){var e,o;(e=an.AnchorPositionFallbackObserver)==null||e.disconnect(),(o=this.debounceController)==null||o.abort(),this.searchTimeout&&(clearTimeout(this.searchTimeout),this.searchTimeout=void 0,this.searchString=""),super.disconnectedCallback()}anchorPositionFallback(e){var o;if(an.AnchorPositionFallbackObserver||(an.AnchorPositionFallbackObserver=new IntersectionObserver(n=>{n.forEach(({boundingClientRect:r,isIntersecting:s,target:i})=>{if(kh(i)){if(r.bottom>window.innerHeight){ot(i.elementInternals,"flip-block",!0);return}r.top<0&&ot(i.elementInternals,"flip-block",!1)}})},{threshold:1})),e){this.debounceController=new AbortController,an.AnchorPositionFallbackObserver.observe(this.listbox),window.addEventListener("scroll",this.repositionListbox,{passive:!0,capture:!0,signal:this.debounceController.signal}),window.addEventListener("resize",this.repositionListbox,{passive:!0,signal:this.debounceController.signal}),this.repositionListbox();return}an.AnchorPositionFallbackObserver.unobserve(this.listbox),(o=this.debounceController)==null||o.abort(),this.frameId&&(cancelAnimationFrame(this.frameId),this.frameId=void 0)}};an.elementIdentity="dropdown",an.formAssociated=!0;let at=an;$([v0],at.prototype,"activeDescendant",null);$([Oe],at.prototype,"activeIndex",void 0);$([O({attribute:"aria-labelledby",mode:"fromView"})],at.prototype,"ariaLabelledBy",void 0);$([Oe],at.prototype,"control",void 0);$([O({mode:"boolean"})],at.prototype,"disabled",void 0);$([v0],at.prototype,"displayValue",null);$([O({attribute:"id"})],at.prototype,"id",void 0);$([Oe],at.prototype,"indicator",void 0);$([Oe],at.prototype,"indicatorSlot",void 0);$([O({attribute:"value",mode:"fromView"})],at.prototype,"initialValue",void 0);$([Oe],at.prototype,"listbox",void 0);$([O({mode:"boolean"})],at.prototype,"multiple",void 0);$([O],at.prototype,"name",void 0);$([Oe],at.prototype,"open",void 0);$([O],at.prototype,"placeholder",void 0);$([O({mode:"boolean"})],at.prototype,"required",void 0);$([O],at.prototype,"type",void 0);class xw extends at{}const _w=ge`
  ${vt("inline-flex")}

  :host {
    background-color: ${pt};
    border-radius: ${it};
    border: ${Qe} solid ${Yt};
    box-shadow: ${Q0};
    box-sizing: border-box;
    flex-direction: column;
    margin: 0;
    min-inline-size: 160px;
    padding: ${_n};
    row-gap: ${Ot};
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

    :host([popover]${X5}) {
      margin-block-start: revert;
      translate: 0 -100%;
    }
  }
`;function Cw(){return De`
    <template
      @beforetoggle="${(t,e)=>t.beforetoggleHandler(e.event)}"
      @click="${(t,e)=>t.clickHandler(e.event)}"
    >
      <slot ${$t("defaultSlot")} @slotchange="${(t,e)=>t.slotchangeHandler(e.event)}"></slot>
    </template>
  `}const Bw=Cw(),Aw={name:ww,registry:$e.registry,styles:_w,template:Bw};class vs extends _t{defaultSlotChanged(){this.slotchangeHandler()}multipleChanged(e,o){this.elementInternals.ariaMultiSelectable=o?"true":"false",ot(this.elementInternals,"multiple",o),kt.enqueue(()=>{this.options.forEach(n=>{n.multiple=!!o})})}optionsChanged(e,o){o==null||o.forEach((n,r)=>{n.elementInternals.ariaPosInSet=`${r+1}`,n.elementInternals.ariaSetSize=`${o.length}`})}beforetoggleHandler(e){if(!this.dropdown)return!0;if(this.dropdown.disabled){this.dropdown.open=!1;return}return this.dropdown.open=e.newState==="open",!0}get enabledOptions(){var e;return((e=this.options)==null?void 0:e.filter(o=>!o.disabled))??Array.from(this.querySelectorAll("*")).filter(o=>pr(o)&&!o.disabled)??[]}get selectedOptions(){var e;return((e=this.options)==null?void 0:e.filter(o=>o.selected))??[]}clickHandler(e){if(this.dropdown)return!0;const o=e.target;return pr(o)&&this.selectOption(this.enabledOptions.indexOf(o)),!0}constructor(){super(),this.elementInternals=this.attachInternals(),this.elementInternals.role="listbox"}connectedCallback(){super.connectedCallback(),Ca(this,()=>{this.id=this.id||kn("listbox-")},{shallow:!0})}handleChange(e,o){if(o==="multiple"){this.multiple=e.multiple;return}}selectOption(e=this.selectedIndex){let o=this.selectedIndex;if(!this.multiple)this.enabledOptions.forEach((n,r)=>{const s=r===e;n.selected=s,s&&(o=r)});else{const n=this.enabledOptions[e];n&&(n.selected=!n.selected),o=e}this.selectedIndex=o}slotchangeHandler(e){Ca(this,()=>{if(this.defaultSlot){const o=this.defaultSlot.assignedElements().filter(n=>pr(n));this.options=o}})}}$([Oe],vs.prototype,"defaultSlot",void 0);$([Oe],vs.prototype,"multiple",void 0);$([Oe],vs.prototype,"options",void 0);$([Oe],vs.prototype,"selectedIndex",void 0);$([Oe],vs.prototype,"dropdown",void 0);var Cs={AUTHOR_TABINDEX:"data-fg-ati"},Pw={NONE:"none"};function Gl(t,e){return t.contains(e)}function Iw(){var t,e;return"focusgroup"in(((t=globalThis==null?void 0:globalThis.HTMLElement)==null?void 0:t.prototype)??{})||"focusGroup"in(((e=globalThis==null?void 0:globalThis.HTMLElement)==null?void 0:e.prototype)??{})}function Tw(t,e,o){const n="forward",r="backward",s="block",i="inline";if(Nw(t.composedPath()[0]))return t.key==="Tab"?t.shiftKey?r:n:null;if(t.shiftKey||t.ctrlKey||t.metaKey)return null;const{writingMode:a,direction:l}=window.getComputedStyle(e),d=!a.startsWith("horizontal-"),c=l==="rtl",p=d?s:i,v=d?i:s,k=d?a.endsWith("-rl")!==c:c,B=d&&c,N={ArrowUp:{axis:v,dir:B?n:r},ArrowDown:{axis:v,dir:B?r:n},ArrowLeft:{axis:p,dir:k?n:r},ArrowRight:{axis:p,dir:k?r:n},Home:{dir:"start"},End:{dir:"end"}}[t.key];return!N||o&&N.axis&&N.axis!==o?null:N.dir}function Nw(t){return(t==null?void 0:t.nodeType)===Node.ELEMENT_NODE&&(["INPUT","TEXTAREA","SELECT"].includes(t.nodeName)&&!["checkbox","radio"].includes(t.getAttribute("type"))||t.isContentEditable||["AUDIO","VIDEO"].includes(t.nodeName)&&t.hasAttribute("controls")||["IFRAME","OBJECT"].includes(t.nodeName))}globalThis.__FOCUSGROUP_POLYFILL__??(globalThis.__FOCUSGROUP_POLYFILL__={o:new Set,b:!1});var Fw=globalThis.__FOCUSGROUP_POLYFILL__,Ow=Fw.o;function Kl(){for(const t of Ow)t.takeRecords()}var st,Ee,cn,pi,Jr,gr,eo,bt,dn,vr,gi,Yr,Qr,Ne,wc,kc,$c,dp,up,hp,Sc,ar,xc,Fh,Ew=(Fh=class{constructor(t,e,o={}){At(this,Ne);At(this,st);At(this,Ee);At(this,cn,null);At(this,pi);At(this,Jr,!1);At(this,gr,!0);At(this,eo);At(this,bt,null);At(this,dn,!1);At(this,vr,null);At(this,gi,new AbortController);At(this,Yr);At(this,Qr);var r;if(Iw()||!t)return;et(this,st,t),et(this,Ee,e),et(this,Yr,o.decorateOwner),et(this,Qr,o.decorateItem),rt(this,Ne,wc).call(this,o.definition),(r=q(this,Yr))==null||r.call(this,q(this,st),q(this,cn)),rt(this,Ne,kc).call(this);const n={signal:q(this,gi).signal};q(this,st).addEventListener("keydown",rt(this,Ne,dp).bind(this),n),q(this,st).addEventListener("focusin",rt(this,Ne,up).bind(this),n),q(this,st).addEventListener("focusout",rt(this,Ne,hp).bind(this),n)}disconnect(){var t,e;rt(this,Ne,ar).call(this),q(this,gi).abort(),(e=(t=q(this,Ee))==null?void 0:t.disconnect)==null||e.call(t),et(this,st,null)}update(t={}){var e;if(q(this,st)){if(t.definition!==void 0&&(rt(this,Ne,wc).call(this,t.definition),(e=q(this,Yr))==null||e.call(this,q(this,st),q(this,cn))),t.authorTabindexChanges)for(const o of t.authorTabindexChanges)o.setAttribute(Cs.AUTHOR_TABINDEX,o.getAttribute("tabindex")??"none");rt(this,Ne,$c).call(this),rt(this,Ne,kc).call(this)}}},st=new WeakMap,Ee=new WeakMap,cn=new WeakMap,pi=new WeakMap,Jr=new WeakMap,gr=new WeakMap,eo=new WeakMap,bt=new WeakMap,dn=new WeakMap,vr=new WeakMap,gi=new WeakMap,Yr=new WeakMap,Qr=new WeakMap,Ne=new WeakSet,wc=function(t){et(this,cn,(t==null?void 0:t.behavior)??null),et(this,Jr,(t==null?void 0:t.wrap)??!1),et(this,pi,t==null?void 0:t.axis),et(this,gr,(t==null?void 0:t.memory)??!0),q(this,gr)||et(this,bt,null)},kc=function(){var e,o,n,r,s,i,a,l,d,c;if(!q(this,cn)||q(this,cn)===Pw.NONE){rt(this,Ne,$c).call(this);return}(o=(e=q(this,Ee)).decorate)==null||o.call(e);for(const{element:p,segmentBoundary:v}of q(this,Ee).items())(n=q(this,Qr))==null||n.call(this,p,q(this,cn)),p.setAttribute(Cs.AUTHOR_TABINDEX,p.getAttribute("tabindex")??"none"),p.tabIndex=v?0:-1;(!((r=q(this,bt))!=null&&r.isConnected)||!(((i=(s=q(this,Ee)).isItem)==null?void 0:i.call(s,q(this,bt)))??q(this,Ee).contains(q(this,bt))))&&et(this,bt,null);const t=q(this,bt)??q(this,Ee).start??((l=(a=q(this,Ee)).first)==null?void 0:l.call(a))??null;t&&(t.tabIndex=0,et(this,eo,t),rt(this,Ne,ar).call(this),rt(this,Ne,Sc).call(this,t)),(c=(d=q(this,Ee)).flush)==null||c.call(d)},$c=function(){var e,o,n,r,s;rt(this,Ne,ar).call(this);let t=!1;for(const{element:i}of q(this,Ee).items()){t=!0,(e=q(this,Qr))==null||e.call(this,i,null);const a=i.getAttribute(Cs.AUTHOR_TABINDEX);a&&(a==="none"?i.removeAttribute("tabindex"):i.setAttribute("tabindex",a),i.removeAttribute(Cs.AUTHOR_TABINDEX))}(n=(o=q(this,Ee)).undecorate)==null||n.call(o),t&&((s=(r=q(this,Ee)).flush)==null||s.call(r))},dp=function(t){const e=t.composedPath()[0];if(t.defaultPrevented||e===q(this,st)||!q(this,Ee).contains(e))return;let o;switch(Tw(t,e,q(this,pi))){case"start":o=q(this,Ee).first();break;case"end":o=q(this,Ee).last();break;case"forward":o=q(this,Ee).next(e),!o&&q(this,Jr)&&(o=q(this,Ee).first());break;case"backward":o=q(this,Ee).previous(e),!o&&q(this,Jr)&&(o=q(this,Ee).last());break}o&&o!==e&&(rt(this,Ne,xc).call(this,e,o,!0),et(this,bt,o),t.preventDefault())},up=function(t){const e=t.composedPath()[0];if(e===q(this,st)&&q(this,dn)&&(!t.relatedTarget||!Gl(q(this,st),t.relatedTarget))){const n=q(this,bt)||q(this,eo);rt(this,Ne,ar).call(this),n&&n.focus(),t.stopPropagation();return}if(!q(this,Ee).contains(e))return;q(this,dn)&&rt(this,Ne,ar).call(this);const o=q(this,bt);if(et(this,bt,e),o!==e&&e.tabIndex<0){const n=o??q(this,eo);n&&rt(this,Ne,xc).call(this,n,e)}},hp=function(t){var n,r,s,i;if(!t.relatedTarget||!Gl(q(this,st),t.relatedTarget)){const a=q(this,gr)?q(this,bt)||q(this,eo):q(this,eo);a&&rt(this,Ne,Sc).call(this,a)}if(t.relatedTarget&&Gl(q(this,st),t.relatedTarget)||q(this,gr)||!q(this,eo))return;const e=q(this,bt);et(this,bt,null);const o=q(this,Ee).start??((r=(n=q(this,Ee)).first)==null?void 0:r.call(n))??null;if(e!==q(this,eo)||o!==q(this,eo)){for(const{element:a,segmentBoundary:l}of q(this,Ee).items())a.tabIndex=l?0:-1;o&&(o.tabIndex=0,et(this,eo,o)),(i=(s=q(this,Ee)).flush)==null||i.call(s)}},Sc=function(t){const e=(t.assignedSlot??t).getRootNode(),o=e instanceof ShadowRoot&&e.host.hasAttribute(Cs.AUTHOR_TABINDEX);q(this,dn)||!o||(et(this,vr,q(this,st).getAttribute("tabindex")),q(this,st).tabIndex=0,et(this,dn,!0),Kl())},ar=function(){var t,e;q(this,dn)&&(q(this,vr)!==null?q(this,st).setAttribute("tabindex",q(this,vr)):q(this,st).removeAttribute("tabindex"),et(this,dn,!1),et(this,vr,null),(e=(t=q(this,Ee)).flush)==null||e.call(t),Kl())},xc=function(t,e,o=!1){var n,r;e.tabIndex=0,o&&e.focus(),t.tabIndex=((r=(n=q(this,Ee)).sameSegment)==null?void 0:r.call(n,t,e))??!0?-1:0,rt(this,Ne,ar).call(this),Kl()},Fh);class zw{constructor(e,o){this.getItems=e,this.getStart=o}get start(){var e;return((e=this.getStart)==null?void 0:e.call(this))??null}first(){return this.getItems()[0]??null}last(){const e=this.getItems();return e[e.length-1]??null}next(e){const o=this.getItems(),n=o.indexOf(e);return n===-1?null:o[n+1]??null}previous(e){const o=this.getItems(),n=o.indexOf(e);return n<=0?null:o[n-1]??null}*items(){for(const e of this.getItems())yield{element:e}}contains(e){return this.getItems().includes(e)}}const Mw=ge`
  ${vt("inline-grid")}

  :host {
    -webkit-tap-highlight-color: transparent;
    ${lp}
    align-items: center;
    background-color: ${pt};
    border-radius: ${it};
    box-sizing: border-box;
    color: ${os};
    column-gap: ${_n};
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
    background-color: ${ad};
    color: ${nd};
  }

  :host(:active) {
    background-color: ${ld};
    color: ${rd};
  }

  :host(${be}) {
    background-color: ${pt};
    color: ${ht};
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

  :host(${Wl}) :is(slot[name='checked-indicator'] > *, ::slotted([slot='checked-indicator'])) {
    visibility: visible;
  }

  :host(${Lr}) .checkmark-16-filled,
  :host(:not(${Lr})) .checkmark-12-regular {
    display: none;
  }

  :host(${Lr}) .checkmark-12-regular {
    background-color: ${pt};
    border-radius: ${Ar};
    border: ${Qe} solid ${Kn};
    box-sizing: border-box;
    cursor: pointer;
    fill: transparent;
    position: relative;
    visibility: visible;
    width: 16px;
  }

  :host(${Lr}${Wl}) .checkmark-12-regular {
    background-color: ${ai};
    border-color: ${wn};
    fill: ${hs};
  }

  :host(${be}${Lr}) .checkmark-12-regular {
    border-color: ${wo};
  }

  :host(${be}${Lr}${Wl}) .checkmark-12-regular {
    background-color: ${ki};
  }

  :host([active]) {
    border: ${so} solid ${Xn};
  }

  @supports (selector(:host(:has(*)))) {
    :host(:has([slot='start']:not([size='16']))) {
      column-gap: ${Uo};
    }
  }

  :host(${K5}) {
    column-gap: ${Uo};
    grid-template-areas:
      'indicator start content'
      'indicator start description';
  }

  ::slotted([slot='description']) {
    color: ${Jt};
    grid-area: description;
    ${cp}
  }

  @media (forced-colors: active) {
    :host(${be}) {
      color: GrayText;
    }
  }
`,Lw=De.partial(`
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
`);function Hw(t={}){return De`
    <slot name="checked-indicator">${Gn(t.checkedIndicator)}</slot>
    ${wi(t)}
    <div class="content" part="content">
      <slot ${qn({property:"freeformOutputs",filter:l1("output")})}></slot>
    </div>
    <div class="description" part="description">
      <slot name="description" ${qn("descriptionSlot")}></slot>
    </div>
  `}const Dw=Hw({checkedIndicator:Lw}),Rw={name:kw,registry:$e.registry,styles:Mw,template:Dw},Ud=class Ud extends _t{currentSelectedChanged(e,o){this.selected=!!o}defaultSelectedChanged(e,o){this.selected=!!o}descriptionSlotChanged(e,o){ot(this.elementInternals,"description",!!(o!=null&&o.length))}disabledChanged(e,o){this.elementInternals.ariaDisabled=this.disabled?"true":"false",ot(this.elementInternals,"disabled",this.disabled),this.setFormValue(!this.disabled&&this.selected?this.value:null)}disabledAttributeChanged(e,o){this.disabled=!!o}initialValueChanged(e,o){this._value=o}multipleChanged(e,o){ot(this.elementInternals,"multiple",o),this.selected=!1}get form(){return this.elementInternals.form}get labels(){return Object.freeze(Array.from(this.elementInternals.labels))}get selected(){return we.track(this,"selected"),!!this.currentSelected}set selected(e){this.currentSelected=e,kt.enqueue(()=>{this.elementInternals&&(this.setFormValue(e?this.value:null),this.elementInternals.ariaSelected=e?"true":"false",ot(this.elementInternals,"selected",e))}),we.notify(this,"selected")}get text(){var e;return this.freeform?this.value.replace(/\s+/g," ").trim():((e=this.textAttribute??this.textContent)==null?void 0:e.replace(/\s+/g," ").trim())??""}get value(){return we.track(this,"value"),this._value??this.text}set value(e){var o;this._value=e,this.$fastController.isConnected&&(this.setFormValue(this.selected?e:null),(o=this.freeformOutputs)==null||o.forEach(n=>{n.value=e}),we.notify(this,"value"))}connectedCallback(){super.connectedCallback(),this.freeform&&(this.value="",this.hidden=!0,this.selected=!1)}constructor(){super(),this.id=kn("option-"),this.initialValue="",this.multiple=!1,this.elementInternals=this.attachInternals(),this._value=this.initialValue,this.elementInternals.role="option"}setFormValue(e,o){if(this.disabled){this.elementInternals.setFormValue(null);return}this.elementInternals.setFormValue(e,e??o)}toggleSelected(e=!this.selected){this.selected=e}};Ud.formAssociated=!0;let xt=Ud;$([O({attribute:"current-selected",mode:"boolean"})],xt.prototype,"currentSelected",void 0);$([O({attribute:"selected",mode:"boolean"})],xt.prototype,"defaultSelected",void 0);$([Oe],xt.prototype,"descriptionSlot",void 0);$([Oe],xt.prototype,"disabled",void 0);$([O({attribute:"disabled",mode:"boolean"})],xt.prototype,"disabledAttribute",void 0);$([O({attribute:"form"})],xt.prototype,"formAttribute",void 0);$([O({mode:"boolean"})],xt.prototype,"freeform",void 0);$([O({attribute:"id"})],xt.prototype,"id",void 0);$([O({attribute:"value",mode:"fromView"})],xt.prototype,"initialValue",void 0);$([Oe],xt.prototype,"multiple",void 0);$([O],xt.prototype,"name",void 0);$([Oe],xt.prototype,"start",void 0);$([O({attribute:"text",mode:"fromView"})],xt.prototype,"textAttribute",void 0);const Vw=`${$e.prefix}-progress-bar`,Uw=ge`
  ${vt("block")}

  :host {
    width: 100%;
    height: 2px;
    overflow-x: hidden;
    background-color: ${Qi};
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
    border-radius: ${nl};
  }

  .indicator {
    background-color: ${ai};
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
      ${Qi} 0%,
      ${ro} 50%,
      ${Qi} 100%
    );
    animation-name: indeterminate;
    animation-duration: 3s;
    animation-timing-function: linear;
    animation-iteration-count: infinite;
  }

  :host([validation-state='error']) .indicator {
    background-color: ${q0};
  }

  :host([validation-state='warning']) .indicator {
    background-color: ${X0};
  }

  :host([validation-state='success']) .indicator {
    background-color: ${K0};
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
`;function jw(){return De` <div class="indicator" part="indicator" ${$t("indicator")}></div> `}const Ww=jw(),qw={name:Vw,registry:$e.registry,styles:Uw,template:Ww};class Si extends _t{indicatorChanged(){this.setIndicatorWidth()}valueChanged(e,o){this.elementInternals&&(this.elementInternals.ariaValueNow=typeof o=="number"?`${o}`:null),this.setIndicatorWidth()}minChanged(e,o){this.elementInternals&&(this.elementInternals.ariaValueMin=typeof o=="number"?`${o}`:null),this.setIndicatorWidth()}maxChanged(e,o){this.elementInternals&&(this.elementInternals.ariaValueMax=typeof o=="number"?`${o}`:null),this.setIndicatorWidth()}constructor(){super(),this.elementInternals=this.attachInternals(),this.elementInternals.role="progressbar"}setIndicatorWidth(){CSS.supports("width: attr(value type(<number>))")||kt.enqueue(()=>{var i,a;if(typeof this.value!="number"){(i=this.indicator)==null||i.style.removeProperty("width");return}const e=this.min??0,o=this.max??100,n=this.value??0,r=o-e,s=r===0?0:Math.fround((n-e)/r*100);(a=this.indicator)==null||a.style.setProperty("width",`${s}%`)})}}$([Oe],Si.prototype,"indicator",void 0);$([O({converter:Zo})],Si.prototype,"value",void 0);$([O({converter:Zo})],Si.prototype,"min",void 0);$([O({converter:Zo})],Si.prototype,"max",void 0);class Gw extends Si{}class Kw extends _t{constructor(){super(),this.elementInternals=this.attachInternals(),this.elementInternals.role="progressbar"}}class Xw extends Kw{}const Jw=`${$e.prefix}-spinner`,Yw=De`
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
`,Qw=ge`
  ${vt("inline-flex")}

  :host {
    --duration: 1.5s;
    --indicatorSize: ${oo};
    --size: 32px;
    height: var(--size);
    width: var(--size);
    contain: strict;
    content-visibility: auto;
  }

  :host([size='tiny']) {
    --indicatorSize: ${so};
    --size: 20px;
  }
  :host([size='extra-small']) {
    --indicatorSize: ${so};
    --size: 24px;
  }
  :host([size='small']) {
    --indicatorSize: ${so};
    --size: 28px;
  }
  :host([size='large']) {
    --indicatorSize: ${oo};
    --size: 36px;
  }
  :host([size='extra-large']) {
    --indicatorSize: ${oo};
    --size: 40px;
  }
  :host([size='huge']) {
    --indicatorSize: ${mc};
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
    animation: none var(--duration) infinite ${kd};
  }

  .progress {
    animation-timing-function: linear;
    animation-name: spin-linear;
  }

  .background {
    border: var(--indicatorSize) solid ${U0};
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
    color: ${V0};
    box-sizing: border-box;
    border-radius: 50%;
    border: var(--indicatorSize) solid transparent;
    border-block-start-color: currentcolor;
    border-right-color: currentcolor;
  }

  :host([appearance='inverted']) .indicator {
    color: ${b2};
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
`,Zw={name:Jw,registry:$e.registry,styles:Qw,template:Yw},ek=`${$e.prefix}-switch`,tk=ge`
  ${vt("inline-flex")}

  :host {
    box-sizing: border-box;
    align-items: center;
    flex-direction: row;
    outline: none;
    user-select: none;
    contain: content;
    padding: 0 ${Ot};
    width: 40px;
    height: 20px;
    background-color: ${ro};
    border: 1px solid ${Kn};
    border-radius: ${Jo};
  }

  :host(:enabled) {
    cursor: pointer;
  }

  :host(:hover) {
    background: none;
    border-color: ${ns};
  }
  :host(:active) {
    border-color: ${rs};
  }
  :host(${be}),
  :host([readonly]) {
    border: 1px solid ${wo};
    background-color: none;
    pointer: default;
  }
  :host(${Ve}) {
    background: ${ai};
    border-color: ${ai};
  }
  :host(${Ve}:hover) {
    background: ${$a};
    border-color: ${$a};
  }
  :host(${Ve}:active) {
    background: ${Sa};
    border-color: ${Sa};
  }
  :host(${Ve}${be}) {
    background: ${ki};
    border-color: ${wo};
  }
  .checked-indicator {
    height: 14px;
    width: 14px;
    border-radius: 50%;
    margin-inline-start: 0;
    background-color: ${Jt};
    transition-duration: ${sl};
    transition-timing-function: ${kd};
    transition-property: margin-inline-start;
  }
  :host(${Ve}) .checked-indicator {
    background-color: ${hs};
    margin-inline-start: calc(100% - 14px);
  }
  :host(${Ve}:hover) .checked-indicator {
    background: ${r2};
  }
  :host(${Ve}:active) .checked-indicator {
    background: ${s2};
  }
  :host(:hover) .checked-indicator {
    background-color: ${X1};
  }
  :host(:active) .checked-indicator {
    background-color: ${J1};
  }
  :host(${be}) .checked-indicator,
  :host([readonly]) .checked-indicator {
    background: ${ht};
  }
  :host(${Ve}${be}) .checked-indicator {
    background: ${ht};
  }

  :host(:focus-visible) {
    outline: none;
  }

  :host(:not([slot='input']):focus-visible) {
    border-color: ${Yt};
    outline: ${so} solid ${Yt};
    outline-offset: 1px;
    box-shadow: ${vd}, 0 0 0 2px ${Xn};
  }

  @media (forced-colors: active) {
    :host {
      border-color: InactiveBorder;
    }
    :host(${Ve}),
    :host(${Ve}:active),
    :host(${Ve}:hover) {
      background: Highlight;
      border-color: Highlight;
    }
    .checked-indicator,
    :host(:hover) .checked-indicator,
    :host(:active) .checked-indicator {
      background-color: CanvasText;
    }
    :host(${Ve}) .checked-indicator,
    :host(${Ve}:hover) .checked-indicator,
    :host(${Ve}:active) .checked-indicator {
      background-color: HighlightText;
    }
    :host(${be}) .checked-indicator,
    :host(${Ve}${be}) .checked-indicator {
      background-color: GrayText;
    }
  }
`;function ok(t={}){return De`
    <template
      @click="${(e,o)=>e.clickHandler(o.event)}"
      @input="${(e,o)=>e.inputHandler(o.event)}"
      @keydown="${(e,o)=>e.keydownHandler(o.event)}"
      @keyup="${(e,o)=>e.keyupHandler(o.event)}"
    >
      <slot name="switch">${Gn(t.switch)}</slot>
    </template>
  `}const nk=ok({switch:'<span class="checked-indicator" part="checked-indicator"></span>'}),rk={name:ek,registry:$e.registry,styles:tk,template:nk};class sk extends Co{constructor(){super(),this.elementInternals.role="switch"}}function Bs(t,e="-tab"){return(t==null?void 0:t.nodeType)!==Node.ELEMENT_NODE?!1:t.tagName.toLowerCase().endsWith(e)}const ik=`${$e.prefix}-tab`,ak=ge`
  ${vt("inline-flex")}

  :host {
    position: relative;
    flex-direction: row;
    align-items: center;
    cursor: pointer;
    box-sizing: border-box;
    justify-content: center;
    line-height: ${Yo};
    font-family: ${He};
    font-size: ${xo};
    color: ${os};
    fill: currentcolor;
    grid-row: 1;
    padding: ${fs} ${pn};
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
    color: ${Ht};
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
    background-color: ${ht};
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
    fill: ${ht};
    color: ${ht};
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
    outline: 1px solid ${W0};
  }

  @media (forced-colors: active) {
    :host([aria-selected='true'])::after {
      background-color: Highlight;
    }
  }
`;function lk(t={}){return De`
    <template>
      ${wi(t)}
      <span class="tab-content"><slot></slot></span>
      ${tl(t)}
    </template>
  `}const ck=lk({}),dk={name:ik,registry:$e.registry,styles:ak,template:ck};class xd extends _t{disabledChanged(e,o){this.setDisabledSideEffect(o)}constructor(){super(),this.elementInternals=this.attachInternals(),this.elementInternals.role="tab"}connectedCallback(){super.connectedCallback(),this.slot||(this.slot="tab"),this.role??(this.role="tab"),this.setDisabledSideEffect(this.disabled),this.styles&&this.$fastController.removeStyles(this.styles),this.styles=ge`
      :host {
        --textContent: '${this.textContent}';
      }
    `,this.$fastController.addStyles(this.styles),gs(this)}setDisabledSideEffect(e){e?this.setAttribute("aria-disabled","true"):this.removeAttribute("aria-disabled"),this.tabIndex=e&&this.getAttribute("aria-selected")!=="true"?-1:0}}$([O({mode:"boolean"})],xd.prototype,"disabled",void 0);ol(xd,el);const Vi=ap,uk=`${$e.prefix}-tablist`,hk=ge`
  ${vt("flex")}

  :host {
    --tabPaddingInline: ${pn};
    --tabPaddingBlock: ${fs};
    --tabIndicatorInsetInline: var(--tabPaddingInline);
    --tabIndicatorInsetBlock: 0;
    box-sizing: border-box;
    color: ${os};
    flex-direction: row;
    position: relative;
  }

  :host([size='small']) {
    --tabPaddingBlock: ${li};
    --tabPaddingInline: ${Uo};
  }

  :host([size='large']) {
    --tabPaddingBlock: ${n5};
    --tabPaddingInline: ${pn};
  }

  :host([orientation='vertical']) {
    --tabPaddingBlock: ${Gr};
    --tabIndicatorInsetBlock: ${Gr};
    --_col-start-width: 0px;
    display: grid;
    grid-template-columns: ${pn} var(--_col-start-width) 1fr auto ${pn};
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
    --tabPaddingBlock: ${t5};
    --tabIndicatorInsetBlock: ${li};
  }

  :host([orientation='vertical'][size='large']) {
    --tabPaddingBlock: ${Gr};
    --tabIndicatorInsetBlock: ${o5};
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
    height: ${oo};
    margin-block-start: auto;
  }

  :host([orientation='vertical']) ::slotted([slot='tab'])::after {
    width: ${oo};
    height: unset;
    margin-block-start: unset;
  }

  /* ::before adds a secondary indicator placeholder that appears right after click on the active tab */
  :host ::slotted([slot='tab'])::before {
    height: ${oo};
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
    background-color: ${ht};
  }

  :host ::slotted([slot='tab'][aria-selected='false']:hover)::after {
    height: ${oo};
    margin-block-start: auto;
    transform-origin: left;
  }

  :host([orientation='vertical']) ::slotted([slot='tab'])::before,
  :host([orientation='vertical']) ::slotted([slot='tab'][aria-selected='false']:hover)::after {
    height: unset;
    width: ${oo};
    margin-inline-end: auto;
    transform-origin: top;
  }

  :host([size='small']) ::slotted([slot='tab']) {
    font-size: ${xo};
    line-height: ${Yo};
  }

  :host([size='large']) ::slotted([slot='tab']) {
    font-size: ${xn};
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
    color: ${ht};
  }

  :host([disabled]) ::slotted([slot='tab']) {
    pointer-events: none;
    cursor: not-allowed;
    color: ${ht};
  }

  :host([disabled]) ::slotted([slot='tab']:after) {
    background-color: ${ht};
  }

  :host([disabled]) ::slotted([slot='tab'][aria-selected='true'])::after {
    background-color: ${ht};
  }

  :host([disabled]) ::slotted([slot='tab']:hover):before {
    content: unset;
  }

  :host([appearance='subtle']) ::slotted([slot='tab']:hover) {
    background-color: ${cd};
    color: ${z0};
    fill: ${n2};
  }

  :host([appearance='subtle']) ::slotted([slot='tab']:active) {
    background-color: ${ka};
    fill: ${ka};
    color: ${Ht};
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
      transition-duration: ${r5};
      transition-timing-function: ${s5};
      z-index: 3;

      /* These styles should be in sync with tab.styles.ts’s :host::after */
      border-radius: ${Jo};
      width: calc(anchor-size() - var(--tabIndicatorInsetInline) * 2);
      height: ${oo};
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
      width: ${oo};
      height: calc(anchor-size() - var(--tabIndicatorInsetBlock) * 2);
    }

    :host([disabled])::after {
      background-color: ${ht};
    }
  }
`,fk=De`
  <template
    @click="${(t,e)=>t.handleClick(e.event)}"
    @focusin="${(t,e)=>t.handleFocusIn(e.event)}"
  >
    <slot name="tab" ${qn("slottedTabs")}></slot>
  </template>
`,pk={name:uk,registry:$e.registry,styles:hk,template:fk};class bs extends _t{disabledChanged(e,o){this.elementInternals&&ot(this.elementInternals,"disabled",o),this.setTabs({forceDisabled:!0})}orientationChanged(e,o){this.elementInternals&&(this.elementInternals.ariaOrientation=o??Vi.horizontal,sp(this.elementInternals,e,o,Vi)),this.setTabs()}activeidChanged(e,o){var n;((n=this.tabs)==null?void 0:n.length)>0&&this.changeTab(e,o)}slottedTabsChanged(e,o){this.tabs=(o==null?void 0:o.filter(n=>Bs(n)))??[]}tabsChanged(e,o){var n;((n=this.tabs)==null?void 0:n.length)>0&&this.setTabs({connectToPanel:!0})}setTabs({connectToPanel:e=!1,forceDisabled:o=!1}={}){if(!this.tabs)return;const n=this.getRootNode();let r="";for(const s of this.tabs){if(s.slot!=="tab")continue;s.id||(s.id=kn("tab-")),o?s.disabled=this.disabled:s.disabled=s.disabled||this.disabled,!r&&!s.disabled&&(r=s.id);const i=this.activeid===s.id;if(s.toggleAttribute("focusgroupstart",i),s.setAttribute("aria-selected",i.toString()),e){const a=s.getAttribute("aria-controls")??"",l=n.getElementById(a);a&&l&&(l.role??(l.role="tabpanel"),l.hidden=this.activeid!==s.id,this.tabPanelMap.set(s,l))}}this.disabled||(this.activeid?this.changeTab(void 0,this.activeid):r&&(this.activeid=r))}handleFocusIn(e){const o=e.target;!Bs(o)||o.disabled||(this.activeid=o.id)}handleClick(e){if(e.isTrusted)return;const o=e.target;!Bs(o)||o.disabled||(this.activeid=o.id)}changeTab(e,o){const n=this.getRootNode(),r=e?n.getElementById(e):null,s=n.getElementById(o);if(!Bs(s)||s.disabled||!this.contains(s))return;if(r){r.setAttribute("aria-selected","false"),Bs(r)&&r.disabled&&(r.tabIndex=-1);const a=this.tabPanelMap.get(r);a&&(a.hidden=!0)}s.setAttribute("aria-selected","true");const i=this.tabPanelMap.get(s);i&&(i.hidden=!1),this.activetab=s,this.change()}constructor(){super(),this.elementInternals=this.attachInternals(),this.disabled=!1,this.orientation=Vi.horizontal,this.tabs=[],this.tabPanelMap=new WeakMap,this.change=()=>{this.$emit("change",this.activetab)},this.elementInternals.role="tablist",this.elementInternals.ariaOrientation=this.orientation??Vi.horizontal}connectedCallback(){super.connectedCallback(),this.role??(this.role="tablist"),this.hasAttribute("focusgroup")||this.setAttribute("focusgroup","tablist inline block"),Ca(this,()=>{this.setTabs()},{shallow:!0})}}$([O({mode:"boolean"})],bs.prototype,"disabled",void 0);$([O],bs.prototype,"orientation",void 0);$([O],bs.prototype,"activeid",void 0);$([Oe],bs.prototype,"slottedTabs",void 0);$([Oe],bs.prototype,"tabs",void 0);class gk extends bs{disconnectedCallback(){var e;(e=this.fg)==null||e.disconnect(),super.disconnectedCallback()}tabsChanged(e,o){super.tabsChanged(e,o),this.fgItems??(this.fgItems=new zw(()=>{var n;return((n=this.tabs)==null?void 0:n.filter(r=>(r.getAttribute("aria-selected")==="true"||!r.disabled)&&!r.hidden))??[]},()=>this.activetab??null)),this.fg?this.fg.update():this.fg=new Ew(this,this.fgItems,{definition:{behavior:"tablist",axis:void 0,memory:!1,wrap:!0}})}}const vk=`${$e.prefix}-textarea`,bk=ge`
  ${vt("inline-block")}

  :host {
    /* typography */
    --font-size: ${xo};
    --line-height: ${Yo};

    /* layout */
    --padding-inline: ${pn};
    --padding-block: ${li};
    --min-block-size: 52px;
    --block-size: var(--min-block-size);
    --inline-size: 18rem;
    --border-width: ${Qe};
    --control-padding-inline: ${Ot};

    /* colors */
    --color: ${Ht};
    --background-color: ${pt};
    --border-color: ${Cr};
    --border-block-end-color: ${Kn};
    --placeholder-color: ${sd};
    --focus-indicator-color: ${wn};

    /* elevations */
    --box-shadow: none;

    /* others */
    --contain-size: size;
    --resize: none;

    color: var(--color);
    font-family: ${He};
    font-size: var(--font-size);
    font-weight: ${Xt};
    line-height: var(--line-height);
    position: relative;
  }

  :host(:hover) {
    --border-color: ${Br};
    --border-block-end-color: ${ns};
  }

  :host(:active) {
    --border-color: ${$i};
    --border-block-end-color: ${rs};
  }

  :host(:focus-within) {
    outline: none;
  }

  :host([block]:not([hidden])) {
    display: block;
  }

  :host([size='small']) {
    --font-size: ${co};
    --line-height: ${_o};
    --min-block-size: 40px;
    --padding-block: ${ss};
    --padding-inline: ${Uo};
    --control-padding-inline: ${Ot};
  }

  :host([size='large']) {
    --font-size: ${xn};
    --line-height: ${Yn};
    --min-block-size: 64px;
    --padding-block: ${Gr};
    --padding-inline: ${fs};
    --control-padding-inline: ${Uo};
  }

  :host([resize='both']:not(${be})) {
    --resize: both;
  }

  :host([resize='horizontal']:not(${be})) {
    --resize: horizontal;
  }

  :host([resize='vertical']:not(${be})) {
    --resize: vertical;
  }

  :host([auto-resize]) {
    --block-size: auto;
    --contain-size: inline-size;
  }

  :host([appearance='filled-darker']) {
    --background-color: ${wa};
    --border-color: var(--background-color);
    --border-block-end-color: var(--border-color);
  }

  :host([appearance='filled-lighter']) {
    --border-color: var(--background-color);
    --border-block-end-color: var(--border-color);
  }

  :host([appearance='filled-darker'][display-shadow]),
  :host([appearance='filled-lighter'][display-shadow]) {
    --box-shadow: ${gd};
  }

  :host(${Q5}) {
    --border-color: ${bc};
    --border-block-end-color: ${bc};
  }

  :host(${be}) {
    --color: ${ht};
    --background-color: ${ro};
    --border-color: ${wo};
    --border-block-end-color: var(--border-color);
    --box-shadow: none;
    --placeholder-color: ${ht};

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
    transition-delay: ${yd};
    transition-duration: ${md};
    transition-property: transform;
  }

  :host(:focus-within) .root::after {
    transform: scaleX(1);
    transition-property: transform;
    transition-duration: ${sl};
    transition-delay: ${wd};
  }

  :host([readonly]) .root::after,
  :host(${be}) .root::after {
    content: none;
  }

  label {
    color: var(--color);
    display: flex;
    inline-size: fit-content;
    padding-block-end: ${ss};
    padding-inline-end: ${_n};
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
    color: ${hs};
    background-color: ${L0};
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

    :host(${be}) {
      --color: GrayText;
      --border-color: GrayText;
      --border-block-end-color: GrayText;
      --placeholder-color: GrayText;
    }
  }
`;function mk(){return De`
    <template>
      <label ${$t("labelEl")} for="control" part="label">
        <slot name="label" ${qn("labelSlottedNodes")}></slot>
      </label>
      <div class="root" part="root" ${$t("rootEl")}>
        <textarea
          ${$t("controlEl")}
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
  `}const yk=mk(),wk={name:vk,registry:$e.registry,shadowOptions:{delegatesFocus:!0},styles:bk,template:yk},kk=t=>{var e;return t.nodeType!==Node.TEXT_NODE||!!((e=t.nodeValue)!=null&&e.trim().length)},jd=class jd extends _t{controlElChanged(){this.controlEl.spellcheck=this.spellcheck,this.controlElAttrObserver=new MutationObserver(()=>{this.setValidity()}),this.controlElAttrObserver.observe(this.controlEl,{attributes:!0,attributeFilter:["disabled","required","readonly","maxlength","minlength"]}),this.controlEl.addEventListener("input",()=>this.userInteracted=!0,{once:!0})}defaultSlottedNodesChanged(){kt.enqueue(()=>{const e=this.getContent();this.defaultValue=e,this.value=e})}labelSlottedNodesChanged(){this.filteredLabelSlottedNodes=this.labelSlottedNodes.filter(kk),this.labelEl&&(this.labelEl.hidden=!this.filteredLabelSlottedNodes.length),this.filteredLabelSlottedNodes.forEach(e=>{e.toggleAttribute("disabled",this.disabled),e.required=this.required})}autoResizeChanged(){this.maybeCreateAutoSizerEl(),ot(this.elementInternals,"auto-resize",this.autoResize)}disabledChanged(){this.setDisabledSideEffect(this.disabled)}get form(){return this.elementInternals.form}get labels(){return this.elementInternals.labels}readOnlyChanged(){this.elementInternals&&(this.elementInternals.ariaReadOnly=`${!!this.readOnly}`,this.setValidity())}requiredChanged(){var e;this.elementInternals.ariaRequired=`${!!this.required}`,(e=this.filteredLabelSlottedNodes)!=null&&e.length&&this.filteredLabelSlottedNodes.forEach(o=>o.required=this.required)}get textLength(){return this.controlEl.textLength}get type(){return"textarea"}get validity(){return this.elementInternals.validity}get validationMessage(){return this.elementInternals.validationMessage||this.controlEl.validationMessage}get willValidate(){return this.elementInternals.willValidate}get defaultValue(){var e;return((e=this.controlEl)==null?void 0:e.defaultValue)??this.preConnectControlEl.defaultValue}set defaultValue(e){const o=this.controlEl??this.preConnectControlEl;o.defaultValue=e,this.controlEl&&!this.userInteracted&&(this.controlEl.value=e)}get value(){var e;return((e=this.controlEl)==null?void 0:e.value)??this.preConnectControlEl.value}set value(e){const o=this.controlEl??this.preConnectControlEl;o.value=e,this.setFormValue(e),this.setValidity()}constructor(){super(),this.elementInternals=this.attachInternals(),this.filteredLabelSlottedNodes=[],this.labelSlottedNodes=[],this.userInteracted=!1,this.preConnectControlEl=document.createElement("textarea"),this.autoResize=!1,this.disabled=!1,this.readOnly=!1,this.required=!1,this.spellcheck=!1}connectedCallback(){super.connectedCallback(),requestAnimationFrame(()=>{if(!this.$fastController.isConnected)return;const e=this.preConnectControlEl,o=this.getContent();this.defaultValue=o||(e==null?void 0:e.defaultValue)||"",this.value=(e==null?void 0:e.value)||this.defaultValue,this.setFormValue(this.value),this.setValidity(),this.preConnectControlEl=null,this.maybeCreateAutoSizerEl(),gs(this)})}disconnectedCallback(){var e,o;super.disconnectedCallback(),(e=this.autoSizerObserver)==null||e.disconnect(),(o=this.controlElAttrObserver)==null||o.disconnect()}formResetCallback(){this.value=this.defaultValue}formDisabledCallback(e){this.setDisabledSideEffect(e),this.setValidity()}setFormValue(e,o){this.elementInternals.setFormValue(e,e??o)}checkValidity(){return this.elementInternals.checkValidity()}reportValidity(){return this.elementInternals.reportValidity()}setCustomValidity(e){var o;(o=this.elementInternals)==null||o.setValidity({customError:!!e},e?e.toString():void 0),this.reportValidity()}setValidity(e,o,n){var r,s;this.elementInternals&&(this.disabled||this.readOnly?this.elementInternals.setValidity({}):this.elementInternals.setValidity(e??((r=this.controlEl)==null?void 0:r.validity),o??((s=this.controlEl)==null?void 0:s.validationMessage),n??this.controlEl),this.userInteracted&&this.toggleUserValidityState())}select(){this.controlEl.select()}getContent(){var e;return((e=this.defaultSlottedNodes)==null?void 0:e.map(o=>{switch(o.nodeType){case Node.ELEMENT_NODE:return o.outerHTML;case Node.TEXT_NODE:return o.textContent.trim();default:return""}}).join(""))||""}setDisabledSideEffect(e){var o;this.elementInternals.ariaDisabled=`${e}`,this.controlEl&&(this.controlEl.disabled=e),(o=this.filteredLabelSlottedNodes)!=null&&o.length&&this.filteredLabelSlottedNodes.forEach(n=>n.toggleAttribute("disabled",this.disabled))}toggleUserValidityState(){ot(this.elementInternals,"user-invalid",!this.validity.valid),ot(this.elementInternals,"user-valid",this.validity.valid)}maybeCreateAutoSizerEl(){var e,o,n;if(!CSS.supports("field-sizing: content")){if(!this.autoResize){(e=this.autoSizerEl)==null||e.remove(),(o=this.autoSizerObserver)==null||o.disconnect();return}this.autoSizerEl||(this.autoSizerEl=document.createElement("div"),this.autoSizerEl.classList.add("auto-sizer"),this.autoSizerEl.ariaHidden="true"),(n=this.rootEl)==null||n.prepend(this.autoSizerEl),this.autoSizerObserver||(this.autoSizerObserver=new ResizeObserver((r,s)=>{var a;const i=window.getComputedStyle(this).writingMode.startsWith("horizontal")?"height":"width";this.style.getPropertyValue(i)!==""&&((a=this.autoSizerEl)==null||a.remove(),s.disconnect())})),this.autoSizerObserver.observe(this)}}handleControlInput(){this.autoResize&&this.autoSizerEl&&(this.autoSizerEl.textContent=this.value+" "),this.setFormValue(this.value),this.setValidity()}handleControlChange(){this.toggleUserValidityState(),this.$emit("change")}handleControlSelect(){this.$emit("select")}};jd.formAssociated=!0;let lt=jd;$([Oe],lt.prototype,"controlEl",void 0);$([Oe],lt.prototype,"defaultSlottedNodes",void 0);$([Oe],lt.prototype,"labelSlottedNodes",void 0);$([O],lt.prototype,"autocomplete",void 0);$([O({attribute:"auto-resize",mode:"boolean"})],lt.prototype,"autoResize",void 0);$([O({attribute:"dirname"})],lt.prototype,"dirName",void 0);$([O({mode:"boolean"})],lt.prototype,"disabled",void 0);$([O({attribute:"form"})],lt.prototype,"initialForm",void 0);$([O({attribute:"maxlength",converter:Zo})],lt.prototype,"maxLength",void 0);$([O({attribute:"minlength",converter:Zo})],lt.prototype,"minLength",void 0);$([O],lt.prototype,"name",void 0);$([O],lt.prototype,"placeholder",void 0);$([O({attribute:"readonly",mode:"boolean"})],lt.prototype,"readOnly",void 0);$([O({mode:"boolean"})],lt.prototype,"required",void 0);$([O({converter:{fromView:t=>typeof t=="string"?["true",""].includes(t.trim().toLowerCase()):t,toView:t=>t==null?null:t.toString()}})],lt.prototype,"spellcheck",void 0);class fp extends lt{labelSlottedNodesChanged(){super.labelSlottedNodesChanged(),this.labelSlottedNodes.forEach(e=>{this.size?e.setAttribute("size",this.size):e.removeAttribute("size")})}handleChange(e,o){switch(o){case"size":this.labelSlottedNodes.forEach(n=>{this.size?n.setAttribute("size",this.size):n.removeAttribute("size")});break}}connectedCallback(){super.connectedCallback(),we.getNotifier(this).subscribe(this,"size")}disconnectedCallback(){super.disconnectedCallback(),we.getNotifier(this).unsubscribe(this,"size")}}$([O],fp.prototype,"size",void 0);const $k={text:"text"},Sk=["date","datetime-local","email","month","number","password","search","tel","text","time","url","week"],xk=`${$e.prefix}-text-input`,_k=ge`
  ${vt("block")}

  :host {
    font-family: ${He};
    font-size: ${xo};
    font-weight: ${Xt};
    line-height: ${Yo};
    max-width: 400px;
  }
  .label {
    display: flex;
    color: ${Ht};
    padding-bottom: ${ss};
    flex-shrink: 0;
    padding-inline-end: ${_n};
  }

  .label[hidden],
  :host(:empty) .label {
    display: none;
  }

  .root {
    align-items: center;
    background-color: ${pt};
    border: ${Qe} solid ${Cr};
    border-bottom-color: ${Kn};
    border-radius: ${it};
    box-sizing: border-box;
    height: 32px;
    display: inline-flex;
    flex-direction: row;
    gap: ${Ot};
    padding: 0 ${pn};
    position: relative;
    width: 100%;
  }

  :has(.control:user-invalid) {
    border-color: ${bc};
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
    transition-duration: ${md};
    transition-delay: ${yd};
  }
  .control {
    width: 100%;
    height: 100%;
    box-sizing: border-box;
    color: ${Ht};
    border-radius: ${it};
    background: ${ro};
    font-family: ${He};
    font-weight: ${Xt};
    font-size: ${xo};
    border: none;
    vertical-align: center;
  }
  .control:focus-visible {
    outline: 0;
    border: 0;
  }
  .control::placeholder {
    color: ${sd};
  }
  :host ::slotted([slot='start']),
  :host ::slotted([slot='end']) {
    display: flex;
    align-items: center;
    justify-content: center;
    color: ${Jt};
    font-size: ${ud};
  }
  :host ::slotted([slot='start']) {
    padding-right: ${Ot};
  }
  :host ::slotted([slot='end']) {
    padding-left: ${Ot};
    gap: ${_n};
  }
  :host(:hover) .root {
    border-color: ${Br};
    border-bottom-color: ${ns};
  }
  :host(:active) .root {
    border-color: ${$i};
  }
  :host(:focus-within) .root {
    outline: transparent solid 2px;
    border-bottom: 0;
  }
  :host(:focus-within) .root::after {
    transform: scaleX(1);
    transition-property: transform;
    transition-duration: ${sl};
    transition-delay: ${wd};
  }
  :host(:focus-within:active) .root:after {
    border-bottom-color: ${j0};
  }
  :host([appearance='outline']:focus-within) .root {
    border: ${Qe} solid ${Cr};
  }
  :host(:focus-within) .control {
    color: ${Ht};
  }
  :host(${be}) .root {
    background: ${ro};
    border: ${Qe} solid ${wo};
  }
  :host(${be}) .control::placeholder,
  :host(${be}) ::slotted([slot='start']),
  :host(${be}) ::slotted([slot='end']) {
    color: ${ht};
  }
  ::selection {
    color: ${hs};
    background-color: ${L0};
  }
  :host([control-size='small']) .control {
    font-size: ${co};
    font-weight: ${Xt};
    line-height: ${_o};
  }
  :host([control-size='small']) .root {
    height: 24px;
    gap: ${Ot};
    padding: 0 ${Uo};
  }
  :host([control-size='small']) ::slotted([slot='start']),
  :host([control-size='small']) ::slotted([slot='end']) {
    font-size: ${xn};
  }
  :host([control-size='large']) .control {
    font-size: ${xn};
    font-weight: ${Xt};
    line-height: ${Yn};
  }
  :host([control-size='large']) .root {
    height: 40px;
    gap: ${bd};
    padding: 0 ${fs};
  }
  :host([control-size='large']) ::slotted([slot='start']),
  :host([control-size='large']) ::slotted([slot='end']) {
    font-size: ${hd};
  }
  :host([appearance='underline']) .root {
    background: ${ro};
    border: 0;
    border-radius: 0;
    border-bottom: ${Qe} solid ${Kn};
  }
  :host([appearance='underline']:hover) .root {
    border-bottom-color: ${ns};
  }
  :host([appearance='underline']:active) .root {
    border-bottom-color: ${rs};
  }
  :host([appearance='underline']:focus-within) .root {
    border: 0;
    border-bottom-color: ${rs};
  }
  :host([appearance='underline']${be}) .root {
    border-bottom-color: ${wo};
  }
  :host([appearance='filled-lighter']) .root,
  :host([appearance='filled-darker']) .root {
    border: ${Qe} solid ${Yt};
    box-shadow: ${gd};
  }
  :host([appearance='filled-lighter']) .root {
    background: ${pt};
  }
  :host([appearance='filled-darker']) .root {
    background: ${wa};
  }
  :host([appearance='filled-lighter']:hover) .root,
  :host([appearance='filled-darker']:hover) .root {
    border-color: ${_a};
  }
  :host([appearance='filled-lighter']:active) .root,
  :host([appearance='filled-darker']:active) .root {
    border-color: ${_a};
    background: ${wa};
  }
`;function Ck(t={}){return De`
    <template @keydown="${(e,o)=>e.keydownHandler(o.event)}">
      <label part="label" for="control" class="label" ${$t("controlLabel")}>
        <slot ${qn("defaultSlottedNodes")}></slot>
      </label>
      <div class="root" part="root">
        ${wi(t)}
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
          ${$t("control")}
        />
        ${tl(t)}
      </div>
    </template>
  `}const Bk=Ck(),Ak={name:xk,registry:$e.registry,shadowOptions:{delegatesFocus:!0},styles:_k,template:Bk},Wd=class Wd extends _t{constructor(){super(...arguments),this.type=$k.text,this.dirtyValue=!1,this.committedValue="",this.isUserInput=!1,this.elementInternals=this.attachInternals()}currentValueChanged(e,o){this.value=o}defaultSlottedNodesChanged(e,o){kt.enqueue(()=>{this.controlLabel&&(this.controlLabel.hidden=!(o!=null&&o.some(n=>{var r;return n.nodeType===Node.ELEMENT_NODE||n.nodeType===Node.TEXT_NODE&&!!((r=n.textContent)!=null&&r.trim())})))})}initialValueChanged(){this.dirtyValue||(this.value=this.initialValue)}readOnlyChanged(){this.$fastController.isConnected&&(this.elementInternals.ariaReadOnly=`${!!this.readOnly}`)}requiredChanged(e,o){this.$fastController.isConnected&&(this.elementInternals.ariaRequired=`${!!o}`)}controlChanged(e,o){kt.enqueue(()=>{this.$fastController.isConnected&&this.setValidity()})}get validity(){return this.elementInternals.validity}get validationMessage(){return this.elementInternals.validationMessage||this.control.validationMessage}get value(){return we.track(this,"value"),this.currentValue}set value(e){this.currentValue=e,this.isUserInput||(this.committedValue=e??""),this.elementInternals&&this.control&&(this.control.value=e??"",this.setFormValue(e),this.setValidity(),we.notify(this,"value"))}get willValidate(){return this.elementInternals.willValidate}get form(){return this.elementInternals.form}changeHandler(e){return this.control.value!==this.committedValue&&this.emitChange(e),!0}emitChange(e){this.committedValue=this.control.value,this.setValidity(),this.$emit("change",e,{bubbles:!0,composed:!0})}checkValidity(){return this.elementInternals.checkValidity()}clickHandler(e){var o;return e.target===this&&((o=this.control)==null||o.click()),!0}connectedCallback(){super.connectedCallback(),this.setFormValue(this.value),this.setValidity(),gs(this)}formResetCallback(){this.value=this.initialValue,this.dirtyValue=!1}implicitSubmit(){if(!this.elementInternals.form)return;if(this.elementInternals.form.elements.length===1){this.elementInternals.form.requestSubmit();return}const e=[...this.elementInternals.form.elements],o=e.find(r=>r.getAttribute("type")==="submit");if(o){o.click();return}e.filter(r=>Sk.includes(r.getAttribute("type")??"")).length>1||this.elementInternals.form.requestSubmit()}inputHandler(e){this.dirtyValue=!0,this.isUserInput=!0;try{this.value=this.control.value}finally{this.isUserInput=!1}return!0}keydownHandler(e){return e.key!=="Enter"||e.isComposing||e.keyCode===229||e.composedPath()[0]!==this.control||(this.control.value!==this.committedValue&&this.emitChange(),this.implicitSubmit()),!0}select(){this.control.select(),this.$emit("select")}setCustomValidity(e){this.elementInternals.setValidity({customError:!0},e),this.reportValidity()}reportValidity(){return this.elementInternals.reportValidity()}setFormValue(e,o){var n;(n=this.elementInternals)==null||n.setFormValue(e,e??o)}setValidity(e,o,n){if(this.elementInternals&&this.control){if(this.disabled){this.elementInternals.setValidity({});return}this.elementInternals.setValidity(e??this.control.validity,o??this.validationMessage,n??this.control)}}};Wd.formAssociated=!0;let We=Wd;$([O],We.prototype,"autocomplete",void 0);$([O({attribute:"current-value"})],We.prototype,"currentValue",void 0);$([Oe],We.prototype,"defaultSlottedNodes",void 0);$([O],We.prototype,"dirname",void 0);$([O({mode:"boolean"})],We.prototype,"disabled",void 0);$([O({attribute:"form"})],We.prototype,"formAttribute",void 0);$([O({attribute:"value",mode:"fromView"})],We.prototype,"initialValue",void 0);$([O],We.prototype,"list",void 0);$([O({converter:Zo})],We.prototype,"maxlength",void 0);$([O({converter:Zo})],We.prototype,"minlength",void 0);$([O({mode:"boolean"})],We.prototype,"multiple",void 0);$([O],We.prototype,"name",void 0);$([O],We.prototype,"pattern",void 0);$([O],We.prototype,"placeholder",void 0);$([O({attribute:"readonly",mode:"boolean"})],We.prototype,"readOnly",void 0);$([O({mode:"boolean"})],We.prototype,"required",void 0);$([O({converter:Zo})],We.prototype,"size",void 0);$([O({converter:{fromView:t=>typeof t=="string"?["true",""].includes(t.trim().toLowerCase()):t,toView:t=>t==null?null:t.toString()}})],We.prototype,"spellcheck",void 0);$([O],We.prototype,"type",void 0);$([Oe],We.prototype,"control",void 0);$([Oe],We.prototype,"controlLabel",void 0);class pp extends We{}ol(pp,el);const Pk="adoptedStyleSheets"in document,Ik="CSSScopeRule"in window,xh=new WeakMap,_h=new Map,js=new WeakMap,Xl=new WeakMap,As=new CSSStyleSheet;function Tk(t,e=document){if(!(!e||!zk(e))){if(!Pk||e instanceof HTMLElement&&!e.shadowRoot&&!Ik){const o=e===document?document.documentElement:e;Rk(t,o);return}[document,document.documentElement,document.body].includes(e)?Mk(t):Lk(t,e)}}const Nk=/^[a-zA-Z_-][a-zA-Z0-9_-]*$/;function Fk(t){return Nk.test(t)?t:""}const Ok=/(;|{|}|\/\*|\*\/|@import|url\s*\(|expression\s*\(|javascript:)/i;function Ek(t){return Ok.test(t)?"":t}function _c(t){let e=xh.get(t);return e===void 0&&(e=Object.keys(t).reduce((o,n)=>{const r=Fk(n),s=Ek(t[n].toString());return r&&s?`${o}--${r}:${s};`:o},""),xh.set(t,e)),e}function zk(t){return[document,document.documentElement].includes(t)||t instanceof HTMLElement&&!!t.closest("body")}function Mk(t){if(t===null){document.adoptedStyleSheets.includes(As)&&As.replaceSync("");return}As.replaceSync(`
    html {
      ${_c(t)}
    }
  `),document.adoptedStyleSheets.includes(As)||document.adoptedStyleSheets.push(As)}function Lk(t,e){if(t===null){e.shadowRoot&&js.has(e)?js.get(e).replaceSync(""):(delete e.dataset.fluentTheme,Ch(e));return}e.shadowRoot?Hk(e).replaceSync(`
      :host {
        ${_c(t)}
      }
    `):(e.dataset.fluentTheme=Dk(_c(t)),Ch(e))}function Hk(t){var e;if(!js.has(t)){const o=new CSSStyleSheet;js.set(t,o),(e=t.shadowRoot)==null||e.adoptedStyleSheets.push(o)}return js.get(t)}function Dk(t){let e=_h.get(t);if(e===void 0){e=kn("fluent-theme-");const o=new CSSStyleSheet;_h.set(t,e),o.replaceSync(`
      @scope ([data-fluent-theme="${e}"]) {
        :scope {
          ${t}
        }
      }
    `),document.adoptedStyleSheets.push(o)}return e}function Rk(t,e){let o;if(t===null){if(!Xl.has(e))return;o=Xl.get(e)}else Xl.set(e,t),o=t;for(const[n,r]of Object.entries(o))t===null?e.style.removeProperty(`--${n}`):e.style.setProperty(`--${n}`,r.toString())}const{userAgent:Vk}=navigator,Uk=/\bAppleWebKit\/[\d+\.]+\b/.test(Vk);function Ch(t){if(!Uk)return;const e="visibility",o="hidden",n=t.style.getPropertyValue(e);t.style.setProperty(e,o),kt.process(),t.style.setProperty(e,n)}const jk=`${$e.prefix}-toggle-button`,Wk=ge`
  ${op}

  :host(${Je}) {
    border-color: ${Cr};
    background-color: ${l2};
    color: ${Ht};
    border-width: ${Qe};
  }

  :host(${Je}:hover) {
    border-color: ${Br};
    background-color: ${ad};
  }

  :host(${Je}:active) {
    border-color: ${$i};
    background-color: ${ld};
  }

  :host(${Je}[appearance='primary']:not(:focus-visible)) {
    border-color: transparent;
  }

  :host(${Je}[appearance='primary']) {
    background-color: ${p2};
    color: ${Dn};
  }

  :host(${Je}[appearance='primary']:hover) {
    background-color: ${D0};
  }

  :host(${Je}[appearance='primary']:active) {
    background-color: ${R0};
  }

  :host(${Je}[appearance='subtle']) {
    border-color: transparent;
    background-color: ${h2};
    color: ${G1};
  }

  :host(${Je}[appearance='subtle']:hover) {
    background-color: ${cd};
    color: ${nd};
  }

  :host(${Je}[appearance='subtle']:active) {
    background-color: ${ka};
    color: ${rd};
  }

  :host(${Je}[appearance='outline']),
  :host(${Je}[appearance='transparent']) {
    background-color: ${f2};
  }

  :host(${Je}[appearance='outline']:hover),
  :host(${Je}[appearance='transparent']:hover) {
    background-color: ${gc};
  }

  :host(${Je}[appearance='outline']:active),
  :host(${Je}[appearance='transparent']:active) {
    background-color: ${vc};
  }

  :host(${Je}[appearance='transparent']) {
    border-color: transparent;
    color: ${K1};
  }

  :host(${Je}[appearance='transparent']:hover) {
    color: ${fc};
  }

  :host(${Je}[appearance='transparent']:active) {
    color: ${pc};
  }

  @media (forced-colors: active) {
    :host(${Je}),
    :host(
        ${Je}:is([appearance='primary'], [appearance='subtle'], [appearance='outline'], [appearance='transparent'])
      ) {
      background: SelectedItem;
    }

    :host(${Je}[appearance='primary']) {
      color: SelectedItemText;
    }
  }
`,qk=np(),Gk={name:jk,registry:$e.registry,styles:Wk,template:qk};class _d extends $d{pressedChanged(){this.setPressedState()}mixedChanged(){this.setPressedState()}press(){this.pressed=!this.pressed}connectedCallback(){super.connectedCallback(),this.setPressedState()}setPressedState(){this.elementInternals&&(this.elementInternals.ariaPressed=`${this.mixed?"mixed":!!this.pressed}`,ot(this.elementInternals,"pressed",!!this.pressed||!!this.mixed))}}$([O({mode:"boolean"})],_d.prototype,"pressed",void 0);$([O({mode:"boolean"})],_d.prototype,"mixed",void 0);const Kk=`${$e.prefix}-tooltip`,Xk=ge`
  ${vt("inline-flex")}

  :host(:not(:popover-open)) {
    display: none;
  }

  :host {
    --position-area: block-start;
    --position-try-options: flip-block;
    --block-offset: ${ss};
    --inline-offset: ${_n};
    background: ${pt};
    border-radius: ${it};
    border: 1px solid ${Yt};
    box-sizing: border-box;
    color: ${Ht};
    display: inline-flex;
    filter: drop-shadow(0 0 2px ${y2}) drop-shadow(0 4px 8px ${w2});
    font-family: ${He};
    font-size: ${co};
    inset: unset;
    line-height: ${_o};
    margin: unset; /* Remove browser default for [popover] */
    max-width: 240px;
    overflow: visible;
    padding: 4px ${pn} 6px;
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
`,Jk=De`
  <template>
    <slot></slot>
  </template>
`,Yk={name:Kk,registry:$e.registry,styles:Xk,template:Jk};class xi extends _t{positioningChanged(){this.setFallbackStyles()}get anchorElement(){const e=this.getRootNode();return(e instanceof ShadowRoot?e:document).getElementById(this.anchor??"")}constructor(){super(),this.elementInternals=this.attachInternals(),this.id=kn("tooltip-"),this.defaultDelay=250,this.anchor="",this.anchorPositioningStyleElement=null,this.mouseenterAnchorHandler=()=>this.showTooltip(this.delay),this.mouseleaveAnchorHandler=()=>this.hideTooltip(this.delay),this.focusAnchorHandler=()=>this.showTooltip(0),this.blurAnchorHandler=()=>this.hideTooltip(0),this.anchorPositioningReady=!1,this.elementInternals.role="tooltip"}connectedCallback(){if(super.connectedCallback(),this.popover??(this.popover="auto"),this.ariaHidden??(this.ariaHidden="true"),!this.anchorElement)return;const e=this.anchorElement.style.anchorName||`--${this.anchor}`,o=this.anchorElement.getAttribute("aria-describedby");if(this.anchorElement.setAttribute("aria-describedby",o?`${o} ${this.id}`:this.id),this.anchorElement.addEventListener("focus",this.focusAnchorHandler),this.anchorElement.addEventListener("blur",this.blurAnchorHandler),this.anchorElement.addEventListener("mouseenter",this.mouseenterAnchorHandler),this.anchorElement.addEventListener("mouseleave",this.mouseleaveAnchorHandler),Ba){q5||(this.anchorElement.style.anchorName=e,this.style.positionAnchor=e);return}kt.enqueue(()=>this.setFallbackStyles())}disconnectedCallback(){var e,o,n,r;if((e=this.anchorElement)==null||e.removeEventListener("focus",this.focusAnchorHandler),(o=this.anchorElement)==null||o.removeEventListener("blur",this.blurAnchorHandler),(n=this.anchorElement)==null||n.removeEventListener("mouseenter",this.mouseenterAnchorHandler),(r=this.anchorElement)==null||r.removeEventListener("mouseleave",this.mouseleaveAnchorHandler),this.anchorElement){const i=(this.anchorElement.getAttribute("aria-describedby")??"").trim().split(/\s+/).filter(a=>a!==this.id);i.length?this.anchorElement.setAttribute("aria-describedby",i.join(" ")):this.anchorElement.removeAttribute("aria-describedby")}super.disconnectedCallback()}showTooltip(e=this.defaultDelay){if(!this.anchorPositioningReady){this.setFallbackStyles().then(()=>{this.showTooltip(e)});return}setTimeout(()=>{this.setAttribute("aria-hidden","false"),this.showPopover()},e)}hideTooltip(e=this.defaultDelay){setTimeout(()=>{var o;if(this.matches(":hover")||(o=this.anchorElement)!=null&&o.matches(":hover")){this.hideTooltip(e);return}this.setAttribute("aria-hidden","true"),this.hidePopover()},e)}async setFallbackStyles(){var l;if(Ba){this.anchorPositioningReady=!0;return}if(!this.anchorElement)return;const e=this.anchorElement.style.anchorName||`--${this.anchor}`;this.anchorPositioningStyleElement||(this.anchorPositioningStyleElement=document.createElement("style"),document.head.append(this.anchorPositioningStyleElement));let[o,n]=((l=this.positioning)==null?void 0:l.split("-"))??[];n||((o==="above"||o==="below")&&(n="centerX"),(o==="before"||o==="after")&&(n="centerY"));const r={above:"bottom: anchor(top);",below:"top: anchor(bottom);",before:"right: anchor(left);",after:"left: anchor(right);"},s=r[o]??r.above,i={start:"left: anchor(left);",end:"right: anchor(right);",top:"top: anchor(top);",bottom:"bottom: anchor(bottom);",centerX:"left: anchor(center); translate: -50% 0;",centerY:"top: anchor(center); translate: 0 -50%;"},a=i[n]??i.centerX;this.anchorPositioningStyleElement.textContent=`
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
    `,window.CSS_ANCHOR_POLYFILL&&(await window.CSS_ANCHOR_POLYFILL({elements:[this.anchorPositioningStyleElement]}),this.anchorPositioningReady=!0)}}$([O],xi.prototype,"id",void 0);$([O({converter:Zo})],xi.prototype,"delay",void 0);$([O],xi.prototype,"positioning",void 0);$([O],xi.prototype,"anchor",void 0);const m={2:"#050505",4:"#0a0a0a",6:"#0f0f0f",8:"#141414",10:"#1a1a1a",12:"#1f1f1f",14:"#242424",16:"#292929",18:"#2e2e2e",20:"#333333",22:"#383838",24:"#3d3d3d",26:"#424242",30:"#4d4d4d",32:"#525252",34:"#575757",36:"#5c5c5c",38:"#616161",40:"#666666",42:"#6b6b6b",44:"#707070",46:"#757575",60:"#999999",68:"#adadad",70:"#b3b3b3",74:"#bdbdbd",78:"#c7c7c7",82:"#d1d1d1",84:"#d6d6d6",86:"#dbdbdb",88:"#e0e0e0",90:"#e6e6e6",92:"#ebebeb",94:"#f0f0f0",96:"#f5f5f5",98:"#fafafa",99:"#fcfcfc"},mt={5:"rgba(255, 255, 255, 0.05)",10:"rgba(255, 255, 255, 0.1)",20:"rgba(255, 255, 255, 0.2)",40:"rgba(255, 255, 255, 0.4)",50:"rgba(255, 255, 255, 0.5)",60:"rgba(255, 255, 255, 0.6)",70:"rgba(255, 255, 255, 0.7)",80:"rgba(255, 255, 255, 0.8)"},to={5:"rgba(0, 0, 0, 0.05)",10:"rgba(0, 0, 0, 0.1)",20:"rgba(0, 0, 0, 0.2)",30:"rgba(0, 0, 0, 0.3)",40:"rgba(0, 0, 0, 0.4)",50:"rgba(0, 0, 0, 0.5)"},Qk={50:"rgba(26, 26, 26, 0.5)"},Zk={70:"rgba(31, 31, 31, 0.7)"},Bh={50:"rgba(36, 36, 36, 0.5)",80:"rgba(36, 36, 36, 0.8)"},he="#ffffff",Zi="#000000",e$={shade50:"#130204",shade40:"#230308",shade30:"#420610",shade20:"#590815",shade10:"#690a19",primary:"#750b1c",tint10:"#861b2c",tint20:"#962f3f",tint30:"#ac4f5e",tint40:"#d69ca5",tint50:"#e9c7cd",tint60:"#f9f0f2"},gp={shade50:"#200205",shade40:"#3b0509",shade30:"#6e0811",shade20:"#960b18",shade10:"#b10e1c",primary:"#c50f1f",tint10:"#cc2635",tint20:"#d33f4c",tint30:"#dc626d",tint40:"#eeacb2",tint50:"#f6d1d5",tint60:"#fdf3f4"},t$={shade50:"#210809",shade40:"#3f1011",shade30:"#751d1f",shade20:"#9f282b",shade10:"#bc2f32",primary:"#d13438",tint10:"#d7494c",tint20:"#dc5e62",tint30:"#e37d80",tint40:"#f1bbbc",tint50:"#f8dadb",tint60:"#fdf6f6"},o$={shade50:"#230900",shade40:"#411200",shade30:"#7a2101",shade20:"#a62d01",shade10:"#c43501",primary:"#da3b01",tint10:"#de501c",tint20:"#e36537",tint30:"#e9835e",tint40:"#f4bfab",tint50:"#f9dcd1",tint60:"#fdf6f3"},n$={shade50:"#200d03",shade40:"#3d1805",shade30:"#712d09",shade20:"#9a3d0c",shade10:"#b6480e",primary:"#ca5010",tint10:"#d06228",tint20:"#d77440",tint30:"#df8e64",tint40:"#efc4ad",tint50:"#f7dfd2",tint60:"#fdf7f4"},r$={shade50:"#271002",shade40:"#4a1e04",shade30:"#8a3707",shade20:"#bc4b09",shade10:"#de590b",primary:"#f7630c",tint10:"#f87528",tint20:"#f98845",tint30:"#faa06b",tint40:"#fdcfb4",tint50:"#fee5d7",tint60:"#fff9f5"},s$={shade50:"#291600",shade40:"#4d2a00",shade30:"#8f4e00",shade20:"#c26a00",shade10:"#e67e00",primary:"#ff8c00",tint10:"#ff9a1f",tint20:"#ffa83d",tint30:"#ffba66",tint40:"#ffddb3",tint50:"#ffedd6",tint60:"#fffaf5"},i$={shade50:"#251a00",shade40:"#463100",shade30:"#835b00",shade20:"#b27c00",shade10:"#d39300",primary:"#eaa300",tint10:"#edad1c",tint20:"#efb839",tint30:"#f2c661",tint40:"#f9e2ae",tint50:"#fcefd3",tint60:"#fefbf4"},a$={shade50:"#282400",shade40:"#4c4400",shade30:"#817400",shade20:"#c0ad00",shade10:"#e4cc00",primary:"#fde300",tint10:"#fde61e",tint20:"#fdea3d",tint30:"#feee66",tint40:"#fef7b2",tint50:"#fffad6",tint60:"#fffef5"},l$={shade50:"#1f1900",shade40:"#3a2f00",shade30:"#6c5700",shade20:"#937700",shade10:"#ae8c00",primary:"#c19c00",tint10:"#c8a718",tint20:"#d0b232",tint30:"#dac157",tint40:"#ecdfa5",tint50:"#f5eece",tint60:"#fdfbf2"},c$={shade50:"#181202",shade40:"#2e2103",shade30:"#553e06",shade20:"#745408",shade10:"#89640a",primary:"#986f0b",tint10:"#a47d1e",tint20:"#b18c34",tint30:"#c1a256",tint40:"#e0cea2",tint50:"#efe4cb",tint60:"#fbf8f2"},d$={shade50:"#170e07",shade40:"#2b1a0e",shade30:"#50301a",shade20:"#6c4123",shade10:"#804d29",primary:"#8e562e",tint10:"#9c663f",tint20:"#a97652",tint30:"#bb8f6f",tint40:"#ddc3b0",tint50:"#edded3",tint60:"#faf7f4"},u$={shade50:"#0c1501",shade40:"#162702",shade30:"#294903",shade20:"#376304",shade10:"#427505",primary:"#498205",tint10:"#599116",tint20:"#6ba02b",tint30:"#85b44c",tint40:"#bdd99b",tint50:"#dbebc7",tint60:"#f6faf0"},h$={shade50:"#002111",shade40:"#003d20",shade30:"#00723b",shade20:"#009b51",shade10:"#00b85f",primary:"#00cc6a",tint10:"#19d279",tint20:"#34d889",tint30:"#5ae0a0",tint40:"#a8f0cd",tint50:"#cff7e4",tint60:"#f3fdf8"},f$={shade50:"#031a02",shade40:"#063004",shade30:"#0b5a08",shade20:"#0e7a0b",shade10:"#11910d",primary:"#13a10e",tint10:"#27ac22",tint20:"#3db838",tint30:"#5ec75a",tint40:"#a7e3a5",tint50:"#cef0cd",tint60:"#f2fbf2"},vp={shade50:"#031403",shade40:"#052505",shade30:"#094509",shade20:"#0c5e0c",shade10:"#0e700e",primary:"#107c10",tint10:"#218c21",tint20:"#359b35",tint30:"#54b054",tint40:"#9fd89f",tint50:"#c9eac9",tint60:"#f1faf1"},p$={shade50:"#021102",shade40:"#032003",shade30:"#063b06",shade20:"#085108",shade10:"#0a5f0a",primary:"#0b6a0b",tint10:"#1a7c1a",tint20:"#2d8e2d",tint30:"#4da64d",tint40:"#9ad29a",tint50:"#c6e7c6",tint60:"#f0f9f0"},g$={shade50:"#001d1f",shade40:"#00373a",shade30:"#00666d",shade20:"#008b94",shade10:"#00a5af",primary:"#00b7c3",tint10:"#18bfca",tint20:"#32c8d1",tint30:"#58d3db",tint40:"#a6e9ed",tint50:"#cef3f5",tint60:"#f2fcfd"},v$={shade50:"#001516",shade40:"#012728",shade30:"#02494c",shade20:"#026467",shade10:"#037679",primary:"#038387",tint10:"#159195",tint20:"#2aa0a4",tint30:"#4cb4b7",tint40:"#9bd9db",tint50:"#c7ebec",tint60:"#f0fafa"},b$={shade50:"#000f12",shade40:"#001b22",shade30:"#00333f",shade20:"#004555",shade10:"#005265",primary:"#005b70",tint10:"#0f6c81",tint20:"#237d92",tint30:"#4496a9",tint40:"#94c8d4",tint50:"#c3e1e8",tint60:"#eff7f9"},m$={shade50:"#001322",shade40:"#002440",shade30:"#004377",shade20:"#005ba1",shade10:"#006cbf",primary:"#0078d4",tint10:"#1a86d9",tint20:"#3595de",tint30:"#5caae5",tint40:"#a9d3f2",tint50:"#d0e7f8",tint60:"#f3f9fd"},y$={shade50:"#000c16",shade40:"#00172a",shade30:"#002c4e",shade20:"#003b6a",shade10:"#00467e",primary:"#004e8c",tint10:"#125e9a",tint20:"#286fa8",tint30:"#4a89ba",tint40:"#9abfdc",tint50:"#c7dced",tint60:"#f0f6fa"},w$={shade50:"#0d1126",shade40:"#182047",shade30:"#2c3c85",shade20:"#3c51b4",shade10:"#4760d5",primary:"#4f6bed",tint10:"#637cef",tint20:"#778df1",tint30:"#93a4f4",tint40:"#c8d1fa",tint50:"#e1e6fc",tint60:"#f7f9fe"},k$={shade50:"#00061d",shade40:"#000c36",shade30:"#001665",shade20:"#001e89",shade10:"#0023a2",primary:"#0027b4",tint10:"#173bbd",tint20:"#3050c6",tint30:"#546fd2",tint40:"#a3b2e8",tint50:"#ccd5f3",tint60:"#f2f4fc"},$$={shade50:"#120f25",shade40:"#221d46",shade30:"#3f3682",shade20:"#5649b0",shade10:"#6656d1",primary:"#7160e8",tint10:"#8172eb",tint20:"#9184ee",tint30:"#a79cf1",tint40:"#d2ccf8",tint50:"#e7e4fb",tint60:"#f9f8fe"},S$={shade50:"#0f0717",shade40:"#1c0e2b",shade30:"#341a51",shade20:"#46236e",shade10:"#532982",primary:"#5c2e91",tint10:"#6b3f9e",tint20:"#7c52ab",tint30:"#9470bd",tint40:"#c6b1de",tint50:"#e0d3ed",tint60:"#f7f4fb"},x$={shade50:"#160418",shade40:"#29072e",shade30:"#4c0d55",shade20:"#671174",shade10:"#7a1589",primary:"#881798",tint10:"#952aa4",tint20:"#a33fb1",tint30:"#b55fc1",tint40:"#d9a7e0",tint50:"#eaceef",tint60:"#faf2fb"},_$={shade50:"#1f091d",shade40:"#3a1136",shade30:"#6d2064",shade20:"#932b88",shade10:"#af33a1",primary:"#c239b3",tint10:"#c94cbc",tint20:"#d161c4",tint30:"#da7ed0",tint40:"#edbbe7",tint50:"#f5daf2",tint60:"#fdf5fc"},C$={shade50:"#1c0b1f",shade40:"#35153a",shade30:"#63276d",shade20:"#863593",shade10:"#9f3faf",primary:"#b146c2",tint10:"#ba58c9",tint20:"#c36bd1",tint30:"#cf87da",tint40:"#e6bfed",tint50:"#f2dcf5",tint60:"#fcf6fd"},B$={shade50:"#24091b",shade40:"#441232",shade30:"#80215d",shade20:"#ad2d7e",shade10:"#cd3595",primary:"#e43ba6",tint10:"#e750b0",tint20:"#ea66ba",tint30:"#ef85c8",tint40:"#f7c0e3",tint50:"#fbddf0",tint60:"#fef6fb"},A$={shade50:"#1f0013",shade40:"#390024",shade30:"#6b0043",shade20:"#91005a",shade10:"#ac006b",primary:"#bf0077",tint10:"#c71885",tint20:"#ce3293",tint30:"#d957a8",tint40:"#eca5d1",tint50:"#f5cee6",tint60:"#fcf2f9"},P$={shade50:"#13000c",shade40:"#240017",shade30:"#43002b",shade20:"#5a003b",shade10:"#6b0045",primary:"#77004d",tint10:"#87105d",tint20:"#98246f",tint30:"#ad4589",tint40:"#d696c0",tint50:"#e9c4dc",tint60:"#faf0f6"},I$={shade50:"#141313",shade40:"#252323",shade30:"#444241",shade20:"#5d5958",shade10:"#6e6968",primary:"#7a7574",tint10:"#8a8584",tint20:"#9a9594",tint30:"#afabaa",tint40:"#d7d4d4",tint50:"#eae8e8",tint60:"#faf9f9"},T$={shade50:"#0f0e0e",shade40:"#1c1b1a",shade30:"#343231",shade20:"#474443",shade10:"#54514f",primary:"#5d5a58",tint10:"#706d6b",tint20:"#84817e",tint30:"#9e9b99",tint40:"#cecccb",tint50:"#e5e4e3",tint60:"#f8f8f8"},N$={shade50:"#111314",shade40:"#1f2426",shade30:"#3b4447",shade20:"#505c60",shade10:"#5f6d71",primary:"#69797e",tint10:"#79898d",tint20:"#89989d",tint30:"#a0adb2",tint40:"#cdd6d8",tint50:"#e4e9ea",tint60:"#f8f9fa"},F$={shade50:"#090a0b",shade40:"#111315",shade30:"#202427",shade20:"#2b3135",shade10:"#333a3f",primary:"#394146",tint10:"#4d565c",tint20:"#626c72",tint30:"#808a90",tint40:"#bcc3c7",tint50:"#dbdfe1",tint60:"#f6f7f8"},Ie={red:t$,green:vp,darkOrange:o$,yellow:a$,berry:_$,lightGreen:f$,marigold:i$},Rn={darkRed:e$,cranberry:gp,pumpkin:n$,peach:s$,gold:l$,brass:c$,brown:d$,forest:u$,seafoam:h$,darkGreen:p$,lightTeal:g$,teal:v$,steel:b$,blue:m$,royalBlue:y$,cornflower:w$,navy:k$,lavender:$$,purple:S$,grape:x$,lilac:C$,pink:B$,magenta:A$,plum:P$,beige:I$,mink:T$,platinum:N$,anchor:F$},Ae={cranberry:gp,green:vp,orange:r$},bp=["red","green","darkOrange","yellow","berry","lightGreen","marigold"],mp=["darkRed","cranberry","pumpkin","peach","gold","brass","brown","forest","seafoam","darkGreen","lightTeal","teal","steel","blue","royalBlue","cornflower","navy","lavender","purple","grape","lilac","pink","magenta","plum","beige","mink","platinum","anchor"],Dt={success:"green",warning:"orange",danger:"cranberry"},_i=bp.reduce((t,e)=>{const o=e.slice(0,1).toUpperCase()+e.slice(1),n={[`colorPalette${o}Background1`]:Ie[e].tint60,[`colorPalette${o}Background2`]:Ie[e].tint40,[`colorPalette${o}Background3`]:Ie[e].primary,[`colorPalette${o}Foreground1`]:Ie[e].shade10,[`colorPalette${o}Foreground2`]:Ie[e].shade30,[`colorPalette${o}Foreground3`]:Ie[e].primary,[`colorPalette${o}BorderActive`]:Ie[e].primary,[`colorPalette${o}Border1`]:Ie[e].tint40,[`colorPalette${o}Border2`]:Ie[e].primary};return Object.assign(t,n)},{});_i.colorPaletteYellowForeground1=Ie.yellow.shade30;_i.colorPaletteRedForegroundInverted=Ie.red.tint20;_i.colorPaletteGreenForegroundInverted=Ie.green.tint20;_i.colorPaletteYellowForegroundInverted=Ie.yellow.tint40;const O$=mp.reduce((t,e)=>{const o=e.slice(0,1).toUpperCase()+e.slice(1),n={[`colorPalette${o}Background2`]:Rn[e].tint40,[`colorPalette${o}Foreground2`]:Rn[e].shade30,[`colorPalette${o}BorderActive`]:Rn[e].primary};return Object.assign(t,n)},{}),E$={..._i,...O$},ms=Object.entries(Dt).reduce((t,[e,o])=>{const n=e.slice(0,1).toUpperCase()+e.slice(1),r={[`colorStatus${n}Background1`]:Ae[o].tint60,[`colorStatus${n}Background2`]:Ae[o].tint40,[`colorStatus${n}Background3`]:Ae[o].primary,[`colorStatus${n}Foreground1`]:Ae[o].shade10,[`colorStatus${n}Foreground2`]:Ae[o].shade30,[`colorStatus${n}Foreground3`]:Ae[o].primary,[`colorStatus${n}ForegroundInverted`]:Ae[o].tint30,[`colorStatus${n}BorderActive`]:Ae[o].primary,[`colorStatus${n}Border1`]:Ae[o].tint40,[`colorStatus${n}Border2`]:Ae[o].primary};return Object.assign(t,r)},{});ms.colorStatusDangerBackground3Hover=Ae[Dt.danger].shade10;ms.colorStatusDangerBackground3Pressed=Ae[Dt.danger].shade20;ms.colorStatusWarningForeground1=Ae[Dt.warning].shade20;ms.colorStatusWarningForeground3=Ae[Dt.warning].shade20;ms.colorStatusWarningBorder2=Ae[Dt.warning].shade20;const z$=t=>({colorNeutralForeground1:m[14],colorNeutralForeground1Hover:m[14],colorNeutralForeground1Pressed:m[14],colorNeutralForeground1Selected:m[14],colorNeutralForeground2:m[26],colorNeutralForeground2Hover:m[14],colorNeutralForeground2Pressed:m[14],colorNeutralForeground2Selected:m[14],colorNeutralForeground2BrandHover:t[80],colorNeutralForeground2BrandPressed:t[70],colorNeutralForeground2BrandSelected:t[80],colorNeutralForeground3:m[38],colorNeutralForeground3Hover:m[26],colorNeutralForeground3Pressed:m[26],colorNeutralForeground3Selected:m[26],colorNeutralForeground3BrandHover:t[80],colorNeutralForeground3BrandPressed:t[70],colorNeutralForeground3BrandSelected:t[80],colorNeutralForeground4:m[44],colorNeutralForeground5:m[38],colorNeutralForeground5Hover:m[14],colorNeutralForeground5Pressed:m[14],colorNeutralForeground5Selected:m[14],colorNeutralForegroundDisabled:m[74],colorNeutralForegroundInvertedDisabled:mt[40],colorBrandForegroundLink:t[70],colorBrandForegroundLinkHover:t[60],colorBrandForegroundLinkPressed:t[40],colorBrandForegroundLinkSelected:t[70],colorNeutralForeground2Link:m[26],colorNeutralForeground2LinkHover:m[14],colorNeutralForeground2LinkPressed:m[14],colorNeutralForeground2LinkSelected:m[14],colorCompoundBrandForeground1:t[80],colorCompoundBrandForeground1Hover:t[70],colorCompoundBrandForeground1Pressed:t[60],colorBrandForeground1:t[80],colorBrandForeground2:t[70],colorBrandForeground2Hover:t[60],colorBrandForeground2Pressed:t[30],colorNeutralForeground1Static:m[14],colorNeutralForegroundStaticInverted:he,colorNeutralForegroundInverted:he,colorNeutralForegroundInvertedHover:he,colorNeutralForegroundInvertedPressed:he,colorNeutralForegroundInvertedSelected:he,colorNeutralForegroundInverted2:he,colorNeutralForegroundOnBrand:he,colorNeutralForegroundInvertedLink:he,colorNeutralForegroundInvertedLinkHover:he,colorNeutralForegroundInvertedLinkPressed:he,colorNeutralForegroundInvertedLinkSelected:he,colorBrandForegroundInverted:t[100],colorBrandForegroundInvertedHover:t[110],colorBrandForegroundInvertedPressed:t[100],colorBrandForegroundOnLight:t[80],colorBrandForegroundOnLightHover:t[70],colorBrandForegroundOnLightPressed:t[50],colorBrandForegroundOnLightSelected:t[60],colorNeutralBackground1:he,colorNeutralBackground1Hover:m[96],colorNeutralBackground1Pressed:m[88],colorNeutralBackground1Selected:m[92],colorNeutralBackground2:m[98],colorNeutralBackground2Hover:m[94],colorNeutralBackground2Pressed:m[86],colorNeutralBackground2Selected:m[90],colorNeutralBackground3:m[96],colorNeutralBackground3Hover:m[92],colorNeutralBackground3Pressed:m[84],colorNeutralBackground3Selected:m[88],colorNeutralBackground4:m[94],colorNeutralBackground4Hover:m[98],colorNeutralBackground4Pressed:m[96],colorNeutralBackground4Selected:he,colorNeutralBackground5:m[92],colorNeutralBackground5Hover:m[96],colorNeutralBackground5Pressed:m[94],colorNeutralBackground5Selected:m[98],colorNeutralBackground6:m[90],colorNeutralBackground7:"#00000000",colorNeutralBackground7Hover:m[92],colorNeutralBackground7Pressed:m[84],colorNeutralBackground7Selected:"#00000000",colorNeutralBackground8:m[99],colorNeutralBackgroundInverted:m[16],colorNeutralBackgroundInvertedHover:m[24],colorNeutralBackgroundInvertedPressed:m[12],colorNeutralBackgroundInvertedSelected:m[22],colorNeutralBackgroundStatic:m[20],colorNeutralBackgroundAlpha:mt[50],colorNeutralBackgroundAlpha2:mt[80],colorSubtleBackground:"transparent",colorSubtleBackgroundHover:m[96],colorSubtleBackgroundPressed:m[88],colorSubtleBackgroundSelected:m[92],colorSubtleBackgroundLightAlphaHover:mt[70],colorSubtleBackgroundLightAlphaPressed:mt[50],colorSubtleBackgroundLightAlphaSelected:"transparent",colorSubtleBackgroundInverted:"transparent",colorSubtleBackgroundInvertedHover:to[10],colorSubtleBackgroundInvertedPressed:to[30],colorSubtleBackgroundInvertedSelected:to[20],colorTransparentBackground:"transparent",colorTransparentBackgroundHover:"transparent",colorTransparentBackgroundPressed:"transparent",colorTransparentBackgroundSelected:"transparent",colorNeutralBackgroundDisabled:m[94],colorNeutralBackgroundDisabled2:he,colorNeutralBackgroundInvertedDisabled:mt[10],colorNeutralStencil1:m[90],colorNeutralStencil2:m[98],colorNeutralStencil1Alpha:to[10],colorNeutralStencil2Alpha:to[5],colorBackgroundOverlay:to[40],colorScrollbarOverlay:to[50],colorBrandBackground:t[80],colorBrandBackgroundHover:t[70],colorBrandBackgroundPressed:t[40],colorBrandBackgroundSelected:t[60],colorCompoundBrandBackground:t[80],colorCompoundBrandBackgroundHover:t[70],colorCompoundBrandBackgroundPressed:t[60],colorBrandBackgroundStatic:t[80],colorBrandBackground2:t[160],colorBrandBackground2Hover:t[150],colorBrandBackground2Pressed:t[130],colorBrandBackground3Static:t[60],colorBrandBackground4Static:t[40],colorBrandBackgroundInverted:he,colorBrandBackgroundInvertedHover:t[160],colorBrandBackgroundInvertedPressed:t[140],colorBrandBackgroundInvertedSelected:t[150],colorNeutralCardBackground:m[98],colorNeutralCardBackgroundHover:he,colorNeutralCardBackgroundPressed:m[96],colorNeutralCardBackgroundSelected:m[92],colorNeutralCardBackgroundDisabled:m[94],colorNeutralStrokeAccessible:m[38],colorNeutralStrokeAccessibleHover:m[34],colorNeutralStrokeAccessiblePressed:m[30],colorNeutralStrokeAccessibleSelected:t[80],colorNeutralStroke1:m[82],colorNeutralStroke1Hover:m[78],colorNeutralStroke1Pressed:m[70],colorNeutralStroke1Selected:m[74],colorNeutralStroke2:m[88],colorNeutralStroke3:m[94],colorNeutralStroke4:m[92],colorNeutralStroke4Hover:m[88],colorNeutralStroke4Pressed:m[84],colorNeutralStroke4Selected:m[92],colorNeutralStrokeSubtle:m[88],colorNeutralStrokeOnBrand:he,colorNeutralStrokeOnBrand2:he,colorNeutralStrokeOnBrand2Hover:he,colorNeutralStrokeOnBrand2Pressed:he,colorNeutralStrokeOnBrand2Selected:he,colorBrandStroke1:t[80],colorBrandStroke2:t[140],colorBrandStroke2Hover:t[120],colorBrandStroke2Pressed:t[80],colorBrandStroke2Contrast:t[140],colorCompoundBrandStroke:t[80],colorCompoundBrandStrokeHover:t[70],colorCompoundBrandStrokePressed:t[60],colorNeutralStrokeDisabled:m[88],colorNeutralStrokeDisabled2:m[92],colorNeutralStrokeInvertedDisabled:mt[40],colorTransparentStroke:"transparent",colorTransparentStrokeInteractive:"transparent",colorTransparentStrokeDisabled:"transparent",colorNeutralStrokeAlpha:to[5],colorNeutralStrokeAlpha2:mt[20],colorStrokeFocus1:he,colorStrokeFocus2:Zi,colorNeutralShadowAmbient:"rgba(0,0,0,0.12)",colorNeutralShadowKey:"rgba(0,0,0,0.14)",colorNeutralShadowAmbientLighter:"rgba(0,0,0,0.06)",colorNeutralShadowKeyLighter:"rgba(0,0,0,0.07)",colorNeutralShadowAmbientDarker:"rgba(0,0,0,0.20)",colorNeutralShadowKeyDarker:"rgba(0,0,0,0.24)",colorBrandShadowAmbient:"rgba(0,0,0,0.30)",colorBrandShadowKey:"rgba(0,0,0,0.25)"}),yp={borderRadiusNone:"0",borderRadiusSmall:"2px",borderRadiusMedium:"4px",borderRadiusLarge:"6px",borderRadiusXLarge:"8px",borderRadius2XLarge:"12px",borderRadius3XLarge:"16px",borderRadius4XLarge:"24px",borderRadius5XLarge:"32px",borderRadius6XLarge:"40px",borderRadiusCircular:"10000px"},wp={curveAccelerateMax:"cubic-bezier(0.9,0.1,1,0.2)",curveAccelerateMid:"cubic-bezier(1,0,1,1)",curveAccelerateMin:"cubic-bezier(0.8,0,0.78,1)",curveDecelerateMax:"cubic-bezier(0.1,0.9,0.2,1)",curveDecelerateMid:"cubic-bezier(0,0,0,1)",curveDecelerateMin:"cubic-bezier(0.33,0,0.1,1)",curveEasyEaseMax:"cubic-bezier(0.8,0,0.2,1)",curveEasyEase:"cubic-bezier(0.33,0,0.67,1)",curveLinear:"cubic-bezier(0,0,1,1)"},kp={durationUltraFast:"50ms",durationFaster:"100ms",durationFast:"150ms",durationNormal:"200ms",durationGentle:"250ms",durationSlow:"300ms",durationSlower:"400ms",durationUltraSlow:"500ms"},$p={fontSizeBase100:"10px",fontSizeBase200:"12px",fontSizeBase300:"14px",fontSizeBase400:"16px",fontSizeBase500:"20px",fontSizeBase600:"24px",fontSizeHero700:"28px",fontSizeHero800:"32px",fontSizeHero900:"40px",fontSizeHero1000:"68px"},Sp={lineHeightBase100:"14px",lineHeightBase200:"16px",lineHeightBase300:"20px",lineHeightBase400:"22px",lineHeightBase500:"28px",lineHeightBase600:"32px",lineHeightHero700:"36px",lineHeightHero800:"40px",lineHeightHero900:"52px",lineHeightHero1000:"92px"},xp={fontWeightRegular:400,fontWeightMedium:500,fontWeightSemibold:600,fontWeightBold:700},_p={fontFamilyBase:"'Segoe UI', 'Segoe UI Web (West European)', -apple-system, BlinkMacSystemFont, Roboto, 'Helvetica Neue', sans-serif",fontFamilyMonospace:"Consolas, 'Courier New', Courier, monospace",fontFamilyNumeric:"Bahnschrift, 'Segoe UI', 'Segoe UI Web (West European)', -apple-system, BlinkMacSystemFont, Roboto, 'Helvetica Neue', sans-serif"},Ye={none:"0",xxs:"2px",xs:"4px",sNudge:"6px",s:"8px",mNudge:"10px",m:"12px",l:"16px",xl:"20px",xxl:"24px",xxxl:"32px"},Cp={spacingHorizontalNone:Ye.none,spacingHorizontalXXS:Ye.xxs,spacingHorizontalXS:Ye.xs,spacingHorizontalSNudge:Ye.sNudge,spacingHorizontalS:Ye.s,spacingHorizontalMNudge:Ye.mNudge,spacingHorizontalM:Ye.m,spacingHorizontalL:Ye.l,spacingHorizontalXL:Ye.xl,spacingHorizontalXXL:Ye.xxl,spacingHorizontalXXXL:Ye.xxxl},Bp={spacingVerticalNone:Ye.none,spacingVerticalXXS:Ye.xxs,spacingVerticalXS:Ye.xs,spacingVerticalSNudge:Ye.sNudge,spacingVerticalS:Ye.s,spacingVerticalMNudge:Ye.mNudge,spacingVerticalM:Ye.m,spacingVerticalL:Ye.l,spacingVerticalXL:Ye.xl,spacingVerticalXXL:Ye.xxl,spacingVerticalXXXL:Ye.xxxl},Ap={strokeWidthThin:"1px",strokeWidthThick:"2px",strokeWidthThicker:"3px",strokeWidthThickest:"4px"};function Aa(t,e,o=""){return{[`shadow2${o}`]:`0 0 2px ${t}, 0 1px 2px ${e}`,[`shadow4${o}`]:`0 0 2px ${t}, 0 2px 4px ${e}`,[`shadow8${o}`]:`0 0 2px ${t}, 0 4px 8px ${e}`,[`shadow16${o}`]:`0 0 2px ${t}, 0 8px 16px ${e}`,[`shadow28${o}`]:`0 0 8px ${t}, 0 14px 28px ${e}`,[`shadow64${o}`]:`0 0 8px ${t}, 0 32px 64px ${e}`}}const M$=t=>{const e=z$(t);return{...yp,...$p,...Sp,..._p,...xp,...Ap,...Cp,...Bp,...kp,...wp,...e,...E$,...ms,...Aa(e.colorNeutralShadowAmbient,e.colorNeutralShadowKey),...Aa(e.colorBrandShadowAmbient,e.colorBrandShadowKey,"Brand")}},Pp={10:"#061724",20:"#082338",30:"#0a2e4a",40:"#0c3b5e",50:"#0e4775",60:"#0f548c",70:"#115ea3",80:"#0f6cbd",90:"#2886de",100:"#479ef5",110:"#62abf5",120:"#77b7f7",130:"#96c6fa",140:"#b4d6fa",150:"#cfe4fa",160:"#ebf3fc"},en=bp.reduce((t,e)=>{const o=e.slice(0,1).toUpperCase()+e.slice(1),n={[`colorPalette${o}Background1`]:Ie[e].shade40,[`colorPalette${o}Background2`]:Ie[e].shade30,[`colorPalette${o}Background3`]:Ie[e].primary,[`colorPalette${o}Foreground1`]:Ie[e].tint30,[`colorPalette${o}Foreground2`]:Ie[e].tint40,[`colorPalette${o}Foreground3`]:Ie[e].tint20,[`colorPalette${o}BorderActive`]:Ie[e].tint30,[`colorPalette${o}Border1`]:Ie[e].primary,[`colorPalette${o}Border2`]:Ie[e].tint20};return Object.assign(t,n)},{});en.colorPaletteRedForeground3=Ie.red.tint30;en.colorPaletteRedBorder2=Ie.red.tint30;en.colorPaletteGreenForeground3=Ie.green.tint40;en.colorPaletteGreenBorder2=Ie.green.tint40;en.colorPaletteDarkOrangeForeground3=Ie.darkOrange.tint30;en.colorPaletteDarkOrangeBorder2=Ie.darkOrange.tint30;en.colorPaletteRedForegroundInverted=Ie.red.primary;en.colorPaletteGreenForegroundInverted=Ie.green.primary;en.colorPaletteYellowForegroundInverted=Ie.yellow.shade30;const Cd=mp.reduce((t,e)=>{const o=e.slice(0,1).toUpperCase()+e.slice(1),n={[`colorPalette${o}Background2`]:Rn[e].shade30,[`colorPalette${o}Foreground2`]:Rn[e].tint40,[`colorPalette${o}BorderActive`]:Rn[e].tint30};return Object.assign(t,n)},{});Cd.colorPaletteDarkRedBackground2=Rn.darkRed.shade20;Cd.colorPalettePlumBackground2=Rn.plum.shade20;const L$={...en,...Cd},Qn=Object.entries(Dt).reduce((t,[e,o])=>{const n=e.slice(0,1).toUpperCase()+e.slice(1),r={[`colorStatus${n}Background1`]:Ae[o].shade40,[`colorStatus${n}Background2`]:Ae[o].shade30,[`colorStatus${n}Background3`]:Ae[o].primary,[`colorStatus${n}Foreground1`]:Ae[o].tint30,[`colorStatus${n}Foreground2`]:Ae[o].tint40,[`colorStatus${n}Foreground3`]:Ae[o].tint20,[`colorStatus${n}BorderActive`]:Ae[o].tint30,[`colorStatus${n}ForegroundInverted`]:Ae[o].shade10,[`colorStatus${n}Border1`]:Ae[o].primary,[`colorStatus${n}Border2`]:Ae[o].tint20};return Object.assign(t,r)},{});Qn.colorStatusDangerBackground3Hover=Ae[Dt.danger].shade10;Qn.colorStatusDangerBackground3Pressed=Ae[Dt.danger].shade20;Qn.colorStatusDangerForeground3=Ae[Dt.danger].tint40;Qn.colorStatusDangerBorder2=Ae[Dt.danger].tint30;Qn.colorStatusSuccessForeground3=Ae[Dt.success].tint40;Qn.colorStatusSuccessBorder2=Ae[Dt.success].tint40;Qn.colorStatusWarningForegroundInverted=Ae[Dt.warning].shade20;const H$=M$(Pp),D$=t=>({colorNeutralForeground1:he,colorNeutralForeground1Hover:he,colorNeutralForeground1Pressed:he,colorNeutralForeground1Selected:he,colorNeutralForeground2:m[84],colorNeutralForeground2Hover:he,colorNeutralForeground2Pressed:he,colorNeutralForeground2Selected:he,colorNeutralForeground2BrandHover:t[100],colorNeutralForeground2BrandPressed:t[90],colorNeutralForeground2BrandSelected:t[100],colorNeutralForeground3:m[68],colorNeutralForeground3Hover:m[84],colorNeutralForeground3Pressed:m[84],colorNeutralForeground3Selected:m[84],colorNeutralForeground3BrandHover:t[100],colorNeutralForeground3BrandPressed:t[90],colorNeutralForeground3BrandSelected:t[100],colorNeutralForeground4:m[60],colorNeutralForeground5:m[68],colorNeutralForeground5Hover:he,colorNeutralForeground5Pressed:he,colorNeutralForeground5Selected:he,colorNeutralForegroundDisabled:m[36],colorNeutralForegroundInvertedDisabled:mt[40],colorBrandForegroundLink:t[100],colorBrandForegroundLinkHover:t[110],colorBrandForegroundLinkPressed:t[90],colorBrandForegroundLinkSelected:t[100],colorNeutralForeground2Link:m[84],colorNeutralForeground2LinkHover:he,colorNeutralForeground2LinkPressed:he,colorNeutralForeground2LinkSelected:he,colorCompoundBrandForeground1:t[100],colorCompoundBrandForeground1Hover:t[110],colorCompoundBrandForeground1Pressed:t[90],colorBrandForeground1:t[100],colorBrandForeground2:t[110],colorBrandForeground2Hover:t[130],colorBrandForeground2Pressed:t[160],colorNeutralForeground1Static:m[14],colorNeutralForegroundStaticInverted:he,colorNeutralForegroundInverted:m[14],colorNeutralForegroundInvertedHover:m[14],colorNeutralForegroundInvertedPressed:m[14],colorNeutralForegroundInvertedSelected:m[14],colorNeutralForegroundInverted2:m[14],colorNeutralForegroundOnBrand:he,colorNeutralForegroundInvertedLink:he,colorNeutralForegroundInvertedLinkHover:he,colorNeutralForegroundInvertedLinkPressed:he,colorNeutralForegroundInvertedLinkSelected:he,colorBrandForegroundInverted:t[80],colorBrandForegroundInvertedHover:t[70],colorBrandForegroundInvertedPressed:t[60],colorBrandForegroundOnLight:t[80],colorBrandForegroundOnLightHover:t[70],colorBrandForegroundOnLightPressed:t[50],colorBrandForegroundOnLightSelected:t[60],colorNeutralBackground1:m[16],colorNeutralBackground1Hover:m[24],colorNeutralBackground1Pressed:m[12],colorNeutralBackground1Selected:m[22],colorNeutralBackground2:m[12],colorNeutralBackground2Hover:m[20],colorNeutralBackground2Pressed:m[8],colorNeutralBackground2Selected:m[18],colorNeutralBackground3:m[8],colorNeutralBackground3Hover:m[16],colorNeutralBackground3Pressed:m[4],colorNeutralBackground3Selected:m[14],colorNeutralBackground4:m[4],colorNeutralBackground4Hover:m[12],colorNeutralBackground4Pressed:Zi,colorNeutralBackground4Selected:m[10],colorNeutralBackground5:Zi,colorNeutralBackground5Hover:m[8],colorNeutralBackground5Pressed:m[2],colorNeutralBackground5Selected:m[6],colorNeutralBackground6:m[20],colorNeutralBackground7:"#00000000",colorNeutralBackground7Hover:m[10],colorNeutralBackground7Pressed:m[4],colorNeutralBackground7Selected:"#00000000",colorNeutralBackground8:m[16],colorNeutralBackgroundInverted:he,colorNeutralBackgroundInvertedHover:m[96],colorNeutralBackgroundInvertedPressed:m[88],colorNeutralBackgroundInvertedSelected:m[92],colorNeutralBackgroundStatic:m[24],colorNeutralBackgroundAlpha:Qk[50],colorNeutralBackgroundAlpha2:Zk[70],colorSubtleBackground:"transparent",colorSubtleBackgroundHover:m[22],colorSubtleBackgroundPressed:m[18],colorSubtleBackgroundSelected:m[20],colorSubtleBackgroundLightAlphaHover:Bh[80],colorSubtleBackgroundLightAlphaPressed:Bh[50],colorSubtleBackgroundLightAlphaSelected:"transparent",colorSubtleBackgroundInverted:"transparent",colorSubtleBackgroundInvertedHover:to[10],colorSubtleBackgroundInvertedPressed:to[30],colorSubtleBackgroundInvertedSelected:to[20],colorTransparentBackground:"transparent",colorTransparentBackgroundHover:"transparent",colorTransparentBackgroundPressed:"transparent",colorTransparentBackgroundSelected:"transparent",colorNeutralBackgroundDisabled:m[8],colorNeutralBackgroundDisabled2:m[16],colorNeutralBackgroundInvertedDisabled:mt[10],colorNeutralStencil1:m[34],colorNeutralStencil2:m[20],colorNeutralStencil1Alpha:mt[10],colorNeutralStencil2Alpha:mt[5],colorBackgroundOverlay:to[50],colorScrollbarOverlay:mt[60],colorBrandBackground:t[70],colorBrandBackgroundHover:t[80],colorBrandBackgroundPressed:t[40],colorBrandBackgroundSelected:t[60],colorCompoundBrandBackground:t[100],colorCompoundBrandBackgroundHover:t[110],colorCompoundBrandBackgroundPressed:t[90],colorBrandBackgroundStatic:t[80],colorBrandBackground2:t[20],colorBrandBackground2Hover:t[40],colorBrandBackground2Pressed:t[10],colorBrandBackground3Static:t[60],colorBrandBackground4Static:t[40],colorBrandBackgroundInverted:he,colorBrandBackgroundInvertedHover:t[160],colorBrandBackgroundInvertedPressed:t[140],colorBrandBackgroundInvertedSelected:t[150],colorNeutralCardBackground:m[20],colorNeutralCardBackgroundHover:m[24],colorNeutralCardBackgroundPressed:m[18],colorNeutralCardBackgroundSelected:m[22],colorNeutralCardBackgroundDisabled:m[8],colorNeutralStrokeAccessible:m[68],colorNeutralStrokeAccessibleHover:m[74],colorNeutralStrokeAccessiblePressed:m[70],colorNeutralStrokeAccessibleSelected:t[100],colorNeutralStroke1:m[40],colorNeutralStroke1Hover:m[46],colorNeutralStroke1Pressed:m[42],colorNeutralStroke1Selected:m[44],colorNeutralStroke2:m[32],colorNeutralStroke3:m[24],colorNeutralStroke4:m[24],colorNeutralStroke4Hover:m[18],colorNeutralStroke4Pressed:m[14],colorNeutralStroke4Selected:m[24],colorNeutralStrokeSubtle:m[4],colorNeutralStrokeOnBrand:m[16],colorNeutralStrokeOnBrand2:he,colorNeutralStrokeOnBrand2Hover:he,colorNeutralStrokeOnBrand2Pressed:he,colorNeutralStrokeOnBrand2Selected:he,colorBrandStroke1:t[100],colorBrandStroke2:t[50],colorBrandStroke2Hover:t[50],colorBrandStroke2Pressed:t[30],colorBrandStroke2Contrast:t[50],colorCompoundBrandStroke:t[100],colorCompoundBrandStrokeHover:t[110],colorCompoundBrandStrokePressed:t[90],colorNeutralStrokeDisabled:m[26],colorNeutralStrokeDisabled2:m[24],colorNeutralStrokeInvertedDisabled:mt[40],colorTransparentStroke:"transparent",colorTransparentStrokeInteractive:"transparent",colorTransparentStrokeDisabled:"transparent",colorNeutralStrokeAlpha:mt[10],colorNeutralStrokeAlpha2:mt[20],colorStrokeFocus1:Zi,colorStrokeFocus2:he,colorNeutralShadowAmbient:"rgba(0,0,0,0.24)",colorNeutralShadowKey:"rgba(0,0,0,0.28)",colorNeutralShadowAmbientLighter:"rgba(0,0,0,0.12)",colorNeutralShadowKeyLighter:"rgba(0,0,0,0.14)",colorNeutralShadowAmbientDarker:"rgba(0,0,0,0.40)",colorNeutralShadowKeyDarker:"rgba(0,0,0,0.48)",colorBrandShadowAmbient:"rgba(0,0,0,0.30)",colorBrandShadowKey:"rgba(0,0,0,0.25)"}),R$=t=>{const e=D$(t);return{...yp,...$p,...Sp,..._p,...xp,...Ap,...Cp,...Bp,...kp,...wp,...e,...L$,...Qn,...Aa(e.colorNeutralShadowAmbient,e.colorNeutralShadowKey),...Aa(e.colorBrandShadowAmbient,e.colorBrandShadowKey,"Brand")}},V$=R$(Pp);$d.define(j5);_d.define(Gk);ip.define(rw);sk.define(rk);pp.define(Ak);fp.define(wk);xw.define(yw);vs.define(Aw);xt.define(Rw);gk.define(pk);xd.define(dk);Gw.define(qw);Xw.define(Zw);tp.define(R5);is.define(I5);xi.define(Yk);iw.define(dw);v5.define(g5);function U$(t){const e=t.trim().replace(/^#/,""),o=e.length===3?e.split("").map(r=>r+r).join(""):e,n=Number.parseInt(o,16);return!Number.isFinite(n)||o.length!==6?[15,108,189]:[n>>16&255,n>>8&255,n&255]}function Ui(t){return`#${t.map(e=>Math.round(Math.min(255,Math.max(0,e))).toString(16).padStart(2,"0")).join("")}`}function Ps(t,e,o){return[0,1,2].map(n=>t[n]*(1-o)+e[n]*o)}function Ah(t){const e=t.map(o=>{const n=o/255;return n<=.03928?n/12.92:((n+.055)/1.055)**2.4});return .2126*e[0]+.7152*e[1]+.0722*e[2]}function Ip(t,e){const o=U$(t),n=Ah(o);let r=o;!e&&n>.42&&(r=Ps(o,[0,0,0],.34)),e&&n<.12&&(r=Ps(o,[255,255,255],.34));const s=Ps(r,e?[255,255,255]:[0,0,0],.12),i=Ps(r,e?[255,255,255]:[0,0,0],.22),a=Ps(r,e?[32,33,38]:[255,255,255],e?.82:.88),[l,d,c]=r;return{main:Ui(r),hover:Ui(s),pressed:Ui(i),soft:`rgba(${l}, ${d}, ${c}, ${e?.16:.1})`,ring:`rgba(${l}, ${d}, ${c}, ${e?.3:.2})`,onAccent:Ah(r)>.55?"#1b1b1f":"#ffffff",tint:Ui(a)}}function j$(t){const e=document.documentElement;e.style.setProperty("--accent",t.main),e.style.setProperty("--accent-hover",t.hover),e.style.setProperty("--accent-pressed",t.pressed),e.style.setProperty("--accent-soft",t.soft),e.style.setProperty("--accent-ring",t.ring),e.style.setProperty("--accent-on",t.onAccent),e.style.setProperty("--accent-tint",t.tint)}function W$(t,e){const o=t?V$:H$,n=e??Ip("#0f6cbd",t);Tk({...o,colorBrandBackground:n.main,colorBrandBackgroundHover:n.hover,colorBrandBackgroundPressed:n.pressed,colorBrandBackgroundSelected:n.hover,colorBrandBackground2:n.tint,colorBrandBackground2Hover:n.ring,colorBrandBackground2Pressed:n.ring,colorBrandForeground1:n.main,colorBrandForeground2:n.hover,colorBrandForeground2Hover:n.hover,colorBrandForeground2Pressed:n.pressed,colorBrandForegroundLink:n.main,colorBrandForegroundLinkHover:n.hover,colorBrandForegroundLinkPressed:n.pressed,colorBrandForegroundLinkSelected:n.main,colorBrandForegroundOnLight:n.main,colorBrandForegroundOnLightHover:n.hover,colorBrandForegroundOnLightPressed:n.pressed,colorBrandStroke1:n.main,colorBrandStroke2:n.main,colorBrandStroke2Hover:n.hover,colorBrandStroke2Pressed:n.pressed,colorCompoundBrandBackground:n.main,colorCompoundBrandBackgroundHover:n.hover,colorCompoundBrandBackgroundPressed:n.pressed,colorCompoundBrandForeground1:n.main,colorCompoundBrandForeground1Hover:n.hover,colorCompoundBrandForeground1Pressed:n.pressed,colorCompoundBrandStroke:n.main,colorCompoundBrandStrokeHover:n.hover,colorCompoundBrandStrokePressed:n.pressed,fontFamilyBase:'"Segoe UI Variable Text", "Segoe UI Variable", "Segoe UI", "Microsoft YaHei UI", system-ui, sans-serif'})}const Tp=12,Np="{title}_{bvid}_{owner}_{page}.mp4",Fp="{title}_{bvid}_{owner}",Op="{name}_{id}",q$="{title} {bvid} {aid} {owner} {ownerMid} {page} {part} {quality} {cid}",Ph="{title} {bvid} {aid} {owner} {ownerMid} / {name} {id} {kind}",Ep=[{value:"auto",label:"自动最高"},{value:"360",label:"360P"},{value:"480",label:"480P"},{value:"720",label:"720P"},{value:"1080",label:"1080P"},{value:"1080+",label:"1080P+"},{value:"4k",label:"4K"}],G$={auto:"自动最高",360:"360P",480:"480P",720:"720P",1080:"1080P","1080+":"1080P+","4k":"4K"},K$=[{value:"avc",label:"AVC"},{value:"hevc",label:"HEVC"},{value:"av1",label:"AV1"}],X$=[{value:"system",label:"跟随系统"},{value:"dark",label:"深色"},{value:"light",label:"浅色"}],J$=[{value:"system",label:"自动"},{value:"custom",label:"手动"}],Y$=["#FFB900","#FF8C00","#F7630C","#CA5010","#DA3B01","#EF6950","#D13438","#FF4343","#E74856","#E81123","#EA005E","#C30052","#E3008C","#BF0077","#C239B3","#9A0089","#0078D4","#0063B1","#8E8CD8","#6B69D6","#8764B8","#744DA9","#B146C2","#881798","#0099BC","#2D7D9A","#00B7C3","#038387","#00B294","#018574","#00CC6A","#10893E","#0078D7","#B4009E","#5C2D91","#008272","#567C73","#486860","#498205","#107C10","#FFC000","#00BCF2","#7FBA00","#F25022","#647C64","#525E54","#847545","#7E735F","#BAD80A","#00A4EF","#C50F1F","#03787C","#A4262C","#004578"],Q$=[{key:"download",label:"下载",icon:"download"},{key:"queue",label:"任务队列",icon:"queue"},{key:"settings",label:"设置",icon:"settings"}],Ws=gm,Z$=z("download"),Qo=z("system"),Or=z("system"),Pr=z("#0f6cbd"),Ir=z([]),zp=z(!1),Bd=z("#0f6cbd"),Pa=z($n==="windows"||$n==="macos"),Mp="bili-dl.appearance.v1",Ad=9;function Lp(){if(!le)return{};try{const t=localStorage.getItem(Mp);if(!t)return{};const e=JSON.parse(t);return e&&typeof e=="object"?e:{}}catch{return{}}}function e3(t){if(le)try{localStorage.setItem(Mp,JSON.stringify(t))}catch{}}function Hp(t){(t.themeMode==="system"||t.themeMode==="dark"||t.themeMode==="light")&&(Qo.value=t.themeMode),Or.value="custom",ls(t.customAccent)&&(Pr.value=t.customAccent.toLowerCase()),Array.isArray(t.recentAccents)&&(Ir.value=t.recentAccents.filter(ls).slice(0,Ad).map(e=>e.toLowerCase()))}le&&Hp(Lp());const Cc=z(!1),il=z(""),gn=z("video"),ci=z("auto"),Zn=z(2),wr=z(256),Pd=z(Math.floor((navigator.deviceMemory||8)*1024*.2)),Ci=z(!1),Dp=z(!1),Bi=z("./download"),al=z(Np),ll=z(Fp),cl=z(Op),gt=z(!1),Vr=z([]),Bc=z(""),tt=z(""),kr=z({}),ko=z(!1),as=z(2636),Vn=z(""),En=z(""),Ia=z(""),ys=z(!1),vo=z({isLogin:!1}),Id=z(!1),Gt=z({image:"",url:"",message:"",status:"idle"}),Ta=z(0),t3=fe(()=>Ta.value>0);function o3(){Ta.value+=1}function n3(){Ta.value=Math.max(0,Ta.value-1)}const Td=z(!1),Nd=z([]),Rp=z(0),Fd=z(!1);function r3(t,e){t.length&&(Nd.value=t,Rp.value=e,Fd.value=!1,Td.value=!0)}async function s3(){const t=[...Nd.value],e=Fd.value;Td.value=!1,await ig(t,e)}const Od=z(!1);function Vp(){if(gt.value){Od.value=!0;return}Up()}async function Up(){Od.value=!1;try{await ye("shutdown_app")}catch{}}const qs=z(!1),dl=z("input"),uo=z(null),Tr=z(""),Ai=z(null);let Fs=0;const Cn=z(new Set),$r=z({}),di=z({}),Mt=z(new Set),St=z({}),Sr=z({}),ui=z({}),xr=z(new Set),Nr=z(new Set);let hi=[],Ho=null;const vn=z("auto"),Bo=z(["avc","hevc","av1"]),Na=z([]),Te=z([]);let jp=!1;bn(Te,t=>{if(jp)for(const e of t)ye("upsert_download_queue",{task:{...e,args:JSON.stringify(e.args||[]),files:JSON.stringify(e.files||[]),items:JSON.stringify(e.items||[])}})},{deep:!0});const Kr=fe(()=>Qo.value==="system"?zp.value:Qo.value==="dark"),Wp=fe(()=>!le&&Pa.value&&Or.value==="system"?Bd.value:Pr.value),Fa=fe(()=>Ip(Wp.value,Kr.value)),i3=fe(()=>dl.value==="result"&&uo.value!==null),qp=fe(()=>!Number.isFinite(wr.value)||wr.value<0||wr.value>Pd.value);let Gp=!1,Ac=!0,ji;const a3=fe(()=>{var t;return((t=uo.value)==null?void 0:t.kind)==="video"}),ws=fe(()=>{var t;return((t=uo.value)==null?void 0:t.kind)==="video"?uo.value:null}),Pn=fe(()=>{var t;return((t=uo.value)==null?void 0:t.kind)==="list"?uo.value:null}),l3=fe(()=>{var e;const t=new Map;for(const o of((e=Pn.value)==null?void 0:e.items)||[])t.set(o.index,o);return t}),c3=fe(()=>Te.value.filter(t=>t.status==="running"||t.status==="queued").length),d3=fe(()=>Te.value.filter(t=>t.status==="done").length),u3=fe(()=>Te.value.length?Math.round(Te.value.reduce((t,e)=>t+e.progress,0)/Te.value.length):0),Ed=fe(()=>Bo.value.map(t=>t.toUpperCase()).join(" → "));let Ur=[],Gs;function pe(t){Bc.value=t,Gs&&window.clearTimeout(Gs),Gs=window.setTimeout(()=>Bc.value="",2800)}function ke(t,e){Vr.value.push({level:t,text:e}),Vr.value.length>80&&Vr.value.splice(0,Vr.value.length-80)}function zd(t){return G$[t]||t.toUpperCase()}function h3(t){return["auto",...t.qualities.filter(e=>e!=="auto")]}function f3(t){const e=new Set(["auto"]);for(const o of t.pages)for(const n of o.qualities)n!=="auto"&&e.add(n);return[...e]}function p3(t){return[...new Set(t.codecs)]}function g3(t){const e=new Set;for(const o of t.pages)for(const n of o.codecs)e.add(n);return[...e]}function v3(t){var e;return((e=K$.find(o=>o.value===t))==null?void 0:e.label)||t.toUpperCase()}function b3(t){const e=Math.floor(t/60),o=Math.floor(t%60);return`${e}:${String(o).padStart(2,"0")}`}function m3(t){const e=new Date(t),o=n=>String(n).padStart(2,"0");return`${e.getFullYear()}-${o(e.getMonth()+1)}-${o(e.getDate())} ${o(e.getHours())}:${o(e.getMinutes())}`}async function Kp(){try{const t=await ye("list_inspect_history",{limit:Tp});Na.value=t.map(e=>{if(e.owner||!e.result)return e;try{const o=JSON.parse(e.result);if(o.owner)return{...e,owner:o.owner}}catch{}return e})}catch(t){ke("warn",`读取历史记录失败：${t}`)}}async function Pc(t){Na.value=[t,...Na.value.filter(e=>e.bvid!==t.bvid)].slice(0,Tp);try{await ye("push_inspect_history",{entry:t})}catch(e){ke("warn",`保存历史记录失败：${e}`)}}function y3(t){const e=t.kind==="user"||t.kind==="video"||t.kind==="series"?t.kind:"season";e!==gn.value&&(gn.value=e),Ai.value=t.kind,il.value=t.input,Tr.value=t.input;let o=!1;if(t.result)try{sg(JSON.parse(t.result)),o=!0,ke("info","已从本地缓存恢复，正在后台更新…")}catch{}Dd({silent:o})}let ea,Ic="",Xp=0,ta=!1;async function Md(){try{vo.value=await ye("auth_status")}catch(t){vo.value={isLogin:!1},ke("warn",`读取登录态失败：${t}`)}}async function Jp(){vo.value.isLogin||!vo.value.hasCredentials||(ke("warn","登录凭据已失效，请重新扫码登录"),pe("登录已失效，请重新扫码登录"),Ld())}async function w3(){if(!vo.value.isLogin||!vo.value.mid)return Ld();if(le){window.open(`https://space.bilibili.com/${vo.value.mid}`,"_blank","noopener");return}try{await ye("open_user_space",{mid:vo.value.mid})}catch(t){pe(`打开主页失败：${t}`)}}async function k3(){try{await ye("auth_logout"),vo.value={isLogin:!1},pe("已退出登录"),ke("success","已退出登录，本地 Cookie 已清除")}catch(t){pe(`退出登录失败：${t}`),ke("error",`退出登录失败：${t}`)}}async function $3(t,e){if(!t||!e)return pe("文件信息缺失，无法打开");if(le){const o=`/files/${e.split(/[\\/]/).map(encodeURIComponent).join("/")}`;window.open(o,"_blank","noopener");return}try{await ye("open_video_file",{dir:t,rel:e})}catch(o){pe(`打开视频失败：${o}`)}}async function S3(t,e){if(!t||!e)return pe("文件信息缺失，无法打开目录");try{await ye("show_in_folder",{dir:t,rel:e})}catch(o){pe(`打开目录失败：${o}`)}}function Xr(){ea&&window.clearInterval(ea),ea=void 0,ta=!1}async function Yp(){Xr(),Id.value=!0,Gt.value={image:"",url:"",message:"正在生成二维码…",status:"loading"};try{const t=await ye("auth_qr_start");Ic=t.key,Gt.value={image:t.qrDataUrl,url:t.url,message:"请用 B 站 App 扫码，并在手机上确认",status:"pending"},Xp=Date.now()+18e4,ea=window.setInterval(()=>void _3(),2e3)}catch(t){Gt.value={...Gt.value,message:`二维码获取失败：${t}`,status:"failed"}}}function Ld(){Yp()}function Qp(){Id.value=!1,Xr()}function x3(){Yp()}async function _3(){if(!(ta||!Ic)){if(Date.now()>Xp){Xr(),Gt.value={...Gt.value,message:"二维码已过期，请刷新",status:"expired"};return}ta=!0;try{const t=await ye("auth_qr_poll",{key:Ic});t.status==="success"?(Qp(),await Md(),pe("登录成功"),ke("success","B 站扫码登录成功")):t.status==="scanned"?Gt.value={...Gt.value,message:"已扫描，请在手机上确认…",status:"scanned"}:t.status==="expired"?(Xr(),Gt.value={...Gt.value,message:"二维码已失效，请刷新",status:"expired"}):t.status==="failed"&&(Xr(),Gt.value={...Gt.value,message:"扫码成功但未获取到 Cookie，请刷新重试",status:"failed"})}catch{}finally{ta=!1}}}function C3(t){const e=new Set(Cn.value);e.has(t)?e.delete(t):e.add(t),Cn.value=e}function Zp(){var e;const t=((e=ws.value)==null?void 0:e.pages)||[];return t.length>0&&t.every(o=>Cn.value.has(o.page))}function B3(){var e;const t=((e=ws.value)==null?void 0:e.pages)||[];t.length&&(Cn.value=Zp()?new Set:new Set(t.map(o=>o.page)))}function eg(){var e;return(((e=ws.value)==null?void 0:e.pages)||[]).filter(o=>Cn.value.has(o.page)).map(o=>o.page)}function A3(t){const e=new Set(Mt.value);e.has(t)?e.delete(t):e.add(t),Mt.value=e}function tg(){var e;const t=((e=Pn.value)==null?void 0:e.items)||[];return t.length>0&&t.every(o=>Mt.value.has(o.index))}function P3(){const t=Pn.value;if(!t||!t.items.length)return;if(tg()){Mt.value=new Set;return}Mt.value=new Set(t.items.map(o=>o.index));const e={...St.value};for(const o of t.items)(!e[o.index]||e[o.index].size===0)&&(e[o.index]=new Set(o.pages.map(n=>n.page)));St.value=e}function Oa(t){const e=l3.value.get(t);if(!e)return!1;if(!e.pages.length)return!0;const o=St.value[t];return o?e.pages.every(n=>o.has(n.page)):!1}function I3(t){var i;const e=(i=Pn.value)==null?void 0:i.items.find(a=>a.index===t);if(!e)return;const o=Oa(t),n=new Set(o?[]:e.pages.map(a=>a.page)),r={...St.value,[t]:n};St.value=r;const s=new Set(Mt.value);o?s.delete(t):s.add(t),Mt.value=s}function T3(t,e){const o=St.value[t]||new Set,n=new Set(o);n.has(e)?n.delete(e):n.add(e),St.value={...St.value,[t]:n};const r=new Set(Mt.value);n.size===0?r.delete(t):r.add(t),Mt.value=r}function og(){const t=Pn.value;if(!t)return"";const e=t.items.filter(n=>Mt.value.has(n.index));return e.length===t.items.length&&e.every(n=>Oa(n.index))?"":e.map(n=>{if(!n.pages.length)return String(n.index);const r=St.value[n.index]||new Set;return r.size===0?null:Oa(n.index)?String(n.index):`${n.index}(${[...r].sort((s,i)=>s-i).join(",")})`}).filter(Boolean).join(",")}async function N3(){if(!Pn.value)return;const e=[...new Set(hi)].filter(o=>!Nr.value.has(o)&&!xr.value.has(o));if(hi=[],!!e.length){for(const o of e)xr.value.add(o);try{const o=await ye("inspect_items",{bvids:e}),n=new Map(o.map(a=>[a.bvid,a])),r=uo.value;if((r==null?void 0:r.kind)!=="list")return;let s=!1;const i=r.items.map(a=>{const l=n.get(a.bvid);return l?(s=!0,{...a,pic:l.pic||a.pic,duration:l.duration||a.duration,sizeMB:l.sizeMB||a.sizeMB||0,pages:l.pages}):a});s&&(uo.value={...r,items:i});for(const a of i){if(!n.has(a.bvid)||!a.pages.length)continue;const l=St.value[a.index];(!l||l.size===0)&&(St.value[a.index]=new Set(a.pages.map(d=>d.page)))}for(const a of o)Nr.value.add(a.bvid)}catch(o){ke("warn",`加载列表项详情失败：${o}`)}finally{for(const o of e)xr.value.delete(o)}}}let No=null;const Ea=new Map;function F3(){return No||typeof IntersectionObserver>"u"||(No=new IntersectionObserver(t=>{for(const e of t){if(!e.isIntersecting)continue;const o=Ea.get(e.target);o&&ng(o),No==null||No.unobserve(e.target),Ea.delete(e.target)}},{rootMargin:"200px"})),No}function O3(t,e){if(!e||Nr.value.has(e))return;const o=F3();o&&(Ea.set(t,e),o.observe(t))}function E3(t){No==null||No.unobserve(t),Ea.delete(t)}function ng(t){!t||Nr.value.has(t)||xr.value.has(t)||(hi.push(t),Ho&&clearTimeout(Ho),Ho=setTimeout(()=>{Ho=null,N3()},120))}function z3(t){t!==gn.value&&(gn.value=t,rg())}function rg(){Fs++,qs.value=!1,dl.value="input",il.value="",uo.value=null,Tr.value="",Ai.value=null,Cn.value=new Set,$r.value={},di.value={},Mt.value=new Set,St.value={},Sr.value={},ui.value={},Nr.value=new Set,xr.value=new Set,hi=[],Ho&&(clearTimeout(Ho),Ho=null)}function M3(){!uo.value||!Tr.value||Dd({source:Tr.value})}function Hd(t,e){var o;return t==="video"?((o=e.match(/BV[0-9A-Za-z]{10}/))==null?void 0:o[0])||e:`${t}:${e}`}function sg(t){if(dl.value="result",uo.value=t,Ai.value=t.kind==="video"?"video":t.source,Cn.value=new Set,$r.value={},di.value={},Mt.value=new Set,St.value={},Sr.value={},ui.value={},Nr.value=new Set,xr.value=new Set,hi=[],Ho&&(clearTimeout(Ho),Ho=null),t.kind==="video"){Cn.value=new Set(t.pages.map(e=>e.page));for(const e of t.pages)$r.value[e.page]="auto",di.value[e.page]=""}else{Mt.value=new Set(t.items.map(r=>r.index));const e={},o={},n={};for(const r of t.items)e[r.index]=new Set(r.pages.map(s=>s.page)),o[r.index]="auto",n[r.index]="";St.value=e,Sr.value=o,ui.value=n}}async function Dd(t){var s;const e=((s=t==null?void 0:t.source)==null?void 0:s.trim())||il.value.trim();if(!e){const i=gn.value==="video"?"视频链接或 BV 号":gn.value==="user"?"UP 主链接或 UID":gn.value==="series"?"视频列表链接或 series_id":"合集链接或 season_id";return pe(`请先输入${i}`)}if(qs.value&&!(t!=null&&t.silent))return;const o=!!(t!=null&&t.silent),n=Ai.value??gn.value,r=++Fs;qs.value=!0,Tr.value=e;try{const i=await ye("inspect_video",{target:e,kind:n});if(r!==Fs)return;if(sg(i),i.kind==="video")Pc({input:e,title:i.title,bvid:i.bvid,owner:i.owner,at:Date.now(),kind:"video",result:JSON.stringify(i)});else{const a=i.source;Pc({input:e,title:i.name,bvid:Hd(a,e),owner:i.owner,at:Date.now(),kind:a,result:JSON.stringify(i)})}ke("success",`解析完成：${i.kind==="video"?i.title:i.name}`)}catch(i){if(r!==Fs)return;if(o)ke("warn",`后台刷新失败，继续使用缓存数据：${i}`);else{const a=String(i);pe(a.includes("没找到")?"没找到":"解析失败"),ke("error",`解析失败：${a}`)}}finally{r===Fs&&(qs.value=!1)}}function ul(t,e){gt.value=!0,tt.value=t.id,t.status="running",t.detail="正在解析…",Vr.value=[],ke("info",`开始下载：${t.title}`);const o=vo.value.isLogin?[...e]:[...e,"--guest"];return ye("run_cli",{args:o,runId:t.id}).catch(n=>{gt.value=!1,ke("error",String(n)),t.status="failed",t.detail=String(n),pe("启动下载失败")})}function Pi(t,e,o,n,r){const s=`task-${Date.now()}-${Math.random().toString(36).slice(2,6)}`,i=gt.value,a={id:s,title:e,bvid:o,quality:n,codec:r,status:i?"queued":"running",progress:0,detail:i?"排队中…":"正在解析…",args:[...t],files:[],items:[]};return Te.value=[a,...Te.value],i?(ke("info",`已加入队列：${e}`),pe("已加入下载队列"),Promise.resolve()):ul(a,t)}function fi(){if(!gt.value)for(let t=Te.value.length-1;t>=0;t--){const e=Te.value[t];if(e.status==="queued"){ul(e,e.args);return}}}function L3(){const t=ws.value;if(!t)return pe("请先解析视频");const e=eg();if(!e.length)return pe("请选择视频");const o=["video",t.bvid,"-p",e.join(",")];vn.value!=="auto"&&o.push("-q",vn.value),Bo.value.length&&o.push("-dc",...Bo.value),o.push("--concurrency",String(Zn.value)),Ci.value&&o.push("-f");const n=vn.value==="auto"?"自动最高":vn.value.toUpperCase();Pi(o,t.title,t.bvid,n,Ed.value)}function H3(t){const e=ws.value;if(!e)return;const o=$r.value[t.page]&&$r.value[t.page]!=="auto"?$r.value[t.page]:"",n=di.value[t.page],r=n?[n]:[...Bo.value],s=["video",e.bvid,"-p",String(t.page)];o&&s.push("-q",o),r.length&&s.push("-dc",...r),s.push("--concurrency",String(Zn.value)),Ci.value&&s.push("-f");const i=o?zd(o):"自动最高";Pi(s,`${e.title} · P${t.page}`,e.bvid,i,r.map(a=>a.toUpperCase()).join(" → "))}function D3(){const t=Pn.value;if(!t)return pe("请先解析");const e=og();if(!e&&Mt.value.size===0)return pe("请选择视频");if(e.startsWith(","))return pe("请至少选择一个分 P");const o=Tr.value;if(!o)return pe("请先解析");const n=[t.source,o];e&&n.push("-p",e),vn.value!=="auto"&&n.push("-q",vn.value),Bo.value.length&&n.push("-dc",...Bo.value),n.push("--concurrency",String(Zn.value)),Ci.value&&n.push("-f"),Dp.value&&n.push("--all-pages");const r=vn.value==="auto"?"自动最高":vn.value.toUpperCase();Pi(n,t.name,Hd(t.source,o),r,Ed.value)}function R3(t){const e=Pn.value,o=e==null?void 0:e.items.find(c=>c.index===t);if(!e||!o)return;const n=[...St.value[t]||new Set].sort((c,p)=>c-p),r=!o.pages.length;if(!n.length&&!r)return pe("该项未选择分 P");const s=Sr.value[t]&&Sr.value[t]!=="auto"?Sr.value[t]:"",i=ui.value[t],a=i?[i]:[...Bo.value],l=["video",o.bvid];r||l.push("-p",n.join(",")),s&&l.push("-q",s),a.length&&l.push("-dc",...a),l.push("--concurrency",String(Zn.value)),Ci.value&&l.push("-f");const d=s?zd(s):"自动最高";Pi(l,o.title,o.bvid,d,a.map(c=>c.toUpperCase()).join(" → "))}async function V3(t){const e=Te.value.find(o=>o.id===t);if(!(!e||e.status!=="running"&&e.status!=="queued")){if(e.status==="running"&&tt.value===t){tt.value="";try{await ye("cancel_cli")}catch(o){ke("warn",`暂停时取消进程失败：${o}`)}gt.value=!1}e.status="paused",e.detail="已暂停（可续传）";for(const o of e.items)(o.status==="running"||o.status==="queued")&&(o.status="paused");pe("已暂停"),fi()}}async function U3(t){const e=Te.value.find(o=>o.id===t);if(!(!e||e.status!=="paused")){for(const o of e.items)o.status==="paused"&&(o.status="queued");if(gt.value){e.status="queued",e.detail="排队中…",pe("已加入下载队列");return}await ul(e,e.args)}}async function j3(t){const e=Te.value.find(r=>r.id===t);if(!e)return;gt.value&&tt.value===t&&(tt.value="",await ye("cancel_cli").catch(()=>{}),gt.value=!1);const n=e.args.includes("-f")?[...e.args]:[...e.args,"-f"];if(e.args=n,e.progress=0,e.files=[],e.items=[],gt.value){e.status="queued",e.detail="排队中…",pe("已加入下载队列");return}await ul(e,n)}async function ig(t,e=!1){if(!t.length)return;const o=Te.value.filter(n=>t.includes(n.id));if(o.some(n=>n.id===tt.value)&&(tt.value="",await ye("cancel_cli").catch(()=>{}),gt.value=!1),e){const n=[];for(const r of o)if(r.dir)for(const s of r.files)n.push(`${r.dir.replace(/[\\/]+$/,"")}/${s.replace(/^[\\/]+/,"")}`);if(n.length)try{const r=await ye("remove_task_files",{paths:n});r>0&&pe(`已删除 ${r} 个文件`)}catch(r){ke("warn",`删除文件失败：${r}`)}}if(!gt.value)try{await ye("clean_partial_files")}catch{}Te.value=Te.value.filter(n=>!t.includes(n.id)),fi();try{await ye("delete_download_tasks",{ids:t}),pe(`已删除 ${o.length} 个任务`)}catch(n){ke("error",`删除任务失败：${n}`),pe("删除任务失败")}}function ag(t){const e=Te.value.find(o=>o.id===tt.value);if(e)if(t.includes("清晰度")){const o=t.match(/(\d{3,4}x\d{3,4})/);o&&(e.detail=`已选流 ${o[1]}`)}else t.includes("完成：成功")&&(e.status="done",e.progress=100,e.detail="已完成")}function lg(t){let e;try{e=JSON.parse(t)}catch{ke("info",t);return}if(e.type==="plan"){const o=Te.value.find(n=>n.id===tt.value);o&&Array.isArray(e.items)&&(o.items=e.items.map(n=>({bvid:n.bvid,page:n.page,title:n.title,pic:n.pic,file:n.file,relPath:n.relPath||n.file,owner:n.owner||"",source:n.source||"video",collectionName:n.collectionName||"",collectionKind:n.collectionKind||"",index:n.index||0,taskId:o.id,status:"queued",progress:0})))}else if(e.type==="item"){const o=Te.value.find(n=>n.id===tt.value);if(o){const n=o.items.find(r=>r.bvid===e.bvid&&r.page===e.page&&r.file===e.file)||o.items.find(r=>r.file===e.file);n&&e.status&&(n.status=e.status==="skipped"?"done":e.status,n.status==="done"&&(n.progress=100))}}else if(e.type==="progress-item"){const o=Te.value.find(n=>n.id===tt.value);if(o&&typeof e.percent=="number"){const n=o.items.find(r=>r.bvid===e.bvid&&r.page===e.page&&r.file===e.file)||o.items.find(r=>r.file===e.file);n&&(n.progress=Math.max(0,Math.min(100,Math.round(e.percent))),e.stage&&(n.stage=e.stage),n.status==="queued"&&(n.status="running"))}}else if(e.type==="log"){const o=e.message||"";ke(e.level||"info",o),ag(o)}else if(e.type==="progress"){const o=Te.value.find(n=>n.id===tt.value);o&&e.total&&(o.progress=Math.round((e.current||0)/e.total*100),o.detail=e.label?`正在处理 ${e.current}/${e.total}`:`${o.progress}%`)}else if(e.type==="error"){ke("error",e.message||"未知错误"),gt.value=!1;const o=Te.value.find(n=>n.id===tt.value);if(o){o.status="failed",o.detail=e.message||"下载失败";for(const n of o.items)(n.status==="queued"||n.status==="running")&&(n.status="failed")}tt.value="",fi()}else if(e.type==="done"){gt.value=!1;const o=Te.value.find(n=>n.id===tt.value);if(o){o.status="done",o.progress=100,o.detail="已完成";for(const n of o.items)n.status!=="failed"&&(n.status="done",n.progress=100);Array.isArray(e.files)&&(o.files=e.files),typeof e.dir=="string"&&e.dir&&(o.dir=e.dir)}tt.value="",ke("success","任务已完成"),fi()}}function W3(t){const e=["avc","hevc","av1"],n=(Array.isArray(t)?t:typeof t=="string"&&t?[t]:[]).filter(s=>e.includes(s)),r=[...new Set(n)];for(const s of e)r.includes(s)||r.push(s);return r}async function cg(){Ac=!0;try{const t=await ye("read_config");kr.value=t,typeof t.concurrency=="number"&&(Zn.value=t.concurrency),typeof t.downloadCacheMB=="number"&&(wr.value=t.downloadCacheMB),typeof t.downloadDir=="string"&&(Bi.value=t.downloadDir),typeof t.namingTemplate=="string"&&t.namingTemplate.trim()&&(al.value=t.namingTemplate),typeof t.multiPageDirTemplate=="string"&&t.multiPageDirTemplate.trim()&&(ll.value=t.multiPageDirTemplate),typeof t.collectionDirTemplate=="string"&&t.collectionDirTemplate.trim()&&(cl.value=t.collectionDirTemplate),Bo.value=W3(t.codec),typeof t.quality=="string"&&t.quality?ci.value=t.quality:typeof t.quality=="number"&&(ci.value=t.quality===0?"auto":String(t.quality)),le&&typeof t.webRemote=="boolean"?ko.value=t.webRemote:le||(ko.value=!1),typeof t.webPort=="number"&&(as.value=t.webPort),typeof t.webUsername=="string"&&t.webUsername.trim()&&(Vn.value=t.webUsername),ys.value=typeof t.webPasswordHash=="string"&&!!t.webPasswordHash,le?Hp(Lp()):((t.themeMode==="system"||t.themeMode==="dark"||t.themeMode==="light")&&(Qo.value=t.themeMode),(t.accentMode==="system"||t.accentMode==="custom")&&(Or.value=t.accentMode),ls(t.accentColor)&&(Pr.value=t.accentColor.toLowerCase()),Array.isArray(t.recentAccents)&&(Ir.value=t.recentAccents.filter(ls).slice(0,Ad).map(e=>e.toLowerCase())))}catch(t){ke("warn",`读取配置失败：${t}`)}finally{Gp=!0,Ac=!1}}function ls(t){return typeof t=="string"&&/^#[0-9a-f]{6}$/i.test(t)}function Jl(t,e){return t.trim()?t.trim():e}async function hl(t){const e=!!(t!=null&&t.silent),o={...kr.value,concurrency:Zn.value,quality:ci.value,downloadCacheMB:wr.value,downloadDir:Bi.value,namingTemplate:Jl(al.value,Np),multiPageDirTemplate:Jl(ll.value,Fp),collectionDirTemplate:Jl(cl.value,Op),codec:Bo.value};le?(delete o.themeMode,delete o.accentMode,delete o.accentColor,delete o.recentAccents,e3({themeMode:Qo.value,customAccent:Pr.value,recentAccents:[...Ir.value]})):(o.themeMode=Qo.value,o.accentMode=Or.value,o.accentColor=Pr.value,o.recentAccents=[...Ir.value]);try{await ye("save_config",{value:o}),kr.value=o,e||(pe("设置已保存"),ke("success",le?"设置已保存，外观偏好存于当前浏览器":"设置已写入 data/config.json"))}catch(n){e||pe("保存失败"),ke("error",String(n))}}async function dg(){try{const t=await ye("web_remote_status");ko.value=le?t.enabled:!1,as.value=t.port,Vn.value=t.username,ys.value=t.hasPassword}catch(t){ke("warn",`读取 Web 远程设置失败：${t}`)}}async function ug(){try{const t=await ye("web_remote_reset");return ko.value=!1,as.value=t.port,Vn.value="",En.value="",Ia.value="",ys.value=!1,le||await ye("web_remote_stop").catch(()=>{}),pe("已重置 Web 远程账户与全部通行密钥"),ke("success",`Web 远程已恢复为未设置状态，清除 ${t.credentialsRemoved??0} 个通行密钥`),!0}catch(t){return pe("重置 Web 远程失败"),ke("error",`重置 Web 远程失败：${t}`),!1}}async function q3(t){if(t&&(!Vn.value.trim()||!ys.value)){ko.value=!1,pe("请先设置远程用户名和密码，再开启 Web 远程");return}try{const e=await ye("web_remote_set_enabled",{enabled:t});ko.value=e.enabled,pe(t?"Web 远程已开启":"Web 远程已关闭"),ke("success",`Web 远程已${t?"开启":"关闭"}`)}catch(e){ko.value=!t,pe(t?"开启 Web 远程失败":"关闭 Web 远程失败"),ke("error",`切换 Web 远程失败：${e}`)}}async function G3(){if(!Vn.value.trim()){await ug();return}if(En.value){if(En.value.length<6){pe("密码至少 6 位，且不能全是数字");return}if(/^\d+$/.test(En.value)){pe("密码不能全是数字");return}if(En.value!==Ia.value){pe("两次输入的密码不一致");return}}try{const t=await ye("web_remote_save_config",{port:as.value,username:Vn.value.trim(),password:En.value});ko.value=t.enabled,as.value=t.port,Vn.value=t.username,ys.value=t.hasPassword,En.value="",Ia.value="",pe("远程设置已保存"),ke("success",`远程设置已保存，端口 ${t.port}`)}catch(t){pe("保存远程设置失败"),ke("error",String(t))}}function K3(){!Gp||Ac||qp.value||(ji&&window.clearTimeout(ji),ji=window.setTimeout(()=>{ji=void 0,hl({silent:!0})},180))}bn([Bi,al,ll,cl,ci,Bo,Zn,wr],K3,{deep:!0});async function X3(){try{const t=await ye("choose_download_dir");if(!t)return;Bi.value=t,pe("下载目录已更新")}catch(t){pe("当前环境无法选择文件夹"),ke("warn",`选择下载目录失败：${t}`)}}function hg(){document.documentElement.dataset.theme=Kr.value?"dark":"light",j$(Fa.value),W$(Kr.value,Fa.value),le||(Ws.setTheme(Qo.value==="system"?null:Qo.value).catch(()=>{}),$n==="windows"&&ye("apply_window_material",{dark:Kr.value}).catch(()=>{}))}bn([Kr,Fa],hg);function J3(t){Qo.value=t,hl({silent:!0})}function Y3(t){Or.value=t,hl({silent:!0})}function Q3(t){if(!ls(t))return;const e=t.toLowerCase();Or.value="custom",Pr.value=e,Ir.value=[e,...Ir.value.filter(o=>o!==e)].slice(0,Ad),hl({silent:!0})}async function fg(){try{const t=await ye("max_download_cache_mb");Number.isFinite(t)&&t>0&&(Pd.value=t)}catch{}}async function za(){if(!le)try{const t=await ye("system_accent_color");ls(t)&&(Bd.value=t.toLowerCase())}catch{}}let go=null;function Tc(t){zp.value=t.matches}async function Z3(t){try{t==="min"&&await Ws.minimize(),t==="max"&&await Ws.toggleMaximize(),t==="close"&&await Ws.close()}catch{}}async function pg(){try{const e=(await ye("list_download_queue")).map(o=>({...o,args:Array.isArray(o.args)?o.args:Ih(o.args),files:Array.isArray(o.files)?o.files:Ih(o.files),items:(Array.isArray(o.items)?o.items:t4(o.items)).map(n=>({...n,taskId:o.id}))}));Te.value=e}catch(t){ke("warn",`读取下载队列失败：${t}`)}jp=!0}async function e4(){let t="";if(le)try{const o=await ye("cli_status");o.running&&o.runId&&(t=o.runId)}catch{}const e=t&&Te.value.some(o=>o.id===t&&o.status==="running");e&&(tt.value=t,gt.value=!0);for(const o of Te.value)if(!(o.id===t&&e)&&(o.status==="running"||o.status==="queued")){o.status="paused",o.detail="已暂停（可续传）";for(const n of o.items)(n.status==="running"||n.status==="queued")&&(n.status="paused")}e&&ke("info","已恢复进行中的下载任务")}function Ih(t){if(typeof t!="string"||!t.trim())return[];try{const e=JSON.parse(t);return Array.isArray(e)?e.filter(o=>typeof o=="string"):[]}catch{return[]}}function t4(t){if(typeof t!="string"||!t.trim())return[];try{const e=JSON.parse(t);return Array.isArray(e)?e.filter(o=>!!o&&typeof o=="object").map(o=>({bvid:String(o.bvid||""),page:Number(o.page)||1,title:String(o.title||""),pic:String(o.pic||""),file:String(o.file||""),relPath:String(o.relPath||o.file||""),owner:String(o.owner||""),source:["video","user","season","series"].includes(String(o.source))?o.source:"video",collectionName:String(o.collectionName||""),collectionKind:["user","season","series"].includes(String(o.collectionKind))?o.collectionKind:"",index:Number(o.index)||0,taskId:String(o.taskId||""),status:["running","queued","done","failed","paused"].includes(String(o.status))?o.status:"queued",progress:typeof o.progress=="number"?Math.max(0,Math.min(100,o.progress)):0,stage:["video","audio","merge"].includes(String(o.stage))?o.stage:void 0})):[]}catch{return[]}}async function o4(){const t=Te.value.filter(o=>o.status==="running"),e=t.map(o=>o.id);try{await ye("clear_download_queue",{keepIds:e}),Te.value=t,pe("已清空队列")}catch(o){ke("warn",`清空队列失败：${o}`),pe("清空队列失败")}}async function n4(){var n,r;Ur.forEach(s=>s&&s()),Ur=[];const t=await Tl("close-requested",Vp);if(Ur.push(t),go=((n=window.matchMedia)==null?void 0:n.call(window,"(prefers-color-scheme: dark)"))??null,go&&(Tc(go),(r=go.addEventListener)==null||r.call(go,"change",Tc)),le||window.addEventListener("focus",za),!le)try{Pa.value=await ye("supports_system_accent")}catch{Pa.value=$n==="windows"||$n==="macos"}if(await Promise.all([Kp(),pg(),Md(),fg(),...le?[]:[za()]]),await e4(),await cg(),await dg(),!le){try{const s=await ye("web_remote_set_enabled",{enabled:!1});ko.value=(s==null?void 0:s.enabled)===!0}catch(s){ko.value=!1,ke("warn",`启动时关闭 Web 远程失败：${s}`)}kr.value&&typeof kr.value=="object"&&(kr.value.webRemote=!1)}hg(),await Jp();const e=await Tl("cli-line",s=>{s.payload.run_id===tt.value&&lg(s.payload.line)}),o=await Tl("cli-done",s=>{if(s.payload.run_id===tt.value){if(s.payload.code!==0){const i=Te.value.find(a=>a.id===s.payload.run_id);if(i&&i.status==="running"){i.status="failed",i.detail=`下载失败（进程退出码 ${s.payload.code}）`;for(const a of i.items)(a.status==="queued"||a.status==="running")&&(a.status="failed")}pe("下载失败，请查看日志")}gt.value=!1,tt.value="",fi()}});Ur.push(e,o);try{Cc.value=await Ws.isMaximized()}catch{Cc.value=!1}}function r4(){var t;Ur.forEach(e=>e&&e()),Ur=[],Xr(),(t=go==null?void 0:go.removeEventListener)==null||t.call(go,"change",Tc),window.removeEventListener("focus",za),Gs&&window.clearTimeout(Gs)}const s4={nav:Z$,dark:Kr,themeMode:Qo,accentMode:Or,customAccent:Pr,recentAccents:Ir,effectiveAccent:Wp,systemAccent:Bd,supportsAccent:Pa,maximized:Cc,target:il,kind:gn,quality:ci,concurrency:Zn,cacheMB:wr,maxCacheMB:Pd,force:Ci,allPages:Dp,downloadDir:Bi,namingTemplate:al,multiPageDirTemplate:ll,collectionDirTemplate:cl,running:gt,logs:Vr,toast:Bc,activeRunId:tt,configRaw:kr,webRemote:ko,webRemotePort:as,webRemoteUsername:Vn,webRemotePassword:En,webRemotePasswordConfirm:Ia,webRemoteHasPassword:ys,user:vo,loginDialogOpen:Id,qr:Gt,modalOpen:t3,openModal:o3,closeModal:n3,confirmOpen:Td,confirmTaskIds:Nd,confirmRowCount:Rp,alsoDeleteFiles:Fd,askDelete:r3,confirmDelete:s3,closeConfirmOpen:Od,requestClose:Vp,doShutdown:Up,inspecting:qs,inspectStage:dl,inspectResult:uo,inspectSource:Tr,inspectKind:Ai,selectedPages:Cn,pageQuality:$r,pageCodec:di,batchQuality:vn,listSelected:Mt,itemPages:St,itemQuality:Sr,itemCodec:ui,codecOrder:Bo,history:Na,tasks:Te,itemDetailLoading:xr,itemDetailLoaded:Nr,showResult:i3,cacheInvalid:qp,isVideo:a3,videoInfo:ws,listInfo:Pn,activeCount:c3,doneCount:d3,overall:u3,codecOrderLabel:Ed,accentColors:Fa,notify:pe,addLog:ke,qualityLabelFor:zd,qualityOptionsFor:h3,qualityOptionsForItem:f3,codecLabelFor:v3,codecOptionsFor:p3,codecOptionsForItem:g3,fmtDuration:b3,formatTime:m3,loadHistory:Kp,pushHistory:Pc,useHistory:y3,refreshLoginState:Md,checkExpiredCredentials:Jp,openUserSpace:w3,logout:k3,openVideoFile:$3,showInFolder:S3,openLoginDialog:Ld,closeLoginDialog:Qp,refreshQr:x3,togglePage:C3,isAllPagesSelected:Zp,toggleAllPages:B3,effectiveSelected:eg,toggleListItem:A3,isAllListItemsSelected:tg,toggleAllListItems:P3,isItemAllPages:Oa,toggleItemAllPages:I3,toggleItemPage:T3,listSelectionSpec:og,loadItemDetail:ng,observeItemDetail:O3,unobserveItemDetail:E3,switchKind:z3,resetInspect:rg,reparseCurrent:M3,doInspect:Dd,historyKey:Hd,launchDownload:Pi,startBatchDownload:L3,startPageDownload:H3,startListBatchDownload:D3,startItemDownload:R3,pauseTask:V3,resumeTask:U3,redownloadTask:j3,deleteTasks:ig,markTask:ag,handleCliLine:lg,loadConfig:cg,changeDownloadDir:X3,setThemeMode:J3,setAccentMode:Y3,chooseAccent:Q3,refreshSystemAccent:za,refreshMaxCache:fg,windowAction:Z3,loadWebRemoteStatus:dg,saveWebRemote:G3,resetWebRemote:ug,toggleWebRemote:q3,loadQueue:pg,clearQueue:o4,init:n4,dispose:r4};function ct(){return s4}const i4="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAEAAAABACAYAAACqaXHeAAACN0lEQVR42u2bv0+DQBTHH9hGk3awIdG1ujgWJydT/gRNXOyi/gXiXyL8BcYFR+MfYIJxctKOLtrBRRNSE9tErRZ5xZpqaQHL8eP6XkJD4O7o98O9dwfHE2HKTSQABGC6Ledb4qRZBru77+wpziZnRNeNs5kgiDpslxrjCgpjmzGsQ+dXzfhN1qAmHYQHYFjXGbrj/j2iJq0GjwGGpXEkHnpaXE0BeoDr8/dcRjxBXPobE4Z7gN1VgVfz0OY1ClQ5HvWqQQDIHAOQaSJEAMLOBCM2ZSEHR2sFKBdnfh1vtD5h76oN5tMH3z3ASzwaHsNz3PcAL/FBzlEMIAAEgAAQAAJAAAgAASAABIAAEAACQAAIAAEgABkEMJ8XIikDaX0niH/+dL0IymL+3200t0ojz5mPHdi8bMFzx05nD1BX5iYS72fYNl6DYkBaAWi3r1BvslvYwLbxGqkFgL6pnL8wgYBtYttR+j8TF2ABgZV4ZjEgSggsxTMNglFAYC2e+SjQh3Dx1Ald9+zhnbn4WIbBPoTju7fAdbDsRsQTnsRXh3edtX+0neVZX/H9stwtj/tBiFt8It8HjIKQhPjEpsIoVB+Y0eF+EuLB80tRw7Ljuni54PJvtLvxKa5JQqIuMGixCqenweAA6hzrrQcBYHIMwPQHIIgat/I9tA0DcL+n1zmU75k/NC5lBhOPKtz4fk2Sw40CbgWdizs/Qrx/1hj8pNCo32lzlQxFe7Pn8xOlzdFbYQJAAHi3L/1x2083/HvKAAAAAElFTkSuQmCC",a4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M15.24 16.5a.75.75 0 0 1 .1 1.5H4.76a.75.75 0 0 1-.1-1.5h10.6M10 2c.38 0 .7.28.75.65v10.3l2.97-2.98c.27-.26.68-.29.98-.07l.08.07c.27.27.3.68.07.98l-.07.08-4.24 4.25-.07.07-.1.05-.03.03-.1.03-.11.03-.07.01H10l-.15-.01-.08-.03a1 1 0 0 1-.26-.14l-4.29-4.29A.75.75 0 0 1 6.2 9.9l.08.07 2.97 2.97V2.75c0-.41.34-.75.75-.75"/></svg>',l4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M15.5 17a.5.5 0 0 1 .09 1H4.5a.5.5 0 0 1-.09-1H15.5M10 2a.5.5 0 0 1 .5.41V14.3l3.64-3.65a.5.5 0 0 1 .64-.06l.07.06c.17.17.2.44.06.63l-.06.07-4.5 4.5a.5.5 0 0 1-.25.14L10 16a.5.5 0 0 1-.4-.2l-4.46-4.45a.5.5 0 0 1 .64-.76l.07.06 3.65 3.64V2.5c0-.27.22-.5.5-.5"/></svg>',c4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M2 4.5c0-.28.22-.5.5-.5h11a.5.5 0 0 1 0 1h-11a.5.5 0 0 1-.5-.5m0 10c0-.28.22-.5.5-.5h10a.5.5 0 0 1 0 1h-10a.5.5 0 0 1-.5-.5M2.5 9a.5.5 0 0 0 0 1h15a.5.5 0 0 0 0-1z"/></svg>',d4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M1.91 7.38A8.5 8.5 0 0 1 3.7 4.3a.5.5 0 0 1 .54-.13l1.92.68a1 1 0 0 0 1.32-.76l.36-2a.5.5 0 0 1 .4-.4 9 9 0 0 1 3.55 0q.32.08.38.4l.37 2a1 1 0 0 0 1.32.76l1.92-.68a.5.5 0 0 1 .54.13 8.5 8.5 0 0 1 1.78 3.08q.08.31-.15.54l-1.56 1.32a1 1 0 0 0 0 1.52l1.56 1.32a.5.5 0 0 1 .15.54 8.5 8.5 0 0 1-1.78 3.08.5.5 0 0 1-.54.13l-1.92-.68a1 1 0 0 0-1.32.76l-.37 2a.5.5 0 0 1-.38.4 8.5 8.5 0 0 1-3.56 0 .5.5 0 0 1-.39-.4l-.36-2a1 1 0 0 0-1.32-.76l-1.92.68a.5.5 0 0 1-.54-.13 8.5 8.5 0 0 1-1.78-3.08.5.5 0 0 1 .15-.54l1.56-1.32a1 1 0 0 0 0-1.52L2.06 7.92a.5.5 0 0 1-.15-.54m1.06 0 1.3 1.1a2 2 0 0 1 0 3.04l-1.3 1.1q.45 1.19 1.25 2.16l1.6-.58a2 2 0 0 1 2.63 1.53l.3 1.67a8 8 0 0 0 2.5 0l.3-1.67a2 2 0 0 1 2.64-1.53l1.6.58a8 8 0 0 0 1.24-2.16l-1.3-1.1a2 2 0 0 1 0-3.04l1.3-1.1a8 8 0 0 0-1.25-2.16l-1.6.58a2 2 0 0 1-2.63-1.53l-.3-1.67a8 8 0 0 0-2.5 0l-.3 1.67A2 2 0 0 1 5.81 5.8l-1.6-.58a8 8 0 0 0-1.24 2.16M7.5 10a2.5 2.5 0 1 1 5 0 2.5 2.5 0 0 1-5 0m1 0a1.5 1.5 0 1 0 3 0 1.5 1.5 0 0 0-3 0"/></svg>',u4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M2 6.5A2.5 2.5 0 0 1 4.5 4h11A2.5 2.5 0 0 1 18 6.5v7a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 2 13.5zM4.5 5C3.67 5 3 5.67 3 6.5v7c0 .83.67 1.5 1.5 1.5h11c.83 0 1.5-.67 1.5-1.5v-7c0-.83-.67-1.5-1.5-1.5zM15 6.5a.5.5 0 0 1 1 0v1a.5.5 0 0 1-1 0zm.5 5.5a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 1 0v-1a.5.5 0 0 0-.5-.5M15 9.5a.5.5 0 0 1 1 0v1a.5.5 0 0 1-1 0zM4.5 6a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 1 0v-1a.5.5 0 0 0-.5-.5M4 12.5a.5.5 0 0 1 1 0v1a.5.5 0 0 1-1 0zM4.5 9a.5.5 0 0 0-.5.5v1a.5.5 0 0 0 1 0v-1a.5.5 0 0 0-.5-.5"/></svg>',h4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M4.5 6.75a2.25 2.25 0 1 1 4.5 0 2.25 2.25 0 0 1-4.5 0M6.75 3.5a3.25 3.25 0 1 0 0 6.5 3.25 3.25 0 0 0 0-6.5m5.69 11.65q.79.33 2.06.35c1.88 0 2.92-.67 3.47-1.43a3 3 0 0 0 .53-1.5v-.07c0-.83-.67-1.5-1.5-1.5h-4.63q.36.44.53 1H17c.28 0 .5.22.5.5v.1l-.04.22q-.05.29-.3.66c-.33.46-1.04 1.02-2.66 1.02q-1.08-.01-1.69-.28-.12.43-.37.93M1.5 13c0-1.1.9-2 2-2H10a2 2 0 0 1 2 2v.08l-.01.18q-.01.17-.08.45c-.08.37-.25.86-.6 1.36-.7 1.01-2.05 1.93-4.56 1.93s-3.87-.92-4.57-1.93a4 4 0 0 1-.68-1.99V13m1 .06v.1l.06.33c.07.27.2.64.45 1C3.49 15.2 4.5 16 6.75 16s3.26-.8 3.74-1.5a3 3 0 0 0 .5-1.42l.01-.02V13a1 1 0 0 0-1-1H3.5a1 1 0 0 0-1 1zM13 7.5a1.5 1.5 0 1 1 3 0 1.5 1.5 0 0 1-3 0M14.5 5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5"/></svg>',f4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M2 5c0-1.1.9-2 2-2h8a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2zm2-1a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1zm2 11a2 2 0 0 1-1.73-1H12a3 3 0 0 0 3-3V5.27c.6.34 1 .99 1 1.73v4a4 4 0 0 1-4 4zm2 2a2 2 0 0 1-1.73-1H12a5 5 0 0 0 5-5V7.27c.6.34 1 .99 1 1.73v2a6 6 0 0 1-6 6z"/></svg>',p4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M7 11.25v-4.5c0-.6.67-.95 1.17-.61l3.61 2.45c.3.2.3.63 0 .82l-3.6 2.46A.75.75 0 0 1 7 11.25M2 5.5A2.5 2.5 0 0 1 4.5 3h9A2.5 2.5 0 0 1 16 5.5v7a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 2 12.5zM4.5 4C3.67 4 3 4.67 3 5.5v7c0 .83.67 1.5 1.5 1.5h9c.83 0 1.5-.67 1.5-1.5v-7c0-.83-.67-1.5-1.5-1.5zm0 12c.46.6 1.18 1 2 1H14a4 4 0 0 0 4-4V7.5c0-.82-.4-1.54-1-2V13a3 3 0 0 1-3 3z"/></svg>',g4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M11 15h2v2h-2zm4 0h2v2h-2zm-4-4h2v2h-2zm2 2h2v2h-2zm2-2h2v2h-2zM3 5c0-1.1.9-2 2-2h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm2-1a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1zm0 1h2v2H5zm-2 8c0-1.1.9-2 2-2h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm2-1a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1zm0 1h2v2H5zm6-8c0-1.1.9-2 2-2h2a2 2 0 0 1 2 2v2a2 2 0 0 1-2 2h-2a2 2 0 0 1-2-2zm2-1a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h2a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1zm0 1h2v2h-2z"/></svg>',v4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M8 6a.5.5 0 0 1 .09 1H6a3 3 0 0 0-.2 6H8a.5.5 0 0 1 .09 1H6a4 4 0 0 1-.22-8H8m6 0a4 4 0 0 1 .22 8H12a.5.5 0 0 1-.09-1H14a3 3 0 0 0 .2-6H12a.5.5 0 0 1-.09-1H14M6 9.5h8a.5.5 0 0 1 .09 1H6a.5.5 0 0 1-.09-1zh8z"/></svg>',b4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M13.73 14.44a6.5 6.5 0 1 1 .7-.7l3.42 3.4a.5.5 0 0 1-.63.77l-.07-.06zm-.71-.71A5.5 5.5 0 0 0 15 9.5a5.5 5.5 0 1 0-1.98 4.23"/></svg>',m4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M17.22 8.68a1.5 1.5 0 0 1 0 2.63l-10 5.5A1.5 1.5 0 0 1 5 15.5v-11A1.5 1.5 0 0 1 7.22 3.2z"/></svg>',y4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M4.5 3C3.67 3 3 3.67 3 4.5v11c0 .83.67 1.5 1.5 1.5h11c.83 0 1.5-.67 1.5-1.5v-11c0-.83-.67-1.5-1.5-1.5z"/></svg>',w4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M3.37 10.17a.5.5 0 0 0-.74.66l4 4.5c.19.22.52.23.72.02l10.5-10.5a.5.5 0 0 0-.7-.7L7.02 14.27z"/></svg>',k4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M7.65 4.15c.2-.2.5-.2.7 0l5.49 5.46c.21.22.21.57 0 .78l-5.49 5.47a.5.5 0 0 1-.7-.71L12.8 10 7.65 4.85a.5.5 0 0 1 0-.7"/></svg>',$4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M9.16 16.87a.5.5 0 1 0 .67-.74L3.67 10.5H17.5a.5.5 0 0 0 0-1H3.67l6.16-5.63a.5.5 0 0 0-.67-.74L2.24 9.44a.75.75 0 0 0 0 1.11z"/></svg>',S4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="m4.09 4.22.06-.07a.5.5 0 0 1 .63-.06l.07.06L10 9.29l5.15-5.14a.5.5 0 0 1 .63-.06l.07.06c.18.17.2.44.06.63l-.06.07L10.71 10l5.14 5.15c.18.17.2.44.06.63l-.06.07a.5.5 0 0 1-.63.06l-.07-.06L10 10.71l-5.15 5.14a.5.5 0 0 1-.63.06l-.07-.06a.5.5 0 0 1-.06-.63l.06-.07L9.29 10 4.15 4.85a.5.5 0 0 1-.06-.63l.06-.07z"/></svg>',x4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M3 10c0-.28.22-.5.5-.5h13a.5.5 0 0 1 0 1h-13A.5.5 0 0 1 3 10"/></svg>',_4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M3 5c0-1.1.9-2 2-2h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zm2-1a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V5a1 1 0 0 0-1-1z"/></svg>',C4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M4.5 3A2.5 2.5 0 0 0 2 5.5v9A2.5 2.5 0 0 0 4.5 17h11a2.5 2.5 0 0 0 2.5-2.5v-7A2.5 2.5 0 0 0 15.5 5H9.7L8.23 3.51A1.8 1.8 0 0 0 6.98 3zM3 5.5C3 4.67 3.67 4 4.5 4h2.48q.32 0 .53.22L8.8 5.5 7.44 6.85a.5.5 0 0 1-.35.15H3zM3 8h4.09c.4 0 .78-.16 1.06-.44L9.7 6h5.79c.83 0 1.5.67 1.5 1.5v7c0 .83-.67 1.5-1.5 1.5h-11A1.5 1.5 0 0 1 3 14.5z"/></svg>',B4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M4 10a6 6 0 0 1 10.47-4H12.5a.5.5 0 0 0 0 1h3a.5.5 0 0 0 .5-.5v-3a.5.5 0 0 0-1 0v1.6a7 7 0 1 0 1.98 4.36.5.5 0 1 0-1 .08L16 10a6 6 0 0 1-12 0"/></svg>',A4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M10.5 8.91a.5.5 0 0 0-1 .09v4.6a.5.5 0 0 0 1-.1V8.91m.3-2.16a.75.75 0 1 0-1.5 0 .75.75 0 0 0 1.5 0M18 10a8 8 0 1 0-16 0 8 8 0 0 0 16 0M3 10a7 7 0 1 1 14 0 7 7 0 0 1-14 0"/></svg>',P4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M9.65 2.15c.2-.2.5-.2.7 0l2 2a.5.5 0 0 1-.7.7L10.5 3.71V6.5a.5.5 0 0 1-1 0V3.7L8.35 4.86a.5.5 0 1 1-.7-.7zM10 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4m0-1a1 1 0 1 1 0-2 1 1 0 0 1 0 2m5.85 1.35 2-2a.5.5 0 0 0 0-.7l-2-2a.5.5 0 0 0-.7.7l1.14 1.15H13.5a.5.5 0 0 0 0 1h2.8l-1.15 1.15a.5.5 0 0 0 .7.7m-5.5 5.5 2-2a.5.5 0 0 0-.7-.7l-1.15 1.14V13.5a.5.5 0 0 0-1 0v2.8l-1.15-1.15a.5.5 0 0 0-.7.7l2 2c.2.2.5.2.7 0m-8.2-7.5a.5.5 0 0 1 0-.7l2-2a.5.5 0 1 1 .7.7L3.71 9.5H6.5a.5.5 0 0 1 0 1H3.7l1.15 1.15a.5.5 0 0 1-.7.7z"/></svg>',I4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M5 2a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h2a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zM4 4a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zm9-2a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h2a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2zm-1 2a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1z"/></svg>',T4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M8.5 4h3a1.5 1.5 0 0 0-3 0m-1 0a2.5 2.5 0 0 1 5 0h5a.5.5 0 0 1 0 1h-1.05l-1.2 10.34A3 3 0 0 1 12.27 18H7.73a3 3 0 0 1-2.98-2.66L3.55 5H2.5a.5.5 0 0 1 0-1zM5.74 15.23A2 2 0 0 0 7.73 17h4.54a2 2 0 0 0 1.99-1.77L15.44 5H4.56zM8.5 7.5c.28 0 .5.22.5.5v6a.5.5 0 0 1-1 0V8c0-.28.22-.5.5-.5M12 8a.5.5 0 0 0-1 0v6a.5.5 0 0 0 1 0z"/></svg>',N4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M15 2.5a.5.5 0 0 1 1 0v4.9a.6.6 0 0 1-.6.6h-4.9a.5.5 0 0 1 0-1h3.6l-3.48-3.02a4 4 0 1 0-5.24 6.04l8.17 7.1a.5.5 0 1 1-.66.76l-8.17-7.1a5 5 0 1 1 6.56-7.55L15 6.46z"/></svg>',F4='<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20"><path d="M8.5 11.25a.75.75 0 1 0 0-1.5.75.75 0 0 0 0 1.5M11 3.5a.5.5 0 0 0-.58-.5l-7 1.08a.5.5 0 0 0-.42.49v10.86c0 .25.18.46.42.5l7 1.07a.5.5 0 0 0 .58-.5V10h5.17l-1 .87a.5.5 0 0 0 .66.76l2-1.75a.5.5 0 0 0 0-.76l-2-1.75a.5.5 0 1 0-.65.76l1 .87H11zm-1 .58v11.84L4 15V5zM12.5 16H12v-5h1v4.5a.5.5 0 0 1-.5.5M12 8V4h.5c.28 0 .5.22.5.5V8z"/></svg>',Th={app:a4,download:l4,queue:c4,settings:d4,film:u4,people:h4,collection:f4,series:p4,mica:g4,link:v4,search:b4,play:m4,stop:y4,check:w4,chevron:k4,back:$4,close:S4,minimize:x4,maximize:_4,folder:C4,refresh:B4,info:A4,drag:P4,pause:I4,delete:T4,redo:N4,signout:F4};function O4(t){return Th[t]??Th.info}const E4=["innerHTML"],z4=qe({__name:"FluentIcon",props:{name:{},size:{default:20}},setup(t){const e=t,o=fe(()=>O4(e.name)),n=fe(()=>`${e.size}px`);return(r,s)=>(y(),_("span",{class:"fluent-icon",style:Ro({width:n.value,height:n.value}),innerHTML:o.value},null,12,E4))}}),Ge=(t,e)=>{const o=t.__vccOpts||t;for(const[n,r]of e)o[n]=r;return o},ne=Ge(z4,[["__scopeId","data-v-93cda103"]]),M4={class:"titlebar","data-tauri-drag-region":""},L4={key:0,class:"traffic-lights"},H4={class:"brand","data-tauri-drag-region":""},D4=["src"],R4={key:1,class:"window-actions"},V4=qe({__name:"TitleBar",setup(t){const{windowAction:e}=ct();return(o,n)=>(y(),_("header",M4,[f($n)==="macos"?(y(),_("div",L4,[u("button",{class:"tl close",title:"关闭",onClick:n[0]||(n[0]=r=>f(e)("close"))},[...n[6]||(n[6]=[u("span",null,"×",-1)])]),u("button",{class:"tl min",title:"最小化",onClick:n[1]||(n[1]=r=>f(e)("min"))},[...n[7]||(n[7]=[u("span",null,"−",-1)])]),u("button",{class:"tl max",title:"最大化",onClick:n[2]||(n[2]=r=>f(e)("max"))},[...n[8]||(n[8]=[u("span",null,"⤢",-1)])])])):ie("",!0),u("div",H4,[u("img",{class:"brand-icon",src:f(i4),alt:"",draggable:"false"},null,8,D4),n[9]||(n[9]=u("span",{class:"brand-name","data-tauri-drag-region":""},"Bilibili Downloader",-1))]),f($n)!=="macos"?(y(),_("div",R4,[u("button",{class:"chrome-btn",title:"最小化",onClick:n[3]||(n[3]=r=>f(e)("min"))},[T(ne,{name:"minimize",size:14})]),u("button",{class:"chrome-btn",title:"最大化",onClick:n[4]||(n[4]=r=>f(e)("max"))},[T(ne,{name:"maximize",size:13})]),u("button",{class:"chrome-btn close",title:"关闭",onClick:n[5]||(n[5]=r=>f(e)("close"))},[T(ne,{name:"close",size:14})])])):ie("",!0)]))}}),U4=Ge(V4,[["__scopeId","data-v-076cfb1f"]]),j4='<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 32 32"><g filter="url(#svg-afa3142f-0d4a-456b-9960-9cdb474edf8f-a)"><rect width="27.875" height="27.875" x="2.066" y="1.563" fill="url(#svg-2c51e96b-d1e3-4888-8458-0901bc265d77-b)" rx="3.6"/><rect width="27.875" height="27.875" x="2.066" y="1.563" fill="url(#svg-f6140a27-d662-4cee-976d-c5bdbfdef717-c)" rx="3.6"/></g><g filter="url(#svg-b8b75542-e543-47a8-8f28-7cfab4564295-d)"><path stroke="url(#svg-94eb494d-1b99-404b-b4ae-efd8fdd61235-e)" stroke-linecap="round" stroke-width="1.5" d="M28.253 4.063v22.875"/></g><g filter="url(#svg-f1c5d283-076d-4f86-855f-ec9b0d3bca2f-f)"><path stroke="url(#svg-9fe5600f-c4a4-4855-9e89-78cb58a432d6-g)" stroke-linecap="round" stroke-width="1.5" d="M5.53 3.375h21.78"/></g><g filter="url(#svg-c1a1bc66-af22-48e9-8059-6954bd6a9456-h)"><path fill="#579fff" d="M15 6.444a1 1 0 0 0-1 1v9.75a.25.25 0 0 1-.25.25h-3.063c-.9 0-1.342 1.096-.693 1.72l5.312 5.113a1 1 0 0 0 1.387 0l5.313-5.113c.648-.624.207-1.72-.694-1.72H18.25a.25.25 0 0 1-.25-.25v-9.75a1 1 0 0 0-1-1z"/></g><g filter="url(#svg-aa0f95cc-94a3-44e3-9bcc-34875c6e76c0-i)"><path fill="#fcf2ff" d="M15 6.444a1 1 0 0 0-1 1v9.75a.25.25 0 0 1-.25.25h-3.063c-.9 0-1.342 1.096-.693 1.72l5.312 5.113a1 1 0 0 0 1.387 0l5.313-5.113c.648-.624.207-1.72-.694-1.72H18.25a.25.25 0 0 1-.25-.25v-9.75a1 1 0 0 0-1-1z"/></g><defs><filter id="svg-afa3142f-0d4a-456b-9960-9cdb474edf8f-a" width="28.875" height="28.875" x="2.066" y=".563" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx="1" dy="-1"/><feGaussianBlur stdDeviation="1.5"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.188235 0 0 0 0 0.470588 0 0 0 0 0.843137 0 0 0 1 0"/><feBlend in2="shape" result="effect1_innerShadow_18590_750"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dy="-1"/><feGaussianBlur stdDeviation="1.5"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.27451 0 0 0 0 0.34902 0 0 0 0 0.8 0 0 0 1 0"/><feBlend in2="effect1_innerShadow_18590_750" result="effect2_innerShadow_18590_750"/></filter><filter id="svg-b8b75542-e543-47a8-8f28-7cfab4564295-d" width="5.5" height="28.375" x="25.503" y="1.313" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_18590_750" stdDeviation="1"/></filter><filter id="svg-f1c5d283-076d-4f86-855f-ec9b0d3bca2f-f" width="27.281" height="5.5" x="2.78" y=".625" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_18590_750" stdDeviation="1"/></filter><filter id="svg-c1a1bc66-af22-48e9-8059-6954bd6a9456-h" width="14.63" height="20.112" x="8.685" y="5.444" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_18590_750" stdDeviation=".5"/></filter><filter id="svg-aa0f95cc-94a3-44e3-9bcc-34875c6e76c0-i" width="13.43" height="18.912" x="9.285" y="6.044" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx="-.4" dy=".4"/><feGaussianBlur stdDeviation=".375"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.901961 0 0 0 0 0.854902 0 0 0 0 0.980392 0 0 0 1 0"/><feBlend in2="shape" result="effect1_innerShadow_18590_750"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx=".4" dy="-.4"/><feGaussianBlur stdDeviation=".2"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 0.988235 0 0 0 0 1 0 0 0 1 0"/><feBlend in2="effect1_innerShadow_18590_750" result="effect2_innerShadow_18590_750"/></filter><linearGradient id="svg-2c51e96b-d1e3-4888-8458-0901bc265d77-b" x1="16.003" x2="16.003" y1="5.137" y2="38.39" gradientUnits="userSpaceOnUse"><stop stop-color="#5cb7ff"/><stop offset="1" stop-color="#4878dd"/></linearGradient><linearGradient id="svg-94eb494d-1b99-404b-b4ae-efd8fdd61235-e" x1="28.753" x2="28.753" y1="4.063" y2="26.938" gradientUnits="userSpaceOnUse"><stop stop-color="#7fd9ff"/><stop offset="1" stop-color="#639df4"/></linearGradient><linearGradient id="svg-9fe5600f-c4a4-4855-9e89-78cb58a432d6-g" x1="28.467" x2="2.936" y1="3.625" y2="3.625" gradientUnits="userSpaceOnUse"><stop stop-color="#7dd8ff"/><stop offset="1" stop-color="#5db6ff"/></linearGradient><radialGradient id="svg-f6140a27-d662-4cee-976d-c5bdbfdef717-c" cx="0" cy="0" r="1" gradientTransform="rotate(136.771 13.137 7.32)scale(2.14444 2.50466)" gradientUnits="userSpaceOnUse"><stop stop-color="#7bd7ff"/><stop offset="1" stop-color="#7bd7ff" stop-opacity="0"/></radialGradient></defs></svg>',W4='<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 32 32"><g filter="url(#svg-a00bfa46-92c3-475a-9f81-3083968bf8ab-a)"><path fill="url(#svg-1fc62560-2b43-4728-90f5-78941a5faa39-b)" d="M5.072 4.635a1.6 1.6 0 0 1 1.6-1.6h18.656a1.6 1.6 0 0 1 1.6 1.6V28.37a1.6 1.6 0 0 1-1.6 1.6H6.672a1.6 1.6 0 0 1-1.6-1.6z"/><path fill="url(#svg-25ce23ab-2504-45b7-81b8-4d510062807b-c)" d="M5.072 4.635a1.6 1.6 0 0 1 1.6-1.6h18.656a1.6 1.6 0 0 1 1.6 1.6V28.37a1.6 1.6 0 0 1-1.6 1.6H6.672a1.6 1.6 0 0 1-1.6-1.6z"/></g><g filter="url(#svg-7b64f222-cf37-4b4e-8c05-39d6f8e5e98d-d)"><path fill="#cd7d52" d="M7.951 5.531c-.69 0-1.25.56-1.25 1.25v20.192c0 .69.56 1.25 1.25 1.25h10.691a.75.75 0 0 0 .53-.22l5.153-5.153a.75.75 0 0 0 .22-.53V6.781c0-.69-.56-1.25-1.25-1.25z"/></g><g filter="url(#svg-296c162a-2513-4ef1-83b3-8a2ada1d7104-e)"><path fill="url(#svg-805ed30e-1986-434b-82d3-c3daaa18a06e-f)" d="M8.318 5.156c-.69 0-1.25.56-1.25 1.25v20.192c0 .69.56 1.25 1.25 1.25H19.01a.75.75 0 0 0 .53-.22l5.152-5.153a.75.75 0 0 0 .22-.53V6.406c0-.69-.56-1.25-1.25-1.25z"/></g><rect width="13.914" height=".977" x="9.037" y="12.016" fill="#9b96a2" rx=".488"/><rect width="13.914" height=".977" x="9.037" y="15.023" fill="#9b96a2" rx=".488"/><rect width="13.914" height=".977" x="9.037" y="18.031" fill="#9b96a2" rx=".488"/><rect width="8.969" height=".977" x="9.037" y="21.039" fill="#9b96a2" rx=".488"/><g filter="url(#svg-15127f1d-a179-4b34-9730-c5bec5d29e14-g)"><path fill="#d0c1e0" d="M24.607 22.03h-.003c0 .219-.123.27-.242.283h-4.306a.98.98 0 0 0-.979.98v4.295c-.03.147-.219.231-.318.256l-.003.004h.072a.73.73 0 0 0 .52-.215l5.044-5.046a.73.73 0 0 0 .215-.519z"/></g><g filter="url(#svg-9e860be0-485f-418c-9982-fb420a2777a6-h)"><path fill="url(#svg-c4d54c2f-e9f6-4cd5-bb53-794de63c24e7-i)" d="M24.912 21.906h-.004c0 .224-.125.277-.246.29h-4.398a1 1 0 0 0-1 1v4.387c-.03.15-.224.236-.325.26l-.003.005h.073a.75.75 0 0 0 .53-.22l5.153-5.153a.75.75 0 0 0 .22-.53z"/></g><g filter="url(#svg-b4a69875-8387-4301-9316-dfea53b2ec36-j)"><path fill="#cabfd5" d="M10.78 5.656a.5.5 0 0 1 .5-.5h9.187v2.657a.5.5 0 0 1-.5.5h-8.688a.5.5 0 0 1-.5-.5z"/></g><g filter="url(#svg-734c0ec3-d1f2-4dfa-833a-12ba5edc5d19-k)"><path fill="url(#svg-152e1797-7ce1-4846-becc-edeea38191e8-l)" fill-rule="evenodd" d="M15.99 1.984c1.08 0 1.957.862 1.984 1.935 0 .027.023.05.05.05h.943a2 2 0 0 1 2 2v1.566a.504.504 0 0 1-.504.504h-8.93a.504.504 0 0 1-.504-.504V5.97a2 2 0 0 1 2-2h.927c.027 0 .05-.023.05-.05a1.984 1.984 0 0 1 1.984-1.935m0 2.883a.898.898 0 1 0 0-1.797.898.898 0 0 0 0 1.797" clip-rule="evenodd"/></g><defs><filter id="svg-a00bfa46-92c3-475a-9f81-3083968bf8ab-a" width="22.456" height="27.434" x="4.722" y="2.785" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx=".25"/><feGaussianBlur stdDeviation=".25"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.670588 0 0 0 0 0.376471 0 0 0 0 0.278431 0 0 0 1 0"/><feBlend in2="shape" result="effect1_innerShadow_18_23055"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dy="-.25"/><feGaussianBlur stdDeviation=".25"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.643137 0 0 0 0 0.329412 0 0 0 0 0.364706 0 0 0 1 0"/><feBlend in2="effect1_innerShadow_18_23055" result="effect2_innerShadow_18_23055"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx="-.35" dy=".25"/><feGaussianBlur stdDeviation=".225"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 0.760784 0 0 0 0 0.529412 0 0 0 1 0"/><feBlend in2="effect2_innerShadow_18_23055" result="effect3_innerShadow_18_23055"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx="-.05" dy=".05"/><feGaussianBlur stdDeviation=".1"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.815686 0 0 0 0 0.560784 0 0 0 0 0.396078 0 0 0 1 0"/><feBlend in2="effect3_innerShadow_18_23055" result="effect4_innerShadow_18_23055"/></filter><filter id="svg-7b64f222-cf37-4b4e-8c05-39d6f8e5e98d-d" width="18.844" height="23.691" x="6.201" y="5.031" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_18_23055" stdDeviation=".25"/></filter><filter id="svg-296c162a-2513-4ef1-83b3-8a2ada1d7104-e" width="18.144" height="22.991" x="6.918" y="5.006" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx=".15" dy="-.15"/><feGaussianBlur stdDeviation=".15"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.792157 0 0 0 0 0.721569 0 0 0 0 0.862745 0 0 0 1 0"/><feBlend in2="shape" result="effect1_innerShadow_18_23055"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx="-.15" dy=".15"/><feGaussianBlur stdDeviation=".15"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 1 0"/><feBlend in2="effect1_innerShadow_18_23055" result="effect2_innerShadow_18_23055"/></filter><filter id="svg-15127f1d-a179-4b34-9730-c5bec5d29e14-g" width="6.352" height="6.317" x="18.506" y="21.78" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_18_23055" stdDeviation=".125"/></filter><filter id="svg-9e860be0-485f-418c-9982-fb420a2777a6-h" width="6.126" height="6.041" x="18.936" y="21.906" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx=".15"/><feGaussianBlur stdDeviation=".125"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.662745 0 0 0 0 0.611765 0 0 0 0 0.705882 0 0 0 1 0"/><feBlend in2="shape" result="effect1_innerShadow_18_23055"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dy=".1"/><feGaussianBlur stdDeviation=".075"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.878431 0 0 0 0 0.866667 0 0 0 0 0.890196 0 0 0 1 0"/><feBlend in2="effect1_innerShadow_18_23055" result="effect2_innerShadow_18_23055"/></filter><filter id="svg-b4a69875-8387-4301-9316-dfea53b2ec36-j" width="10.488" height="3.956" x="10.379" y="4.756" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_18_23055" stdDeviation=".2"/></filter><filter id="svg-734c0ec3-d1f2-4dfa-833a-12ba5edc5d19-k" width="10.137" height="6.255" x="10.929" y="1.884" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx=".1" dy="-.1"/><feGaussianBlur stdDeviation=".1"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.556863 0 0 0 0 0.501961 0 0 0 0 0.572549 0 0 0 1 0"/><feBlend in2="shape" result="effect1_innerShadow_18_23055"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx="-.1" dy=".1"/><feGaussianBlur stdDeviation=".05"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.67451 0 0 0 0 0.65098 0 0 0 0 0.670588 0 0 0 1 0"/><feBlend in2="effect1_innerShadow_18_23055" result="effect2_innerShadow_18_23055"/></filter><linearGradient id="svg-1fc62560-2b43-4728-90f5-78941a5faa39-b" x1="16" x2="16" y1="3.035" y2="29.969" gradientUnits="userSpaceOnUse"><stop stop-color="#e8a874"/><stop offset="1" stop-color="#db925d"/></linearGradient><linearGradient id="svg-805ed30e-1986-434b-82d3-c3daaa18a06e-f" x1="15.99" x2="15.99" y1="5.156" y2="27.848" gradientUnits="userSpaceOnUse"><stop stop-color="#eae2f4"/><stop offset="1" stop-color="#e4daef"/></linearGradient><linearGradient id="svg-c4d54c2f-e9f6-4cd5-bb53-794de63c24e7-i" x1="19.342" x2="21.623" y1="22.688" y2="25.156" gradientUnits="userSpaceOnUse"><stop stop-color="#d6cde1"/><stop offset="1" stop-color="#c6bad2"/></linearGradient><linearGradient id="svg-152e1797-7ce1-4846-becc-edeea38191e8-l" x1="18.717" x2="15.654" y1="3.781" y2="8.219" gradientUnits="userSpaceOnUse"><stop stop-color="#948a94"/><stop offset="1" stop-color="#8d8291"/></linearGradient><radialGradient id="svg-25ce23ab-2504-45b7-81b8-4d510062807b-c" cx="0" cy="0" r="1" gradientTransform="matrix(0 -2.5 2.02864 0 15.685 5.313)" gradientUnits="userSpaceOnUse"><stop stop-color="#d79769"/><stop offset="1" stop-color="#d79769" stop-opacity="0"/></radialGradient></defs></svg>',q4='<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 32 32"><path fill="url(#svg-d7bbc9a8-fd79-4884-9a50-7a4dd06cabd1-a)" fill-rule="evenodd" d="M12.874 6.62c-.054.634-.82.952-1.307.54-.636-.54-1.311-1.067-1.813-1.348-1.362-.765-2.179-.915-3.497.37l-.035.036-.02.02-.016.016C4.902 7.572 5.05 8.388 5.816 9.75c.284.508.82 1.192 1.366 1.835.413.486.095 1.255-.541 1.307-.84.069-1.702.174-2.262.33-1.504.423-2.187.895-2.211 2.735v.102c.024 1.84.707 2.312 2.21 2.734.552.155 1.398.259 2.226.328.635.053.953.82.541 1.306-.532.63-1.051 1.296-1.33 1.791-.765 1.362-.913 2.179.371 3.497l.016.017.02.02.035.035c1.318 1.284 2.135 1.135 3.497.37.508-.285 1.194-.823 1.838-1.37.487-.412 1.255-.094 1.307.542.07.84.174 1.704.332 2.265.422 1.504.894 2.187 2.734 2.21h.101c1.84-.024 2.313-.706 2.735-2.21.153-.546.256-1.379.325-2.198.054-.635.82-.952 1.307-.54.636.539 1.311 1.066 1.813 1.348 1.362.765 2.178.914 3.497-.37l.035-.036.012-.012.008-.008.016-.016c1.284-1.318 1.136-2.135.37-3.497-.284-.507-.82-1.192-1.366-1.834-.413-.487-.095-1.255.541-1.307.84-.07 1.702-.174 2.262-.331 1.504-.422 2.187-.894 2.211-2.734v-.102c-.024-1.84-.707-2.312-2.21-2.734-.552-.155-1.398-.259-2.226-.328-.635-.053-.953-.82-.541-1.306.532-.63 1.051-1.296 1.33-1.792.765-1.362.913-2.178-.371-3.496l-.016-.017-.02-.02-.035-.035c-1.319-1.285-2.135-1.136-3.497-.37-.508.285-1.194.823-1.838 1.37-.487.412-1.255.094-1.308-.542-.069-.84-.173-1.705-.33-2.265-.422-1.504-.895-2.187-2.735-2.211h-.101c-1.84.024-2.313.707-2.735 2.21-.153.546-.256 1.38-.325 2.198m3.122 14.794a5.406 5.406 0 1 0 0-10.812 5.406 5.406 0 0 0 0 10.812" clip-rule="evenodd"/><g filter="url(#svg-09466fe0-bb5f-4b55-bf54-c025b697ef7b-b)"><path fill="url(#svg-bab54820-550c-4b0a-a3c2-3b4dc28d6384-c)" fill-rule="evenodd" d="M12.874 6.62c-.054.634-.82.952-1.307.54-.636-.54-1.311-1.067-1.813-1.348-1.362-.765-2.179-.915-3.497.37l-.035.036-.02.02-.016.016C4.902 7.572 5.05 8.388 5.816 9.75c.284.508.82 1.192 1.366 1.835.413.486.095 1.255-.541 1.307-.84.069-1.702.174-2.262.33-1.504.423-2.187.895-2.211 2.735v.102c.024 1.84.707 2.312 2.21 2.734.552.155 1.398.259 2.226.328.635.053.953.82.541 1.306-.532.63-1.051 1.296-1.33 1.791-.765 1.362-.913 2.179.371 3.497l.016.017.02.02.035.035c1.318 1.284 2.135 1.135 3.497.37.508-.285 1.194-.823 1.838-1.37.487-.412 1.255-.094 1.307.542.07.84.174 1.704.332 2.265.422 1.504.894 2.187 2.734 2.21h.101c1.84-.024 2.313-.706 2.735-2.21.153-.546.256-1.379.325-2.198.054-.635.82-.952 1.307-.54.636.539 1.311 1.066 1.813 1.348 1.362.765 2.178.914 3.497-.37l.035-.036.012-.012.008-.008.016-.016c1.284-1.318 1.136-2.135.37-3.497-.284-.507-.82-1.192-1.366-1.834-.413-.487-.095-1.255.541-1.307.84-.07 1.702-.174 2.262-.331 1.504-.422 2.187-.894 2.211-2.734v-.102c-.024-1.84-.707-2.312-2.21-2.734-.552-.155-1.398-.259-2.226-.328-.635-.053-.953-.82-.541-1.306.532-.63 1.051-1.296 1.33-1.792.765-1.362.913-2.178-.371-3.496l-.016-.017-.02-.02-.035-.035c-1.319-1.285-2.135-1.136-3.497-.37-.508.285-1.194.823-1.838 1.37-.487.412-1.255.094-1.308-.542-.069-.84-.173-1.705-.33-2.265-.422-1.504-.895-2.187-2.735-2.211h-.101c-1.84.024-2.313.707-2.735 2.21-.153.546-.256 1.38-.325 2.198m3.122 14.794a5.406 5.406 0 1 0 0-10.812 5.406 5.406 0 0 0 0 10.812" clip-rule="evenodd"/></g><g fill-rule="evenodd" clip-rule="evenodd" filter="url(#svg-6b1fddf0-9c1b-4659-998b-ac4b40be08a8-d)"><path fill="url(#svg-b49784e5-cb8f-4b24-a6d7-cd45dd6199e3-e)" d="M16 24.148a8.14 8.14 0 1 0 0-16.28 8.14 8.14 0 0 0 0 16.28m0-3.137a5.003 5.003 0 1 0 0-10.006 5.003 5.003 0 0 0 0 10.006"/><path fill="url(#svg-5f6e79ed-ab8e-4a24-a171-13a5cec2cb0d-f)" d="M16 24.148a8.14 8.14 0 1 0 0-16.28 8.14 8.14 0 0 0 0 16.28m0-3.137a5.003 5.003 0 1 0 0-10.006 5.003 5.003 0 0 0 0 10.006"/></g><g filter="url(#svg-8d9f9bee-f255-4229-97c6-b68e28ac8d28-g)"><path fill="url(#svg-110d1f59-d419-478b-b523-a6d44ca0cd58-h)" fill-rule="evenodd" d="M16 23.902a7.895 7.895 0 1 0 0-15.789 7.895 7.895 0 0 0 0 15.79m0-3.043a4.852 4.852 0 1 0 0-9.703 4.852 4.852 0 0 0 0 9.703" clip-rule="evenodd"/></g><g filter="url(#svg-5bc6c986-0355-400f-b49b-20ae557416ec-i)"><path fill="url(#svg-47bebdec-2cb4-41fe-afd6-32293f1a77c6-j)" fill-rule="evenodd" d="M16 21.516A5.508 5.508 0 1 0 16 10.5a5.508 5.508 0 0 0 0 11.016m4.852-5.508a4.852 4.852 0 1 1-9.704 0 4.852 4.852 0 0 1 9.704 0" clip-rule="evenodd"/></g><path fill="url(#svg-394ada70-d884-4b53-b64c-e23c8fe820f9-k)" fill-rule="evenodd" d="M16 21.477a5.469 5.469 0 1 0 0-10.938 5.469 5.469 0 0 0 0 10.938m0-1.141a4.328 4.328 0 1 0 0-8.656 4.328 4.328 0 0 0 0 8.656" clip-rule="evenodd"/><path fill="url(#svg-fd834026-9b3f-4b2d-8a65-2aec816e8140-l)" fill-rule="evenodd" d="M16 21.477a5.469 5.469 0 1 0 0-10.938 5.469 5.469 0 0 0 0 10.938m0-1.141a4.328 4.328 0 1 0 0-8.656 4.328 4.328 0 0 0 0 8.656" clip-rule="evenodd"/><path fill="url(#svg-f7da50c6-6a27-4bb9-a820-6cc3d7e63da1-m)" fill-rule="evenodd" d="M16 20.945a4.938 4.938 0 1 0 0-9.875 4.938 4.938 0 0 0 0 9.875m4.328-4.937a4.328 4.328 0 1 1-8.656 0 4.328 4.328 0 0 1 8.656 0" clip-rule="evenodd"/><path fill="url(#svg-86b42f78-d31e-4a03-88dd-bba50abf09de-n)" fill-rule="evenodd" d="M16 20.945a4.938 4.938 0 1 0 0-9.875 4.938 4.938 0 0 0 0 9.875m4.328-4.937a4.328 4.328 0 1 1-8.656 0 4.328 4.328 0 0 1 8.656 0" clip-rule="evenodd"/><path fill="url(#svg-2b10be1a-e7cf-4f55-8131-4e0b9dd6f7b0-o)" fill-rule="evenodd" d="M16 20.945a4.938 4.938 0 1 0 0-9.875 4.938 4.938 0 0 0 0 9.875m4.328-4.937a4.328 4.328 0 1 1-8.656 0 4.328 4.328 0 0 1 8.656 0" clip-rule="evenodd"/><g filter="url(#svg-c87020fa-5aa4-4c4d-b697-059519d07b7e-p)"><path stroke="url(#svg-5a4e0de4-0a51-4301-af35-2be6b59500cf-q)" stroke-width=".1" d="M16 20.945a4.938 4.938 0 1 0 0-9.875 4.938 4.938 0 0 0 0 9.875Z" clip-rule="evenodd"/></g><defs><radialGradient id="svg-5f6e79ed-ab8e-4a24-a171-13a5cec2cb0d-f" cx="0" cy="0" r="1" gradientTransform="rotate(26.764 -19.776 25.385)scale(4.02495 11.1436)" gradientUnits="userSpaceOnUse"><stop stop-color="#908b9a"/><stop offset="1" stop-color="#908b9a" stop-opacity="0"/></radialGradient><radialGradient id="svg-110d1f59-d419-478b-b523-a6d44ca0cd58-h" cx="0" cy="0" r="1" gradientTransform="rotate(133.81 8.106 10.049)scale(14.8967 19.4343)" gradientUnits="userSpaceOnUse"><stop offset=".033" stop-color="#e5dff0"/><stop offset="1" stop-color="#9b8bae"/></radialGradient><radialGradient id="svg-394ada70-d884-4b53-b64c-e23c8fe820f9-k" cx="0" cy="0" r="1" gradientTransform="rotate(128.71 7.15 11.297)scale(11.1432)" gradientUnits="userSpaceOnUse"><stop stop-color="#e6e0f1"/><stop offset="1" stop-color="#a89aba"/></radialGradient><radialGradient id="svg-fd834026-9b3f-4b2d-8a65-2aec816e8140-l" cx="0" cy="0" r="1" gradientTransform="rotate(32.574 -16.6 25.63)scale(5.34 10.7649)" gradientUnits="userSpaceOnUse"><stop stop-color="#90899a"/><stop offset="1" stop-color="#90899a" stop-opacity="0"/></radialGradient><radialGradient id="svg-f7da50c6-6a27-4bb9-a820-6cc3d7e63da1-m" cx="0" cy="0" r="1" gradientTransform="rotate(136.338 7.205 10.393)scale(9.46013 9.40439)" gradientUnits="userSpaceOnUse"><stop offset=".246" stop-color="#c9bfd7"/><stop offset="1" stop-color="#ada4bb"/></radialGradient><radialGradient id="svg-86b42f78-d31e-4a03-88dd-bba50abf09de-n" cx="0" cy="0" r="1" gradientTransform="matrix(3.4375 -3.5 5.56387 5.46451 12.063 19.688)" gradientUnits="userSpaceOnUse"><stop offset=".343" stop-color="#bcb6c4"/><stop offset="1" stop-color="#bcb6c4" stop-opacity="0"/></radialGradient><radialGradient id="svg-2b10be1a-e7cf-4f55-8131-4e0b9dd6f7b0-o" cx="0" cy="0" r="1" gradientTransform="rotate(49.259 -6.322 19.767)scale(4.16575 7.39539)" gradientUnits="userSpaceOnUse"><stop offset=".194" stop-color="#a294b3"/><stop offset="1" stop-color="#a294b3" stop-opacity="0"/></radialGradient><radialGradient id="svg-5a4e0de4-0a51-4301-af35-2be6b59500cf-q" cx="0" cy="0" r="1" gradientTransform="rotate(152.789 8.673 10.312)scale(6.85944 6.79772)" gradientUnits="userSpaceOnUse"><stop offset=".588" stop-color="#ccc3da"/><stop offset="1" stop-color="#a197af"/></radialGradient><filter id="svg-09466fe0-bb5f-4b55-bf54-c025b697ef7b-b" width="28.064" height="27.994" x="1.968" y="2.011" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx=".2" dy="-.2"/><feGaussianBlur stdDeviation=".2"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.615686 0 0 0 0 0.533333 0 0 0 0 0.717647 0 0 0 1 0"/><feBlend in2="shape" result="effect1_innerShadow_18_24453"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx="-.2" dy=".2"/><feGaussianBlur stdDeviation=".2"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.941176 0 0 0 0 0.941176 0 0 0 0 0.960784 0 0 0 1 0"/><feBlend in2="effect1_innerShadow_18_24453" result="effect2_innerShadow_18_24453"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx=".2" dy=".1"/><feGaussianBlur stdDeviation=".2"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.607843 0 0 0 0 0.6 0 0 0 0 0.631373 0 0 0 1 0"/><feBlend in2="effect2_innerShadow_18_24453" result="effect3_innerShadow_18_24453"/></filter><filter id="svg-6b1fddf0-9c1b-4659-998b-ac4b40be08a8-d" width="17.281" height="17.281" x="7.359" y="7.367" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_18_24453" stdDeviation=".25"/></filter><filter id="svg-8d9f9bee-f255-4229-97c6-b68e28ac8d28-g" width="16.039" height="16.039" x="8.105" y="7.863" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feColorMatrix in="SourceAlpha" result="hardAlpha" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"/><feOffset dx=".25" dy="-.25"/><feGaussianBlur stdDeviation=".25"/><feComposite in2="hardAlpha" k2="-1" k3="1" operator="arithmetic"/><feColorMatrix values="0 0 0 0 0.596078 0 0 0 0 0.521569 0 0 0 0 0.682353 0 0 0 1 0"/><feBlend in2="shape" result="effect1_innerShadow_18_24453"/></filter><filter id="svg-5bc6c986-0355-400f-b49b-20ae557416ec-i" width="11.216" height="11.216" x="10.392" y="10.4" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_18_24453" stdDeviation=".05"/></filter><filter id="svg-c87020fa-5aa4-4c4d-b697-059519d07b7e-p" width="10.175" height="10.175" x="10.912" y="10.92" color-interpolation-filters="sRGB" filterUnits="userSpaceOnUse"><feFlood flood-opacity="0" result="BackgroundImageFix"/><feBlend in="SourceGraphic" in2="BackgroundImageFix" result="shape"/><feGaussianBlur result="effect1_foregroundBlur_18_24453" stdDeviation=".05"/></filter><linearGradient id="svg-d7bbc9a8-fd79-4884-9a50-7a4dd06cabd1-a" x1="25.813" x2="6.125" y1="6.063" y2="25.688" gradientUnits="userSpaceOnUse"><stop stop-color="#ded7eb"/><stop offset="1" stop-color="#c1b4d6"/></linearGradient><linearGradient id="svg-bab54820-550c-4b0a-a3c2-3b4dc28d6384-c" x1="25.813" x2="6.125" y1="6.063" y2="25.688" gradientUnits="userSpaceOnUse"><stop stop-color="#ded7eb"/><stop offset="1" stop-color="#c1b4d6"/></linearGradient><linearGradient id="svg-b49784e5-cb8f-4b24-a6d7-cd45dd6199e3-e" x1="21" x2="13.594" y1="9.445" y2="23.938" gradientUnits="userSpaceOnUse"><stop stop-color="#d0ccd9"/><stop offset=".837" stop-color="#a38ebe"/></linearGradient><linearGradient id="svg-47bebdec-2cb4-41fe-afd6-32293f1a77c6-j" x1="18.906" x2="16" y1="11" y2="21.516" gradientUnits="userSpaceOnUse"><stop stop-color="#aea9b7"/><stop offset="1" stop-color="#9888ac"/></linearGradient></defs></svg>',Nh={download:j4,queue:W4,settings:q4};function G4(t){return Nh[t]??Nh.download}const K4=["innerHTML"],X4=qe({__name:"FluentEmoji",props:{name:{},size:{default:20}},setup(t){const e=t,o=fe(()=>G4(e.name)),n=fe(()=>`${e.size}px`);return(r,s)=>(y(),_("span",{class:"fluent-emoji",style:Ro({width:n.value,height:n.value}),innerHTML:o.value},null,12,K4))}}),J4=Ge(X4,[["__scopeId","data-v-d2f5237c"]]),Y4={class:"nav-pane card"},Q4=["title"],Z4={class:"avatar"},eS=["src"],tS={class:"nav-user-text"},oS={class:"tiny muted"},nS=["onClick"],rS={key:0,class:"nav-count"},sS=qe({__name:"NavPane",props:{webLogoutAction:{type:Function}},setup(t){const{nav:e,activeCount:o,user:n,openUserSpace:r}=ct();return(s,i)=>(y(),_("nav",Y4,[u("button",{class:"nav-user",title:f(n).isLogin?"打开 B 站个人主页":"扫码登录",onClick:i[0]||(i[0]=(...a)=>f(r)&&f(r)(...a))},[u("div",Z4,[f(n).isLogin&&f(n).face?(y(),_("img",{key:0,src:f(n).face,alt:"头像",referrerpolicy:"no-referrer"},null,8,eS)):(y(),je(ne,{key:1,name:"people",size:22}))]),u("div",tS,[u("strong",null,E(f(n).isLogin?f(n).uname||"已登录":"登录"),1),u("span",oS,E(f(n).isLogin?"查看个人主页":"扫码登录 B 站"),1)])],8,Q4),(y(!0),_(xe,null,yo(f(Q$),a=>(y(),_("button",{key:a.key,class:Ze(["nav-item",{active:f(e)===a.key}]),onClick:l=>e.value=a.key},[T(J4,{name:a.icon,size:22},null,8,["name"]),u("span",null,E(a.label),1),a.key==="queue"&&f(o)?(y(),_("span",rS,E(f(o)),1)):ie("",!0)],10,nS))),128)),i[2]||(i[2]=u("div",{class:"nav-spacer"},null,-1)),t.webLogoutAction?(y(),_("button",{key:0,class:"nav-logout",type:"button",title:"退出 Web 登录（不影响 B 站登录）","aria-label":"退出 Web 登录",onClick:i[1]||(i[1]=a=>t.webLogoutAction())},[T(ne,{name:"signout",size:18})])):ie("",!0)]))}}),iS=Ge(sS,[["__scopeId","data-v-e11145e3"]]),aS=["type","current-value","placeholder",".disabled","min","max","aria-label"],lS=qe({__name:"FluentInput",props:{modelValue:{},type:{default:"text"},placeholder:{default:""},disabled:{type:Boolean,default:!1},min:{},max:{},ariaLabel:{default:""}},emits:["update:modelValue","enter"],setup(t,{emit:e}){const o=t,n=e,r=z(String(o.modelValue));bn(()=>o.modelValue,l=>{const d=String(l);d!==r.value&&(r.value=d)});function s(l){const d=l.target.value??"";r.value=d,a(d)}function i(l){const d=l.target.value??"";r.value=d,a(d)}function a(l){if(o.type==="number"){const d=Number(l);n("update:modelValue",Number.isFinite(d)?d:0)}else n("update:modelValue",l)}return(l,d)=>(y(),_("fluent-text-input",{class:"f-input",type:t.type,"current-value":r.value,placeholder:t.placeholder,".disabled":t.disabled,min:t.min,max:t.max,"aria-label":t.ariaLabel,onInput:s,onChange:i,onKeydown:d[0]||(d[0]=ri(c=>n("enter"),["enter"]))},[Av(l.$slots,"default",{},void 0)],40,aS))}}),fo=Ge(lS,[["__scopeId","data-v-2e276059"]]),cS={class:"card hero-card"},dS={class:"hero-body"},uS={class:"input-label"},hS={class:"parse-row"},fS={class:"input-shell"},pS=[".disabled"],gS={class:"history-inline"},vS={class:"history-inline-head"},bS={class:"tiny muted"},mS={key:0,class:"empty-state tiny muted"},yS={key:1,class:"history-list"},wS=["onClick"],kS={class:"history-main"},$S={class:"task-title"},SS={class:"tiny muted history-sub"},xS={class:"mono"},_S={key:0},CS={class:"history-meta"},BS={class:"tiny muted history-time"},AS=qe({__name:"BvParsePanel",setup(t){const{kind:e,target:o,inspecting:n,doInspect:r,history:s,useHistory:i,formatTime:a}=ct(),l=fe(()=>e.value==="user"?"UP 主空间链接或 UID":e.value==="season"?"合集链接或 season_id":e.value==="series"?"视频列表链接或 series_id":"视频链接或 BV 号"),d=fe(()=>e.value==="user"?"粘贴链接或输入 UID":e.value==="season"?"粘贴链接或输入 season_id":e.value==="series"?"粘贴链接或输入 series_id":"粘贴链接或输入 BV 号");function c(v){return v==="user"?"UP主":v==="season"?"合集":v==="series"?"视频列表":"视频"}function p(v){return v==="user"?"people":v==="series"?"series":v==="season"?"collection":"film"}return(v,k)=>(y(),_("div",cS,[u("div",dS,[u("label",uS,E(l.value),1),u("div",hS,[u("div",fS,[T(fo,{modelValue:f(o),"onUpdate:modelValue":k[1]||(k[1]=B=>Be(o)?o.value=B:null),"aria-label":l.value,placeholder:d.value,onEnter:f(r)},{default:Vo(()=>[T(ne,{slot:"start",name:"link",size:16}),f(o)?(y(),_("fluent-button",{key:0,slot:"end",class:"input-clear",appearance:"subtle",size:"small","aria-label":"清空输入",title:"清空",onClick:k[0]||(k[0]=B=>o.value="")},[T(ne,{name:"close",size:14})])):ie("",!0)]),_:1},8,["modelValue","aria-label","placeholder","onEnter"])]),u("fluent-button",{class:"parse-btn",appearance:"primary",".disabled":f(n),onClick:k[2]||(k[2]=(...B)=>f(r)&&f(r)(...B))},[T(ne,{slot:"start",name:"search",size:16}),Ue(" "+E(f(n)?"解析中…":"解析"),1)],40,pS)]),u("div",gS,[u("div",vS,[k[3]||(k[3]=u("span",null,"历史记录",-1)),u("span",bS,E(f(s).length)+" 条 · 点击条目重新解析",1)]),f(s).length?(y(),_("div",yS,[(y(!0),_(xe,null,yo(f(s),B=>(y(),_("button",{key:B.bvid,class:"history-item",onClick:N=>f(i)(B)},[T(ne,{name:p(B.kind),size:16},null,8,["name"]),u("div",kS,[u("div",$S,E(B.title),1),u("div",SS,[u("span",xS,E(B.kind==="video"?B.bvid:B.input.slice(0,40)),1),B.owner?(y(),_("span",_S,E(` · ${B.owner}`),1)):ie("",!0)])]),u("div",CS,[u("span",{class:Ze(["history-kind",`kind-${B.kind}`])},E(c(B.kind)),3),u("span",BS,E(f(a)(B.at)),1)])],8,wS))),128))])):(y(),_("div",mS,"暂无解析记录"))])])]))}}),PS=Ge(AS,[["__scopeId","data-v-a8efd09c"]]),IS={key:0,class:"card info-card"},TS={class:"cover"},NS=["src"],FS={class:"info-main"},OS={class:"tiny muted"},ES={key:0},zS={key:1},MS={class:"mono"},LS=["disabled"],HS=qe({__name:"VideoInfoCard",setup(t){const{videoInfo:e,inspecting:o,reparseCurrent:n,fmtDuration:r}=ct(),s=fe(()=>{var l;return((l=e.value)==null?void 0:l.pages.length)??0}),i=fe(()=>{var l;return((l=e.value)==null?void 0:l.pages.reduce((d,c)=>d+c.duration,0))??0}),a=fe(()=>{var l;return((l=e.value)==null?void 0:l.pages.reduce((d,c)=>d+c.sizeMB,0))??0});return(l,d)=>f(e)?(y(),_("div",IS,[u("div",TS,[f(e).pic?(y(),_("img",{key:0,src:f(e).pic,alt:"封面",referrerpolicy:"no-referrer"},null,8,NS)):(y(),je(ne,{key:1,name:"film",size:30}))]),u("div",FS,[u("h2",null,E(f(e).title),1),u("div",OS,[u("span",null,E(f(e).owner),1),i.value?(y(),_("span",ES," · "+E(f(r)(i.value)),1)):ie("",!0),a.value?(y(),_("span",zS," · "+E(a.value)+" MB",1)):ie("",!0),u("span",null," · "+E(s.value)+" 个分 P",1),u("span",null,[d[1]||(d[1]=Ue(" · ",-1)),u("span",MS,E(f(e).bvid),1)])])]),u("button",{class:"text-btn",disabled:f(o),onClick:d[0]||(d[0]=(...c)=>f(n)&&f(n)(...c))},E(f(o)?"解析中…":"重新解析"),9,LS)])):ie("",!0)}}),DS=Ge(HS,[["__scopeId","data-v-34fb3e61"]]),RS=["value",".disabled","placeholder"],VS=["value",".selected"],US=qe({__name:"FluentSelect",props:{modelValue:{},options:{},disabled:{type:Boolean},placeholder:{}},emits:["update:modelValue"],setup(t,{emit:e}){const o=t,n=e,r=fe(()=>o.modelValue===void 0?"":String(o.modelValue));function s(i){const a=i.target.value??"",l=o.options.find(d=>String(d.value)===a);n("update:modelValue",l?l.value:a)}return(i,a)=>(y(),_("fluent-dropdown",{class:"f-select",value:r.value,".disabled":t.disabled,placeholder:t.placeholder,onChange:s},[u("fluent-listbox",null,[(y(!0),_(xe,null,yo(t.options,l=>(y(),_("fluent-option",{key:String(l.value),value:String(l.value),".selected":String(l.value)===r.value},[a[0]||(a[0]=u("span",{slot:"checked-indicator",class:"option-indicator"},null,-1)),Ue(" "+E(l.label),1)],40,VS))),128))])],40,RS))}}),Un=Ge(US,[["__scopeId","data-v-b4e6c3d4"]]),jS={key:0,class:"card pages-card"},WS={class:"card-head"},qS={class:"head-actions"},GS={class:"select-all"},KS=[".checked"],XS={class:"badge"},JS={class:"pages-list"},YS=[".checked","onChange"],QS={class:"page-no"},ZS={class:"page-body"},ex={class:"page-title"},tx={class:"page-sub tiny muted"},ox={class:"page-controls"},nx={class:"select-sm"},rx={class:"select-sm"},sx=["onClick"],ix=qe({__name:"PagesCard",setup(t){const{videoInfo:e,selectedPages:o,togglePage:n,isAllPagesSelected:r,toggleAllPages:s,effectiveSelected:i,pageQuality:a,pageCodec:l,qualityOptionsFor:d,qualityLabelFor:c,codecOptionsFor:p,codecLabelFor:v,fmtDuration:k,startPageDownload:B}=ct();function N(G){return d(G).map(Z=>({value:Z,label:c(Z)}))}function j(G){return[{value:"",label:"默认"},...p(G).map(Z=>({value:Z,label:v(Z)}))]}return(G,Z)=>f(e)?(y(),_("div",jS,[u("div",WS,[Z[2]||(Z[2]=u("div",null,[u("h2",{class:"section-title"},"分 P 列表"),u("p",{class:"section-sub tiny"},"勾选要下载的分 P；默认全选，可点「全选」快速切换")],-1)),u("div",qS,[u("label",GS,[u("fluent-checkbox",{".checked":f(r)(),onChange:Z[0]||(Z[0]=(...Y)=>f(s)&&f(s)(...Y))},null,40,KS),Z[1]||(Z[1]=u("span",null,"全选",-1))]),u("span",XS,E(f(i)().length)+" / "+E(f(e).pages.length)+" 选中",1)])]),u("div",JS,[(y(!0),_(xe,null,yo(f(e).pages,Y=>(y(),_("div",{key:Y.page,class:Ze(["page-item",{picked:f(o).has(Y.page)}])},[u("fluent-checkbox",{class:"page-check",".checked":f(o).has(Y.page),onChange:A=>f(n)(Y.page)},null,40,YS),u("div",QS,"P"+E(Y.page),1),u("div",ZS,[u("div",ex,E(Y.part),1),u("div",tx,E(f(k)(Y.duration))+" · "+E(Y.sizeMB)+" MB",1),u("div",ox,[u("div",nx,[T(Un,{modelValue:f(a)[Y.page],"onUpdate:modelValue":A=>f(a)[Y.page]=A,options:N(Y)},null,8,["modelValue","onUpdate:modelValue","options"])]),u("div",rx,[T(Un,{modelValue:f(l)[Y.page],"onUpdate:modelValue":A=>f(l)[Y.page]=A,options:j(Y)},null,8,["modelValue","onUpdate:modelValue","options"])]),u("fluent-button",{class:"page-download",size:"small",appearance:"primary",onClick:A=>f(B)(Y)},[T(ne,{slot:"start",name:"download",size:14}),Z[3]||(Z[3]=Ue(" 下载 ",-1))],8,sx)])])],2))),128))])])):ie("",!0)}}),ax=Ge(ix,[["__scopeId","data-v-7e2b8627"]]),lx={class:"codec-sort-wrap"},cx=["data-codec","aria-label","onPointerdown","onKeydown"],dx={class:"sort-label"},ux={class:"sort-label"},hx=qe({__name:"CodecSort",props:{modelValue:{}},emits:["update:modelValue"],setup(t,{emit:e}){const o=t,n=e;let r=null,s;const i=z(null),a=z(null),l=z(null),d=z(null),c=z(null),p=fe(()=>{if(!d.value||!r)return{};const{x:A,y:X,width:ce,height:J}=d.value,K=r.containerRect;return{width:`${ce}px`,height:`${J}px`,transform:`translate3d(${A-K.left}px, ${X-K.top}px, 0) scale(1.04)`}});function v(A,X){let ce=X.from;for(let J=X.from+1;J<X.centers.length;J++)A>=X.centers[J]&&(ce=J);for(let J=0;J<X.from;J++)if(A<=X.centers[J]){ce=J;break}return ce}function k(A,X){var de;if(X.button!==0)return;const ce=X.currentTarget,J=i.value||ce.parentElement;if(!J)return;const K=ce.getBoundingClientRect(),re=[...J.querySelectorAll(".codec-sort-item")];r={pointerId:X.pointerId,codec:A,el:ce,containerRect:J.getBoundingClientRect(),baseOrder:[...o.modelValue],centers:re.map(Se=>{const F=Se.getBoundingClientRect();return F.left+F.width/2}),from:o.modelValue.indexOf(A),grabOffsetX:X.clientX-K.left,width:K.width,height:K.height},a.value=A,l.value=r.from,d.value={x:K.left,y:K.top,width:K.width,height:K.height},c.value=null;try{(de=ce.setPointerCapture)==null||de.call(ce,X.pointerId)}catch{}X.preventDefault()}function B(A){!r||r.pointerId!==A.pointerId||!d.value||(d.value={...d.value,x:A.clientX-r.grabOffsetX},l.value=v(A.clientX,r))}function N(A){c.value=A,s&&window.clearTimeout(s),s=window.setTimeout(()=>{c.value=null},300)}async function j(A){const X=i.value;if(!X){n("update:modelValue",A);return}const ce=new Map;for(const re of X.querySelectorAll(".codec-sort-item")){const de=re.dataset.codec;de&&ce.set(de,re.getBoundingClientRect())}n("update:modelValue",A),await jc();const J=[...X.querySelectorAll(".codec-sort-item")],K=[];for(const re of J){const de=ce.get(re.dataset.codec||"");if(!de)continue;const Se=de.left-re.getBoundingClientRect().left;Math.abs(Se)<1||(re.style.transition="none",re.style.transform=`translateX(${Se}px)`,K.push(re))}K.length&&(X.offsetHeight,requestAnimationFrame(()=>{for(const re of K){re.style.transition="transform 200ms var(--curveDecelerateMid, cubic-bezier(0.1, 0.9, 0.2, 1))",re.style.transform="";const de=()=>{re.style.transition="",re.removeEventListener("transitionend",de)};re.addEventListener("transitionend",de)}}))}function G(A){var K,re;if(!r||r.pointerId!==A.pointerId)return;const X=r,ce=l.value??X.from;try{(re=(K=X.el).releasePointerCapture)==null||re.call(K,A.pointerId)}catch{}if(r=null,a.value=null,d.value=null,l.value=null,ce===X.from)return;const J=X.baseOrder.filter(de=>de!==X.codec);J.splice(ce,0,X.codec),j(J),N(X.codec)}function Z(A,X){const ce=[...o.modelValue],J=ce.indexOf(A);if(J<0)return;const K=Math.max(0,Math.min(ce.length-1,J+X));J!==K&&(ce.splice(J,1),ce.splice(K,0,A),j(ce),N(A))}function Y(A){if(!r||l.value===null||l.value===r.from)return"";const X=o.modelValue.indexOf(A),ce=o.modelValue.length-1;if(l.value>r.from){if(X===l.value+1)return"drop-before";if(l.value===ce&&X===l.value)return"drop-after"}else if(X===l.value)return"drop-before";return""}return bi(()=>{s&&window.clearTimeout(s)}),(A,X)=>{var ce;return y(),_("div",lx,[u("div",{ref_key:"sortEl",ref:i,class:"codec-sort"},[(y(!0),_(xe,null,yo(t.modelValue,J=>(y(),_("div",{key:J,"data-codec":J,class:Ze(["codec-sort-item",{placeholder:a.value===J,dropped:c.value===J,[Y(J)]:!0}]),tabindex:"0","aria-label":`${J.toUpperCase()} 编码，左右方向键调整优先级`,onPointerdown:K=>k(J,K),onPointermove:B,onPointerup:G,onPointercancel:G,onKeydown:[ri(yn(K=>Z(J,-1),["prevent"]),["left"]),ri(yn(K=>Z(J,1),["prevent"]),["right"])]},[u("span",dx,E(J.toUpperCase()),1),T(ne,{name:"drag",size:14})],42,cx))),128))],512),d.value?(y(),_("div",{key:0,class:"codec-ghost",style:Ro(p.value),"aria-hidden":"true"},[u("span",ux,E((ce=a.value)==null?void 0:ce.toUpperCase()),1),T(ne,{name:"drag",size:14})],4)):ie("",!0)])}}}),gg=Ge(hx,[["__scopeId","data-v-c25c3f7d"]]),fx={class:"card batch-card"},px={class:"batch-body"},gx={class:"toggle-line batch-force"},vx=[".checked"],bx={class:"batch-actions"},mx={class:"path-text"},yx={class:"tiny path-value"},wx=qe({__name:"BatchCard",setup(t){const{batchQuality:e,codecOrder:o,force:n,downloadDir:r,changeDownloadDir:s,startBatchDownload:i,startListBatchDownload:a,effectiveSelected:l,listInfo:d,listSelected:c}=ct(),p=()=>!!d.value,v=()=>p()?c.value.size:l().length,k=()=>{var N;return p()?((N=d.value)==null?void 0:N.source)==="user"?"投稿":"视频":"个 P"},B=()=>p()?a():i();return(N,j)=>(y(),_("div",fx,[j[8]||(j[8]=u("div",{class:"card-head"},[u("div",null,[u("h2",{class:"section-title"},"批量操作"),u("p",{class:"section-sub tiny"},"拖动编码调整优先级")])],-1)),u("div",px,[j[5]||(j[5]=u("label",{class:"input-label"},"清晰度",-1)),T(Un,{modelValue:f(e),"onUpdate:modelValue":j[0]||(j[0]=G=>Be(e)?e.value=G:null),options:f(Ep)},null,8,["modelValue","options"]),j[6]||(j[6]=u("label",{class:"input-label"},"编码优先级",-1)),T(gg,{modelValue:f(o),"onUpdate:modelValue":j[1]||(j[1]=G=>Be(o)?o.value=G:null)},null,8,["modelValue"]),u("label",gx,[u("fluent-switch",{".checked":f(n),onChange:j[2]||(j[2]=G=>n.value=G.target.checked)},null,40,vx),j[4]||(j[4]=u("span",null,"强制重新下载",-1))]),u("div",bx,[u("fluent-button",{appearance:"primary",onClick:B},[T(ne,{slot:"start",name:"download",size:16}),Ue(" 开始下载（"+E(v())+" "+E(k())+"） ",1)])])]),u("button",{class:"path-card path-block",type:"button",title:"点击更改下载目录",onClick:j[3]||(j[3]=(...G)=>f(s)&&f(s)(...G))},[T(ne,{name:"folder",size:20}),u("div",mx,[j[7]||(j[7]=u("div",{class:"tiny muted"},[Ue("下载目录 "),u("span",{class:"path-hint"},"（点击更改）")],-1)),u("div",yx,E(f(r)),1)]),T(ne,{class:"path-chevron",name:"chevron",size:14})])]))}}),vg=Ge(wx,[["__scopeId","data-v-0d8ac9bf"]]),kx={key:0,class:"result-view"},$x={class:"result-grid"},Sx={class:"col side result-side"},xx=qe({__name:"BvResultView",setup(t){const{videoInfo:e}=ct();return(o,n)=>f(e)?(y(),_("div",kx,[T(DS),u("div",$x,[T(ax),u("div",Sx,[T(vg)])])])):ie("",!0)}}),_x=Ge(xx,[["__scopeId","data-v-74d63481"]]),Cx={key:0,class:"card info-card"},Bx=["src"],Ax={class:"info-main"},Px={key:0,class:"owner tiny"},Ix={class:"tiny muted"},Tx=["disabled"],Nx=qe({__name:"ListInfoCard",setup(t){const{listInfo:e,inspecting:o,reparseCurrent:n}=ct(),r=fe(()=>{var i;return((i=e.value)==null?void 0:i.source)==="user"}),s=fe(()=>{var i;return!r.value&&!!((i=e.value)!=null&&i.owner)});return(i,a)=>f(e)?(y(),_("div",Cx,[u("div",{class:Ze(["cover",{square:r.value}])},[f(e).cover?(y(),_("img",{key:0,src:f(e).cover,alt:"封面",referrerpolicy:"no-referrer"},null,8,Bx)):(y(),je(ne,{key:1,name:r.value?"people":f(e).source==="series"?"series":"collection",size:r.value?30:26},null,8,["name","size"]))],2),u("div",Ax,[u("h2",null,E(f(e).name),1),s.value?(y(),_("div",Px,"UP 主："+E(f(e).owner),1)):ie("",!0),u("div",Ix,[r.value?(y(),_(xe,{key:0},[Ue(" UP 主 · "+E(f(e).items.length)+" 个投稿 ",1)],64)):f(e).source==="series"?(y(),_(xe,{key:1},[Ue(" 视频列表 · "+E(f(e).items.length)+" 个视频 ",1)],64)):(y(),_(xe,{key:2},[Ue(" 合集 · "+E(f(e).items.length)+" 个视频 ",1)],64))])]),u("button",{class:"text-btn",disabled:f(o),onClick:a[0]||(a[0]=(...l)=>f(n)&&f(n)(...l))},E(f(o)?"解析中…":"重新解析"),9,Tx)])):ie("",!0)}}),Fx=Ge(Nx,[["__scopeId","data-v-edc32eb7"]]),Ox={class:"item-top"},Ex=[".checked"],zx={class:"cover"},Mx=["src"],Lx={class:"item-no"},Hx={class:"item-body"},Dx=["title"],Rx={class:"item-sub tiny muted"},Vx={class:"item-controls"},Ux={class:"select-sm"},jx={class:"select-sm"},Wx={key:0,class:"page-menu"},qx={class:"select-sm page-summary"},Gx={class:"page-popover"},Kx=[".checked"],Xx=[".checked","onChange"],Jx={class:"page-opt-label"},Yx={key:0,class:"tiny muted page-opt-dur"},Qx=[".disabled"],Zx=qe({__name:"ListItemCard",props:{item:{}},setup(t){const e=t,{listSelected:o,itemPages:n,itemQuality:r,itemCodec:s,toggleListItem:i,isItemAllPages:a,toggleItemAllPages:l,toggleItemPage:d,qualityOptionsForItem:c,qualityLabelFor:p,codecOptionsForItem:v,codecLabelFor:k,fmtDuration:B,startItemDownload:N,itemDetailLoading:j,observeItemDetail:G,unobserveItemDetail:Z}=ct(),Y=z(null);us(()=>{Y.value&&G(Y.value,e.item.bvid)}),bi(()=>{Y.value&&Z(Y.value)});const A=fe(()=>o.value.has(e.item.index)),X=fe(()=>n.value[e.item.index]||new Set),ce=fe(()=>a(e.item.index)),J=fe(()=>e.item.pages.length>1),K=fe(()=>{if(!J.value)return"";const F=X.value.size;return F===e.item.pages.length?"全部分 P":`${F} 个分 P`}),re=fe(()=>c(e.item).map(F=>({value:F,label:p(F)}))),de=fe(()=>{const F=[];if(e.item.owner&&F.push(e.item.owner),e.item.duration||e.item.sizeMB){const se=[];e.item.duration&&se.push(B(e.item.duration)),e.item.sizeMB&&se.push(`${e.item.sizeMB} MB`),F.push(se.join(" · "))}else j.has(e.item.bvid)&&F.push("加载中…");return J.value&&F.push(`${e.item.pages.length} 个分 P`),F.join(" · ")}),Se=fe(()=>[{value:"",label:"默认"},...v(e.item).map(F=>({value:F,label:k(F)}))]);return(F,se)=>(y(),_("div",{ref_key:"root",ref:Y,class:"list-item"},[u("div",Ox,[u("fluent-checkbox",{class:"item-check",".checked":A.value,onChange:se[0]||(se[0]=me=>f(i)(t.item.index))},null,40,Ex),u("div",zx,[t.item.pic?(y(),_("img",{key:0,src:t.item.pic,alt:"封面",loading:"lazy",decoding:"async",referrerpolicy:"no-referrer"},null,8,Mx)):(y(),je(ne,{key:1,name:"film",size:18}))]),u("div",Lx,E(t.item.index),1),u("div",Hx,[u("div",{class:"item-title",title:t.item.title},E(t.item.title),9,Dx),u("div",Rx,E(de.value),1)])]),u("div",Vx,[u("div",Ux,[T(Un,{modelValue:f(r)[t.item.index],"onUpdate:modelValue":se[1]||(se[1]=me=>f(r)[t.item.index]=me),options:re.value},null,8,["modelValue","options"])]),u("div",jx,[T(Un,{modelValue:f(s)[t.item.index],"onUpdate:modelValue":se[2]||(se[2]=me=>f(s)[t.item.index]=me),options:Se.value},null,8,["modelValue","options"])]),J.value?(y(),_("details",Wx,[u("summary",qx,[u("span",null,E(K.value),1),T(ne,{name:"chevron",size:11})]),u("div",Gx,[u("label",{class:Ze(["page-option all-option",{checked:ce.value}])},[u("fluent-checkbox",{".checked":ce.value,onChange:se[3]||(se[3]=me=>f(l)(t.item.index))},null,40,Kx),se[5]||(se[5]=u("span",null,"选择全部",-1))],2),se[6]||(se[6]=u("div",{class:"page-divider"},null,-1)),(y(!0),_(xe,null,yo(t.item.pages,me=>(y(),_("label",{key:me.page,class:Ze(["page-option",{checked:X.value.has(me.page)}])},[u("fluent-checkbox",{".checked":X.value.has(me.page),onChange:M=>f(d)(t.item.index,me.page)},null,40,Xx),u("span",Jx,"P"+E(me.page)+" · "+E(me.part),1),me.duration?(y(),_("span",Yx,E(f(B)(me.duration)),1)):ie("",!0)],2))),128))])])):ie("",!0),u("fluent-button",{class:"item-download",size:"small",appearance:"primary",".disabled":!A.value||e.item.pages.length>0&&X.value.size===0,onClick:se[4]||(se[4]=me=>f(N)(t.item.index))},[T(ne,{slot:"start",name:"download",size:14}),se[7]||(se[7]=Ue(" 下载 ",-1))],40,Qx)])],512))}}),e6=Ge(Zx,[["__scopeId","data-v-5038ace7"]]),t6={key:0,class:"result-view"},o6={class:"result-grid"},n6={class:"card list-card"},r6={class:"card-head"},s6={class:"section-title"},i6={class:"head-actions"},a6={class:"select-all"},l6=[".checked"],c6={class:"badge"},d6={class:"list-body"},u6={key:0,class:"empty-state tiny muted"},h6={class:"col side result-side"},f6=qe({__name:"ListResultView",setup(t){const{listInfo:e,listSelected:o,isAllListItemsSelected:n,toggleAllListItems:r}=ct(),s=fe(()=>{var a;return((a=e.value)==null?void 0:a.source)==="user"?"投稿列表":"视频列表"}),i=fe(()=>{var a;return((a=e.value)==null?void 0:a.source)==="user"?"投稿":"视频"});return(a,l)=>f(e)?(y(),_("div",t6,[T(Fx),u("div",o6,[u("div",n6,[u("div",r6,[u("div",null,[u("h2",s6,E(s.value),1),l[1]||(l[1]=u("p",{class:"section-sub tiny"},"勾选条目；多 P 视频在编码右侧选择分 P，默认全选",-1))]),u("div",i6,[u("label",a6,[u("fluent-checkbox",{".checked":f(n)(),onChange:l[0]||(l[0]=(...d)=>f(r)&&f(r)(...d))},null,40,l6),l[2]||(l[2]=u("span",null,"全选",-1))]),u("span",c6,E(f(o).size)+" / "+E(f(e).items.length)+" 选中",1)])]),u("div",d6,[(y(!0),_(xe,null,yo(f(e).items,d=>(y(),je(e6,{key:d.bvid,item:d},null,8,["item"]))),128)),f(e).items.length?ie("",!0):(y(),_("div",u6,"没有解析到"+E(i.value),1))])]),u("div",h6,[T(vg)])])])):ie("",!0)}}),p6=Ge(f6,[["__scopeId","data-v-db7b76f8"]]),g6={class:"page download-page"},v6={key:0,class:"back-bar"},b6=["activeid"],m6={id:"video"},y6={id:"user"},w6={id:"season"},k6={id:"series"},$6={key:"parse",class:"workspace single entry"},S6={class:"col"},x6=qe({__name:"DownloadPage",setup(t){const{kind:e,inspectResult:o,showResult:n,switchKind:r,resetInspect:s}=ct();return(i,a)=>(y(),_("section",g6,[a[7]||(a[7]=u("div",{class:"page-head"},[u("div",null,[u("h1",null,"视频下载"),u("p",{class:"section-sub"},"解析后勾选条目与分 P，再批量下载。")])],-1)),f(n)?(y(),_("div",v6,[u("button",{class:"text-btn",onClick:a[0]||(a[0]=(...l)=>f(s)&&f(s)(...l))},[T(ne,{name:"back",size:16}),a[2]||(a[2]=Ue(" 返回 ",-1))])])):(y(),_("fluent-tablist",{key:1,class:"mode-tabs",activeid:f(e),onChange:a[1]||(a[1]=l=>{var d;return f(r)(((d=l.target.activetab)==null?void 0:d.id)??f(e))})},[u("fluent-tab",m6,[T(ne,{slot:"start",name:"film",size:16}),a[3]||(a[3]=Ue(" 视频（BV 号）",-1))]),u("fluent-tab",y6,[T(ne,{slot:"start",name:"people",size:16}),a[4]||(a[4]=Ue(" UP 主",-1))]),u("fluent-tab",w6,[T(ne,{slot:"start",name:"collection",size:16}),a[5]||(a[5]=Ue(" 合集",-1))]),u("fluent-tab",k6,[T(ne,{slot:"start",name:"series",size:16}),a[6]||(a[6]=Ue(" 视频列表",-1))])],40,b6)),T(Hn,{name:"view",mode:"out-in"},{default:Vo(()=>{var l;return[f(n)?((l=f(o))==null?void 0:l.kind)==="video"?(y(),je(_x,{key:"video"})):(y(),je(p6,{key:"list"})):(y(),_("div",$6,[u("div",S6,[T(PS)])]))]}),_:1})]))}}),_6=Ge(x6,[["__scopeId","data-v-4fe1d575"]]),lr=z({}),Wi=new Set;function C6(t){if(!t)return"";const e=lr.value[t];return e||(Wi.has(t)||(Wi.add(t),ye("cache_cover",{url:t}).then(o=>{lr.value={...lr.value,[t]:o||t},Wi.delete(t)}).catch(()=>{lr.value={...lr.value,[t]:t},Wi.delete(t)})),lr.value[t]||t)}const B6={covers:lr,coverSrc:C6};function A6(){return B6}const P6={class:"page queue-page"},I6={class:"page-head"},T6={class:"head-actions"},N6=[".disabled"],F6=[".disabled"],O6=[".disabled"],E6=[".disabled"],z6={class:"card queue-page-card"},M6={class:"list-toolbar"},L6={class:"select-all"},H6=["checked"],D6={class:"tiny muted"},R6={class:"queue-scroll"},V6=["checked","onChange"],U6=["src"],j6={class:"video-info"},W6={class:"video-title"},q6={class:"video-meta tiny muted"},G6={class:"video-owner"},K6={class:"source-tag"},X6={class:"row-actions"},J6=["onClick"],Y6=["onClick"],Q6=["onClick"],Z6=["onClick"],e_=["onClick"],t_=["onClick"],o_={key:0,class:"progress-row"},n_={class:"mini-progress"},r_={key:0,class:"empty-state muted"},s_=qe({__name:"QueuePage",setup(t){const{coverSrc:e}=A6(),{tasks:o,clearQueue:n,pauseTask:r,resumeTask:s,redownloadTask:i,openVideoFile:a,showInFolder:l,askDelete:d}=ct(),c=fe(()=>{const M=[];for(const Q of o.value){if(!Q.items.length){M.push({key:`${Q.id}-legacy`,task:Q,item:{bvid:Q.bvid,page:1,title:Q.title,pic:"",file:"",owner:"",source:"video",collectionName:"",collectionKind:"",index:0,taskId:Q.id,status:Q.status}});continue}for(const V of Q.items)M.push({key:`${Q.id}-${V.bvid}-${V.page}-${V.file}`,task:Q,item:V})}return M}),p=z(new Set);function v(M){return M.status==="running"?`下载中 ${B(M)}%`:M.status==="paused"?"已暂停":M.status==="done"?"已下载":M.status==="failed"?"失败":"排队中"}function k(M){return M==="done"?"success":M==="failed"?"warn":M==="paused"?"paused":M==="running"?"running":""}function B(M){return M.status==="done"?100:M.status==="queued"||M.status==="failed"?0:M.progress??0}function N(M){return M.status!=="failed"}function j(M){const Q=M.collectionName;return M.source==="series"?Q?`视频列表 · ${Q}`:"视频列表":M.source==="season"?Q?`合集 · ${Q}`:"合集":""}function G(M,Q){return M.title||`${Q.title} · P${M.page}`}function Z(M){return M.item.owner?M.item.owner:M.item.collectionName?M.item.collectionName.split(" · ")[0]:(M.item.source==="user"||M.item.source==="season"||M.item.source==="series")&&M.task.title||""}function Y(M){return M.item.relPath?M.item.relPath:M.task.dir?M.task.files.find(V=>V.split(/[\\/]/).pop()===M.item.file)||M.item.file:""}function A(M){p.value.has(M)?p.value.delete(M):p.value.add(M)}function X(){const M=c.value.map(V=>V.key),Q=!M.every(V=>p.value.has(V));for(const V of M)Q?p.value.add(V):p.value.delete(V)}const ce=fe(()=>c.value.length>0&&c.value.every(M=>p.value.has(M.key))),J=fe(()=>c.value.filter(M=>p.value.has(M.key))),K=fe(()=>[...new Set(J.value.map(M=>M.task.id))]),re=fe(()=>J.value.some(M=>M.item.status==="running"||M.item.status==="queued")),de=fe(()=>J.value.some(M=>M.item.status==="paused")),Se=fe(()=>J.value.some(M=>M.item.status!=="running"));bn(c,M=>{const Q=new Set(M.map(V=>V.key));for(const V of[...p.value])Q.has(V)||p.value.delete(V)});function F(){for(const M of K.value)r(M)}function se(){for(const M of K.value)s(M)}function me(){for(const M of K.value)i(M)}return(M,Q)=>(y(),_("section",P6,[u("div",I6,[Q[7]||(Q[7]=u("div",null,[u("h1",null,"任务队列"),u("p",{class:"section-sub"},"每个视频独立一行，实时查看分 P 下载与合成状态，支持暂停续传与批量操作。")],-1)),u("div",T6,[u("fluent-button",{".disabled":!re.value,title:"暂停勾选视频所属的下载任务",onClick:F},[T(ne,{slot:"start",name:"pause",size:15}),Q[2]||(Q[2]=Ue(" 暂停 ",-1))],40,N6),u("fluent-button",{".disabled":!de.value,title:"继续勾选视频所属的下载任务（断点续传）",onClick:se},[T(ne,{slot:"start",name:"play",size:15}),Q[3]||(Q[3]=Ue(" 继续 ",-1))],40,F6),u("fluent-button",{".disabled":!Se.value,title:"重新下载勾选视频",onClick:me},[T(ne,{slot:"start",name:"redo",size:15}),Q[4]||(Q[4]=Ue(" 重新下载 ",-1))],40,O6),u("fluent-button",{".disabled":!J.value.length,appearance:"steer",title:"删除勾选视频",onClick:Q[0]||(Q[0]=V=>f(d)(K.value,J.value.length))},[T(ne,{slot:"start",name:"delete",size:15}),Q[5]||(Q[5]=Ue(" 删除 ",-1))],40,E6),u("fluent-button",{title:"清空已完成/失败任务",onClick:Q[1]||(Q[1]=(...V)=>f(n)&&f(n)(...V))},[T(ne,{slot:"start",name:"refresh",size:15}),Q[6]||(Q[6]=Ue(" 清空队列 ",-1))])])]),u("div",z6,[u("div",M6,[u("label",L6,[u("input",{type:"checkbox",checked:ce.value,onChange:X},null,40,H6),u("span",D6,"全选（"+E(J.value.length)+"/"+E(c.value.length)+"）",1)]),Q[8]||(Q[8]=u("span",{class:"tiny muted batch-hint"},"暂停 / 继续作用于同一批下载任务",-1))]),u("div",R6,[(y(!0),_(xe,null,yo(c.value,V=>(y(),_("div",{key:V.key,class:Ze(["video-row",{selected:p.value.has(V.key),legacy:!V.item.file}])},[u("input",{class:"row-check",type:"checkbox",checked:p.value.has(V.key),onChange:_e=>A(V.key)},null,40,V6),u("div",{class:Ze(["video-cover",V.item.status])},[V.item.pic?(y(),_("img",{key:0,src:f(e)(V.item.pic),alt:"封面",loading:"lazy",decoding:"async",referrerpolicy:"no-referrer"},null,8,U6)):(y(),je(ne,{key:1,name:"film",size:20}))],2),u("div",j6,[u("div",W6,E(G(V.item,V.task)),1),u("div",q6,[Z(V)?(y(),_(xe,{key:0},[u("span",G6,E(Z(V)),1),Q[9]||(Q[9]=u("span",{class:"dot"},"·",-1))],64)):ie("",!0),u("span",null,E(V.item.bvid),1),Q[11]||(Q[11]=u("span",{class:"dot"},"·",-1)),u("span",null,"P"+E(V.item.page),1),j(V.item)?(y(),_(xe,{key:1},[Q[10]||(Q[10]=u("span",{class:"dot"},"·",-1)),u("span",K6,E(j(V.item)),1)],64)):ie("",!0)])]),u("span",{class:Ze(["badge",k(V.item.status)])},E(v(V.item)),3),u("div",X6,[V.item.status==="done"?(y(),_(xe,{key:0},[u("button",{class:"action-btn",title:"打开视频",onClick:_e=>f(a)(V.task.dir||"",Y(V))},[T(ne,{name:"play",size:16})],8,J6),f(le)?ie("",!0):(y(),_("button",{key:0,class:"action-btn",title:"打开视频所在目录",onClick:_e=>f(l)(V.task.dir||"",Y(V))},[T(ne,{name:"folder",size:16})],8,Y6))],64)):ie("",!0),V.item.status==="running"||V.item.status==="queued"?(y(),_("button",{key:1,class:"action-btn",title:"暂停所属下载任务",onClick:_e=>f(r)(V.task.id)},[T(ne,{name:"pause",size:16})],8,Q6)):ie("",!0),V.item.status==="paused"?(y(),_("button",{key:2,class:"action-btn",title:"继续（断点续传）",onClick:_e=>f(s)(V.task.id)},[T(ne,{name:"play",size:16})],8,Z6)):ie("",!0),V.item.status!=="running"?(y(),_("button",{key:3,class:"action-btn",title:"重新下载",onClick:_e=>f(i)(V.task.id)},[T(ne,{name:"redo",size:16})],8,e_)):ie("",!0),u("button",{class:"action-btn danger",title:"删除",onClick:_e=>f(d)([V.task.id],1)},[T(ne,{name:"delete",size:16})],8,t_)]),N(V.item)?(y(),_("div",o_,[u("div",n_,[u("div",{class:Ze(["mini-progress-fill",{done:V.item.status==="done",paused:V.item.status==="paused"}]),style:Ro({width:B(V.item)+"%"})},null,6)])])):ie("",!0)],2))),128)),c.value.length?ie("",!0):(y(),_("div",r_,"队列为空，去「下载」页添加任务吧。"))])])]))}}),i_=Ge(s_,[["__scopeId","data-v-bb7b07ae"]]),a_={class:"page settings-page"},l_={class:"page-head"},c_={class:"section-sub"},d_={class:"card settings-shell"},u_={class:"settings-scroll"},h_={class:"settings-columns"},f_={class:"settings-column"},p_={class:"settings-section subtle-card user-card"},g_={class:"user-profile"},v_={class:"user-avatar"},b_=["src"],m_={class:"user-text"},y_={class:"tiny muted"},w_={class:"user-actions"},k_={class:"settings-section subtle-card"},$_={class:"tiny muted"},S_={class:"path-text"},x_={class:"setting-row"},__={class:"setting-field"},C_={class:"setting-row"},B_={class:"setting-field"},A_={class:"setting-row"},P_={class:"setting-field short"},I_={class:"settings-section subtle-card"},T_={class:"setting-row column"},N_={class:"tiny muted"},F_={class:"setting-field wide"},O_={class:"setting-row column"},E_={class:"tiny muted"},z_={class:"setting-field wide"},M_={class:"setting-row column"},L_={class:"tiny muted"},H_={class:"setting-field wide"},D_={class:"tip subtle-card"},R_={class:"settings-column"},V_={class:"settings-section subtle-card"},U_={class:"setting-row"},j_={class:"setting-field short"},W_={key:0,class:"invalid-text"},q_={class:"setting-row"},G_={class:"setting-field"},K_={key:0,class:"setting-row accent-row"},X_={class:"tiny muted"},J_={class:"setting-field current-accent"},Y_={class:"setting-field"},Q_={key:0,class:"accent-picker"},Z_={class:"accent-picker-inner"},e8={class:"accent-picker-content"},t8={key:0,class:"color-group"},o8={class:"color-grid recent"},n8=["title","onClick"],r8={class:"color-group"},s8={class:"color-grid"},i8=["title","onClick"],a8={class:"custom-row"},l8={class:"tiny muted"},c8=["value"],d8={class:"tip subtle-card"},u8={class:"settings-section subtle-card"},h8={key:0,class:"setting-row remote-toggle-row"},f8={class:"remote-toggle",title:"勾选立即开启"},p8={class:"setting-row column"},g8={class:"tiny muted"},v8={class:"setting-field wide"},b8={class:"setting-row column"},m8={class:"tiny muted"},y8={class:"setting-field wide"},w8={key:1,class:"setting-row column"},k8={class:"setting-field wide"},$8={key:2,class:"setting-row"},S8={class:"setting-field short"},x8={class:"setting-row remote-save-row"},_8={class:"tiny muted"},C8={class:"passkey-block"},B8=["aria-expanded"],A8={class:"passkey-head-text"},P8={class:"tiny muted"},I8={key:0,class:"tiny muted passkey-tip"},T8={key:1,class:"tiny passkey-error"},N8={key:0,class:"passkey-details"},F8={key:0,class:"passkey-list"},O8=["title"],E8={class:"tiny muted passkey-label"},z8={class:"tiny muted passkey-time"},M8=["disabled","onClick"],L8={key:1,class:"tiny muted passkey-empty"},H8=["disabled"],D8={class:"card reset-dialog"},R8={class:"dialog-head"},V8={class:"dialog-actions"},U8=["disabled"],j8=["disabled"],W8={class:"dialog-actions"},q8=qe({__name:"SettingsPage",setup(t){const{downloadDir:e,namingTemplate:o,multiPageDirTemplate:n,collectionDirTemplate:r,quality:s,codecOrder:i,concurrency:a,cacheMB:l,maxCacheMB:d,cacheInvalid:c,themeMode:p,accentMode:v,customAccent:k,recentAccents:B,effectiveAccent:N,supportsAccent:j,user:G,openUserSpace:Z,logout:Y,openLoginDialog:A,changeDownloadDir:X,openModal:ce,closeModal:J,setThemeMode:K,setAccentMode:re,chooseAccent:de,webRemote:Se,webRemotePort:F,webRemoteUsername:se,webRemotePassword:me,webRemotePasswordConfirm:M,webRemoteHasPassword:Q,saveWebRemote:V,resetWebRemote:_e,toggleWebRemote:tn}=ct(),Ct=z(""),Rt=z(!1);function Vt(ee){tn(ee.target.checked)}function Ii(){if(!se.value.trim()){Ct.value="confirm";return}V()}async function Ti(){Rt.value=!0;const ee=await _e();Rt.value=!1,ee&&(le?(Ct.value="",window.location.reload()):(await h(),Ct.value="done"))}const Er=z([]),Bt=z(!1),In=z(!1),ks=z(""),Ut=z(!1),er=z("");async function h(){try{const ee=await ye("webauthn_list");Er.value=ee.credentials??[]}catch{Er.value=[]}}us(async()=>{if(await h(),le){const ee=await t0();In.value=ee.usable&&"PublicKeyCredential"in window&&window.isSecureContext,ks.value=ee.reason}});function g(ee){if(!Number.isFinite(ee)||ee<=0)return"未知";const b=new Date(ee*1e3);if(Number.isNaN(b.getTime()))return"未知";const P=Me=>String(Me).padStart(2,"0");return`${b.getFullYear()}-${P(b.getMonth()+1)}-${P(b.getDate())} ${P(b.getHours())}:${P(b.getMinutes())}`}function w(ee,b){const P=b==null?void 0:b.name;return ee==="register"?P==="NotAllowedError"?"添加通行密钥已取消或未获授权，请重试":"添加通行密钥失败，请检查浏览器权限后重试":"撤销通行密钥失败，请重试"}async function I(){Ut.value=!0,er.value="";try{await hm(),await h()}catch(ee){er.value=w("register",ee)}finally{Ut.value=!1}}async function S(ee){Ut.value=!0,er.value="";try{await ye("webauthn_revoke",{id:ee}),await h()}catch(b){er.value=w("revoke",b)}finally{Ut.value=!1}}const C=z(null),U=fe(()=>j.value?J$:[]),D=fe(()=>le||!j.value);function R(ee){K(ee)}function x(ee){re(ee)}function te(ee){const b=parseInt(ee.slice(1,3),16),P=parseInt(ee.slice(3,5),16),Me=parseInt(ee.slice(5,7),16);return(b*299+P*587+Me*114)/1e3>165}function W(ee){return(le||v.value==="custom")&&k.value===ee}function oe(){var ee;(ee=C.value)==null||ee.click()}function ue(ee){de(ee.target.value)}return(ee,b)=>(y(),_("section",a_,[u("div",l_,[u("div",null,[b[24]||(b[24]=u("h1",null,"设置",-1)),u("p",c_,E(f(le)?"外观主题与主题色保存在当前浏览器本地存储，其余选项与远程主机共用 data/config.json。":"这些选项与命令行共用同一份 data/config.json，修改后自动保存。"),1)])]),u("div",d_,[u("div",u_,[u("div",h_,[u("div",f_,[u("div",p_,[b[27]||(b[27]=u("h2",{class:"section-title"},"账号",-1)),u("div",g_,[u("div",v_,[f(G).isLogin&&f(G).face?(y(),_("img",{key:0,src:f(G).face,alt:"头像",referrerpolicy:"no-referrer"},null,8,b_)):(y(),je(ne,{key:1,name:"people",size:24}))]),u("div",m_,[u("strong",null,E(f(G).isLogin?f(G).uname||"已登录":f(G).hasCredentials?"登录已失效":"未登录"),1),u("div",y_,E(f(G).isLogin?"已登录 B 站，可下载高清与会员内容":f(G).hasCredentials?"凭据已过期或被踢下线，请重新扫码登录":"扫码登录可解锁高清与会员内容"),1)])]),u("div",w_,[f(G).isLogin?(y(),_(xe,{key:0},[u("fluent-button",{appearance:"outline",onClick:b[0]||(b[0]=(...P)=>f(Z)&&f(Z)(...P))},[T(ne,{slot:"start",name:"link",size:15}),b[25]||(b[25]=Ue(" 查看个人空间 ",-1))]),u("fluent-button",{class:"logout-button",appearance:"outline",onClick:b[1]||(b[1]=(...P)=>f(Y)&&f(Y)(...P))},[T(ne,{slot:"start",name:"people",size:15}),b[26]||(b[26]=Ue(" 退出登录 ",-1))])],64)):(y(),_("fluent-button",{key:1,appearance:"primary",onClick:b[2]||(b[2]=(...P)=>f(A)&&f(A)(...P))},[T(ne,{slot:"start",name:"people",size:15}),Ue(" "+E(f(G).hasCredentials?"重新登录":"扫码登录"),1)]))])]),u("div",k_,[b[32]||(b[32]=u("h2",{class:"section-title"},"下载",-1)),u("div",{class:Ze(["setting-row",{column:f(le)}])},[u("div",null,[b[28]||(b[28]=u("strong",null,"下载目录",-1)),u("div",$_,E(f(le)?"远程主机上的绝对路径，输入后自动保存":"点击选择成品 MP4 的保存位置"),1)]),f(le)?(y(),je(fo,{key:0,modelValue:f(e),"onUpdate:modelValue":b[3]||(b[3]=P=>Be(e)?e.value=P:null),class:"path-input",type:"text"},null,8,["modelValue"])):(y(),_("button",{key:1,class:"path-field",title:"点击更改下载目录",onClick:b[4]||(b[4]=(...P)=>f(X)&&f(X)(...P))},[T(ne,{name:"folder",size:15}),u("span",S_,E(f(e)),1),T(ne,{name:"chevron",size:13})]))],2),u("div",x_,[b[29]||(b[29]=u("div",null,[u("strong",null,"默认清晰度"),u("div",{class:"tiny muted"},"缺档时自动升一级，帧率取最高")],-1)),u("div",__,[T(Un,{modelValue:f(s),"onUpdate:modelValue":b[5]||(b[5]=P=>Be(s)?s.value=P:null),options:f(Ep)},null,8,["modelValue","options"])])]),u("div",C_,[b[30]||(b[30]=u("div",null,[u("strong",null,"编码优先级"),u("div",{class:"tiny muted"},"从左到右尝试，AVC 始终兜底")],-1)),u("div",B_,[T(gg,{modelValue:f(i),"onUpdate:modelValue":b[6]||(b[6]=P=>Be(i)?i.value=P:null)},null,8,["modelValue"])])]),u("div",A_,[b[31]||(b[31]=u("div",null,[u("strong",null,"并发数"),u("div",{class:"tiny muted"},"同时下载的分 P 数量")],-1)),u("div",P_,[T(fo,{modelValue:f(a),"onUpdate:modelValue":b[7]||(b[7]=P=>Be(a)?a.value=P:null),type:"number",min:1,max:32},null,8,["modelValue"])])])]),u("div",I_,[b[37]||(b[37]=u("h2",{class:"section-title"},"文件名格式",-1)),u("div",T_,[u("div",null,[b[33]||(b[33]=u("strong",null,"成品文件名",-1)),u("div",N_,"可用变量："+E(f(q$)),1)]),u("div",F_,[T(fo,{modelValue:f(o),"onUpdate:modelValue":b[8]||(b[8]=P=>Be(o)?o.value=P:null),type:"text"},null,8,["modelValue"])])]),u("div",O_,[u("div",null,[b[34]||(b[34]=u("strong",null,"多 P 视频文件夹",-1)),u("div",E_,"可用变量："+E(f(Ph)),1)]),u("div",z_,[T(fo,{modelValue:f(n),"onUpdate:modelValue":b[9]||(b[9]=P=>Be(n)?n.value=P:null),type:"text"},null,8,["modelValue"])])]),u("div",M_,[u("div",null,[b[35]||(b[35]=u("strong",null,"合集 / UP 主文件夹",-1)),u("div",L_,"可用变量："+E(f(Ph)),1)]),u("div",H_,[T(fo,{modelValue:f(r),"onUpdate:modelValue":b[10]||(b[10]=P=>Be(r)?r.value=P:null),type:"text"},null,8,["modelValue"])])]),u("div",D_,[T(ne,{name:"info",size:18}),b[36]||(b[36]=u("span",{class:"tiny muted"},"留空将恢复默认。文件名无需手写 .mp4；非法字符会被自动替换，过长自动截断。修改后自动保存，仅对新下载生效。",-1))])])]),u("div",R_,[u("div",V_,[b[45]||(b[45]=u("h2",{class:"section-title"},"性能与外观",-1)),u("div",U_,[b[38]||(b[38]=u("div",null,[u("strong",null,"内存下载缓存")],-1)),u("div",j_,[T(fo,{modelValue:f(l),"onUpdate:modelValue":b[11]||(b[11]=P=>Be(l)?l.value=P:null),type:"number",min:0,max:f(d)},null,8,["modelValue","max"]),f(c)?(y(),_("div",W_,"数值无效")):ie("",!0)])]),u("div",q_,[b[39]||(b[39]=u("div",null,[u("strong",null,"外观主题")],-1)),u("div",G_,[T(Un,{"model-value":f(p),options:f(X$),"onUpdate:modelValue":R},null,8,["model-value","options"])])]),D.value?(y(),_("div",K_,[u("div",null,[b[40]||(b[40]=u("strong",null,"主题色",-1)),u("div",X_,E(f(le)?"从下方色板选择，或用「查看颜色」自定义；仅保存在当前浏览器":"当前平台无法读取系统主题色，从下方色板选择或用「查看颜色」自定义"),1)]),u("div",J_,[u("span",{class:"accent-dot",style:Ro({background:f(N)})},null,4),Ue(" "+E(f(N).toUpperCase()),1)])])):D.value?ie("",!0):(y(),_("div",{key:1,class:Ze(["setting-row accent-row",{collapsed:f(v)!=="custom"}])},[b[41]||(b[41]=u("div",null,[u("strong",null,"主题色")],-1)),u("div",Y_,[T(Un,{"model-value":f(v),options:U.value,"onUpdate:modelValue":x},null,8,["model-value","options"])])],2)),T(Hn,{name:"accent-collapse"},{default:Vo(()=>[D.value||f(v)==="custom"?(y(),_("div",Q_,[u("div",Z_,[u("div",e8,[f(B).length?(y(),_("div",t8,[b[42]||(b[42]=u("div",{class:"group-label"},"最近使用的颜色",-1)),u("div",o8,[(y(!0),_(xe,null,yo(f(B),P=>(y(),_("button",{key:P,class:Ze(["color-swatch",{selected:W(P),"dark-check":te(P)}]),style:Ro({background:P}),title:P,onClick:Me=>f(de)(P)},[W(P)?(y(),je(ne,{key:0,name:"check",size:14})):ie("",!0)],14,n8))),128))])])):ie("",!0),u("div",r8,[u("div",s8,[(y(!0),_(xe,null,yo(f(Y$),P=>(y(),_("button",{key:P,class:Ze(["color-swatch",{selected:W(P),"dark-check":te(P)}]),style:Ro({background:P}),title:P,onClick:Me=>f(de)(P)},[W(P)?(y(),je(ne,{key:0,name:"check",size:14})):ie("",!0)],14,i8))),128))])]),u("div",a8,[u("div",null,[b[43]||(b[43]=u("strong",null,"自定义颜色",-1)),u("div",l8,"当前 "+E(f(N).toUpperCase()),1)]),u("fluent-button",{class:"color-button",appearance:"outline",onClick:oe},"查看颜色"),u("input",{ref_key:"colorPicker",ref:C,class:"native-color",type:"color",value:f(k),onInput:ue},null,40,c8)])])])])):ie("",!0)]),_:1}),b[46]||(b[46]=u("div",{class:"divider"},null,-1)),u("div",d8,[T(ne,{name:"info",size:18}),b[44]||(b[44]=u("span",{class:"tiny muted"},"缓存只在进程内复用相同 CDN 流；写盘采用双缓冲流式写入，不会等缓存占满才落盘。",-1))])]),u("div",u8,[b[53]||(b[53]=u("h2",{class:"section-title"},"Web 远程",-1)),f(le)?ie("",!0):(y(),_("div",h8,[b[47]||(b[47]=u("div",null,[u("strong",null,"开启 Web 远程"),u("div",{class:"tiny muted"},"勾选后立即在本机后台启动或停止远程服务")],-1)),u("label",f8,[Ms(u("input",{"onUpdate:modelValue":b[12]||(b[12]=P=>Be(Se)?Se.value=P:null),type:"checkbox",onChange:Vt},null,544),[[Kf,f(Se)]])])])),u("div",p8,[u("div",null,[b[48]||(b[48]=u("strong",null,"远程用户名",-1)),u("div",g8,E(f(le)?"首次访问设置的账户名；留空并保存将重置远程账户":"手机浏览器访问时使用的账户名；留空并保存将删除登录用户与全部通行密钥"),1)]),u("div",v8,[T(fo,{modelValue:f(se),"onUpdate:modelValue":b[13]||(b[13]=P=>Be(se)?se.value=P:null),type:"text",autocomplete:"username"},null,8,["modelValue"])])]),u("div",b8,[u("div",null,[b[49]||(b[49]=u("strong",null,"远程密码",-1)),u("div",m8,E(f(Q)?"留空表示不修改当前密码":"至少 6 位，且不能全是数字"),1)]),u("div",y8,[T(fo,{modelValue:f(me),"onUpdate:modelValue":b[14]||(b[14]=P=>Be(me)?me.value=P:null),type:"password",autocomplete:"new-password",placeholder:"留空不修改"},null,8,["modelValue"])])]),f(me)?(y(),_("div",w8,[b[50]||(b[50]=u("div",null,[u("strong",null,"确认远程密码"),u("div",{class:"tiny muted"},"再次输入新密码以确认")],-1)),u("div",k8,[T(fo,{modelValue:f(M),"onUpdate:modelValue":b[15]||(b[15]=P=>Be(M)?M.value=P:null),type:"password",autocomplete:"new-password",placeholder:"再次输入新密码"},null,8,["modelValue"])])])):ie("",!0),f(le)?ie("",!0):(y(),_("div",$8,[b[51]||(b[51]=u("div",null,[u("strong",null,"端口"),u("div",{class:"tiny muted"},"默认 2636，手机访问需用同一局域网 IP")],-1)),u("div",S8,[T(fo,{modelValue:f(F),"onUpdate:modelValue":b[16]||(b[16]=P=>Be(F)?F.value=P:null),type:"number",min:1,max:65535},null,8,["modelValue"])])])),u("div",x8,[u("span",_8,E(f(le)?"修改后立即对下次登录生效":"仅保存账户与端口，不影响远程开关"),1),u("fluent-button",{appearance:"primary",onClick:Ii},"保存远程设置")]),u("div",C8,[u("div",{class:"passkey-head",role:"button",tabindex:"0","aria-expanded":Bt.value,onClick:b[17]||(b[17]=P=>Bt.value=!Bt.value),onKeydown:[b[18]||(b[18]=ri(yn(P=>Bt.value=!Bt.value,["prevent"]),["enter"])),b[19]||(b[19]=ri(yn(P=>Bt.value=!Bt.value,["prevent"]),["space"]))]},[u("div",A8,[b[52]||(b[52]=u("strong",null,"通行密钥（WebAuthn）",-1)),u("div",P8,E(f(le)?"无密码登录；浏览器需 localhost 或 HTTPS 域名":"可在此撤销已注册的登录令牌"),1)]),u("span",{class:Ze(["passkey-chevron",{expanded:Bt.value}]),"aria-hidden":"true"},[T(ne,{name:"chevron",size:16})],2)],40,B8),f(le)&&!In.value?(y(),_("div",I8,E(ks.value||"当前环境不支持通行密钥"),1)):ie("",!0),er.value?(y(),_("div",T8,E(er.value),1)):ie("",!0),T(Hn,{name:"accent-collapse"},{default:Vo(()=>[Bt.value?(y(),_("div",N8,[Er.value.length?(y(),_("div",F8,[(y(!0),_(xe,null,yo(Er.value,P=>(y(),_("div",{key:P.id,class:"passkey-row"},[u("span",{class:"passkey-id",title:P.id},E(P.id.slice(0,18))+"…",9,O8),u("span",E8,E(P.label),1),u("span",z8,"添加时间："+E(g(P.createdAt)),1),u("fluent-button",{class:"passkey-revoke",appearance:"secondary",disabled:Ut.value,onClick:Me=>S(P.id)}," 撤销 ",8,M8)]))),128))])):(y(),_("div",L8,"尚未注册通行密钥")),f(le)&&In.value?(y(),_("fluent-button",{key:2,class:"passkey-register",appearance:"secondary",disabled:Ut.value,onClick:I},E(Ut.value?"添加中…":"添加通行密钥"),9,H8)):ie("",!0)])):ie("",!0)]),_:1})])])])])])]),T(Hn,{name:"reset-fade",onBeforeEnter:f(ce),onAfterLeave:f(J)},{default:Vo(()=>[Ct.value?(y(),_("div",{key:0,class:"reset-overlay",onClick:b[23]||(b[23]=yn(P=>Ct.value="",["self"]))},[u("div",D8,[u("div",R8,[u("strong",null,E(Ct.value==="done"?"重置完成":"重置 Web 远程账户？"),1),u("button",{class:"dialog-close",title:"关闭",onClick:b[20]||(b[20]=P=>Ct.value="")},[T(ne,{name:"close",size:16})])]),Ct.value==="confirm"?(y(),_(xe,{key:0},[b[54]||(b[54]=u("p",{class:"confirm-text"}," 将删除 Web 登录用户和全部通行密钥，远程服务一并停止；下次访问时需重新设置用户名和密码。此操作不可撤销。 ",-1)),u("div",V8,[u("fluent-button",{disabled:Rt.value,onClick:b[21]||(b[21]=P=>Ct.value="")},"取消",8,U8),u("fluent-button",{appearance:"primary",disabled:Rt.value,onClick:Ti},E(Rt.value?"重置中…":"确认重置"),9,j8)])],64)):(y(),_(xe,{key:1},[b[55]||(b[55]=u("p",{class:"confirm-text"},"已删除 Web 登录用户与全部通行密钥，恢复到未设置用户名密码状态。",-1)),u("div",W8,[u("fluent-button",{appearance:"primary",onClick:b[22]||(b[22]=P=>Ct.value="")},"知道了")])],64))])])):ie("",!0)]),_:1},8,["onBeforeEnter","onAfterLeave"])]))}}),G8=Ge(q8,[["__scopeId","data-v-d0ef48ec"]]),K8={key:0,class:"toast card"},X8=qe({__name:"ToastMessage",setup(t){const{toast:e}=ct();return(o,n)=>(y(),je(Hn,{name:"toast"},{default:Vo(()=>[f(e)?(y(),_("div",K8,E(f(e)),1)):ie("",!0)]),_:1}))}}),J8=Ge(X8,[["__scopeId","data-v-673d65a6"]]),Y8={class:"card login-dialog"},Q8={class:"dialog-head"},Z8=["src"],eC={key:1,class:"qr-placeholder"},tC={key:2,class:"qr-invalid-mask"},oC={class:"dialog-actions"},nC=qe({__name:"LoginDialog",setup(t){const{loginDialogOpen:e,qr:o,closeLoginDialog:n,refreshQr:r,openModal:s,closeModal:i}=ct(),a=fe(()=>o.value.status==="expired"||o.value.status==="failed");return(l,d)=>(y(),je(Hn,{name:"login-fade",onBeforeEnter:f(s),onLeave:f(i)},{default:Vo(()=>[f(e)?(y(),_("div",{key:0,class:"login-overlay",onClick:d[3]||(d[3]=yn((...c)=>f(n)&&f(n)(...c),["self"]))},[u("div",Y8,[u("div",Q8,[d[4]||(d[4]=u("h2",{class:"section-title"},"扫码登录 B 站",-1)),u("fluent-button",{class:"dialog-close",size:"small",appearance:"subtle","icon-only":"",title:"关闭",onClick:d[0]||(d[0]=(...c)=>f(n)&&f(n)(...c))},[T(ne,{name:"close",size:14})])]),u("div",{class:Ze(["qr-wrap",{"is-invalid":a.value}])},[f(o).image?(y(),_("img",{key:0,src:f(o).image,alt:"登录二维码"},null,8,Z8)):(y(),_("div",eC,[T(ne,{name:"mica",size:46})])),a.value?(y(),_("div",tC,[u("span",null,E(f(o).status==="expired"?"二维码失效":"二维码获取失败"),1)])):ie("",!0)],2),u("p",{class:Ze(["qr-message",{"is-error":f(o).status==="failed"||f(o).status==="expired"}])},E(f(o).message),3),d[5]||(d[5]=u("p",{class:"section-sub"},"使用手机 B 站 App 扫描二维码，并在手机上确认登录。",-1)),u("div",oC,[u("fluent-button",{onClick:d[1]||(d[1]=(...c)=>f(r)&&f(r)(...c))},"刷新二维码"),u("fluent-button",{appearance:"primary",onClick:d[2]||(d[2]=(...c)=>f(n)&&f(n)(...c))},"关闭")])])])):ie("",!0)]),_:1},8,["onBeforeEnter","onLeave"]))}}),rC=Ge(nC,[["__scopeId","data-v-6f1f2328"]]),sC={class:"card confirm-dialog"},iC={class:"dialog-head"},aC={class:"confirm-text"},lC={class:"confirm-check"},cC={class:"dialog-actions"},dC=qe({__name:"ConfirmDialog",setup(t){const{confirmOpen:e,confirmTaskIds:o,confirmRowCount:n,alsoDeleteFiles:r,confirmDelete:s,openModal:i,closeModal:a}=ct();return(l,d)=>(y(),je(Hn,{name:"confirm-fade",onBeforeEnter:f(i),onLeave:f(a)},{default:Vo(()=>[f(e)?(y(),_("div",{key:0,class:"confirm-overlay",onClick:d[4]||(d[4]=yn(c=>e.value=!1,["self"]))},[u("div",sC,[u("div",iC,[d[5]||(d[5]=u("strong",null,"删除任务",-1)),u("button",{class:"dialog-close",title:"关闭",onClick:d[0]||(d[0]=c=>e.value=!1)},[T(ne,{name:"close",size:15})])]),u("p",aC," 确定删除选中的 "+E(f(n))+" 个视频（属于 "+E(f(o).length)+" 个下载任务）吗？此操作不可撤销。 ",1),u("label",lC,[Ms(u("input",{"onUpdate:modelValue":d[1]||(d[1]=c=>Be(r)?r.value=c:null),type:"checkbox"},null,512),[[Kf,f(r)]]),d[6]||(d[6]=u("span",null,"同时删除已下载的文件",-1))]),d[7]||(d[7]=u("p",{class:"tiny muted confirm-hint"},"未勾选时保留已下载文件；未完成的分片文件一律清理。",-1)),u("div",cC,[u("fluent-button",{onClick:d[2]||(d[2]=c=>e.value=!1)},"取消"),u("fluent-button",{appearance:"primary",onClick:d[3]||(d[3]=(...c)=>f(s)&&f(s)(...c))},"删除")])])])):ie("",!0)]),_:1},8,["onBeforeEnter","onLeave"]))}}),uC=Ge(dC,[["__scopeId","data-v-1b502a95"]]),hC={class:"card close-dialog"},fC={class:"dialog-head"},pC={class:"dialog-actions"},gC=qe({__name:"CloseDialog",setup(t){const{closeConfirmOpen:e,doShutdown:o,openModal:n,closeModal:r}=ct();return(s,i)=>(y(),je(Hn,{name:"close-fade",onBeforeEnter:f(n),onLeave:f(r)},{default:Vo(()=>[f(e)?(y(),_("div",{key:0,class:"close-overlay",onClick:i[3]||(i[3]=yn(a=>e.value=!1,["self"]))},[u("div",hC,[u("div",fC,[i[4]||(i[4]=u("strong",null,"关闭程序",-1)),u("button",{class:"dialog-close",title:"关闭",onClick:i[0]||(i[0]=a=>e.value=!1)},[T(ne,{name:"close",size:15})])]),i[5]||(i[5]=u("p",{class:"confirm-text"}," 还有任务正在下载。关闭后下载会停止，合成到一半的文件会清理；已下载的分片会保留，下次打开可点「继续」从断点接着下。 ",-1)),u("div",pC,[u("fluent-button",{onClick:i[1]||(i[1]=a=>e.value=!1)},"取消"),u("fluent-button",{appearance:"primary",onClick:i[2]||(i[2]=(...a)=>f(o)&&f(o)(...a))},"关闭并退出")])])])):ie("",!0)]),_:1},8,["onBeforeEnter","onLeave"]))}}),vC=Ge(gC,[["__scopeId","data-v-a71fd250"]]),bC={class:"gate"},mC={class:"gate-card card"},yC={class:"gate-icon"},wC={class:"muted"},kC={key:0},$C={key:1,class:"gate-error"},SC=["disabled"],xC=["disabled"],_C="至少 6 位，且不能全是数字",CC=qe({__name:"WebGate",props:{session:{}},emits:["done"],setup(t,{emit:e}){const o=t,n=e,r=z(""),s=z(""),i=z(""),a=z(!1),l=z(!1),d=z(""),c=z(!1);us(async()=>{if(!o.session.firstRun&&!(!("PublicKeyCredential"in window)||!window.isSecureContext))try{const N=await t0();c.value=N.usable&&N.registered>0}catch{c.value=!1}});function p(){return r.value.trim()?s.value.length<6?`密码${_C}`:/^\d+$/.test(s.value)?"密码不能全是数字":o.session.firstRun&&s.value!==i.value?"两次输入的密码不一致":"":"用户名不能为空"}async function v(){const N=p();if(N){d.value=N;return}a.value=!0,d.value="";try{o.session.firstRun?await vm(r.value.trim(),s.value):await bm(r.value.trim(),s.value),n("done")}catch(j){d.value=String(j)}finally{a.value=!1}}function k(N){return(N==null?void 0:N.name)==="NotAllowedError"?"通行密钥登录已取消或未获授权，请重试或使用密码登录":"通行密钥登录失败，请重试或使用密码登录"}async function B(){l.value=!0,d.value="";try{await fm(),n("done")}catch(N){d.value=k(N)}finally{l.value=!1}}return(N,j)=>(y(),_("div",bC,[u("div",mC,[u("div",yC,[T(ne,{name:"people",size:28})]),u("h1",null,E(t.session.firstRun?"设置 Web 远程账户":"登录 Web 远程"),1),u("p",wC,E(t.session.firstRun?"首次访问请设置用户名和密码，之后在手机或浏览器中用同一账户登录。":"请输入远程用户名和密码以继续。"),1),u("form",{onSubmit:yn(v,["prevent"])},[u("label",null,[j[3]||(j[3]=u("span",null,"用户名",-1)),Ms(u("input",{"onUpdate:modelValue":j[0]||(j[0]=G=>r.value=G),type:"text",autocomplete:"username",placeholder:"请输入用户名"},null,512),[[Al,r.value]])]),u("label",null,[j[4]||(j[4]=u("span",null,"密码",-1)),Ms(u("input",{"onUpdate:modelValue":j[1]||(j[1]=G=>s.value=G),type:"password",autocomplete:"current-password",placeholder:"请输入密码"},null,512),[[Al,s.value]])]),t.session.firstRun?(y(),_("label",kC,[j[5]||(j[5]=u("span",null,"确认密码",-1)),Ms(u("input",{"onUpdate:modelValue":j[2]||(j[2]=G=>i.value=G),type:"password",autocomplete:"new-password",placeholder:"再次输入密码"},null,512),[[Al,i.value]])])):ie("",!0),d.value?(y(),_("div",$C,E(d.value),1)):ie("",!0),u("button",{class:"gate-submit",type:"submit",disabled:a.value},E(a.value?"请稍候…":t.session.firstRun?"创建并进入":"登录"),9,SC),c.value&&!t.session.firstRun?(y(),_(xe,{key:2},[j[6]||(j[6]=u("div",{class:"gate-divider"},"或",-1)),u("button",{class:"gate-passkey",type:"button",disabled:l.value||a.value,onClick:B},[T(ne,{name:"people",size:17}),Ue(" "+E(l.value?"正在验证…":"使用通行密钥登录"),1)],8,xC)],64)):ie("",!0)],32)])]))}}),BC=Ge(CC,[["__scopeId","data-v-35d55578"]]),AC={key:0,class:"web-logout-wrap"},PC={class:"body"},IC=qe({__name:"App",setup(t){const{nav:e,modalOpen:o,init:n,dispose:r}=ct(),s=z(null);bn(e,async()=>{await jc(),s.value&&(s.value.scrollTop=0)});const i=z(null),a=z(!1);let l=null;async function d(){a.value||(a.value=!0,await n())}async function c(){i.value=await Hi(),i.value.authenticated&&await d()}async function p(){if(!(!le||!a.value))try{const k=await Hi();k.authenticated||(a.value=!1,i.value=k,r())}catch{}}async function v(){await mm(),i.value=await Hi(),a.value=!1,r()}return us(async()=>{le&&(i.value=await Hi(),!i.value.authenticated)||(await d(),le&&(l=setInterval(p,6e4)))}),bi(()=>{l&&clearInterval(l),a.value&&r()}),(k,B)=>f(le)&&i.value&&!i.value.authenticated?(y(),je(BC,{key:0,session:i.value,onDone:c},null,8,["session"])):a.value?(y(),_("div",{key:1,class:Ze(["app-shell",{"modal-open":f(o),"web-mode":f(le),opaque:f(am)}])},[f(le)?(y(),_("div",AC,[u("fluent-button",{class:"web-logout",appearance:"outline",title:"退出 Web 登录（不影响 B 站登录）",onClick:v}," 退出登录 ")])):ie("",!0),f(le)?ie("",!0):(y(),je(U4,{key:1})),u("div",PC,[T(iS,{"web-logout-action":f(le)?v:void 0},null,8,["web-logout-action"]),u("main",{ref_key:"contentEl",ref:s,class:"content"},[f(e)==="download"?(y(),je(_6,{key:0})):f(e)==="queue"?(y(),je(i_,{key:1})):(y(),je(G8,{key:2}))],512)]),T(J8),T(rC),T(uC),f(le)?ie("",!0):(y(),je(vC,{key:2}))],2)):ie("",!0)}}),TC=Ge(IC,[["__scopeId","data-v-f8797053"]]);Xb(TC).mount("#app");
