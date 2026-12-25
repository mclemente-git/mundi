import fs from 'fs';
const P=JSON.parse(fs.readFileSync('datos/P.json')),ne=JSON.parse(fs.readFileSync('datos/ne_10m_admin_0_countries.geojson')).features;
const dn=new Intl.DisplayNames('es',{type:'region'});
const by={};for(const f of ne){const p=f.properties;by[p.ISO_A2_EH]??=p}by.XK=ne.find(f=>f.properties.ADM0_A3=='KOS').properties;
const EU='CY',C={GP:'N',MQ:'N',GF:'S',RE:'A',YT:'A',SJ:'E',BQ:'N',TK:'O',CX:'S_',CC:'S_',TF:'X',SC:'A',SH:'A',MU:'A',IO:'S_',MV:'S_',GS:'X',CY:'E',AQ:'X',BV:'X',HM:'X',PS:'S_',GM:'A'};
const T={'Europe':'E','Asia':'S_','Africa':'A','North America':'N','South America':'S','Oceania':'O','Antarctica':'X'};
// 193 miembros de la ONU + Vaticano y Palestina
const terr=new Set('AI AQ AS AW AX BL BM BQ CC CK CW CX EH FK FO GF GG GI GL GP GS GU HK IM IO JE KY MF MO MP MQ MS NC NF NU PF PM PN PR RE SH SJ SX TC TF TK TW VG VI WF XK YT'.split(' '));
const N={HK:'Hong Kong',MO:'Macao',PS:'Palestina',SJ:'Svalbard',CD:'República Democrática del Congo',CG:'República del Congo',MM:'Birmania (Myanmar)',CI:'Costa de Marfil',FK:'Islas Malvinas',BQ:'Caribe neerlandés',TR:'Turquía',AE:'Emiratos Árabes Unidos',SZ:'Esuatini'};
const o=[];for(const k in P){const p=by[k],c=C[k]||T[p?.CONTINENT];if(!c)console.log('sin continente',k);o.push([k,N[k]||dn.of(k),({S_:'S',S:'M'})[c]||c,terr.has(k)?0:1,...P[k]])}
const cn=c=>o.filter(x=>x[2]==c&&x[3]).length;
console.log(o.length,'soberanos',o.filter(x=>x[3]).length,Object.fromEntries([...'ESANMOX'].map(c=>[c,cn(c)])),o.filter(x=>!x[3]).map(x=>x[1]).join());
fs.writeFileSync('datos/P2.json',JSON.stringify(o));
const l=JSON.parse(fs.readFileSync('datos/ne_10m_lakes.geojson')).features.filter(f=>f.properties.scalerank<=4&&f.properties.featurecla!='Alkaline Lake'||f.properties.scalerank<=2);
fs.writeFileSync('datos/l.geojson',JSON.stringify({type:'FeatureCollection',features:l.map(f=>({type:'Feature',properties:{},geometry:f.geometry}))}));
