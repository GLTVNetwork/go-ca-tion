(()=>{
'use strict';
const $=id=>document.getElementById(id),data=window.directoryData,mobile=matchMedia('(max-width:760px)'),labels={sales:'RV sales',new:'New Class B',used:'Used Class B',parts:'Parts & accessories',service:'Repair & service',build:'Van builders & upfitters',store:'Storage & rentals',visited:'Visited by Gocation Life'},filters=new Set(),escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),link=(url,label)=>'<a target="_blank" rel="noopener noreferrer" href="'+escape(url)+'">'+escape(label)+'</a>',coords=r=>[r.lat,r.lng],directions=r=>'https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent(r.address),fold=s=>s.toLowerCase().replace(/[^a-z0-9]/g,'');
let map,layer,current,rows=data,points=[];
$('options').open=!mobile.matches;
if(window.L){
 map=L.map('map',{zoomSnap:.25,scrollWheelZoom:false,fadeAnimation:false,zoomAnimation:false});layer=L.layerGroup().addTo(map);
 const tiles=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}).addTo(map);
 map.whenReady(()=>map.on('zoomend',markers));
 new ResizeObserver(()=>{map.invalidateSize();if(!current)fit()}).observe($('map'));
}else $('map').innerHTML='<p class="empty">Map unavailable. Connect to the internet and reload. The directory still works below.</p>';
function heading(r){return r.name+' — '+r.city+(r.id==='OH-00007'?' (Parts & Service)':r.id==='OH-00006'?' (Sales)':'')}
function fit(){if(!map)return;map.fitBounds((rows.length?rows:data).map(coords),{padding:[40,40],maxZoom:14,animate:false});map.closePopup();markers()}
function markers(){
 if(!map)return;
 layer.clearLayers();points=[];
 const placed=[];
 for(const r of rows){
 const origin=map.latLngToLayerPoint(coords(r));let p=origin;
 for(let j=1;j<220&&placed.some(a=>p.distanceTo(a)<30);j++){
 const radius=32*Math.ceil(j/8),angle=j*2.4;
 p=origin.add([Math.cos(angle)*radius,Math.sin(angle)*radius]);
 }
 placed.push(p);
 const ll=p===origin?coords(r):map.layerPointToLatLng(p);
 if(p!==origin){
 L.polyline([coords(r),ll],{weight:1.5,color:'#163c42',interactive:false}).addTo(layer);
 L.circleMarker(coords(r),{radius:3,weight:1,color:'white',fillColor:'#163c42',fillOpacity:1,interactive:false}).addTo(layer);
 }
 const marker=L.marker(ll,{title:r.name+' — '+r.address,icon:L.divIcon({className:'pin'+(current===r?' selected':''),iconSize:[26,26],iconAnchor:[13,13],html:'<span aria-hidden="true">●</span>'})}).on('click',()=>select(r,true)).addTo(layer);
 marker.getElement()?.setAttribute('aria-label',r.name+', '+r.address);points.push(marker)
 }}
function select(r,fromMap){
 current=r;renderList();
 if(map){map.closePopup();map.setView(coords(r),Math.max(13,map.getZoom()),{animate:false});markers();
 L.popup({maxWidth:235,autoPan:true}).setLatLng(coords(r)).setContent('<b>'+escape(heading(r))+'</b><br>'+escape(r.address)+'<br>'+link(directions(r),'Directions')+' · <a href="#'+r.id+'">Details</a>').openOn(map)}
 const el=$(r.id);if(mobile.matches){if(!fromMap)el.scrollIntoView({block:'start'})}else $('list').scrollTop=el.offsetTop-$('list').firstElementChild.offsetTop
}
function details(r){
 const tags=r.tags.map(k=>k==='build'&&r.commercial?'Commercial van upfitting':labels[k]).join(' · ');
 return '<div class="info"><p>'+escape(tags)+'</p><p><b>Documented RV types</b><br>'+escape(r.classes.join(', ')||'Unconfirmed')+'</p><p>'+(r.tags.includes('new')||r.tags.includes('used')?'Class B evidence comes from past listings. Check current availability.':'Class B offerings unconfirmed.')+'</p><a href="tel:+1'+r.phone.replace(/\D/g,'')+'">'+escape(r.phone)+'</a><div class="links">'+link(directions(r),'Directions')+link(r.site,'Official website')+r.videos.map((v,i)=>link(v,'Video '+(i+1))).join('')+'</div><div class="meta">Verified '+escape(new Intl.DateTimeFormat('en-US',{dateStyle:'long',timeZone:'UTC'}).format(new Date(r.date+'T00:00:00Z')))+' · '+r.id+'</div><a href="#map">View on map ↑</a></div>'
}
function renderList(){
 $('list').innerHTML=rows.map(r=>'<article id="'+r.id+'" class="'+(r===current?'open':'')+'"><button class="item" aria-expanded="'+(current===r)+'"><b>'+escape(heading(r))+'</b><span>'+escape(r.address)+'</span></button>'+(r===current?details(r):'')+'</article>').join('')||'<p class="empty">No documented matches. Try another search or clear the filters.</p>';
 rows.forEach(r=>$(r.id).firstChild.onclick=()=>{if(current===r){current=null;renderList();fit()}else select(r,false);$(r.id).firstChild.focus({preventScroll:true})});
}
function refresh(){
 current=null;const q=fold($('query').value);
 rows=data.filter(r=>(!filters.size||r.tags.some(k=>filters.has(k)))&&fold([r.name,r.address,r.city,r.id,r.phone,...r.classes,...r.tags.map(k=>labels[k])].join(' ')).includes(q));
 $('active').textContent=filters.size?'('+filters.size+')':'';
 $('count').textContent=rows.length+' of '+data.length+' locations';
 for(const b of $('filters').children)b.setAttribute('aria-pressed',filters.has(b.value));
 renderList();$('list').scrollTop=0;fit();
}
for(const [key,label] of Object.entries(labels)){
 if(!data.some(r=>r.tags.includes(key)))continue;const b=document.createElement('button');b.value=key;b.innerHTML=escape(label)+' <span>'+data.filter(r=>r.tags.includes(key)).length+'</span>';b.onclick=()=>{if(filters.has(key))filters.delete(key);else filters.add(key);refresh()};$('filters').append(b)
}
$('reset').onclick=()=>{current=null;renderList();fit()};$('clear').onclick=()=>{filters.clear();$('query').value='';refresh()};$('query').oninput=refresh;
refresh()
})();
