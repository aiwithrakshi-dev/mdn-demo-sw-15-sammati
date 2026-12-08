export function sdkSource(): string {
  return `(function(){
  'use strict';
  var script=document.currentScript;
  var key=script&&script.getAttribute('data-sammati-key');
  if(!key)return;
  var api=(script.src?new URL(script.src,location.href).origin:location.origin)+'/api/v1';
  var idKey='sammati:principal:'+key;
  var choiceKey='sammati:choices:'+key;
  var queueKey='sammati:queue:'+key;
  var purposes=['necessary','analytics','marketing'];
  var noticeVersion='3';var noticeUrl='';var organizationName='this site';
  var previousHost=document.getElementById('sammati-sdk-host');
  if(previousHost)previousHost.remove();
  var host=document.createElement('div');
  host.id='sammati-sdk-host';
  host.setAttribute('data-sammati-banner','');
  var shadow=host.attachShadow({mode:'open'});
  var style=document.createElement('style');
  style.textContent=':host{all:initial}.box{position:fixed;z-index:2147483647;right:16px;bottom:16px;max-width:min(430px,calc(100vw - 32px));font:15px/1.45 system-ui,sans-serif;background:#fff;color:#16181d;border:1px solid #dfdcd3;border-radius:10px;padding:16px;box-shadow:0 8px 24px #0002}.box p{margin:8px 0;color:#42454b}.actions{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:12px}.actions button:nth-child(n+3){grid-column:1/-1}.actions button,.privacy-button{min-height:40px;padding:8px 14px;border-radius:6px;border:1px solid #173f35;background:#fff;color:#173f35;font:inherit;cursor:pointer}.actions button{flex:1;min-width:100px;min-height:44px}.box{box-sizing:border-box;max-height:40vh;overflow:auto}button:focus-visible,input:focus-visible,a:focus-visible{outline:2px solid #173f35;outline-offset:2px}.box a{color:#173f35}.privacy-button{min-height:44px}.actions button.primary{background:#173f35;color:#fff}.choices{display:none;margin-top:12px;padding-top:8px;border-top:1px solid #dfdcd3}.choices.open{display:block}.choices label{display:block;margin:8px 0}.privacy-button{position:fixed;right:16px;bottom:16px;z-index:2147483646;background:#fff;box-shadow:0 4px 14px #0002;font-size:13px}.sr-only{position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0}@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important;transition:none!important;animation:none!important}}';
  shadow.append(style);
  function read(key,fallback){try{var value=localStorage.getItem(key);return value?JSON.parse(value):fallback}catch(_){return fallback}}
  function write(key,value){try{localStorage.setItem(key,JSON.stringify(value));return true}catch(_){return false}}
  function principalId(){var value;try{value=localStorage.getItem(idKey)}catch(_){}if(!value){value=(crypto.randomUUID?crypto.randomUUID():'sm-'+Date.now()+'-'+Math.random().toString(36).slice(2));try{localStorage.setItem(idKey,value)}catch(_){}}return value}
  var identifier=principalId();
  var choices=read(choiceKey,null);
  function choiceList(){return Array.isArray(choices)?choices:['necessary']}
  function hasPurpose(purpose){return choiceList().indexOf(purpose)>=0}
  function activateTaggedScripts(){
    document.querySelectorAll('script[type="text/plain"][data-sammati-purpose]').forEach(function(original){
      var purpose=original.getAttribute('data-sammati-purpose');
      if(!hasPurpose(purpose)||original.getAttribute('data-sammati-activated')==='true')return;
      var active=document.createElement('script');
      Array.prototype.slice.call(original.attributes).forEach(function(attribute){if(attribute.name!=='type'&&attribute.name!=='data-sammati-purpose')active.setAttribute(attribute.name,attribute.value)});
      active.setAttribute('data-sammati-activated','true');
      if(original.textContent)active.textContent=original.textContent;
      original.setAttribute('data-sammati-activated','true');
      original.parentNode&&original.parentNode.insertBefore(active,original.nextSibling);
    });
  }
  function eventPayload(event,selected){return {publicKey:key,identifier:identifier,event:event,purposes:selected,language:document.documentElement.lang||'en',noticeVersion:noticeVersion,channel:'banner'}}
  function queue(payload){var pending=read(queueKey,[]);pending.push(payload);write(queueKey,pending.slice(-50))}
  function send(payload){return fetch(api+'/public/consent',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload),credentials:'omit'}).then(function(response){if(!response.ok)throw new Error('consent rejected');return response.json()}).catch(function(){queue(payload);return null})}
  function flush(){var pending=read(queueKey,[]);if(!pending.length)return;write(queueKey,[]);pending.reduce(function(chain,payload){return chain.then(function(){return send(payload)})},Promise.resolve()).catch(function(){})}
  window.addEventListener('online',flush);
  function record(event,selected){choices=selected;write(choiceKey,selected);activateTaggedScripts();window.dispatchEvent(new CustomEvent('sammati:consent',{detail:{event:event,purposes:selected,publicKey:key}}));return send(eventPayload(event,selected))}
  function closeBox(){var box=shadow.querySelector('.box');if(box)box.remove()}
  function showButton(){
    if(shadow.querySelector('.privacy-button'))return;
    var button=document.createElement('button');button.className='privacy-button';button.type='button';button.textContent='Privacy choices';button.addEventListener('click',function(){render(true)});shadow.append(button)
  }
  function render(settings){
    var existing=shadow.querySelector('.box');if(existing)existing.remove();
    var box=document.createElement('section');box.className='box';box.setAttribute('role','dialog');box.setAttribute('aria-label','Privacy choices');
    var title=document.createElement('strong');title.textContent='Privacy choices';box.append(title);
    var text=document.createElement('p');text.textContent=organizationName+': Necessary items stay on so this site can work. Choose whether optional purposes may be used.';box.append(text);if(noticeUrl){var link=document.createElement('a');link.href=noticeUrl;link.textContent='Read the privacy notice';box.append(link)}
    var choicesBox=document.createElement('div');choicesBox.className='choices'+(settings?' open':'');
    ['analytics','marketing'].forEach(function(purpose){var label=document.createElement('label');var input=document.createElement('input');input.type='checkbox';input.checked=hasPurpose(purpose);input.setAttribute('data-purpose',purpose);label.append(input,' ',purpose.charAt(0).toUpperCase()+purpose.slice(1));choicesBox.append(label)});box.append(choicesBox);
    var actions=document.createElement('div');actions.className='actions';
    function button(label,className,handler){var b=document.createElement('button');b.type='button';b.textContent=label;if(className)b.className=className;b.addEventListener('click',handler);actions.append(b)}
    button('Reject all','',function(){record('given',['necessary']);closeBox();showButton()});
    button('Accept all','',function(){record('given',purposes.slice());closeBox();showButton()});
    button(settings?'Save choices':'Manage choices','',function(){if(!settings){render(true);return}var selected=['necessary'].concat(Array.prototype.slice.call(choicesBox.querySelectorAll('input:checked')).map(function(input){return input.getAttribute('data-purpose')}));record('updated',selected);closeBox();showButton()});
    if(choices){button('Withdraw consent','',function(){record('withdrawn',['necessary']);closeBox();showButton()})}
    box.append(actions);shadow.append(box);if(settings){box.setAttribute('aria-modal','true');var first=box.querySelector('a,input,button');first&&first.focus();box.addEventListener('keydown',function(e){if(e.key==='Escape'){closeBox();showButton();shadow.querySelector('.privacy-button').focus()}if(e.key==='Tab'){var nodes=Array.prototype.slice.call(box.querySelectorAll('a,input,button'));var current=shadow.activeElement;var i=nodes.indexOf(current);if(e.shiftKey&&i===0){e.preventDefault();nodes[nodes.length-1].focus()}else if(!e.shiftKey&&i===nodes.length-1){e.preventDefault();nodes[0].focus()}}})}
  }
  function loadConfig(){return fetch(api+'/public/banner/'+encodeURIComponent(key),{credentials:'omit'}).then(function(response){if(!response.ok)throw new Error('banner config unavailable');return response.json()}).then(function(config){var configured=config&&config.property&&config.property.bannerConfig&&config.property.bannerConfig.noticeVersion;if(configured)noticeVersion=String(configured);if(config.org&&config.property){organizationName=config.org.name||'this site';noticeUrl=api.replace('/api/v1','')+'/n/'+encodeURIComponent(config.org.slug)+'/'+encodeURIComponent(config.property.slug);if(Array.isArray(config.property.bannerConfig.purposes))purposes=config.property.bannerConfig.purposes}return config}).catch(function(){return null})}
  document.body.append(host);
  loadConfig().then(function(){flush();if(choices){activateTaggedScripts();showButton()}else render(false)});
})();\n`;
}
