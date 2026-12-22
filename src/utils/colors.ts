export function mixColor(a:string,b:string,ratio:number){
 const parse=(hex:string)=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
 const x=parse(a),y=parse(b);
 return '#'+x.map((n,i)=>Math.round(n*(1-ratio)+y[i]*ratio).toString(16).padStart(2,'0')).join('');
}
export function contrastText(hex:string){
 const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
 return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722>.179?'#101820':'#ffffff';
}
