import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const username='whx4mi';
const date=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const year=date.slice(0,4);
const shownDate=date.split('-').reverse().join('/');
const headers={'User-Agent':'whx4mi-profile-graphics','Accept':'application/vnd.github+json'};
async function get(url,json=true){const response=await fetch(url,{headers,signal:AbortSignal.timeout(25000)});if(!response.ok)throw new Error(`Falha ao consultar ${new URL(url).pathname}: HTTP ${response.status}`);return json?response.json():response.text();}
const repositories=[];
for(let page=1;page<=10;page++){const batch=await get(`https://api.github.com/users/${username}/repos?type=owner&per_page=100&page=${page}`);if(!Array.isArray(batch))throw new Error('Resposta inválida de repositórios');repositories.push(...batch.filter(repo=>!repo.private));if(batch.length<100)break;if(page===10)throw new Error('Paginação excedeu o limite de segurança do gráfico');}
const contributionUrl=`https://github.com/users/${username}/contributions?from=${year}-01-01&to=${date}`;
const calendar=await get(contributionUrl,false);
const tooltips=new Map([...calendar.matchAll(/<tool-tip\b([^>]*)>([\s\S]*?)<\/tool-tip>/g)].map(([,attrs,text])=>[attrs.match(/\bfor="([^"]+)"/)?.[1],text.replace(/<[^>]*>/g,'').trim()]));
const days=[];
for(const [,attrs] of calendar.matchAll(/<td\b([^>]*\bdata-date="[^"]+"[^>]*)>/g)){
 const day=attrs.match(/data-date="(\d{4}-\d{2}-\d{2})"/)?.[1];
 if(!day?.startsWith(year)||day>date)continue;
 const level=Number(attrs.match(/data-level="([0-4])"/)?.[1]);
 const id=attrs.match(/\bid="([^"]+)"/)?.[1];const tooltip=tooltips.get(id)||'';
 let count;if(/^No contributions/i.test(tooltip))count=0;else count=Number(tooltip.match(/([\d,]+) contributions?/i)?.[1]?.replaceAll(',',''));
 if(!Number.isFinite(count)||!Number.isInteger(level)||level<0||level>4)throw new Error('Calendário de contribuições com formato não reconhecido');
 days.push({date:day,count,level});
}
days.sort((a,b)=>a.date.localeCompare(b.date));
if(days.length<Math.min(28,Math.floor((new Date(date+'T00:00:00Z')-new Date(year+'-01-01T00:00:00Z'))/86400000)+1))throw new Error('Calendário incompleto');
const total=days.reduce((sum,day)=>sum+day.count,0);
const headerTotal=Number(calendar.match(/id="js-contribution-activity-description"[^>]*>\s*([\d,]+)/)?.[1]?.replaceAll(',',''));
if(!Number.isFinite(headerTotal)||headerTotal!==total)throw new Error(`Total do calendário não confere: soma ${total}, cabeçalho ${headerTotal}`);
const projects=JSON.parse(await fs.readFile(path.join(root,'data/projects.json'),'utf8'));
const languageCounts={};for(const repo of repositories){const name=repo.language||'Sem classificação';languageCounts[name]=(languageCounts[name]||0)+1;}
const categoryCounts={seguranca:0,desenvolvimento:0,pesquisa:0};for(const project of projects){if(!(project.category in categoryCounts))throw new Error('Categoria desconhecida');categoryCounts[project.category]++;}
const stats={username,collectedOn:date,sources:{repositories:`https://api.github.com/users/${username}/repos`,contributions:contributionUrl,projects:'data/projects.json'},publicRepositories:repositories.length,repositories:repositories.map(repo=>({name:repo.name,language:repo.language,url:repo.html_url})),contributions:{year:Number(year),total,days},languages:languageCounts,projects:categoryCounts};
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const txt=(x,y,text,size=18,color='#8899a6',extra='')=>`<text x="${x}" y="${y}" font-family="Arial,sans-serif" font-size="${size}" fill="${color}" ${extra}>${esc(text)}</text>`;
const svg=(width,height,title,description,body)=>`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="title desc"><title id="title">${esc(title)}</title><desc id="desc">${esc(description)}</desc><rect x=".5" y=".5" width="${width-1}" height="${height-1}" rx="12" fill="#0d1120" stroke="#24304a"/>${body}</svg>\n`;
const start=new Date(`${year}-01-01T00:00:00Z`);start.setUTCDate(start.getUTCDate()-start.getUTCDay());
const colors=['#151a2d','#4b2135','#852841','#c93650','#ff4757'];
let grid=txt(35,42,'CONTRIBUIÇÕES / '+year,21,'#e2e8f0')+txt(1065,43,total+' contribuições',24,'#ff4757','text-anchor="end"');
const months=['JAN','FEV','MAR','ABR','MAI','JUN','JUL','AGO','SET','OUT','NOV','DEZ'];
for(let month=0;month<12;month++){const d=new Date(`${year}-${String(month+1).padStart(2,'0')}-01T00:00:00Z`);const col=Math.floor((d-start)/86400000/7);grid+=txt(58+col*18.7,83,months[month],13,'#8899a6');}
grid+=txt(20,128,'S',12,'#81917f')+txt(20,164,'Q',12,'#81917f')+txt(20,200,'S',12,'#81917f');
for(const day of days){const d=new Date(day.date+'T00:00:00Z');const col=Math.floor((d-start)/86400000/7);const row=d.getUTCDay();grid+=`<rect x="${58+col*18.7}" y="${100+row*18}" width="14" height="14" rx="3" fill="${colors[day.level]}"><title>${day.date}: ${day.count} contribuições</title></rect>`;}
grid+=txt(35,269,'Calendário exibido pelo GitHub · coleta '+shownDate,15,'#8899a6');
grid+=txt(880,269,'Menos',13,'#8899a6');colors.forEach((color,i)=>grid+=`<rect x="${930+i*19}" y="257" width="13" height="13" rx="3" fill="${color}"/>`);grid+=txt(1036,269,'Mais',13,'#8899a6');
const contributionSvg=svg(1100,300,'Calendário de contribuições no GitHub',`${total} contribuições exibidas no perfil em ${year}. Coleta em ${shownDate}.`,grid);
const langs=Object.entries(languageCounts).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
const palette=['#ff4757','#a855f7','#4da6ff','#8ad9c0','#94c3ff','#c7b77f','#9ca9b3'];
let bars=txt(30,42,'CÓDIGO PÚBLICO',22,'#e2e8f0')+txt(30,73,'Repositórios por linguagem principal',17,'#8899a6');
langs.forEach(([name,count],i)=>{const y=109+i*37;bars+=txt(30,y+9,name,17,'#d2dacf');bars+=`<rect x="215" y="${y-7}" width="260" height="14" rx="5" fill="#171d30"/><rect x="215" y="${y-7}" width="${count/Math.max(...langs.map(x=>x[1]))*260}" height="14" rx="5" fill="${palette[i%palette.length]}"/>`+txt(510,y+8,count,18,'#e2e8f0','text-anchor="end"');});
bars+=txt(30,417,repositories.length+' repositórios públicos · '+shownDate,14,'#8899a6');
const languagesSvg=svg(550,445,'Linguagem principal dos repositórios públicos','Quantidade de repositórios por linguagem principal informada pelo GitHub. Não representa proficiência.',bars);
let donut=txt(30,42,'PROJETOS EM FOCO',22,'#e2e8f0')+txt(30,73,'Organização dos projetos do portfólio',17,'#8899a6');
const circle=2*Math.PI*82;let offset=0;const categoryNames={seguranca:'Segurança',desenvolvimento:'Desenvolvimento',pesquisa:'Pesquisa'};
Object.entries(categoryCounts).forEach(([category,count],i)=>{const length=count/projects.length*circle;donut+=`<circle cx="155" cy="224" r="82" fill="none" stroke="${palette[i]}" stroke-width="25" stroke-dasharray="${length} ${circle-length}" stroke-dashoffset="${-offset}" transform="rotate(-90 155 224)"/>`;offset+=length;donut+=`<rect x="285" y="${156+i*57}" width="10" height="10" rx="2" fill="${palette[i]}"/>`+txt(306,167+i*57,categoryNames[category],18,'#d2dacf')+txt(306,190+i*57,count+' projetos',15,'#8899a6');});
donut+=txt(155,232,projects.length,56,'#e2e8f0','text-anchor="middle"')+txt(155,260,'projetos',17,'#8899a6','text-anchor="middle"')+txt(30,417,'Categorias do portfólio · '+shownDate,14,'#8899a6');
const projectsSvg=svg(550,445,'Composição dos projetos pessoais',`${projects.length} projetos: ${categoryCounts.seguranca} de segurança, ${categoryCounts.desenvolvimento} de desenvolvimento e ${categoryCounts.pesquisa} de pesquisa.`,donut);
const summarySvg=svg(550,445,'Resumo do perfil','Contagens de repositórios públicos, projetos e contribuições exibidas, com data de coleta.',txt(30,43,'whx4mi / stats',23,'#ff4757')+txt(30,77,'Código público e projetos pessoais',15,'#8899a6')+txt(35,145,'Repositórios públicos',18,'#a6b3c5')+txt(510,148,repositories.length,32,'#ff4757','text-anchor="end"')+txt(35,225,'Projetos no portfólio',18,'#a6b3c5')+txt(510,228,projects.length,32,'#4da6ff','text-anchor="end"')+txt(35,305,'Contribuições exibidas',18,'#a6b3c5')+txt(510,308,total,32,'#a855f7','text-anchor="end"')+txt(30,415,'Coleta '+shownDate,14,'#8899a6'));
// Validate all data before replacing any published assets.
await fs.mkdir(path.join(root,'assets'),{recursive:true});
await Promise.all([fs.writeFile(path.join(root,'assets/summary.svg'),summarySvg),fs.writeFile(path.join(root,'assets/contributions.svg'),contributionSvg),fs.writeFile(path.join(root,'assets/languages.svg'),languagesSvg),fs.writeFile(path.join(root,'assets/projects.svg'),projectsSvg),fs.writeFile(path.join(root,'data/profile-stats.json'),JSON.stringify(stats,null,2)+'\n')]);
console.log(`Gráficos atualizados: ${total} contribuições exibidas, ${repositories.length} repositórios públicos, ${projects.length} projetos. Coleta ${date}.`);
