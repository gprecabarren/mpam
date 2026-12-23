type Field = { label: string; value: string };
type Link = { label: string; href: string };
type AlertContent = {
  subject: string;
  category: string;
  title: string;
  intro: string;
  sections: { title?: string; fields: Field[] }[];
  message?: string;
  primary: Link;
  actions?: Link[];
  review?: { note: string; approve: Link; reject: Link };
};

const escapeHtml=(text:string)=>text.replace(/[&<>"']/g,character=>({
  '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;',
})[character]!);

export function renderAlertEmail({subject,category,title,intro,sections,message,primary,actions=[],review}:AlertContent) {
  const groups=sections.map(section=>[
    section.title,
    ...section.fields.map(field=>`${field.label}: ${field.value}`),
  ].filter(Boolean).join('\n'));
  const reviewLinks=review ? [review.approve,review.reject] : [];
  const text=[title,intro,...groups,message,review?.note,...[...reviewLinks,primary,...actions].map(link=>`${link.label}: ${link.href}`)]
    .filter(Boolean).join('\n\n');
  const details=sections.map(section=>`<div style="margin:20px 0;background:#f7f3e8;border:1px solid #e6dbcb;border-radius:6px;padding:14px 16px">
    ${section.title ? `<h2 style="margin:0 0 8px;font-size:17px">${escapeHtml(section.title)}</h2>` : ''}
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;table-layout:fixed">
    ${section.fields.map(field=>`<tr><td width="36%" valign="top" style="padding:6px 8px 6px 0;color:#69543c;font-size:14px">${escapeHtml(field.label)}</td><td valign="top" style="padding:6px 0;font-weight:bold;overflow-wrap:anywhere;word-wrap:break-word">${escapeHtml(field.value)}</td></tr>`).join('')}
    </table>
  </div>`).join('');
  const note=message ? `<p style="background:#f7f3e8;padding:16px;overflow-wrap:anywhere;line-height:1.55">${escapeHtml(message).replace(/\r\n|\r|\n/g,'<br>')}</p>` : '';
  const button=(link:Link,main:boolean)=>`<a href="${escapeHtml(link.href)}" style="display:inline-block;margin:0 6px 8px 0;padding:12px 14px;border:1px solid ${main?'#403124':'#b9a889'};background:${main?'#403124':'#fffdf7'};color:${main?'#fffdf7':'#403124'};border-radius:6px;text-decoration:none;font-size:14px;font-weight:bold">${escapeHtml(link.label)}</a>`;
  const reviewSection=review ? `<div style="margin:20px 0;padding-bottom:12px;border-bottom:1px solid #e6dbcb">
    <h2 style="margin:0 0 8px;font-size:17px">Gestionar reserva</h2>
    <p style="margin:0 0 10px;font-size:14px;line-height:1.5;color:#69543c">${escapeHtml(review.note)}</p>
    ${button(review.approve,true)}${button(review.reject,false)}
  </div>` : '';
  const html=`<!doctype html><html lang="es"><meta charset="utf-8"><body style="margin:0;background:#f7f3e8;color:#34291f;font:16px Arial,sans-serif"><div style="max-width:620px;margin:0 auto;padding:16px"><div style="background:#fffdf7;border:1px solid #ded1bd;border-top:4px solid #947550;padding:18px;border-radius:8px"><p style="margin:0 0 12px;font-size:13px;color:#69543c">MPAM · ${escapeHtml(category)}</p><h1 style="margin:0 0 12px;font-size:24px">${escapeHtml(title)}</h1><p style="line-height:1.5">${escapeHtml(intro)}</p>${details}${note}${reviewSection}<div style="margin:20px 0 0">${button(primary,!review)}${actions.map(link=>button(link,false)).join('')}</div></div></div></body></html>`;
  return {subject,text,html};
}
