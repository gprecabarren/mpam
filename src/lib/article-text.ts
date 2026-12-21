export const paragraphs = (content:string) => content.split(/\n\s*\n/).filter(Boolean);

export const inlineLinks = (paragraph:string) => paragraph.split(/(\[[^\]\n]+\]\([^\s)]+\))/g).map(part=>{
  const match=/^\[([^\]]+)\]\(([^\s)]+)\)$/.exec(part);
  if(!match)return {text:part};
  const parsed=URL.parse(match[2]);
  const local=/^\/(?![/\\])[\w./%?#=&-]*$/.test(match[2]);
  if (!local && (parsed?.protocol!=='https:' || parsed.username || parsed.password)) return {text:part};
  return {text:match[1],href:match[2]};
});
