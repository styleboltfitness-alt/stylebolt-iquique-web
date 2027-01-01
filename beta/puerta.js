// STYLE.BOLT: Iquique · puerta.js 1.0 · reconoce los navegadores metidos dentro de otra app (Instagram, Facebook, TikTok…)
// En iPhone esas ventanas no dicen "Safari/"; una página guardada en la pantalla de inicio tampoco, y por eso se descarta.
window.SB_DENTRO = (ua, sola) => {
  const ios = /iPhone|iPad|iPod/.test(ua), and = /Android/.test(ua);
  const app = /Instagram/.test(ua) ? 'Instagram' : /FBAN|FBAV|FB_IAB/.test(ua) ? 'Facebook' : /musical_ly|BytedanceWebview|TikTok/i.test(ua) ? 'TikTok' : /Snapchat/.test(ua) ? 'Snapchat' : /WhatsApp/.test(ua) ? 'WhatsApp' : '';
  return { ios, and, app: app || (ios && !sola && !/Safari\//.test(ua)) || (and && /; wv\)/.test(ua)) ? app || 'esta app' : '' };
};
