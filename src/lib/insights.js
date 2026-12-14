export const number = value => new Intl.NumberFormat("en", { maximumFractionDigits: 0 }).format(value ?? 0);
export function changeLabel(current, previous) {
  if (!previous) return current ? "New listening activity" : "No change from previous period";
  const change = Math.round((current - previous) / previous * 100);
  return (change > 0 ? "+" : "") + change + "% vs previous period";
}
export function graphPoints(daily, width = 700, height = 190) {
  const max = Math.max(1, ...daily.map(day => day.listens));
  return daily.map((day, i) => ({ ...day, x: 16 + i * (width - 32) / Math.max(1, daily.length - 1), y: height - 16 - day.listens / max * (height - 40) }));
}


export function comparison(current, previous) {
  if (!previous) return current ? 'New' : 'No change';
  const percent = Math.round((current - previous) / previous * 100);
  return (percent > 0 ? '+' : '') + percent + '%';
}
export function shortDate(day) {
  const date = new Date(day + 'T00:00:00Z');
  return Number.isNaN(+date) ? '' : new Intl.DateTimeFormat('en', { month:'short', day:'numeric', timeZone:'UTC' }).format(date);
}
export function chartModel(daily, metric = 'listens', width = 700) {
  const previousKey = metric === 'listeners' ? 'previousListeners' : 'previousListens';
  const maximum = Math.max(1, ...daily.flatMap(row => [row[metric] ?? 0, row[previousKey] ?? 0]));
  const rough = Math.max(1, maximum / 4), magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1,2,5,10].find(value => value * magnitude >= rough) * magnitude;
  const top = Math.ceil(maximum / step) * step, left = 46, right = width - 14, base = 224;
  const y = value => base - value / top * 196;
  const points = daily.map((row,i) => ({ ...row, current:row[metric]??0, previous:row[previousKey]??0,
    x:left + i * (right-left) / Math.max(1,daily.length-1), y:y(row[metric]??0), previousY:y(row[previousKey]??0) }));
  return { points, ticks:Array.from({length:top/step+1},(_,i)=>({value:i*step,y:y(i*step)})), left,right,base,
    currentLine:points.map(p=>p.x+','+p.y).join(' '), previousLine:points.map(p=>p.x+','+p.previousY).join(' ') };
}
export function performanceRows(rows, query, sort) {
  const filtered = rows.filter(row => row.title.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase()));
  return [...filtered].sort((a,b) => {
    const primary = sort === 'growth' ? (b.listens-(b.previousListens??0))-(a.listens-(a.previousListens??0)) :
      sort === 'decline' ? (a.listens-(a.previousListens??0))-(b.listens-(b.previousListens??0)) : b.listens-a.listens;
    return primary || b.listens-a.listens || String(b._id).localeCompare(String(a._id));
  });
}
export function actionTracks(rows) {
  const growing = performanceRows(rows,'','growth').find(row=>row.listens>=3&&row.listens>(row.previousListens??0));
  const declining = performanceRows(rows,'','decline').find(row=>(row.previousListens??0)>=3&&row.listens<row.previousListens);
  const publicRows = rows.filter(row=>row.isPublic);
  const share = publicRows.find(row=>row.listens===0) ?? performanceRows(publicRows,'','listens')[0];
  return {growing,declining,share};
}
const csvCell = value => {
  let text = String(value ?? '');
  if (/^\s*[=+@-]/.test(text)) text = "'" + text;
  return '"' + text.replaceAll('"','""') + '"';
};
export function dailyCsv(daily) {
  const rows = [['Date (UTC)','Qualified listens','Unique listeners','Previous date (UTC)','Previous listens','Previous unique listeners'],
    ...daily.map(row=>[row.day,row.listens??0,row.listeners??0,row.previousDay??'',row.previousListens??0,row.previousListeners??0])];
  return '\uFEFF' + rows.map(row=>row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
export const DEFAULT_CHART_DAYS = 30;
export function chartsQuery({page=1,view='popular',genre='',q='',days=DEFAULT_CHART_DAYS}) {
  const query=new URLSearchParams({page:String(page),limit:'12',view,days:String(days)});
  if(genre.trim())query.set('genre',genre.trim());if(q.trim())query.set('q',q.trim());
  return '/api/insights/charts?'+query;
}


export function countLabel(value, singular, plural = singular + 's') {
  return `${number(value)} ${value === 1 ? singular : plural}`;
}

export function confirmChartPeriod(json, days) {
  if (json?.period?.days !== days) throw new Error('The chart period could not be confirmed. Please refresh.');
  return json;
}
