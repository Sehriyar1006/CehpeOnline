import * as E from '../lib/engine.mjs';
let ok=0,bad=0;const t=(n,c)=>{if(c){ok++;console.log('✓',n)}else{bad++;console.log('✗ BAŞARISIZ:',n)}};
function game(){const s=E.createRoom('TEST','A');E.addHuman(s,'B');E.use(s);E.start(s,true);E.use(s);return s}
const s=game(),{own,land}=E.ctx(),P=s.players;
const free=(pred)=>{for(let i=0;i<E.N;i++)if(land[i]&&!own[i]&&pred(i))return i};
const coast=i=>[i-1,i+1,i-E.W,i+E.W].some(j=>!land[j]);
const put=(k,o,i)=>{own[i]=o;P[o-1].cnt++;const b=E.mkB(k,o,i);s.bld.push(b);return b};
t('harita ~10x (444x284)',Math.abs(E.N/12600-10)<.1);
t('aynı tohum aynı harita',E.genLand(5)===E.genLand(5)&&E.genLand(5).some(v=>v));
const r1=E.unpack(E.pack(s));t('RLE kayıt/yükleme birebir',r1.own.every((v,i)=>v===own[i]));
// asker kapasitesi / üretim
let c0=E.calc()[1];const base=put('city',1,free(()=>true));let c1=E.calc()[1];
t('şehir kapasiteyi artırır',c1.cap>c0.cap);
t('bina üretim hızını artırır',c1.rate>c0.rate);
s.bld.push(E.mkB('post',1,free(()=>true)));const c2=E.calc()[1];
t('post kapasiteyi değil hızı artırır',c2.cap===c1.cap&&c2.rate>c1.rate);
const ct=E.calc()[1].cap;s.bld=s.bld.filter(b=>b!==base);
t('şehir kaybı kapasiteyi düşürür',E.calc()[1].cap<ct);
const p1=P[0];p1.troops=E.calc()[1].cap;E.step();t('kapasite dolunca üretim durur',p1.troops<=E.calc()[1].cap+1e-9);
p1.troops=100;p1.prodOn=false;E.step();t('üretim kapatılınca durur',p1.troops===100);p1.prodOn=true;
// yükseltme + idempotent
const city=put('city',1,free(()=>true));p1.gold=1000;
const cost=E.upCost('city',1);E.doAct(1,{id:'u1',t:'up',b:city.id});
t('yükseltme seviye+para',city.lv===2&&p1.gold===1000-cost);
E.doAct(1,{id:'u1',t:'up',b:city.id});t('aynı işlem kimliği 2. kez uygulanmaz',city.lv===2&&p1.gold===1000-cost);
p1.gold=1;E.doAct(1,{id:'u2',t:'up',b:city.id});t('parasız yükseltme reddedilir',city.lv===2);
// tekrarlı inşa tek ücret
p1.gold=1000;const ti=free(()=>true);own[ti]=1;p1.cnt++;E.doAct(1,{id:'b1',t:'build',k:'city',x:ti%E.W,y:ti/E.W|0});E.doAct(1,{id:'b1',t:'build',k:'city',x:ti%E.W,y:ti/E.W|0});
t('çift inşa emri tek ücret',p1.gold===1000-250&&s.bld.filter(b=>b.i===ti).length===1);
// filo füze sayısı
const ci=free(coast);const fl=put('fleet',1,ci);const enemy=P[1];
const tgt=free(i=>E.W>0&&Math.hypot(i%E.W-ci%E.W,(i/E.W|0)-(ci/E.W|0))<60&&Math.hypot(i%E.W-ci%E.W,(i/E.W|0)-(ci/E.W|0))>20);
for(const L of [1,2,5,10]){fl.lv=L;fl.ms=20;E.doAct(1,{id:'m'+L,t:'missile',b:fl.id,x:tgt%E.W,y:tgt/E.W|0});t(`seviye ${L} filo ${L} füze atar (stok 20→${20-L})`,Math.round(fl.ms)===20-L)}
fl.lv=5;fl.ms=3;E.doAct(1,{id:'ms',t:'missile',b:fl.id,x:tgt%E.W,y:tgt/E.W|0});t('stok yetersizse sadece stok kadar atılır',fl.ms<1e-9||Math.round(fl.ms)===0);
fl.lv=10;fl.ms=20;const before=fl.ms;E.doAct(1,{id:'dupm',t:'missile',b:fl.id,x:tgt%E.W,y:tgt/E.W|0});E.doAct(1,{id:'dupm',t:'missile',b:fl.id,x:tgt%E.W,y:tgt/E.W|0});
t('aynı füze emri tekrar gönderilince fazla atış yok',Math.round(fl.ms)===before-10);
// SAM
const si=free(()=>true);own[si]=2;P[1].cnt++;const sam=put('sam',2,si);
put('silo',1,free(()=>true));
const sx=si%E.W,sy=si/E.W|0;let bombs=0;const nuke=()=>{p1.gold=1000;E.doAct(1,{id:'n'+(bombs++),t:'nuke',x:sx,y:sy})};
nuke();nuke();t('SAM iki nükleeri engeller (hak 0)',sam.ch===0&&own[si]===2);
t('hak bitince dolum süresi başlar',sam.rdy>s.tick);
nuke();t('3. nükleer geçer',own[si]===0);
const sam2=put('sam',2,free(()=>true));sam2.ch=0;sam2.rdy=s.tick+2;E.step();E.step();E.step();t('dolum bitince haklar yenilenir',sam2.ch===2);
sam2.lv=5;t('SAM seviyesi hak/dolum/menzili iyileştirir',E.F.samMax(5)>2&&E.F.samCd(5)<E.F.samCd(1)&&E.F.samRg(5)>E.F.samRg(1));
// fabrika
const pi=free(coast);const port=put('port',1,pi);const fi=free(i=>Math.hypot(i%E.W-pi%E.W,(i/E.W|0)-(pi/E.W|0))<20);const fac=put('factory',1,fi);
port.raw=0;fac.raw=0;const g0=p1.gold;const savePg=E.F.pGen;
port.lv=1;let gold=p1.gold;fac.raw=0;port.raw=0;
// ham madde yok: üretim durmalı
s.bld=s.bld.filter(b=>b!==port);E.step();t('ham madde/liman yokken üretim durur',fac.on===0&&fac.prod===0);
s.bld.push(port);port.raw=50;p1.gold=500;E.step();E.step();t('limandan ham madde alıp üretir ve kazandırır',fac.prod>0&&fac.earn>0);
const pr=fac.prod;t('işlenen mal ham maddeden düşer (çifte işleme yok)',fac.raw+pr<=50.01);
// uluslararası
P[0].ally.push(2);P[1].ally.push(1);const intl=put('port',2,free(i=>Math.hypot(i%E.W-fi%E.W,(i/E.W|0)-(fi/E.W|0))<20));intl.raw=40;
s.bld=s.bld.filter(b=>b!==port);fac.raw=0;const og=P[1].gold;E.step();
t('uluslararası: müttefik limandan mal alınır, liman sahibi ücret kazanır',fac.tr[2]>0&&P[1].gold>og);
// kaydet/yükle sonrası tutarlılık
const rt=E.unpack(JSON.parse(JSON.stringify(E.pack(s))));E.use(rt);t('JSON kayıt sonrası oyun devam eder',(E.step(),rt.tick>0));
const v=E.view(1,Date.now(),0);t('görünüm oyuncu verisi ve bağlantıları içerir',v.bld.length>0&&v.st.cap>0&&Array.isArray(v.links));
console.log(`\n${ok} başarılı, ${bad} başarısız`);process.exit(bad?1:0);
